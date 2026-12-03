// Implementation Supabase du repository.
//
// Rien ici ne contient de logique metier : le moteur (lib/dag.ts, lib/exercise.ts)
// decide, ce fichier ne fait que lire et ecrire. C'est ce qui permettra de
// deplacer la correction cote serveur au sprint 3 sans rien reecrire du moteur.
//
// Le schema correspondant vit dans supabase/migrations/0001_schema_initial.sql.
// Les politiques RLS garantissent qu'un eleve ne lit et n'ecrit que ses lignes :
// aucun filtre `user_id` n'est donc necessaire en lecture, mais on le pose quand
// meme sur les requetes de liste, parce qu'une politique peut evoluer et qu'une
// requete explicite reste lisible.

import { FunctionsHttpError, type PostgrestError } from '@supabase/supabase-js'

import { requireSupabase } from '@/lib/supabase'
import { messageAuth } from '@/lib/authErreurs'
import { emptyProgress, type ProgressMap } from '@/lib/dag'
import { jourLocal } from '@/lib/devoirs'
import type { DefiProgressMap } from '@/lib/defis'
import type { Correction } from '@/lib/exercise'
import type { SujetAttempt, SujetPublic, SujetRendu, SujetResume } from '@/lib/sujet'
import { resumerExercices, type ExerciceResume } from '@/lib/annales'
import type { SchoolLevel } from '@/types/content'
import { skills } from '@/content'
import { assurerContenu, chargerContenuSupabase } from '@/content/chargement'
import {
  RepositoryError,
  type Catalog,
  type DataRepository,
  type NewSlot,
  type ProfileCompletion,
  type Session,
  type ReponseEnregistree,
} from './repository'
import type {
  AccordPublic,
  AvailabilitySlot,
  Booking,
  ContentReview,
  ExerciseAttempt,
  FlashcardProgress,
  ModificationEnAttente,
  SuperAttempt,
  PlacementResult,
  Profile,
  Rappel,
  RappelPublic,
  SkillProgress,
  Teacher,
  CourseOffer,
  CorrigeParent,
  Enfant,
  Inscrit,
  MessageSuivi,
  Suivi,
  SuiviProf,
  EleveVisible,
  ControlePrevu,
  Devoir,
  NoteProf,
  ObjectifPeriode,
  CompteRendu,
  DevoirSujet,
  Mentorat,
  ReponseSeance,
  SeanceDirect,
  PlanRevision,
  AncienEleve,
  AncienProf,
  AvisCours,
} from '@/types/domain'
import { jetonAppareilMemorise } from '@/lib/notificationsPoussees'

// =============================================================================
// Conversion base -> types applicatifs
//
// Les noms de colonnes suivent deja les types TypeScript, ces fonctions restent
// donc minces. Elles existent pour un seul motif : etre le seul endroit a
// corriger si un nom de colonne change.
// =============================================================================

interface LigneProfil {
  id: string
  role: Profile['role']
  prenom: string
  nom: string
  email: string
  niveau_scolaire: Profile['niveau_scolaire']
  date_naissance: string | null
  email_parent: string | null
  consentement_parental_at: string | null
  consentement_refuse_le?: string | null
  role_choisi_le: string | null
  partage_progression_prof: boolean
  resume_hebdo_parent: boolean
  rappels_revision: boolean
  abonnement: Profile['abonnement']
  cree_le: string
  chemins_choisis?: string[] | null
  rythme_jours?: number | null
  jours_travail?: number[] | null
  theme?: Profile['theme']
  tableau?: Profile['tableau']
  visible_profs?: boolean
  voie_lycee?: Profile['voie_lycee']
  serie_techno?: Profile['serie_techno']
  options_maths?: Profile['options_maths'] | null
}

function versProfil(ligne: LigneProfil): Profile {
  return {
    id: ligne.id,
    role: ligne.role,
    prenom: ligne.prenom,
    nom: ligne.nom,
    email: ligne.email,
    niveau_scolaire: ligne.niveau_scolaire,
    date_naissance: ligne.date_naissance,
    email_parent: ligne.email_parent,
    consentement_parental_at: ligne.consentement_parental_at,
    // Absente tant que la migration 0026 n'est pas appliquee.
    consentement_refuse_le: ligne.consentement_refuse_le ?? null,
    // Absente tant que la migration 0010 n'est pas appliquee : on la traite
    // comme un role deja choisi, ce qui laisse l'ecran tel qu'avant.
    role_choisi_le: ligne.role_choisi_le === undefined ? ligne.cree_le : ligne.role_choisi_le,
    cree_le: ligne.cree_le,
    partage_progression_prof: ligne.partage_progression_prof,
    resume_hebdo_parent: ligne.resume_hebdo_parent,
    rappels_revision: ligne.rappels_revision,
    abonnement: ligne.abonnement,
    // Absente tant que la migration 0012 n'est pas appliquee.
    chemins_choisis: ligne.chemins_choisis ?? [],
    // Absentes tant que la migration 0017 n'est pas appliquee.
    rythme_jours: ligne.rythme_jours ?? 3,
    jours_travail: ligne.jours_travail ?? [],
    // Absentes tant que la migration 0037 n'est pas appliquee.
    theme: ligne.theme ?? null,
    tableau: ligne.tableau ?? null,
    // Absente tant que la migration 0038 n'est pas appliquee.
    visible_profs: ligne.visible_profs ?? false,
    // Absentes tant que la migration 0041 n'est pas appliquee.
    voie_lycee: ligne.voie_lycee ?? null,
    serie_techno: ligne.serie_techno ?? null,
    options_maths: ligne.options_maths ?? [],
  }
}

type LigneProgression = Omit<
  SkillProgress,
  'niveau' | 'exercices_reussis' | 'controles_reussis' | 'prochain_controle' | 'valide_par_test'
> &
  Partial<
    Pick<
      SkillProgress,
      'niveau' | 'exercices_reussis' | 'controles_reussis' | 'prochain_controle' | 'valide_par_test'
    >
  > & { user_id: string }

function versProgression(lignes: LigneProgression[]): ProgressMap {
  const carte: ProgressMap = {}
  // Toute competence du contenu a une ligne, meme absente en base : le moteur
  // lit `progress[id]` sans se demander si la ligne existe.
  for (const skill of skills) carte[skill.id] = emptyProgress(skill.id)

  for (const ligne of lignes) {
    carte[ligne.skill_id] = {
      skill_id: ligne.skill_id,
      status: ligne.status,
      recent: ligne.recent ?? [],
      score: ligne.score,
      attempts: ligne.attempts,
      next_review_at: ligne.next_review_at,
      review_box: ligne.review_box,
      updated_at: ligne.updated_at,
      // Colonnes de la migration 0013 ; avant elle, une competence maitrisee
      // est lue au niveau 4, sans controle prevu.
      niveau: ligne.niveau ?? (ligne.status === 'mastered' ? 4 : ligne.score > 0 ? 1 : 0),
      exercices_reussis: ligne.exercices_reussis ?? [],
      controles_reussis: ligne.controles_reussis ?? 0,
      prochain_controle: ligne.prochain_controle ?? null,
      valide_par_test: ligne.valide_par_test ?? false,
    }
  }
  return carte
}

// =============================================================================
// Gestion des erreurs
// =============================================================================

/**
 * Traduit une erreur PostgREST en message utilisable.
 *
 * Le code 42501 est un refus de politique RLS. Il apparait quand une politique
 * manque, pas seulement quand l'acces est illegitime : c'est le symptome decrit
 * dans CLAUDE.md section 5bis, l'app affiche "pas de donnees" alors que la base
 * est remplie. Le distinguer fait gagner des heures.
 */
async function utilisateurConnecte(db: ReturnType<typeof requireSupabase>): Promise<string> {
  const { data } = await db.auth.getUser()
  if (!data.user) throw new RepositoryError('Aucune session ouverte')
  return data.user.id
}

/**
 * Une ecriture refusee par la RLS de 0027 : le suivi n'est plus actif, ou
 * l'echeance est passee. On le dit au prof, sans jargon.
 */
function erreurSuivi(objet: string, cause: PostgrestError): RepositoryError {
  if (cause.code === '42501') {
    return new RepositoryError(
      `${objet} n'a pas été enregistré : le suivi de cet élève n'est plus actif, ou la date est déjà passée.`,
      cause,
      true,
    )
  }
  return erreur(`${objet} : écriture`, cause)
}

/** Refus de la mise en relation (0038) : des regles, dites a l'ecran telles quelles. */
function erreurMiseEnRelation(operation: string, cause: PostgrestError): RepositoryError {
  const regles: [string, string][] = [
    ['Dix propositions par jour', 'Dix propositions par jour au plus : tu pourras en envoyer d’autres demain.'],
    ['moins de 30 jours', 'Cet élève a refusé ta proposition il y a moins de 30 jours.'],
    ['Eleve introuvable', 'Cet élève n’est plus visible des professeurs.'],
    ['professeurs verifies', 'L’annuaire des élèves s’ouvre quand l’équipe Racine a vérifié ton profil.'],
    ['professeur verifie', 'L’annuaire des élèves s’ouvre quand l’équipe Racine a vérifié ton profil.'],
    ['Professeur inconnu', 'Ce professeur n’est plus disponible.'],
    ['Demande introuvable', 'Cette demande a déjà reçu une réponse ou a été annulée.'],
  ]
  const regle = regles.find(([motif]) => cause.message?.includes(motif))
  return regle ? new RepositoryError(regle[1], cause, true) : erreur(operation, cause)
}

function erreur(operation: string, cause: PostgrestError | Error | null): RepositoryError {
  if (!cause) return new RepositoryError(operation)

  const code = (cause as PostgrestError).code
  if (code === '42501') {
    return new RepositoryError(
      `${operation} : refus de la base (politique RLS). Verifier les politiques de la migration.`,
      cause,
    )
  }
  // Refus de regle, pas des pannes : le message dit ce qui s'est passe, sans
  // renvoyer l'eleve verifier une connexion qui fonctionne tres bien.
  if (cause.message?.includes('Creneau complet')) {
    return new RepositoryError(
      'Ce créneau est complet : la dernière place vient d’être prise.',
      cause,
      true,
    )
  }
  if (cause.message?.includes('Cours deja commence')) {
    return new RepositoryError('Ce cours a déjà commencé : l’inscription est fermée.', cause, true)
  }
  // Seule la reservation a une contrainte d'unicite qui parle a l'eleve
  // (slot_id, eleve_id). Ailleurs, un doublon reste une erreur technique.
  if (code === '23505' && operation === 'Reservation') {
    return new RepositoryError('Tu as déjà réservé ce créneau.', cause, true)
  }
  if (code === '23503') {
    return new RepositoryError(`${operation} : reference introuvable.`, cause)
  }
  return new RepositoryError(`${operation} : ${cause.message}`, cause)
}

// =============================================================================
// Edge Function accord-parental
// =============================================================================

/**
 * Appelle `accord-parental` et rend sa reponse. Une reponse d'erreur porte un
 * message destine a l'eleve ou au parent (`erreur`), qu'on remonte tel quel :
 * c'est la fonction qui sait pourquoi elle refuse (trop d'envois, lien expire).
 */
async function appelerAccord<T>(corps: Record<string, unknown>): Promise<T> {
  return appelerFonction<T>('accord-parental', corps)
}

/** Meme contrat pour `rapport-hebdo` et `supprimer-compte` (migration 0019). */
async function appelerParent<T>(nom: string, corps: Record<string, unknown>): Promise<T> {
  return appelerFonction<T>(nom, corps)
}

/** Meme contrat pour `rappel-revision` (migration 0017). */
async function appelerRappel<T>(corps: Record<string, unknown>): Promise<T> {
  return appelerFonction<T>('rappel-revision', corps)
}

/**
 * Appel de `corriger` ou de `rendre-super` : un refus (4xx) garde son message,
 * une panne donne la consigne de l'ecran d'exercice, la reponse restant saisie.
 */
async function appelerCorrection<T>(nom: string, corps: Record<string, unknown>): Promise<T> {
  try {
    return await appelerFonction<T>(nom, corps)
  } catch (cause) {
    if (cause instanceof RepositoryError && cause.refus) throw cause
    throw new RepositoryError(
      "La correction n'a pas pu se faire. Vérifie ta connexion et valide à nouveau.",
      cause instanceof Error ? cause : undefined,
    )
  }
}

/**
 * Fait sonner le telephone du destinataire (fonction « notifier », E4). Le
 * message ou le devoir est deja ecrit et se lit dans Racine : un envoi rate
 * ne doit ni bloquer ni faire echouer l'ecriture, il se note seulement.
 */
function notifierTelephone(type: 'message' | 'devoir', id: string): void {
  void requireSupabase()
    .functions.invoke('notifier', { body: { type, id } })
    .then(({ error }) => {
      if (error) console.warn('Notification du téléphone non envoyée', error.message)
    })
}

async function appelerFonction<T>(nom: string, corps: Record<string, unknown>): Promise<T> {
  const db = requireSupabase()
  const { data, error } = await db.functions.invoke<T>(nom, { body: corps })
  if (error) {
    let message = "Le serveur n'a pas répondu. Vérifie ta connexion et réessaie."
    let refus = false
    if (error instanceof FunctionsHttpError) {
      const detail = (await error.context.json().catch(() => null)) as { erreur?: string } | null
      if (detail?.erreur) message = detail.erreur
      // 4xx : la demande est refusee pour une raison qu'on explique ; 5xx : panne.
      refus = error.context.status < 500
    }
    throw new RepositoryError(message, error, refus)
  }
  if (data === null) throw new RepositoryError('Réponse vide du serveur.')
  return data
}

// =============================================================================
// Lecture de la session
// =============================================================================

async function chargerSession(userId: string): Promise<Session | null> {
  const db = requireSupabase()

  // Une seule salve de requetes en parallele plutot qu'en cascade : sur un
  // reseau mobile, quatre allers-retours sequentiels se voient a l'oeil nu.
  // Le contenu pedagogique part dans la meme salve : il n'est lisible qu'une
  // fois connecte, et toute session rendue doit le trouver installe (le moteur
  // et versProgression le lisent). Il ne se charge qu'une fois par appareil et
  // par publication, voir content/chargement.ts.
  const [, profil, progression, tentatives, positionnement, reservations, defis, passages, devoirs, objectifs, controles, plan] = await Promise.all([
    assurerContenu(() => chargerContenuSupabase(db)).catch((cause: unknown) => {
      throw erreur('Lecture du contenu', cause instanceof Error ? cause : null)
    }),
    db.from('profiles').select('*').eq('id', userId).maybeSingle(),
    db.from('skill_progress').select('*').eq('user_id', userId),
    db
      .from('exercise_attempts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(200),
    db
      .from('placement_results')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    db.from('bookings').select('*').eq('eleve_id', userId),
    db.from('flashcard_progress').select('*').eq('user_id', userId),
    db
      .from('super_attempts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100),
    // Les devoirs de competence seuls : un devoir d'entrainement (0049) se lit a part.
    db.from('devoirs').select('*').eq('eleve_id', userId).not('skill_id', 'is', null).order('echeance'),
    db.from('objectifs_periode').select('*').eq('eleve_id', userId),
    db
      .from('controles_prevus')
      .select('*')
      .eq('eleve_id', userId)
      // Les controles des 30 derniers jours aussi : la question du lendemain
      // et « Mes contrôles » du profil (0039).
      .gte('date_controle', jourLocal(new Date(Date.now() - 30 * 86_400_000)))
      .order('date_controle'),
    // Plan de revision en cours (0052, B4) : absent avant la migration.
    db.from('plans_revision').select('*').eq('eleve_id', userId).is('termine_le', null).maybeSingle(),
  ])

  if (profil.error) throw erreur('Lecture du profil', profil.error)
  // Le trigger cree le profil a l'inscription. Absent ici, c'est que le trigger
  // n'a pas ete installe : la migration n'a pas tourne.
  if (!profil.data) return null
  if (progression.error) throw erreur('Lecture de la progression', progression.error)
  if (tentatives.error) throw erreur('Lecture des tentatives', tentatives.error)
  if (positionnement.error) throw erreur('Lecture du positionnement', positionnement.error)
  if (reservations.error) throw erreur('Lecture des reservations', reservations.error)
  // Avant la migration 0014, la table n'existe pas : l'eleve garde sa session,
  // sans cartes defi. Toute autre erreur remonte.
  const tableAbsente = defis.error && ['42P01', 'PGRST205'].includes(defis.error.code ?? '')
  if (defis.error && !tableAbsente) throw erreur('Lecture des cartes defi', defis.error)
  // Idem pour les super exercices avant la migration 0016.
  const passagesAbsents = passages.error && ['42P01', 'PGRST205'].includes(passages.error.code ?? '')
  if (passages.error && !passagesAbsents) throw erreur('Lecture des super exercices', passages.error)
  // Idem pour les devoirs et objectifs avant la migration 0027.
  const absente = (e: PostgrestError | null) => Boolean(e && ['42P01', 'PGRST205'].includes(e.code ?? ''))
  if (devoirs.error && !absente(devoirs.error)) throw erreur('Lecture des devoirs', devoirs.error)
  if (objectifs.error && !absente(objectifs.error)) throw erreur('Lecture des objectifs', objectifs.error)
  // Et pour les controles prevus avant la migration 0036.
  if (controles.error && !absente(controles.error)) throw erreur('Lecture des contrôles prévus', controles.error)

  const placement: PlacementResult | null = positionnement.data
    ? {
        questions_posees: positionnement.data.questions_posees,
        competences_maitrisees: positionnement.data.competences_maitrisees,
        competences_totales: positionnement.data.competences_totales,
        lacunes_racines: positionnement.data.lacunes_racines ?? [],
        objectif_skill_id: positionnement.data.objectif_skill_id,
        estimation_semaines: positionnement.data.estimation_semaines,
      }
    : null

  return {
    profile: versProfil(profil.data as LigneProfil),
    progress: versProgression((progression.data ?? []) as LigneProgression[]),
    objectifSkillId: placement?.objectif_skill_id ?? null,
    placement,
    bookings: (reservations.data ?? []) as Booking[],
    attempts: (tentatives.data ?? []) as ExerciseAttempt[],
    defis: versDefis(tableAbsente ? [] : ((defis.data ?? []) as FlashcardProgress[])),
    superAttempts: passagesAbsents ? [] : ((passages.data ?? []) as SuperAttempt[]),
    devoirs: devoirs.error ? [] : ((devoirs.data ?? []) as Devoir[]),
    objectifs: objectifs.error ? [] : ((objectifs.data ?? []) as ObjectifPeriode[]),
    controles: controles.error ? [] : ((controles.data ?? []) as ControlePrevu[]),
    planRevision: plan.error ? null : ((plan.data as PlanRevision | null) ?? null),
  }
}

function versDefis(lignes: FlashcardProgress[]): DefiProgressMap {
  const parCarte: DefiProgressMap = {}
  for (const ligne of lignes) {
    parCarte[ligne.card_id] = {
      card_id: ligne.card_id,
      skill_id: ligne.skill_id,
      box: ligne.box,
      next_review_at: ligne.next_review_at,
      reviews: ligne.reviews,
      last_knew: ligne.last_knew,
      updated_at: ligne.updated_at,
    }
  }
  return parCarte
}

// =============================================================================
// Le repository
// =============================================================================

/** Photos des professeurs (migration 0028) : lecture publique, un dossier par professeur. */
const BUCKET_PHOTOS = 'photos-profs'

/**
 * Retire du dossier du professeur les photos qui ne servent plus (ni validee,
 * ni en attente) : le bucket en accepte 3 au plus par dossier (0030). Un echec
 * de menage ne change rien a ce qui s'affiche.
 */
async function menagePhotos(profId: string, aGarder: (string | null)[]) {
  const db = requireSupabase()
  const { data } = await db.storage.from(BUCKET_PHOTOS).list(profId)
  const inutiles = (data ?? []).map((f) => `${profId}/${f.name}`).filter((chemin) => !aGarder.includes(chemin))
  if (inutiles.length > 0) await db.storage.from(BUCKET_PHOTOS).remove(inutiles)
}

/**
 * Les refus des fonctions du mentorat (0050) sont ecrits pour l'utilisateur
 * (« Mentorat : deux eleves au plus par mentor ») : on les montre tels quels,
 * sans le prefixe. Avant 0050, la fonction n'existe pas.
 */
function erreurMentorat(e: PostgrestError): RepositoryError {
  if (['PGRST202', '42883'].includes(e.code ?? '')) return new RepositoryError('Le mentorat n’est pas encore ouvert sur le serveur.')
  const m = e.message.match(/^Mentorat : (.+)$/)
  if (m) return new RepositoryError(m[1].charAt(0).toUpperCase() + m[1].slice(1) + '.')
  if (e.message === 'Mentorat introuvable') return new RepositoryError('Ce mentorat n’existe plus ou a déjà reçu une réponse.')
  return erreur('Le mentorat', e)
}

export const supabaseRepository: DataRepository = {
  async getSession() {
    const db = requireSupabase()
    const { data, error } = await db.auth.getSession()
    if (error) throw erreur('Lecture de la session', error)
    if (!data.session) return null
    return chargerSession(data.session.user.id)
  },

  onAuthChange(handler) {
    const db = requireSupabase()
    const { data } = db.auth.onAuthStateChange((evenement, session) => {
      // INITIAL_SESSION est deja couvert par getSession() a l'hydratation, le
      // traiter ici declencherait un double chargement au demarrage.
      if (evenement === 'INITIAL_SESSION') return

      if (!session) {
        handler(null)
        return
      }
      void chargerSession(session.user.id)
        .then(handler)
        .catch(() => handler(null))
    })
    return () => data.subscription.unsubscribe()
  },

  async signInWithGoogle() {
    const db = requireSupabase()
    const { error } = await db.auth.signInWithOAuth({
      provider: 'google',
      options: {
        // Le retour repasse par la racine, puis HomeRedirect oriente selon le
        // role, ou vers /bienvenue si le profil est incomplet.
        redirectTo: `${window.location.origin}/`,
        // On ne demande rien de plus que l'identite : ce sont des mineurs.
        scopes: 'openid email profile',
      },
    })
    if (error) throw erreur('Connexion Google', error)
  },

  async signInWithPassword(email, motDePasse) {
    const db = requireSupabase()
    const { data, error } = await db.auth.signInWithPassword({
      email: email.trim(),
      password: motDePasse,
    })
    if (error) {
      // Message volontairement identique pour un email inconnu et un mot de
      // passe faux : distinguer les deux revient a publier la liste des comptes.
      // Seule exception, l'adresse pas encore confirmee : Supabase ne la signale
      // qu'avec le bon mot de passe, elle ne revele donc rien.
      throw new RepositoryError(messageAuth(error, 'connexion'), error, true)
    }

    const session = data.user ? await chargerSession(data.user.id) : null
    if (!session) throw new RepositoryError('Profil introuvable apres connexion.')
    return session
  },

  async signUp(input) {
    const db = requireSupabase()
    const { data, error } = await db.auth.signUp({
      email: input.email.trim(),
      password: input.motDePasse,
      options: {
        // Lues par le trigger creer_profil_pour_nouvel_utilisateur. Rien d'autre :
        // ces metadonnees finissent dans le JWT.
        data: { role: input.role, prenom: input.prenom.trim(), nom: input.nom.trim() },
        // Le lien de confirmation ramene a la racine, d'ou RequireAuth oriente
        // vers /bienvenue tant que le profil est incomplet.
        emailRedirectTo: `${window.location.origin}/`,
      },
    })
    if (error) throw new RepositoryError(messageAuth(error, 'inscription'), error, true)

    // Pas de session : la confirmation d'email est active, le compte attend le
    // clic sur le lien. Aucune ecriture n'est possible d'ici, le RLS la
    // filtrerait. C'est ce cas qui faisait echouer l'inscription en recette.
    // Supabase repond de la meme facon quand l'adresse existe deja, pour ne pas
    // reveler quels comptes existent : l'ecran ne doit donc rien affirmer de plus.
    if (!data.session || !data.user) return null

    const session = await chargerSession(data.user.id)
    if (!session) throw new RepositoryError('Profil introuvable apres inscription.')
    return session
  },

  async resendConfirmation(email) {
    const db = requireSupabase()
    const { error } = await db.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/` },
    })
    if (error) throw new RepositoryError(messageAuth(error, 'inscription'), error, true)
  },

  async signOut() {
    const db = requireSupabase()
    // Telephone partage : le compte qui part ne recoit plus les notifications ici.
    const jeton = jetonAppareilMemorise()
    if (jeton) await db.rpc('oublier_appareil', { jeton }).then(() => undefined, () => undefined)
    const { error } = await db.auth.signOut()
    if (error) throw erreur('Deconnexion', error)
  },

  async completeProfile(completion: ProfileCompletion) {
    const db = requireSupabase()
    const { data: utilisateur } = await db.auth.getUser()
    if (!utilisateur.user) throw new RepositoryError('Aucune session ouverte')

    const { data, error } = await db
      .from('profiles')
      .update({
        role: completion.role,
        prenom: completion.prenom.trim(),
        nom: completion.nom.trim(),
        niveau_scolaire: completion.niveau_scolaire,
        date_naissance: completion.date_naissance,
        email_parent: completion.email_parent?.trim() || null,
        resume_hebdo_parent: Boolean(completion.email_parent),
        // Colonnes de la migration 0041 : envoyees seulement quand l'eleve a
        // une voie a dire, pour que les autres inscriptions ne dependent pas
        // de la migration.
        ...(completion.parcours && completion.parcours.voie_lycee ? completion.parcours : {}),
      })
      .eq('id', utilisateur.user.id)
      .select('*')
      .single()

    if (error) throw erreur('Completion du profil', error)
    return versProfil(data as LigneProfil)
  },

  async corriger(exerciseId, reponse, mode) {
    const db = requireSupabase()
    const { data, error } = await db.functions.invoke<Correction>('corriger', {
      body: mode ? { exercise_id: exerciseId, reponse, mode } : { exercise_id: exerciseId, reponse },
    })
    if (error || !data) {
      throw new RepositoryError(
        "La correction n'a pas pu se faire. Vérifie ta connexion et valide à nouveau.",
        error ?? undefined,
      )
    }
    return data
  },

  async updateProfile(patch) {
    const db = requireSupabase()
    const { data: utilisateur } = await db.auth.getUser()
    if (!utilisateur.user) throw new RepositoryError('Aucune session ouverte')

    // Liste blanche plutot que liste noire : seules ces colonnes partent du
    // client. La base refuse de toute facon `role` et
    // `consentement_parental_at` (trigger profiles_colonnes_protegees), mais
    // mieux vaut ne pas les envoyer que compter sur le refus.
    const modifiable: Record<string, unknown> = {}
    const autorisees = [
      'prenom',
      'nom',
      'niveau_scolaire',
      'date_naissance',
      'email_parent',
      'partage_progression_prof',
      'resume_hebdo_parent',
      'rappels_revision',
      'chemins_choisis',
      'rythme_jours',
      'jours_travail',
      'theme',
      'tableau',
      // Libre a 15 ans et plus ; avant, la base refuse et l'ecran passe par le
      // parent (demanderModification). Le retrait est toujours libre (0038).
      'visible_profs',
      // Voie et maths du lycee (0041) : libres, ce ne sont pas des donnees sensibles.
      'voie_lycee',
      'serie_techno',
      'options_maths',
    ] as const

    for (const champ of autorisees) {
      if (champ in patch) modifiable[champ] = patch[champ]
    }

    const { data, error } = await db
      .from('profiles')
      .update(modifiable)
      .eq('id', utilisateur.user.id)
      .select('*')
      .single()

    if (error) throw erreur('Mise a jour du profil', error)
    return versProfil(data as LigneProfil)
  },

  async repondre(exercise, reponse, dureeS) {
    // Le serveur corrige, ecrit la tentative et la progression (sprint 6) :
    // le navigateur ne peut plus les ecrire (migration 0021).
    const r = await appelerCorrection<
      Correction & {
        progression: Omit<ReponseEnregistree, 'correction' | 'tentative' | 'ligne'> & { ligne: SkillProgress }
        tentative: ExerciseAttempt
      }
    >('corriger', { exercise_id: exercise.id, reponse, mode: 'exercice', duree_s: dureeS })
    const { progression, tentative, ...correction } = r
    return {
      correction,
      ligne: progression.ligne,
      vientDEtreAcquise: progression.vientDEtreAcquise,
      controle: progression.controle,
      attendEpreuve: progression.attendEpreuve,
      // Absent d'un serveur anterieur au sprint C1 : la reussite comptait.
      nonComptee: progression.nonComptee ?? false,
      // Absent d'un serveur anterieur au 10 novembre 2026 : une erreur rouvrait.
      rappelAvance: progression.rappelAvance ?? false,
      tentative,
    }
  },

  async getSujets() {
    const db = requireSupabase()
    const { data, error } = await db
      .from('content_sujets')
      .select('id, examen, serie, nature, school_level, titre, duree_min, calculatrice, parties, total_points, inspire_de')
      .order('id')
    if (error) {
      // Avant 0045, pas de sujet : la liste est vide, sans erreur.
      if (['42P01', 'PGRST205'].includes(error.code)) return []
      throw erreur('Lecture des sujets', error)
    }
    return (data ?? []) as SujetResume[]
  },

  async getSujet(id) {
    const db = requireSupabase()
    const { data, error } = await db.from('content_sujets').select('*').eq('id', id).maybeSingle()
    if (error) {
      if (['42P01', 'PGRST205'].includes(error.code)) return null
      throw erreur('Lecture du sujet', error)
    }
    return (data ?? null) as SujetPublic | null
  },

  async getExercicesDesSujets(ids) {
    if (ids.length === 0) return []
    const db = requireSupabase()
    // Pas de colonne resumee en base (aucune migration pour une liste) : on lit
    // `exercices`, deja sans reponse pour l'eleve (0045), et on ne garde que la coupe.
    const { data, error } = await db.from('content_sujets').select('id, exercices').in('id', ids)
    if (error) {
      if (['42P01', 'PGRST205'].includes(error.code)) return []
      throw erreur('Lecture des problemes des sujets', error)
    }
    const lus = (data ?? []) as { id: string; exercices: ExerciceResume[] }[]
    return lus.map((s) => ({ id: s.id, exercices: resumerExercices(s.exercices ?? []) }))
  },

  async getMesPassagesSujets() {
    const db = requireSupabase()
    const { data, error } = await db.from('sujet_attempts').select('*').order('created_at', { ascending: false })
    if (error) {
      if (['42P01', 'PGRST205'].includes(error.code)) return []
      throw erreur('Lecture des passages de sujets', error)
    }
    // Avant 0047, pas de colonne composition : un passage est alors un sujet servi tel quel.
    return ((data ?? []) as SujetAttempt[]).map((p) => ({ ...p, composition: p.composition ?? null }))
  },

  async rendreSujet(sujetId, mode, exercice, reponses, dureeS, composition) {
    return appelerCorrection<SujetRendu>('rendre-sujet', {
      sujet_id: sujetId,
      mode,
      ...(exercice ? { exercice } : {}),
      // Seulement pour un sujet assemble. Attention : `rendre-sujet` v2 ignore
      // ce champ et corrigerait sur la base ; v3 doit etre en ligne (apres
      // 0047) avant qu'une version `?v=` soit servie.
      ...(composition ? { composition } : {}),
      reponses,
      duree_s: dureeS,
    })
  },

  async autoEvaluerSujet(passageId, coches) {
    const r = await appelerCorrection<{ passage: SujetAttempt }>('rendre-sujet', {
      action: 'auto_evaluation',
      passage_id: passageId,
      coches,
    })
    return r.passage
  },

  async accepterPlanRevision(passageId, etapes, notionsParSemaine) {
    const db = requireSupabase()
    const { data: id, error } = await db.rpc('accepter_plan_revision', {
      passage: passageId,
      competences: etapes,
      par_semaine: notionsParSemaine,
    })
    if (error) {
      if (['42883', 'PGRST202'].includes(error.code ?? '')) {
        throw new RepositoryError('Le plan de révision n’est pas encore ouvert sur le serveur.', error, true)
      }
      throw erreur('Enregistrement du plan', error)
    }
    const { data, error: lecture } = await db.from('plans_revision').select('*').eq('id', id as string).single()
    if (lecture) throw erreur('Lecture du plan', lecture)
    return data as PlanRevision
  },

  async terminerPlanRevision() {
    const db = requireSupabase()
    const { error } = await db.rpc('terminer_plan_revision')
    if (error) throw erreur('Arrêt du plan', error)
  },

  async getPassagesSujetsEleve(eleveId) {
    const db = requireSupabase()
    const { data, error } = await db
      .from('sujet_attempts')
      .select('*')
      .eq('user_id', eleveId)
      .order('created_at', { ascending: false })
      .limit(20)
    if (error) throw erreur('Lecture des sujets passés', error)
    return (data ?? []) as SujetAttempt[]
  },

  async getPlanRevisionEleve(eleveId) {
    const db = requireSupabase()
    const { data, error } = await db.from('plans_revision').select('*').eq('eleve_id', eleveId).is('termine_le', null).maybeSingle()
    // Avant 0052 : pas de plan, rien a montrer.
    if (error && ['42P01', 'PGRST205'].includes(error.code ?? '')) return null
    if (error) throw erreur('Lecture du plan', error)
    return (data as PlanRevision | null) ?? null
  },

  async rendreSuper(sx, reponses, dureeS) {
    const r = await appelerCorrection<{
      corrections: Record<string, Correction>
      passage: SuperAttempt
      progression: { ligne: SkillProgress; vientDEtreAcquise: boolean } | null
    }>('rendre-super', { super_id: sx.id, reponses, duree_s: dureeS })
    return {
      corrections: r.corrections,
      passage: r.passage,
      ligne: r.progression?.ligne ?? null,
      vientDEtreAcquise: r.progression?.vientDEtreAcquise ?? false,
    }
  },

  async saveProgress(progress: SkillProgress) {
    const db = requireSupabase()
    const { data: utilisateur } = await db.auth.getUser()
    if (!utilisateur.user) throw new RepositoryError('Aucune session ouverte')

    // Seules ces trois colonnes restent ecrites par le navigateur : le reste
    // de la ligne appartient au serveur (trigger de la migration 0021).
    const { error } = await db
      .from('skill_progress')
      .update({
        review_box: progress.review_box,
        next_review_at: progress.next_review_at,
        updated_at: progress.updated_at,
      })
      .eq('user_id', utilisateur.user.id)
      .eq('skill_id', progress.skill_id)

    if (error) throw erreur('Enregistrement de la revision', error)
  },

  async saveDefi(progress: FlashcardProgress) {
    const db = requireSupabase()
    const { data: utilisateur } = await db.auth.getUser()
    if (!utilisateur.user) throw new RepositoryError('Aucune session ouverte')

    const { error } = await db
      .from('flashcard_progress')
      .upsert({ ...progress, user_id: utilisateur.user.id }, { onConflict: 'user_id,card_id' })

    if (error) throw erreur('Enregistrement de la carte defi', error)
  },

  async savePlacement(result: PlacementResult, progress: SkillProgress[]) {
    const db = requireSupabase()
    // Le serveur verifie chaque competence declaree acquise contre les
    // reponses qu'il a lui-meme corrigees pendant le test (migration 0021),
    // puis ecrit le resultat et les lignes de progression.
    const { error } = await db.rpc('enregistrer_positionnement', {
      p_maitrisees: progress.filter((ligne) => ligne.status === 'mastered').map((ligne) => ligne.skill_id),
      p_questions: result.questions_posees,
      p_lacunes: result.lacunes_racines,
      p_objectif: result.objectif_skill_id,
      p_estimation: result.estimation_semaines,
    })
    if (error) throw erreur('Enregistrement du positionnement', error)
  },

  async commencerPositionnement() {
    const db = requireSupabase()
    const { data, error } = await db.rpc('commencer_positionnement')
    if (error) {
      if (error.message.includes('indique ta classe')) {
        throw new RepositoryError('Indique d’abord ta classe dans ton profil.', error, true)
      }
      throw erreur('Début du test', error)
    }
    return data as { niveau: SchoolLevel; debut: string; vus: string[] }
  },

  async reprendrePositionnement() {
    const db = requireSupabase()
    const eleve = await utilisateurConnecte(db)
    const [dernierResultat, derniereSession] = await Promise.all([
      db.from('placement_results').select('created_at').eq('user_id', eleve).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      db.from('placement_sessions').select('niveau, debut').eq('user_id', eleve).order('debut', { ascending: false }).limit(1).maybeSingle(),
    ])
    if (dernierResultat.error) throw erreur('Lecture du test d’entrée', dernierResultat.error)
    if (derniereSession.error) throw erreur('Lecture du test d’entrée', derniereSession.error)
    const ouverte = derniereSession.data as { niveau: SchoolLevel; debut: string } | null
    if (!ouverte) return null
    const debut = Date.parse(ouverte.debut)
    // Meme regles que terminer_positionnement (0033) : un test termine depuis,
    // ou commence il y a presque 7 jours, ne se reprend pas.
    if (dernierResultat.data && Date.parse(dernierResultat.data.created_at as string) >= debut) return null
    if (Date.now() - debut > 7 * 24 * 3600 * 1000 - 3600 * 1000) return null

    const [reponses, avantTest, exercices] = await Promise.all([
      db.from('placement_reponses').select('exercise_id, skill_id, juste').eq('user_id', eleve).gte('created_at', ouverte.debut).order('created_at'),
      db.from('placement_reponses').select('exercise_id').eq('user_id', eleve).lt('created_at', ouverte.debut),
      db.from('exercise_attempts').select('exercise_id').eq('user_id', eleve).lt('created_at', ouverte.debut),
    ])
    for (const r of [reponses, avantTest, exercices]) if (r.error) throw erreur('Lecture du test d’entrée', r.error)
    // Les exercices vus avant le test, comme commencer_positionnement les a rendus.
    const vus = [...new Set([...(avantTest.data ?? []), ...(exercices.data ?? [])].map((l) => l.exercise_id as string))]
    return {
      niveau: ouverte.niveau,
      debut: ouverte.debut,
      vus,
      reponses: (reponses.data ?? []) as { exercise_id: string; skill_id: string; juste: boolean }[],
    }
  },

  async terminerPositionnement(result) {
    const db = requireSupabase()
    const { data, error } = await db.rpc('terminer_positionnement', {
      p_lacunes: result.lacunes_racines,
      p_objectif: result.objectif_skill_id,
      p_estimation: result.estimation_semaines,
    })
    if (error) {
      if (error.message.includes('plus de 7 jours')) {
        throw new RepositoryError('Ce test a été commencé il y a plus de 7 jours : recommence-le.', error, true)
      }
      if (error.message.includes('aucun test en cours') || error.message.includes('aucune reponse dans ce test')) {
        throw new RepositoryError(
          'Aucune réponse de ce test n’a été retrouvée (un autre test a peut-être été commencé sur un autre appareil) : recommence-le.',
          error,
          true,
        )
      }
      throw erreur('Enregistrement du test', error)
    }
    return (data ?? []) as string[]
  },

  async createBooking(slotId, skillId) {
    const db = requireSupabase()
    const { data: utilisateur } = await db.auth.getUser()
    if (!utilisateur.user) throw new RepositoryError('Aucune session ouverte')

    const { data, error } = await db
      .from('bookings')
      .insert({ slot_id: slotId, eleve_id: utilisateur.user.id, skill_id: skillId })
      .select('*')
      .single()

    // La capacite est refusee par un trigger, pas par une verification cote
    // client : deux eleves qui reservent la derniere place au meme instant
    // passeraient sinon tous les deux.
    if (error) throw erreur('Reservation', error)
    return data as Booking
  },

  async deleteBooking(bookingId) {
    const db = requireSupabase()
    const { error } = await db.from('bookings').delete().eq('id', bookingId)
    if (error) throw erreur('Annulation', error)
  },

  async createSlots(slots: NewSlot[]) {
    const db = requireSupabase()
    const { data, error } = await db
      .from('availability_slots')
      .upsert(
        slots.map((slot) => ({
          prof_id: slot.prof_id,
          start_at: slot.start_at,
          duree_min: slot.duree_min,
          capacite: slot.capacite,
          prix_eur: slot.prix_eur,
          domaines: slot.domaines,
          // Le trigger de 0018 reprend duree, places et prix de l'offre.
          ...(slot.offer_id ? { offer_id: slot.offer_id } : {}),
          ...(slot.reserve_suivi ? { reserve_suivi: true } : {}),
          // « anciens » n'existe qu'avec 0053 ; « mentores » passe par reserve_suivi (trigger de 0053).
          ...(slot.ouvert_a === 'anciens' ? { ouvert_a: 'anciens' } : {}),
        })),
        // Republier un horaire deja ouvert ne doit pas etre une erreur.
        { onConflict: 'prof_id,start_at', ignoreDuplicates: true },
      )
      .select('*')

    if (error) throw erreur('Ouverture des creneaux', error)
    return (data ?? []).map(
      (slot) => ({ ...slot, offer_id: slot.offer_id ?? null, reserve_suivi: slot.reserve_suivi ?? false, places_prises: 0 }) as AvailabilitySlot,
    )
  },

  async saveOffer(offre, id) {
    const db = requireSupabase()
    const { data: utilisateur } = await db.auth.getUser()
    if (!utilisateur.user) throw new RepositoryError('Aucune session ouverte')
    const requete = id
      ? db.from('course_offers').update(offre).eq('id', id).select('*').single()
      : db.from('course_offers').insert({ ...offre, prof_id: utilisateur.user.id }).select('*').single()
    const { data, error } = await requete
    if (error) throw erreur("Enregistrement de l'offre", error)
    return data as CourseOffer
  },

  async deleteOffer(id) {
    const db = requireSupabase()
    const { error } = await db.from('course_offers').delete().eq('id', id)
    if (error) throw erreur("Suppression de l'offre", error)
  },

  async saveProfilProf(profil) {
    const db = requireSupabase()
    const { data: utilisateur } = await db.auth.getUser()
    if (!utilisateur.user) throw new RepositoryError('Aucune session ouverte')
    const { error } = await db.from('teachers').update(profil).eq('id', utilisateur.user.id)
    if (error) throw erreur('Enregistrement du profil public', error)
  },

  async envoyerPhotoProf(photo) {
    const db = requireSupabase()
    const { data: utilisateur } = await db.auth.getUser()
    if (!utilisateur.user) throw new RepositoryError('Aucune session ouverte')
    const id = utilisateur.user.id
    const { data: avant } = await db.from('teachers').select('photo_chemin').eq('id', id).maybeSingle()
    // Un nom nouveau a chaque envoi : aucun cache ne ressert l'ancienne photo.
    const chemin = `${id}/${Date.now()}.jpg`
    const envoi = await db.storage.from(BUCKET_PHOTOS).upload(chemin, photo, { contentType: 'image/jpeg' })
    if (envoi.error) throw new RepositoryError(`Envoi de la photo : ${envoi.error.message}`)
    // En attente de validation par l'administrateur (0031) : la photo validee
    // reste affichee aux eleves d'ici la.
    const { error } = await db.from('teachers').update({ photo_attente: chemin }).eq('id', id)
    if (error) {
      await db.storage.from(BUCKET_PHOTOS).remove([chemin])
      throw erreur('Enregistrement de la photo', error)
    }
    await menagePhotos(id, [chemin, avant?.photo_chemin ?? null])
  },

  async retirerPhotoProf() {
    const db = requireSupabase()
    const { data: utilisateur } = await db.auth.getUser()
    if (!utilisateur.user) throw new RepositoryError('Aucune session ouverte')
    const id = utilisateur.user.id
    const { error } = await db.from('teachers').update({ photo_chemin: null, photo_attente: null }).eq('id', id)
    if (error) throw erreur('Retrait de la photo', error)
    await menagePhotos(id, [])
  },

  async getInscrits(slotId) {
    const db = requireSupabase()
    const { data, error } = await db.rpc('inscrits_du_creneau', { creneau: slotId })
    if (error) throw erreur('Lecture des inscrits', error)
    return (data ?? []) as Inscrit[]
  },

  async getLienVisio(slotId) {
    const db = requireSupabase()
    const { data, error } = await db.from('seances_visio').select('lien').eq('slot_id', slotId).maybeSingle()
    if (error) {
      if (['42P01', 'PGRST205'].includes(error.code)) return null
      throw erreur('Lecture du lien de visio', error)
    }
    return (data?.lien as string | undefined) ?? null
  },

  async getSeance(slotId) {
    const db = requireSupabase()
    const { data, error } = await db.from('seances_direct').select('*').eq('slot_id', slotId).maybeSingle()
    if (error) throw erreur('Lecture de la séance', error)
    return (data as SeanceDirect | null) ?? null
  },

  async pousserEnSeance(slotId, type, elementId) {
    const db = requireSupabase()
    const { data, error } = await db.rpc('pousser_en_seance', {
      creneau: slotId,
      type_element: type,
      element: elementId,
    })
    if (error) {
      if (error.message.includes('Seance fermee')) {
        throw new RepositoryError('La séance est fermée : elle s’ouvre 30 min avant le cours et se ferme 1 h après.', error, true)
      }
      throw erreur('Envoi aux élèves', error)
    }
    return data as number
  },

  async getReponsesSeance(slotId) {
    const db = requireSupabase()
    const { data, error } = await db
      .from('seance_reponses')
      .select('*')
      .eq('slot_id', slotId)
      .order('cree_le', { ascending: true })
    if (error) throw erreur('Lecture des réponses', error)
    return (data ?? []) as ReponseSeance[]
  },

  async repondreEnSeance(slotId, exerciseId, reponse) {
    return appelerCorrection<Correction & { tour: number }>('corriger', {
      exercise_id: exerciseId,
      reponse,
      mode: 'seance',
      creneau: slotId,
    })
  },

  ecouterSeance(slotId, surChangement) {
    const db = requireSupabase()
    // Realtime applique les politiques RLS : chacun ne recoit que ce qu'il
    // peut lire. Le filtre limite l'ecoute a ce creneau.
    const filtre = `slot_id=eq.${slotId}`
    const canal = db
      .channel(`seance-${slotId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'seances_direct', filter: filtre }, () => surChangement())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'seance_reponses', filter: filtre }, () =>
        surChangement(),
      )
      .subscribe()
    return () => {
      void db.removeChannel(canal)
    }
  },

  async getProgressionEleve(eleveId) {
    const db = requireSupabase()
    // La RLS (peut_lire_eleve) ne rend des lignes que si l'eleve partage.
    const { data, error } = await db.from('skill_progress').select('*').eq('user_id', eleveId)
    if (error) throw erreur("Lecture de la progression de l'eleve", error)
    if (!data || data.length === 0) return null
    return versProgression(data as LigneProgression[])
  },

  async aUnMotDePasse() {
    const db = requireSupabase()
    const { data } = await db.auth.getUser()
    const fournisseurs = (data.user?.app_metadata?.providers ?? []) as string[]
    return fournisseurs.includes('email')
  },

  async changerMotDePasse(ancien, nouveau) {
    const db = requireSupabase()
    const { data: utilisateur } = await db.auth.getUser()
    const email = utilisateur.user?.email
    if (!email) throw new RepositoryError('Aucune session ouverte')

    // Verifie l'ancien mot de passe en se reconnectant avec : Supabase ne le
    // demande pas pour updateUser, et un telephone laisse deverrouille ne doit
    // pas suffire a prendre le compte.
    const verification = await db.auth.signInWithPassword({ email, password: ancien })
    if (verification.error) {
      throw new RepositoryError(messageAuth(verification.error, 'modification'), verification.error, true)
    }
    const { error } = await db.auth.updateUser({ password: nouveau })
    if (error) throw new RepositoryError(messageAuth(error, 'modification'), error, true)
  },

  async creerMotDePasse(nouveau) {
    const db = requireSupabase()
    // Seulement pour un compte qui n'a pas encore de mot de passe : sinon,
    // changerMotDePasse, qui verifie l'ancien.
    if (await this.aUnMotDePasse()) throw new RepositoryError('Ce compte a déjà un mot de passe.', undefined, true)
    const { error } = await db.auth.updateUser({ password: nouveau })
    if (error) throw new RepositoryError(messageAuth(error, 'modification'), error, true)
  },

  async changerEmail(nouvelEmail) {
    const db = requireSupabase()
    const { error } = await db.auth.updateUser(
      { email: nouvelEmail.trim() },
      { emailRedirectTo: `${window.location.origin}/profil` },
    )
    if (error) {
      // Le trigger de 0011 refuse le changement pour un mineur : Supabase Auth
      // le rend comme une erreur de base, sans code utile.
      if (/database error/i.test(error.message)) {
        throw new RepositoryError(
          "Ton email se modifie avec l'accord de ton parent.",
          error,
          true,
        )
      }
      throw new RepositoryError(messageAuth(error, 'modification'), error, true)
    }
  },

  demanderConsentement() {
    return appelerAccord<{ envoye_a: string }>({ action: 'demander_consentement' })
  },

  demanderModification(champ, valeur) {
    return appelerAccord<{ envoye_a: string }>({ action: 'demander_modification', champ, valeur })
  },

  async getModificationsEnAttente() {
    const db = requireSupabase()
    const { data, error } = await db
      .from('modifications_profil')
      .select('id, champ, nouvelle_valeur, email_parent, cree_le, expire_le')
      .is('confirme_le', null)
      .is('annule_le', null)
      .gt('expire_le', new Date().toISOString())
      .order('cree_le', { ascending: false })
    if (error) throw erreur('Lecture des demandes en attente', error)
    return (data ?? []) as ModificationEnAttente[]
  },

  lireAccord(jeton) {
    return appelerAccord<AccordPublic>({ action: 'lire', jeton })
  },

  async repondreAccord(jeton, reponse) {
    const { etat } = await appelerAccord<{ etat: AccordPublic['etat'] }>({ action: reponse, jeton })
    return etat
  },

  async getRappel() {
    const db = requireSupabase()
    // Colonnes nommees : les empreintes de jeton ne sont pas lisibles (0017).
    const { data, error } = await db
      .from('rappels')
      .select('destinataire, pour_parent, heure, etat, motif_arret, pause_jusqu_au')
      .maybeSingle()
    if (error) {
      // Migration 0017 pas encore appliquee : pas de rappel, rien a afficher.
      if (error.code === '42P01' || error.code === 'PGRST205') return null
      throw erreur('Lecture du rappel', error)
    }
    if (!data) return null
    return { ...(data as Rappel), heure: String(data.heure).slice(0, 5) }
  },

  async activerRappel(heure) {
    await appelerRappel({ action: 'activer', heure })
    const rappel = await this.getRappel()
    if (!rappel) throw new RepositoryError('Le rappel n’a pas été enregistré.')
    return rappel
  },

  async reglerRappel(reglage) {
    await appelerRappel({ action: 'regler', ...reglage })
    const rappel = await this.getRappel()
    if (!rappel) throw new RepositoryError('Aucun rappel à régler.', undefined, true)
    return rappel
  },

  async desactiverRappel() {
    await appelerRappel({ action: 'desactiver' })
    return this.getRappel()
  },

  async getMesSuivis() {
    const db = requireSupabase()
    const { data, error } = await db.from('suivis').select('*').order('demande_le', { ascending: false })
    if (error) {
      if (['42P01', 'PGRST205'].includes(error.code)) return []
      throw erreur('Lecture des suivis', error)
    }
    // Avant 0038, toutes les demandes venaient de l'eleve.
    return ((data ?? []) as Suivi[]).map((s) => ({ ...s, demande_par: s.demande_par ?? 'eleve' }))
  },

  async getSuivisProf() {
    const db = requireSupabase()
    // mes_suivis_prof (0020) nomme les eleves ; qui a demande se lit dans
    // suivis (0038), que la politique de 0020 ouvre deja au professeur.
    const [suivis, sens] = await Promise.all([
      db.rpc('mes_suivis_prof'),
      db.from('suivis').select('id, demande_par'),
    ])
    if (suivis.error) {
      if (suivis.error.code === 'PGRST202' || suivis.error.code === '42883') return []
      throw erreur('Lecture des élèves suivis', suivis.error)
    }
    // Avant 0038, la colonne manque : toutes les demandes venaient de l'eleve.
    const demandePar = new Map(
      ((sens.error ? [] : sens.data) as { id: string; demande_par: Suivi['demande_par'] }[]).map((l) => [
        l.id,
        l.demande_par,
      ]),
    )
    return ((suivis.data ?? []) as Omit<SuiviProf, 'demande_par'>[]).map((s) => ({
      ...s,
      demande_par: demandePar.get(s.suivi_id) ?? 'eleve',
    }))
  },

  async demanderSuivi(profId) {
    const db = requireSupabase()
    const { error } = await db.rpc('demander_suivi', { prof: profId })
    if (error) throw erreurMiseEnRelation('Demande de suivi', error)
  },

  async proposerSuivi(eleveId) {
    const db = requireSupabase()
    const { error } = await db.rpc('proposer_suivi', { eleve: eleveId })
    if (error) throw erreurMiseEnRelation('Proposition de suivi', error)
  },

  async getElevesVisibles(classe) {
    const db = requireSupabase()
    const { data, error } = await db.rpc('eleves_visibles', { classe })
    if (error) throw erreurMiseEnRelation('Lecture de l’annuaire des élèves', error)
    return (data ?? []) as EleveVisible[]
  },

  async repondreSuivi(suiviId, accepte) {
    const db = requireSupabase()
    const { error } = await db.rpc('repondre_suivi', { suivi: suiviId, accepte })
    if (error) throw erreurMiseEnRelation('Réponse à la demande', error)
  },

  async terminerSuivi(suiviId) {
    const db = requireSupabase()
    const { data, error } = await db.rpc('terminer_suivi', { suivi: suiviId })
    if (error) throw erreur('Fin du suivi', error)
    if (!data) throw new RepositoryError('Ce suivi est déjà terminé.', undefined, true)
  },

  // --- Controles prevus (migration 0036) ---------------------------------
  // L'eleve ecrit les siens ; son parent et le professeur qui le suit lisent.

  async prevoirControle(controle, id) {
    const db = requireSupabase()
    const eleve = await utilisateurConnecte(db)
    const requete = id
      ? db.from('controles_prevus').update(controle).eq('id', id)
      : db.from('controles_prevus').insert({ ...controle, eleve_id: eleve })
    const { data, error } = await requete.select('*').single()
    if (error) {
      // Deux refus possibles sous le meme code : le compte bloque par le refus
      // du consentement (0026), ou une date passee (RLS).
      if (error.code === '42501') {
        throw new RepositoryError(
          /Compte bloque/.test(error.message)
            ? 'Ton compte est bloqué : ton parent a refusé le consentement.'
            : 'La date du contrôle est déjà passée.',
          error,
          true,
        )
      }
      throw erreur('Enregistrement du contrôle', error)
    }
    return data as ControlePrevu
  },

  async enregistrerTestControle(id, resultat) {
    const db = requireSupabase()
    const { data, error } = await db
      .from('controles_prevus')
      .update({ test_fait_le: new Date().toISOString(), test_resultat: resultat })
      .eq('id', id)
      .select('*')
      .single()
    if (error) {
      // Colonne absente : la migration 0039 n'est pas encore collee.
      if (['42703', 'PGRST204'].includes(error.code ?? '')) {
        throw new RepositoryError('Le résultat du test ne peut pas encore être gardé (mise à jour de la base en attente).', error, true)
      }
      throw erreur('Enregistrement du test du contrôle', error)
    }
    return data as ControlePrevu
  },

  async noterControle(id, ressenti, note, noteSur) {
    const db = requireSupabase()
    const { error } = await db.rpc('noter_controle', {
      controle: id,
      ressenti_choisi: ressenti,
      note_obtenue: note,
      note_sur_choisie: noteSur,
    })
    if (error) throw erreur('Enregistrement du ressenti', error)
  },

  async retirerControle(id) {
    const db = requireSupabase()
    const { error } = await db.from('controles_prevus').delete().eq('id', id)
    if (error) throw erreur('Retrait du contrôle', error)
  },

  async getControlesEleve(eleveId) {
    const db = requireSupabase()
    const { data, error } = await db
      .from('controles_prevus')
      .select('*')
      .eq('eleve_id', eleveId)
      .gte('date_controle', jourLocal())
      .order('date_controle')
    if (error) {
      if (['42P01', 'PGRST205'].includes(error.code ?? '')) return []
      throw erreur('Lecture des contrôles prévus', error)
    }
    return (data ?? []) as ControlePrevu[]
  },

  // --- Devoirs, objectif de periode, note privee (migration 0027) ----------
  // La RLS fait le tri : le prof d'un suivi actif ecrit, l'eleve et son parent
  // lisent, la note reste au seul prof.

  async getMentorats() {
    const db = requireSupabase()
    const [m, o, s, b] = await Promise.all([
      db.from('mentorats').select('*').order('propose_le', { ascending: false }),
      db.from('mentorat_objectifs').select('*').order('rang'),
      db.from('mentorat_semaines').select('*').order('semaine'),
      db.from('mentorat_bilans').select('*').order('semaine'),
    ])
    // Avant 0050 : aucun mentorat, sans erreur.
    if (m.error && ['42P01', 'PGRST205'].includes(m.error.code ?? '')) return []
    for (const r of [m, o, s, b]) if (r.error) throw erreur('Lecture des mentorats', r.error)
    type Ligne = { mentorat_id: string }
    const de = <T extends Ligne>(lignes: T[] | null, id: string) =>
      (lignes ?? []).filter((x) => x.mentorat_id === id)
    return ((m.data ?? []) as Omit<Mentorat, 'objectifs' | 'semaines' | 'bilans'>[]).map((x) => ({
      ...x,
      objectifs: de(o.data as (Ligne & Mentorat['objectifs'][number])[] | null, x.id),
      semaines: de(s.data as (Ligne & Mentorat['semaines'][number])[] | null, x.id),
      bilans: de(b.data as (Ligne & Mentorat['bilans'][number])[] | null, x.id),
    })) as Mentorat[]
  },

  async proposerMentorat(suiviId, objectifs) {
    const db = requireSupabase()
    const { data, error } = await db.rpc('proposer_mentorat', { suivi: suiviId, objectifs })
    if (error) throw erreurMentorat(error)
    return data as string
  },

  async repondreMentorat(mentoratId, accepte) {
    const db = requireSupabase()
    const { error } = await db.rpc('repondre_mentorat', { mentorat: mentoratId, accepte })
    if (error) throw erreurMentorat(error)
  },

  async terminerMentorat(mentoratId) {
    const db = requireSupabase()
    const { error } = await db.rpc('terminer_mentorat', { mentorat: mentoratId })
    if (error) throw erreurMentorat(error)
  },

  async ecrirePointMentorat(mentoratId, texte) {
    const db = requireSupabase()
    const { data, error } = await db.rpc('ecrire_point_mentorat', { mentorat: mentoratId, texte })
    if (error) throw erreurMentorat(error)
    return data as number
  },

  async repondrePointMentorat(mentoratId, semaine, texte) {
    const db = requireSupabase()
    const { error } = await db.rpc('repondre_point_mentorat', { mentorat: mentoratId, numero: semaine, texte })
    if (error) throw erreurMentorat(error)
  },

  async ecrireBilanMentorat(mentoratId, semaine, texte) {
    const db = requireSupabase()
    const { error } = await db.rpc('ecrire_bilan_mentorat', { mentorat: mentoratId, numero: semaine, texte })
    if (error) throw erreurMentorat(error)
  },

  // --- Espace Mentorat v2 (0056) ---
  async fixerObjectifMentorat(mentoratId, rang, o) {
    const db = requireSupabase()
    const { error } = await db.rpc('fixer_objectif_mentorat', {
      mentorat: mentoratId,
      numero: rang,
      visee: o.visee,
      a_travailler: o.notions,
      titre_eleve: o.titre,
      pourquoi: o.pourquoi,
    })
    if (error) throw erreurMentorat(error)
  },

  async retirerObjectifMentorat(mentoratId, rang) {
    const db = requireSupabase()
    const { error } = await db.rpc('retirer_objectif_mentorat', { mentorat: mentoratId, numero: rang })
    if (error) throw erreurMentorat(error)
  },

  async ecrireSemaineMentorat(mentoratId, c) {
    const db = requireSupabase()
    const { data, error } = await db.rpc('ecrire_semaine_mentorat', {
      mentorat: mentoratId,
      son_avancee: c.avancee ?? null,
      son_ressenti: c.ressenti ?? null,
      son_point: c.point ?? null,
      son_avis: c.avis ?? null,
      son_avis_texte: c.avisTexte ?? null,
    })
    if (error) throw erreurMentorat(error)
    return data as number
  },

  async ecrireBilanStructure(mentoratId, semaine, b) {
    const db = requireSupabase()
    const { error } = await db.rpc('ecrire_bilan_mentorat', {
      mentorat: mentoratId,
      numero: semaine,
      texte: b.texte,
      ses_verdicts: b.verdicts,
      ses_raisons: b.raisons,
      sa_suite: b.suite,
      ses_avancements: b.avancements,
    })
    if (error) throw erreurMentorat(error)
  },

  async getDevoirsSujetsEleve(eleveId) {
    const db = requireSupabase()
    const { data, error } = await db
      .from('devoirs')
      .select('id, prof_id, eleve_id, sujet_id, exercice, echeance, cree_le')
      .eq('eleve_id', eleveId)
      .not('sujet_id', 'is', null)
      .order('echeance')
    // Avant 0049, la colonne n'existe pas : aucun devoir d'entrainement.
    if (error && ['42703', 'PGRST204'].includes(error.code ?? '')) return []
    if (error) throw erreur('Lecture des devoirs d’entraînement', error)
    return (data ?? []) as DevoirSujet[]
  },

  async donnerDevoirSujet(eleveId, sujetId, echeance) {
    const db = requireSupabase()
    const prof = await utilisateurConnecte(db)
    // Redonner le meme sujet change l'echeance (index devoirs_sujet_unique, 0049).
    const existant = await db
      .from('devoirs')
      .select('id')
      .eq('prof_id', prof)
      .eq('eleve_id', eleveId)
      .eq('sujet_id', sujetId)
      .is('exercice', null)
      .maybeSingle()
    if (existant.error && ['42703', 'PGRST204'].includes(existant.error.code ?? '')) {
      throw new RepositoryError('Les devoirs d’entraînement ne sont pas encore ouverts sur le serveur.')
    }
    const requete = existant.data
      ? db.from('devoirs').update({ echeance }).eq('id', (existant.data as { id: string }).id)
      : db.from('devoirs').insert({ prof_id: prof, eleve_id: eleveId, sujet_id: sujetId, echeance })
    const { data, error } = await requete.select('id, prof_id, eleve_id, sujet_id, exercice, echeance, cree_le').single()
    if (error) throw erreurSuivi('Le devoir', error)
    notifierTelephone('devoir', (data as DevoirSujet).id)
    return data as DevoirSujet
  },

  async getComptesRendus() {
    const db = requireSupabase()
    // La RLS (0049) ne rend que ce que l'utilisateur peut lire.
    const { data, error } = await db.from('comptes_rendus').select('*').order('cree_le', { ascending: false })
    // Avant 0049, la table n'existe pas : aucun compte rendu, sans erreur.
    if (error && ['42P01', 'PGRST205'].includes(error.code ?? '')) return []
    if (error) throw erreur('Lecture des comptes rendus', error)
    return (data ?? []) as CompteRendu[]
  },

  async enregistrerCompteRendu(slotId, champs) {
    const db = requireSupabase()
    const prof = await utilisateurConnecte(db)
    const { data, error } = await db
      .from('comptes_rendus')
      .upsert({ slot_id: slotId, prof_id: prof, ...champs }, { onConflict: 'slot_id' })
      .select('*')
      .single()
    if (error && ['42P01', 'PGRST205'].includes(error.code ?? '')) {
      throw new RepositoryError('Le compte rendu de cours n’est pas encore ouvert sur le serveur.')
    }
    if (error) throw erreur('Le compte rendu', error)
    return data as CompteRendu
  },

  async getDevoirsEleve(eleveId) {
    const db = requireSupabase()
    const { data, error } = await db.from('devoirs').select('*').eq('eleve_id', eleveId).not('skill_id', 'is', null).order('echeance')
    if (error) throw erreur('Lecture des devoirs', error)
    return (data ?? []) as Devoir[]
  },

  async donnerDevoir(eleveId, skillId, echeance) {
    const db = requireSupabase()
    const prof = await utilisateurConnecte(db)
    const { data, error } = await db
      .from('devoirs')
      .upsert({ prof_id: prof, eleve_id: eleveId, skill_id: skillId, echeance }, { onConflict: 'prof_id,eleve_id,skill_id' })
      .select('*')
      .single()
    if (error) throw erreurSuivi('Le devoir', error)
    notifierTelephone('devoir', (data as Devoir).id)
    return data as Devoir
  },

  async retirerDevoir(devoirId) {
    const db = requireSupabase()
    const { error } = await db.from('devoirs').delete().eq('id', devoirId)
    if (error) throw erreur('Retrait du devoir', error)
  },

  async getObjectifsEleve(eleveId) {
    const db = requireSupabase()
    const { data, error } = await db.from('objectifs_periode').select('*').eq('eleve_id', eleveId)
    if (error) throw erreur('Lecture des objectifs', error)
    return (data ?? []) as ObjectifPeriode[]
  },

  async fixerObjectif(eleveId, texte, echeance) {
    const db = requireSupabase()
    const prof = await utilisateurConnecte(db)
    const { data, error } = await db
      .from('objectifs_periode')
      .upsert(
        { prof_id: prof, eleve_id: eleveId, texte: texte.trim(), echeance, modifie_le: new Date().toISOString() },
        { onConflict: 'prof_id,eleve_id' },
      )
      .select('*')
      .single()
    if (error) throw erreurSuivi("L'objectif", error)
    return data as ObjectifPeriode
  },

  async retirerObjectif(objectifId) {
    const db = requireSupabase()
    const { error } = await db.from('objectifs_periode').delete().eq('id', objectifId)
    if (error) throw erreur("Retrait de l'objectif", error)
  },

  async getNoteProf(eleveId) {
    const db = requireSupabase()
    const { data, error } = await db
      .from('notes_prof')
      .select('eleve_id, texte, modifie_le')
      .eq('eleve_id', eleveId)
      .maybeSingle()
    if (error) throw erreur('Lecture de la note', error)
    return (data ?? null) as NoteProf | null
  },

  async enregistrerNoteProf(eleveId, texte) {
    const db = requireSupabase()
    const prof = await utilisateurConnecte(db)
    const { data, error } = await db
      .from('notes_prof')
      .upsert({ prof_id: prof, eleve_id: eleveId, texte, modifie_le: new Date().toISOString() }, { onConflict: 'prof_id,eleve_id' })
      .select('eleve_id, texte, modifie_le')
      .single()
    if (error) throw erreurSuivi('La note', error)
    return data as NoteProf
  },

  async getMessages(suiviId) {
    const db = requireSupabase()
    const { data, error } = await db
      .from('messages_suivi')
      .select('*')
      .eq('suivi_id', suiviId)
      .order('cree_le', { ascending: true })
    if (error) throw erreur('Lecture des messages', error)
    return (data ?? []) as MessageSuivi[]
  },

  async marquerFilLu(suiviId) {
    const db = requireSupabase()
    const { error } = await db.rpc('marquer_fil_lu', { suivi: suiviId })
    if (error) throw erreur('Lecture du fil', error)
  },

  async getNonLus() {
    const db = requireSupabase()
    const { data, error } = await db.rpc('mes_non_lus')
    // Avant 0053 : aucune pastille.
    if (error && ['42883', 'PGRST202'].includes(error.code ?? '')) return []
    if (error) throw erreur('Lecture des messages non lus', error)
    return ((data ?? []) as { suivi_id: string; non_lus: number }[]).map((x) => ({ ...x, non_lus: Number(x.non_lus) }))
  },

  async getAnciensEleves() {
    const db = requireSupabase()
    const { data, error } = await db.rpc('mes_anciens_eleves')
    if (error && ['42883', 'PGRST202'].includes(error.code ?? '')) return []
    if (error) throw erreur('Lecture des anciens élèves', error)
    return ((data ?? []) as AncienEleve[]).map((x) => ({ ...x, nb_cours: Number(x.nb_cours) }))
  },

  async getAnciensProfs() {
    const db = requireSupabase()
    const { data, error } = await db.rpc('mes_anciens_profs')
    if (error && ['42883', 'PGRST202'].includes(error.code ?? '')) return []
    if (error) throw erreur('Lecture des anciens professeurs', error)
    return ((data ?? []) as AncienProf[]).map((x) => ({ ...x, nb_cours: Number(x.nb_cours) }))
  },

  async proposerMentoratAncien(eleveId, objectifs) {
    const db = requireSupabase()
    const { data, error } = await db.rpc('proposer_mentorat_ancien', { eleve: eleveId, objectifs })
    if (error) {
      if (['42883', 'PGRST202'].includes(error.code ?? '')) {
        throw new RepositoryError('Le mentorat d’un ancien élève n’est pas encore ouvert sur le serveur.', error, true)
      }
      if (/Mentorat : /.test(error.message)) throw new RepositoryError(error.message.replace(/^.*Mentorat : /, ''), error, true)
      throw erreur('Proposition de mentorat', error)
    }
    return data as string
  },

  async ecrireMotEleve(slotId, eleveId, mot) {
    const db = requireSupabase()
    const { error } = await db.rpc('ecrire_mot_eleve', { creneau: slotId, eleve: eleveId, mot })
    if (error) {
      if (['42883', 'PGRST202'].includes(error.code ?? '')) {
        throw new RepositoryError('Le mot pour chaque élève n’est pas encore ouvert sur le serveur.', error, true)
      }
      throw erreur('Mot pour l’élève', error)
    }
  },

  async getMotsEleves() {
    const db = requireSupabase()
    const { data, error } = await db.from('comptes_rendus_eleves').select('slot_id, eleve_id, mot')
    if (error) return []
    return (data ?? []) as { slot_id: string; eleve_id: string; mot: string }[]
  },

  async getAvisCours() {
    const db = requireSupabase()
    const { data, error } = await db.from('avis_cours').select('*').order('cree_le', { ascending: false })
    if (error && ['42P01', 'PGRST205'].includes(error.code ?? '')) return []
    if (error) throw erreur('Lecture des avis', error)
    return (data ?? []) as AvisCours[]
  },

  async noterCours(creneauId, note, commentaire) {
    const db = requireSupabase()
    const { error } = await db.rpc('noter_cours', { creneau: creneauId, note, commentaire })
    if (error) {
      if (['42883', 'PGRST202'].includes(error.code ?? '')) {
        throw new RepositoryError('La note des cours n’est pas encore ouverte sur le serveur.', error, true)
      }
      if (error.code === '23505') throw new RepositoryError('Tu as déjà noté ce cours.', error, true)
      if (/Avis :/.test(error.message)) throw new RepositoryError(error.message.replace(/^.*Avis : /, ''), error, true)
      throw erreur('Note du cours', error)
    }
  },

  async getCoursANoter() {
    const db = requireSupabase()
    const { data, error } = await db.rpc('mes_cours_a_noter')
    if (error) return []
    return (data ?? []) as { creneau_id: string; prof_id: string; nom_court: string; start_at: string }[]
  },

  async getNoteMoyenneProf(profId) {
    const db = requireSupabase()
    const { data, error } = await db.rpc('note_moyenne_prof', { prof: profId })
    if (error) return null
    const ligne = (data as { moyenne: number; nombre: number }[] | null)?.[0]
    return ligne ? { moyenne: Number(ligne.moyenne), nombre: Number(ligne.nombre) } : null
  },

  async envoyerMessage(suiviId, texte) {
    const db = requireSupabase()
    const { data: utilisateur } = await db.auth.getUser()
    if (!utilisateur.user) throw new RepositoryError('Aucune session ouverte')
    const { data, error } = await db
      .from('messages_suivi')
      .insert({ suivi_id: suiviId, auteur_id: utilisateur.user.id, texte: texte.trim() })
      .select('*')
      .single()
    if (error) throw erreur('Envoi du message', error)
    notifierTelephone('message', (data as MessageSuivi).id)
    return data as MessageSuivi
  },

  async enregistrerAppareil(jeton) {
    const db = requireSupabase()
    const { error } = await db.rpc('enregistrer_appareil', { jeton, plateforme: 'android' })
    if (error) throw erreur('Inscription du téléphone', error)
  },

  async signalerMessage(messageId) {
    const db = requireSupabase()
    const { error } = await db.rpc('signaler_message', { message: messageId })
    if (error) throw erreur('Signalement', error)
  },

  async rattacherEnfants() {
    const db = requireSupabase()
    const { data, error } = await db.rpc('rattacher_mes_enfants')
    if (error) {
      if (error.code === 'PGRST202' || error.code === '42883') return 0
      throw erreur('Rattachement des enfants', error)
    }
    return (data as number) ?? 0
  },

  async getEnfants() {
    const db = requireSupabase()
    const { data, error } = await db.rpc('mes_enfants')
    if (error) {
      if (error.code === 'PGRST202' || error.code === '42883') return []
      throw erreur('Lecture des enfants', error)
    }
    return (data ?? []) as Enfant[]
  },

  async reglerRapport(lienId, actif) {
    const db = requireSupabase()
    const { data, error } = await db.rpc('regler_rapport_hebdo', { lien: lienId, actif })
    if (error) throw erreur('Réglage du résumé hebdomadaire', error)
    if (!data) throw new RepositoryError('Ce lien ne vous est pas rattaché.', undefined, true)
  },

  async getTentativesEleve(eleveId) {
    const db = requireSupabase()
    const { data, error } = await db
      .from('exercise_attempts')
      .select('*')
      .eq('user_id', eleveId)
      .order('created_at', { ascending: false })
      .limit(500)
    if (error) throw erreur('Lecture des réponses', error)
    return (data ?? []) as ExerciseAttempt[]
  },

  async getCorrigesParent(skillId) {
    const db = requireSupabase()
    const { data, error } = await db.rpc('corriges_pour_parent', { competence: skillId })
    if (error) throw erreur('Lecture des corrigés', error)
    return (data ?? []) as CorrigeParent[]
  },

  async exporterDonnees(eleveId) {
    const db = requireSupabase()
    // La RLS ne rend que ce que le demandeur a le droit de lire : lui-meme, ou
    // son enfant rattache.
    const tables = [
      'profiles',
      'skill_progress',
      'exercise_attempts',
      'placement_results',
      'flashcard_progress',
      'super_attempts',
      'placement_reponses',
      // Donnes par un professeur, mais ils concernent l'eleve (migration 0027) ;
      // la note privee du professeur n'est pas lisible, donc pas exportee ici.
      'devoirs',
      'objectifs_periode',
      'controles_prevus',
    ] as const
    const colonne = (t: (typeof tables)[number]) =>
      t === 'profiles' ? 'id' : t === 'devoirs' || t === 'objectifs_periode' || t === 'controles_prevus' ? 'eleve_id' : 'user_id'
    const resultats = await Promise.all(tables.map((t) => db.from(t).select('*').eq(colonne(t), eleveId)))
    const export_: Record<string, unknown> = { exporte_le: new Date().toISOString() }
    tables.forEach((t, i) => {
      export_[t] = resultats[i].error ? { erreur: resultats[i].error.message } : resultats[i].data
    })
    return export_
  },

  async supprimerCompte(eleveId) {
    await appelerParent('supprimer-compte', eleveId
      ? { action: 'enfant', eleve_id: eleveId, confirmation: 'SUPPRIMER' }
      : { action: 'moi', confirmation: 'SUPPRIMER' })
  },

  async lireLienRapport(jeton) {
    return appelerParent<{ actif: boolean; prenom: string }>('rapport-hebdo', { action: 'lire', jeton })
  },

  async desinscrireRapport(jeton) {
    return appelerParent<{ actif: boolean; prenom: string }>('rapport-hebdo', { action: 'desinscrire', jeton })
  },

  async lireLienRappel(jeton) {
    return appelerRappel<RappelPublic>({ action: 'lire', jeton })
  },

  async repondreLienRappel(jeton, reponse) {
    const { etat } = await appelerRappel<{ etat: RappelPublic['etat'] }>({ action: reponse, jeton })
    return etat
  },

  async getCatalog(): Promise<Catalog> {
    const db = requireSupabase()

    const [professeurs, creneaux, offres, rattachements] = await Promise.all([
      // Sans jointure sur profiles : un eleve n'a pas le droit de lire le profil
      // d'un professeur (peut_lire_eleve), et `profiles!inner` retirait alors
      // tous les professeurs de son catalogue (lien vers leur page inerte).
      db.from('teachers').select('*'),
      // La vue, pas la table : places_prises y est calcule depuis bookings.
      db.from('slots_disponibles').select('*').order('start_at', { ascending: true }),
      db.from('course_offers').select('*').eq('active', true).order('cree_le', { ascending: true }),
      // offer_id n'est pas dans la vue (0001 et 0004 doivent rester rejouables).
      db.from('availability_slots').select('id, offer_id, reserve_suivi'),
    ])

    if (professeurs.error) throw erreur('Lecture des professeurs', professeurs.error)
    if (creneaux.error) throw erreur('Lecture des creneaux', creneaux.error)
    // Migration 0018 pas encore appliquee : ni offre ni rattachement, le
    // catalogue reste celui d'avant.
    const absente = (e: PostgrestError | null) => e !== null && ['42P01', 'PGRST205', '42703'].includes(e.code)
    if (offres.error && !absente(offres.error)) throw erreur('Lecture des offres', offres.error)
    // Avant 0020, reserve_suivi n'existe pas : on relit sans elle.
    let lignes = rattachements.data as { id: string; offer_id?: string | null; reserve_suivi?: boolean }[] | null
    if (rattachements.error && absente(rattachements.error)) {
      const repli = await db.from('availability_slots').select('id, offer_id')
      lignes = repli.error ? [] : (repli.data as { id: string; offer_id: string | null }[])
    }
    const rattache = new Map((lignes ?? []).map((l) => [l.id, l]))

    const teachers: Teacher[] = (professeurs.data ?? []).map((ligne) => {
      return {
        id: ligne.id,
        // nom_court vaut « Marc B. » (0002) : le prenom en est le premier mot.
        prenom: String(ligne.nom_court ?? '').split(' ')[0] || ligne.nom_court,
        nom_court: ligne.nom_court,
        titre: ligne.titre,
        note: ligne.note ?? 0,
        nb_cours: ligne.nb_cours,
        domaines: ligne.domaines ?? [],
        experience: ligne.experience ?? '',
        methode: ligne.methode ?? '',
        niveaux: ligne.niveaux ?? [],
        // Absente tant que la migration 0042 n'est pas appliquee.
        ville: ligne.ville ?? '',
        // Avant 0018, aucune verification n'existe : tous visibles comme avant.
        verifie: ligne.verifie_le === undefined ? true : ligne.verifie_le !== null,
        photo_url: ligne.photo_chemin ? db.storage.from(BUCKET_PHOTOS).getPublicUrl(ligne.photo_chemin).data.publicUrl : null,
        photo_attente_url: ligne.photo_attente
          ? db.storage.from(BUCKET_PHOTOS).getPublicUrl(ligne.photo_attente).data.publicUrl
          : null,
      }
    })

    const slots = ((creneaux.data ?? []) as Omit<AvailabilitySlot, 'offer_id' | 'reserve_suivi'>[]).map((slot) => ({
      ...slot,
      offer_id: rattache.get(slot.id)?.offer_id ?? null,
      reserve_suivi: rattache.get(slot.id)?.reserve_suivi ?? false,
    }))
    return { teachers, slots, offers: offres.error ? [] : ((offres.data ?? []) as CourseOffer[]) }
  },

  async getRecette() {
    const db = requireSupabase()
    const { data: utilisateur } = await db.auth.getUser()
    if (!utilisateur.user) return { relecteur: false, reviews: [] }

    // Le RLS ne montre au compte que sa propre ligne : presente, il est relecteur.
    const { data: ligne, error } = await db
      .from('content_reviewers')
      .select('user_id')
      .eq('user_id', utilisateur.user.id)
      .maybeSingle()
    // La recette est un outil interne : son absence (migration 0008 pas encore
    // appliquee, par exemple) ne doit jamais empecher un eleve de travailler.
    if (error || !ligne) return { relecteur: false, reviews: [] }

    const { data, error: erreurLecture } = await db
      .from('content_reviews')
      .select(COLONNES_REVIEW)
      .eq('reviewer_id', utilisateur.user.id)
    if (erreurLecture) throw erreur('Lecture des verdicts de recette', erreurLecture)
    return { relecteur: true, reviews: (data ?? []) as ContentReview[] }
  },

  async saveReview(review) {
    const db = requireSupabase()
    const { data: utilisateur } = await db.auth.getUser()
    if (!utilisateur.user) throw new RepositoryError('Aucune session ouverte')

    // Derniere publication : le verdict porte sur cette version du contenu.
    const { data: publication } = await db
      .from('content_publications')
      .select('id')
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle()

    const { data, error } = await db
      .from('content_reviews')
      .upsert(
        {
          ...review,
          commentaire: review.commentaire.trim(),
          reviewer_id: utilisateur.user.id,
          publication_id: publication?.id ?? null,
          mis_a_jour_le: new Date().toISOString(),
          // Un verdict change doit etre reporte de nouveau par recette.py.
          traite_le: null,
        },
        { onConflict: 'reviewer_id,item_type,item_id' },
      )
      .select(COLONNES_REVIEW)
      .single()

    if (error) throw erreur('Enregistrement du verdict', error)
    return data as ContentReview
  },
}

const COLONNES_REVIEW = 'item_type, item_id, verdict, commentaire, mis_a_jour_le, traite_le'
