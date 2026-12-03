// Implementation factice du repository, adossee a `src/mocks/mockData.ts`.
//
// Elle reste utile apres le branchement de Supabase, pour deux raisons : faire
// une demonstration sans reseau ni compte, et servir de specification executable
// du contrat (voir mockRepository.test.ts). Elle implemente donc exactement la
// meme interface que le repository Supabase, mutations granulaires comprises.
//
// La session est persistee dans le localStorage pour qu'un rechargement de page
// ne fasse pas perdre la demonstration en cours. Rien de sensible n'y transite :
// aucun mot de passe n'est conserve.

import { semaineEnCours } from '@/lib/mentorat'
import { PARCOURS_VIDE } from '@/lib/parcoursLycee'
import { deduireAcquises } from '@/lib/placement'
import {
  buildCatalog,
  buildLeaProfile,
  buildLeaSnapshot,
  buildNewAccountSnapshot,
  parentDemoProfile,
  profMarcProfile,
} from '@/mocks/mockData'
import { applyAttempt, applySuper, emptyProgress } from '@/lib/dag'
import { epreuveDe, prochainPassage, resultatSuper, sansFauteDuPassage } from '@/lib/super'
import { jourLocal } from '@/lib/devoirs'
import { resumerExercices } from '@/lib/annales'
import { newId } from '@/lib/id'
import { getSkill, getSuperForSkill, skills } from '@/content'
import { assurerContenu, chargerContenuLocal, versContenuPublic } from '@/content/chargement'
import { checkAnswer, type Correction } from '@/lib/exercise'
import {
  assemblerSujet,
  bilanSujet,
  clesDesQuestions,
  ErreurAssemblage,
  etapesDuSujet,
  pointsAutoEvalues,
  versSujetPublic,
  type Composition,
  type SujetAttempt,
  type SujetComplet,
} from '@/lib/sujet'
import { MINIMUM_AGE_WITHOUT_CONSENT, ageFrom, estMineur } from '@/lib/age'
import { verifierValeur } from '../../supabase/functions/_shared/accord'
import { idQuestionSuper, type Exercise } from '@/types/content'
import {
  RepositoryError,
  type Catalog,
  type DataRepository,
  type NewSlot,
  type ProfileCompletion,
  type Session,
  type SignUpInput,
} from './repository'
import type {
  AvailabilitySlot,
  Booking,
  ContentReview,
  ModificationEnAttente,
  Profile,
  Rappel,
  CourseOffer,
  EleveVisible,
  MessageSuivi,
  Suivi,
  SuiviProf,
  ControlePrevu,
  Devoir,
  NoteProf,
  ObjectifPeriode,
  CompteRendu,
  DevoirSujet,
  BilanMentorat,
  Mentorat,
  ObjectifMentorat,
  SemaineMentorat,
  ReponseSeance,
  SeanceDirect,
  PlanRevision,
  AvisCours,
} from '@/types/domain'

const STORAGE_KEY = 'racine.session.v2'

/**
 * Latence simulee : les ecrans doivent gerer un etat de chargement reel.
 * Annulee sous test, ou elle ne ferait que ralentir la suite.
 */
const LATENCY_MS = import.meta.env.MODE === 'test' ? 0 : 180

function wait<T>(value: T, ms = LATENCY_MS): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

/**
 * Banque complete, reponses comprises : elle joue le role du serveur pour la
 * correction. Les ecrans, eux, ne recoivent que la version publique, comme en
 * production.
 */
const banqueComplete = new Map<string, Exercise>()

async function chargerDemonstration() {
  const local = await chargerContenuLocal()
  for (const exercise of local.exercises) banqueComplete.set(exercise.id, exercise)
  // Les questions des super exercices se corrigent comme des exercices, sous
  // l'identifiant « SX-...#q1 », comme le fait l'Edge Function.
  for (const sx of local.superExercises) {
    for (const q of sx.questions) {
      banqueComplete.set(idQuestionSuper(sx.id, q.key), {
        id: idQuestionSuper(sx.id, q.key),
        skill_id: q.skill_id,
        level: 'maitrise',
        type: q.type,
        statement: q.statement,
        image: null,
        ...(q.choices ? { choices: q.choices } : {}),
        answer: q.answer,
        solution_steps: q.solution_steps,
        hint: q.hint ?? null,
        estimated_duration_s: 0,
        review_status: sx.review_status,
        programme_ref: sx.programme_ref,
      })
    }
  }
  return versContenuPublic(local)
}

/**
 * Contenu de la demonstration : les JSON locaux, importes a la demande (chunk a
 * part). Comme en production, toute session rendue le trouve installe.
 */
function contenu(): Promise<void> {
  return assurerContenu(chargerDemonstration)
}

/**
 * Adresses reconnues par la connexion de demonstration. Le mot de passe n'est
 * pas verifie : c'est une maquette, pas un systeme d'authentification, et il ne
 * faut surtout pas laisser croire le contraire.
 */
const COMPTES_DEMO = ['lea.d@email.fr', 'marc.b@email.fr', 'claire.d@email.fr'] as const

/** Rappel simule du mode demonstration (aucun email ne part). */
let rappelMock: Rappel | null = null
/** Suivis et messages simules du mode demonstration. */
let suivisMock: Suivi[] = []
let messagesMock: MessageSuivi[] = []
/** Derniere lecture de chaque fil, par compte (« compte:fil »), et avis des cours (0053). */
const luesMock = new Map<string, string>()
let avisMock: AvisCours[] = []
let motsMock: { slot_id: string; eleve_id: string; mot: string }[] = []
/** Propositions envoyees par le professeur de demonstration (0038). */
let propositionsMock: SuiviProf[] = []

/**
 * Annuaire du professeur de demonstration : des eleves factices, sans nom ni
 * photo, comme eleves_visibles (0038).
 */
const ELEVES_VISIBLES_DEMO: Omit<EleveVisible, 'etat_suivi' | 'demande_par'>[] = [
  { eleve_id: 'demo-ines', prenom: 'Inès', niveau_scolaire: '4e', domaines: ['C', 'G', 'E'] },
  { eleve_id: 'demo-hugo', prenom: 'Hugo', niveau_scolaire: '4e', domaines: ['F', 'A'] },
  { eleve_id: 'demo-nora', prenom: 'Nora', niveau_scolaire: '3e', domaines: ['J', 'G', 'K'] },
  { eleve_id: 'demo-malo', prenom: 'Malo', niveau_scolaire: '6e', domaines: ['C', 'D'] },
  { eleve_id: 'demo-zelie', prenom: 'Zélie', niveau_scolaire: '5e', domaines: [] },
]

/** Professeur qui propose un suivi a Lea, visible des professeurs, en demonstration. */
const PROF_QUI_PROPOSE = 'prof-ines'

function profileFromSignUp(input: SignUpInput): Profile {
  const now = new Date().toISOString()
  return {
    id: `local-${newId()}`,
    role: input.role,
    prenom: input.prenom.trim(),
    nom: input.nom.trim(),
    email: input.email.trim(),
    // Comme en production : l'inscription ne porte que l'identite, le reste se
    // complete sur /bienvenue.
    niveau_scolaire: null,
    voie_lycee: null,
    serie_techno: null,
    options_maths: [],
    date_naissance: null,
    email_parent: null,
    consentement_parental_at: null,
    consentement_refuse_le: null,
    // Inscription par email : le role vient du formulaire, il est fixe.
    role_choisi_le: now,
    cree_le: now,
    partage_progression_prof: true,
    resume_hebdo_parent: false,
    rappels_revision: false,
    abonnement: null,
    chemins_choisis: [],
    rythme_jours: 3,
    jours_travail: [],
    theme: null,
    tableau: null,
    visible_profs: false,
  }
}

let devoirsMock: Devoir[] = []
/** Comptes rendus de cours (0049), par creneau. */
let comptesRendusMock: CompteRendu[] = []
/** Devoirs d'entrainement (0049). */
let devoirsSujetsMock: DevoirSujet[] = []
/** Mentorats (0050), en demonstration. */
let mentoratsMock: Mentorat[] = []
let objectifsMock: ObjectifPeriode[] = []
const notesMock = new Map<string, NoteProf>()

function reviveSession(raw: string): Session | null {
  try {
    const parsed = JSON.parse(raw) as Session
    if (!parsed?.profile?.id) return null
    // Une session persistee avant l'ajout d'un champ ne doit pas casser l'app.
    return {
      ...parsed,
      attempts: parsed.attempts ?? [],
      bookings: parsed.bookings ?? [],
      defis: parsed.defis ?? {},
      superAttempts: parsed.superAttempts ?? [],
      devoirs: parsed.devoirs ?? [],
      objectifs: parsed.objectifs ?? [],
      controles: parsed.controles ?? [],
    }
  } catch {
    return null
  }
}

/**
 * Etat en memoire, miroir du localStorage.
 *
 * Contrairement a l'ancienne version, les mutations ecrivent ici entite par
 * entite : le mock se comporte comme la base, ce qui evite qu'un bug
 * n'apparaisse qu'en production.
 */
let courante: Session | null = null
let catalogue: Catalog | null = null
/** Demandes soumises au parent, en memoire seulement (aucun email ne part). */
let modifications: ModificationEnAttente[] = []
/**
 * Recette en demonstration : desactivee, comme pour tout compte qui n'est pas
 * inscrit dans content_reviewers. Les tests l'activent (activerRecetteMock).
 */
let relecteurMock = false
let verdicts: ContentReview[] = []

// Seance en demonstration : en memoire, dans cet onglet seulement.
const seances = new Map<string, SeanceDirect>()
let reponsesSeance: ReponseSeance[] = []
const ecouteursSeance = new Map<string, Set<() => void>>()
function signalerSeance(slotId: string) {
  for (const f of ecouteursSeance.get(slotId) ?? []) f()
}
const abonnes = new Set<(session: Session | null) => void>()

function notifier() {
  for (const abonne of abonnes) abonne(courante)
}

function persister() {
  try {
    if (courante) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(courante))
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Navigation privee, stockage refuse : la demonstration continue en memoire.
  }
}

/** Session courante garantie, pour les mutations. */
function exigerSession(): Session {
  if (!courante) throw new RepositoryError('Aucune session ouverte')
  return courante
}

function catalogueCourant(): Catalog {
  if (!catalogue) catalogue = buildCatalog()
  return catalogue
}

/**
 * Places prises par les eleves factices de la demonstration, par creneau. Sans
 * elles, la premiere reservation remettait a zero un creneau deja entame, et
 * les tests ne passaient que si le premier creneau a venir etait vide (selon
 * l'heure de la journee).
 */
let placesDesAutres: Map<string, number> | null = null

/** Recalcule les places prises depuis les reservations, comme le fait la vue SQL. */
function recalculerPlaces(slots: AvailabilitySlot[], bookings: Booking[]): AvailabilitySlot[] {
  if (!placesDesAutres) placesDesAutres = new Map(buildCatalog().slots.map((s) => [s.id, s.places_prises]))
  const autres = placesDesAutres
  return slots.map((slot) => ({
    ...slot,
    places_prises: (autres.get(slot.id) ?? 0) + bookings.filter((b) => b.slot_id === slot.id).length,
  }))
}

// Sujets d'examen en demonstration (A12) : forme complete, exportee par
// `scripts/contenu.py export-app`, chargee a la premiere demande.
let sujetsDemo: SujetComplet[] | null = null
let passagesSujetsMock: SujetAttempt[] = []

async function chargerSujets(): Promise<SujetComplet[]> {
  if (!sujetsDemo) {
    const m = await import('@/content/sujets.json')
    sujetsDemo = (m.default as unknown as { sujets: SujetComplet[] }).sujets
  }
  return sujetsDemo
}

/**
 * Le sujet complet tel que l'eleve l'a recu : la base, ou le sujet assemble
 * de sa composition (decision D5), avec les memes refus que `rendre-sujet`.
 */
async function sujetComplet(sujetId: string, composition: Composition | null | undefined): Promise<SujetComplet> {
  const tous = await chargerSujets()
  const base = tous.find((x) => x.id === sujetId)
  if (!base) throw new RepositoryError('Sujet inconnu', undefined, true)
  if (!composition) return base
  try {
    return assemblerSujet(base, tous.filter((x) => Object.values(composition).includes(x.id)), composition)
  } catch (cause) {
    if (cause instanceof ErreurAssemblage) throw new RepositoryError(cause.message, undefined, true)
    throw cause
  }
}

export const mockRepository: DataRepository = {
  async getSession() {
    await contenu()
    if (!courante) {
      const raw = (() => {
        try {
          return window.localStorage.getItem(STORAGE_KEY)
        } catch {
          return null
        }
      })()
      courante = raw ? reviveSession(raw) : null
    }
    return wait(courante)
  },

  onAuthChange(handler) {
    abonnes.add(handler)
    return () => abonnes.delete(handler)
  },

  async signInWithGoogle() {
    throw new RepositoryError(
      "La connexion Google demande le backend. Utilise l'entree de demonstration.",
    )
  },

  async signInWithPassword(email) {
    await contenu()
    const adresse = email.trim().toLowerCase()
    if (!COMPTES_DEMO.includes(adresse as (typeof COMPTES_DEMO)[number])) {
      throw new RepositoryError('Adresse inconnue en mode demonstration.')
    }

    const snapshot =
      adresse === 'marc.b@email.fr'
        ? buildNewAccountSnapshot(profMarcProfile)
        : adresse === 'claire.d@email.fr'
          ? buildNewAccountSnapshot(parentDemoProfile)
          : buildLeaSnapshot()

    courante = { ...snapshot, attempts: [], defis: {}, superAttempts: [], devoirs: [], objectifs: [], controles: [] }
    persister()
    notifier()
    return wait(courante)
  },

  async signUp(input) {
    await contenu()
    courante = { ...buildNewAccountSnapshot(profileFromSignUp(input)), attempts: [], defis: {}, superAttempts: [], devoirs: [], objectifs: [], controles: [] }
    persister()
    notifier()
    return wait(courante)
  },

  async resendConfirmation() {
    // Aucun email en mode demonstration : l'inscription y ouvre la session.
    await wait(undefined)
  },

  async signOut() {
    courante = null
    persister()
    notifier()
    await wait(undefined)
  },

  async corriger(exerciseId, reponse) {
    // Le contenu peut avoir ete installe par un autre chemin (tests) : la
    // banque se charge alors ici, une fois.
    if (banqueComplete.size === 0) await chargerDemonstration()
    const exercise = banqueComplete.get(exerciseId)
    if (!exercise) throw new RepositoryError(`Exercice inconnu : ${exerciseId}`)
    return wait(checkAnswer(exercise, reponse))
  },

  async completeProfile(completion: ProfileCompletion) {
    const session = exigerSession()
    // Meme regle que le trigger de la migration 0010 : le role ne se choisit
    // qu'une fois, et la completion du profil fige ce choix.
    if (session.profile.role_choisi_le !== null && completion.role !== session.profile.role) {
      throw new RepositoryError('Le role ne se modifie pas depuis le client', undefined, true)
    }
    const { parcours, ...reste } = completion
    const profile: Profile = {
      ...session.profile,
      ...reste,
      ...(parcours ?? PARCOURS_VIDE),
      role_choisi_le: session.profile.role_choisi_le ?? new Date().toISOString(),
    }
    courante = { ...session, profile }
    persister()
    notifier()
    return wait(profile)
  },

  async updateProfile(patch) {
    const session = exigerSession()
    // Meme regle que le trigger de 0038 : avant 15 ans, se rendre visible des
    // professeurs passe par le parent ; se retirer reste libre.
    const age = session.profile.date_naissance ? ageFrom(session.profile.date_naissance) : null
    if (patch.visible_profs && !session.profile.visible_profs && (age === null || age < MINIMUM_AGE_WITHOUT_CONSENT)) {
      throw new RepositoryError('Avant 15 ans, ton parent doit donner son accord.', undefined, true)
    }
    const profile: Profile = { ...session.profile, ...patch }
    courante = { ...session, profile }
    persister()
    notifier()
    return wait(profile)
  },

  // Demonstration : le calcul du serveur (`corriger` en mode exercice), fait
  // ici avec les memes fonctions partagees.
  async repondre(exercise, reponse, dureeS) {
    const correction = await this.corriger(exercise.id, reponse)
    const session = exigerSession()
    const maintenant = new Date()
    const epreuve = epreuveDe(
      getSuperForSkill(exercise.skill_id).map((sx) => sx.id),
      session.superAttempts,
    )
    const echecs = session.attempts.filter((a) => a.exercise_id === exercise.id && !a.is_correct)
    const dernierEchec = echecs.reduce<string | null>((d, a) => (d === null || a.created_at > d ? a.created_at : d), null)
    // Les tentatives sont rangees de la plus recente a la plus ancienne.
    const precedente = session.attempts.find((a) => a.skill_id === exercise.skill_id)
    const r = applyAttempt(
      session.progress,
      exercise.skill_id,
      exercise.id,
      correction.isCorrect,
      maintenant,
      epreuve,
      dernierEchec,
      precedente ? { juste: precedente.is_correct, created_at: precedente.created_at } : null,
    )
    const tentative = {
      id: newId(),
      exercise_id: exercise.id,
      skill_id: exercise.skill_id,
      answer: reponse,
      is_correct: correction.isCorrect,
      duration_s: Math.max(0, Math.round(dureeS)),
      created_at: maintenant.toISOString(),
    }
    courante = {
      ...session,
      progress: { ...session.progress, [exercise.skill_id]: r.progress },
      attempts: [tentative, ...session.attempts],
    }
    persister()
    return {
      correction,
      ligne: r.progress,
      vientDEtreAcquise: r.justMastered,
      controle: r.controle,
      attendEpreuve: r.attendEpreuve,
      nonComptee: r.nonComptee,
      rappelAvance: r.rappelAvance,
      tentative,
    }
  },

  async getSujets() {
    return wait(
      (await chargerSujets()).map(({ id, examen, serie, nature, school_level, titre, duree_min, calculatrice, parties, total_points, inspire_de }) => ({
        id, examen, serie, nature, school_level, titre, duree_min, calculatrice, parties, total_points, inspire_de,
      })),
    )
  },

  async getSujet(id) {
    const s = (await chargerSujets()).find((x) => x.id === id)
    return wait(s ? versSujetPublic(s) : null)
  },

  async getExercicesDesSujets(ids) {
    const voulus = new Set(ids)
    // La forme lisible d'abord (comme la base), puis la coupe de la liste.
    return wait(
      (await chargerSujets())
        .filter((s) => voulus.has(s.id))
        .map((s) => ({ id: s.id, exercices: resumerExercices(versSujetPublic(s).exercices) })),
    )
  },

  async getMesPassagesSujets() {
    exigerSession()
    return wait(passagesSujetsMock)
  },

  // Demonstration : le calcul de `rendre-sujet`.
  async rendreSujet(sujetId, mode, exercice, reponses, dureeS, composition) {
    exigerSession()
    if (composition && mode !== 'epreuve') throw new RepositoryError('composition en mode épreuve seulement', undefined, true)
    const complet = await sujetComplet(sujetId, composition)
    const etapes = etapesDuSujet(versSujetPublic(complet).exercices, mode === 'guide' ? exercice : null)
    const sources = new Map(complet.exercices.flatMap((ex) => ex.questions.flatMap((q) => q.etapes)).map((e) => [e.key, e]))
    const corrections: Record<string, Correction> = {}
    for (const { etape } of etapes) {
      const source = sources.get(etape.key)
      if (!source) throw new RepositoryError(`Étape inconnue : ${etape.key}`)
      corrections[etape.key] = checkAnswer(source as unknown as Exercise, reponses[etape.key] ?? '')
    }
    const bilan = bilanSujet(etapes, (k) => corrections[k]?.isCorrect === true)
    const questions = clesDesQuestions(complet).filter((q) => mode !== 'guide' || q.exercice === exercice)
    const passage: SujetAttempt = {
      id: newId(),
      sujet_id: sujetId,
      mode,
      exercice: mode === 'guide' ? exercice : null,
      points_corriges: bilan.points,
      total_corriges: bilan.total,
      points_auto: 0,
      total_auto: questions.reduce((n, q) => n + q.grille.reduce((m, c) => m + c.points, 0), 0),
      auto_evaluation: null,
      auto_le: null,
      reponses: Object.fromEntries(
        etapes.map(({ etape }) => [etape.key, { reponse: reponses[etape.key] ?? '', juste: corrections[etape.key].isCorrect }]),
      ),
      bilan: bilan.parCompetence,
      duree_s: Math.max(0, Math.round(dureeS)),
      created_at: new Date().toISOString(),
      composition: composition ?? null,
    }
    passagesSujetsMock = [passage, ...passagesSujetsMock]
    return wait({ corrections, bilan, questions, passage })
  },

  async autoEvaluerSujet(passageId, coches) {
    exigerSession()
    const p = passagesSujetsMock.find((x) => x.id === passageId)
    if (!p) throw new RepositoryError('Passage introuvable', undefined, true)
    if (p.auto_le) throw new RepositoryError('Ton auto-évaluation est déjà enregistrée.', undefined, true)
    // Sujet assemble : les grilles des freres de la composition.
    const complet = await sujetComplet(p.sujet_id, p.composition)
    const auto = pointsAutoEvalues(clesDesQuestions(complet), coches, p.exercice)
    const maj: SujetAttempt = {
      ...p,
      points_auto: auto.points,
      total_auto: auto.total,
      auto_evaluation: auto.retenues,
      auto_le: new Date().toISOString(),
    }
    passagesSujetsMock = passagesSujetsMock.map((x) => (x.id === passageId ? maj : x))
    return wait(maj)
  },

  // Demonstration : la regle de accepter_plan_revision (0052).
  async accepterPlanRevision(passageId, etapes, notionsParSemaine) {
    const session = exigerSession()
    if (session.profile.role !== 'eleve') throw new RepositoryError('Plan de révision réservé aux élèves.', undefined, true)
    const p = passagesSujetsMock.find((x) => x.id === passageId)
    if (!p) throw new RepositoryError('Passage introuvable', undefined, true)
    if (etapes.length < 1 || etapes.length > 6 || etapes.some((id) => !getSkill(id))) {
      throw new RepositoryError('Plan de révision : compétence inconnue.', undefined, true)
    }
    const plan: PlanRevision = {
      id: newId(),
      eleve_id: session.profile.id,
      passage_id: p.id,
      sujet_id: p.sujet_id,
      etapes: [...etapes],
      notions_par_semaine: Math.min(3, Math.max(1, notionsParSemaine)),
      accepte_le: new Date().toISOString(),
      termine_le: null,
    }
    courante = { ...session, planRevision: plan }
    persister()
    notifier()
    return wait(plan)
  },

  async terminerPlanRevision() {
    const session = exigerSession()
    courante = { ...session, planRevision: null }
    persister()
    notifier()
    await wait(undefined)
  },

  async getPassagesSujetsEleve(eleveId) {
    const session = exigerSession()
    return wait(eleveId === session.profile.id ? passagesSujetsMock : [])
  },

  async getPlanRevisionEleve(eleveId) {
    const session = exigerSession()
    return wait(eleveId === session.profile.id ? (session.planRevision ?? null) : null)
  },

  // Demonstration : le calcul de `rendre-super`.
  async rendreSuper(sx, reponses, dureeS) {
    if (prochainPassage(sx.id, exigerSession().superAttempts, new Date())) {
      throw new RepositoryError('Ce super exercice se repasse 24 h après ton dernier passage.', undefined, true)
    }
    const corrections: Record<string, Correction> = {}
    for (const q of sx.questions) {
      corrections[q.key] = await this.corriger(idQuestionSuper(sx.id, q.key), reponses[q.key] ?? '')
    }
    const bilan = resultatSuper(
      sx,
      sx.questions.map((q) => ({ key: q.key, correction: corrections[q.key] })),
    )
    const session = exigerSession()
    const passage = {
      id: newId(),
      super_id: sx.id,
      skill_id: sx.skill_id,
      score: bilan.score,
      total: bilan.total,
      reussi: bilan.reussi,
      reponses: Object.fromEntries(
        sx.questions.map((q) => [q.key, { reponse: reponses[q.key] ?? '', juste: corrections[q.key].isCorrect }]),
      ),
      duree_s: Math.max(0, Math.round(dureeS)),
      created_at: new Date().toISOString(),
    }
    const effet = applySuper(session.progress, sx.skill_id, {
      reussie: bilan.reussi,
      sansFaute: sansFauteDuPassage(sx.id, bilan, session.superAttempts),
    })
    const change = effet.progress.niveau !== effet.niveauAvant
    courante = {
      ...session,
      superAttempts: [passage, ...session.superAttempts],
      progress: change ? { ...session.progress, [sx.skill_id]: effet.progress } : session.progress,
    }
    persister()
    return {
      corrections,
      passage,
      ligne: change ? effet.progress : null,
      vientDEtreAcquise: effet.justMastered,
    }
  },

  async saveProgress(progress) {
    const session = exigerSession()
    courante = {
      ...session,
      progress: { ...session.progress, [progress.skill_id]: progress },
    }
    persister()
    await wait(undefined)
  },

  async saveDefi(progress) {
    const session = exigerSession()
    courante = { ...session, defis: { ...session.defis, [progress.card_id]: progress } }
    persister()
    await wait(undefined)
  },

  async commencerPositionnement() {
    const session = exigerSession()
    if (!session.profile.niveau_scolaire) {
      throw new RepositoryError('Indique d’abord ta classe dans ton profil.', undefined, true)
    }
    return wait({
      niveau: session.profile.niveau_scolaire,
      debut: new Date().toISOString(),
      vus: [...new Set(session.attempts.map((a) => a.exercise_id))],
    })
  },

  async reprendrePositionnement() {
    // Pas de serveur en demonstration : la reprise passe par la sauvegarde
    // gardee sur l'appareil.
    exigerSession()
    return wait(null)
  },

  async terminerPositionnement(_result, etat) {
    exigerSession()
    // Pas de serveur en demonstration : la regle du moteur, la meme qu'en SQL.
    return wait(deduireAcquises(etat.asked, etat.correct, etat.failed))
  },

  async savePlacement(result, progress) {
    const session = exigerSession()
    const carte = { ...session.progress }
    for (const skill of skills) carte[skill.id] = carte[skill.id] ?? emptyProgress(skill.id)
    // Meme regle que enregistrer_positionnement (migration 0021).
    for (const ligne of progress) {
      if (ligne.status === 'mastered' && (carte[ligne.skill_id]?.niveau ?? 0) < 4) carte[ligne.skill_id] = ligne
    }

    courante = {
      ...session,
      placement: result,
      objectifSkillId: result.objectif_skill_id,
      progress: carte,
    }
    persister()
    await wait(undefined)
  },

  async createBooking(slotId, skillId) {
    const session = exigerSession()
    if (session.bookings.some((b) => b.slot_id === slotId)) {
      throw new RepositoryError('Tu as déjà réservé ce créneau.', undefined, true)
    }

    const cat = catalogueCourant()
    const slot = cat.slots.find((s) => s.id === slotId)
    if (!slot) throw new RepositoryError('Creneau introuvable.')
    // Meme refus que la migration 0032 : on ne s'inscrit pas a un cours commence.
    if (new Date(slot.start_at).getTime() <= Date.now()) {
      throw new RepositoryError('Ce cours a déjà commencé : l’inscription est fermée.', undefined, true)
    }
    // Meme refus que le trigger SQL : la capacite est une regle, pas un affichage.
    if (slot.places_prises >= slot.capacite) {
      throw new RepositoryError(
        'Ce créneau est complet : la dernière place vient d’être prise.',
        undefined,
        true,
      )
    }

    const booking: Booking = {
      id: newId(),
      slot_id: slotId,
      eleve_id: session.profile.id,
      skill_id: skillId,
      cree_le: new Date().toISOString(),
      paid_at: null,
    }

    const bookings = [...session.bookings, booking]
    courante = { ...session, bookings }
    catalogue = { ...cat, slots: recalculerPlaces(cat.slots, bookings) }
    persister()
    return wait(booking)
  },

  async deleteBooking(bookingId) {
    const session = exigerSession()
    const bookings = session.bookings.filter((b) => b.id !== bookingId)
    courante = { ...session, bookings }

    const cat = catalogueCourant()
    catalogue = { ...cat, slots: recalculerPlaces(cat.slots, bookings) }
    persister()
    await wait(undefined)
  },

  async createSlots(slots: NewSlot[]) {
    const cat = catalogueCourant()
    const crees: AvailabilitySlot[] = slots.map((slot) => ({
      ...slot,
      offer_id: slot.offer_id ?? null,
      reserve_suivi: slot.reserve_suivi ?? false,
      id: newId(),
      places_prises: 0,
    }))

    // Un professeur ne peut pas ouvrir deux fois le meme horaire, comme la
    // contrainte unique (prof_id, start_at) en base.
    const nouveaux = crees.filter(
      (slot) =>
        !cat.slots.some((s) => s.prof_id === slot.prof_id && s.start_at === slot.start_at),
    )

    catalogue = { ...cat, slots: [...cat.slots, ...nouveaux] }
    return wait(nouveaux)
  },

  async aUnMotDePasse() {
    exigerSession()
    return wait(true)
  },

  async changerMotDePasse(ancien, nouveau) {
    exigerSession()
    // Aucun mot de passe n'est conserve en demonstration : on ne verifie que
    // ce que l'ecran doit deja garantir.
    if (!ancien || !nouveau) throw new RepositoryError('Mot de passe manquant', undefined, true)
    await wait(undefined)
  },

  async creerMotDePasse(nouveau) {
    exigerSession()
    if (!nouveau) throw new RepositoryError('Mot de passe manquant', undefined, true)
    await wait(undefined)
  },

  async changerEmail(nouvelEmail) {
    const session = exigerSession()
    if (estMineur(session.profile.date_naissance)) {
      throw new RepositoryError("Ton email se modifie avec l'accord de ton parent.", undefined, true)
    }
    // Pas d'email en demonstration : l'adresse change tout de suite.
    const profile = { ...session.profile, email: nouvelEmail.trim() }
    courante = { ...session, profile }
    persister()
    notifier()
    await wait(undefined)
  },

  async demanderConsentement() {
    const { profile } = exigerSession()
    if (profile.consentement_parental_at) {
      throw new RepositoryError('Ton parent a déjà confirmé.', undefined, true)
    }
    if (!profile.email_parent) {
      throw new RepositoryError("Indique d'abord l'email d'un parent.", undefined, true)
    }
    // A 15 ans et plus, le meme envoi invite le parent (retours du 25 novembre, A4).
    if (!profile.date_naissance || ageFrom(profile.date_naissance) === null) {
      throw new RepositoryError("Indique d'abord ta date de naissance.", undefined, true)
    }
    return wait({ envoye_a: profile.email_parent })
  },

  async demanderModification(champ, valeur) {
    const { profile } = exigerSession()
    const invalide = verifierValeur(champ, valeur.trim())
    if (invalide) throw new RepositoryError(invalide, undefined, true)
    // Visible des professeurs : l'accord n'est demande qu'avant 15 ans (0038).
    const age = profile.date_naissance ? ageFrom(profile.date_naissance) : null
    const sansAccord =
      champ === 'visible_profs' ? age !== null && age >= MINIMUM_AGE_WITHOUT_CONSENT : !estMineur(profile.date_naissance)
    if (sansAccord) {
      throw new RepositoryError("Pas besoin de l'accord d'un parent : modifie-le directement.", undefined, true)
    }
    if (!profile.email_parent) {
      throw new RepositoryError("Indique d'abord l'email d'un parent.", undefined, true)
    }
    const maintenant = new Date()
    modifications = [
      {
        id: newId(),
        champ,
        nouvelle_valeur: valeur.trim(),
        email_parent: profile.email_parent,
        cree_le: maintenant.toISOString(),
        expire_le: new Date(maintenant.getTime() + 7 * 24 * 3600 * 1000).toISOString(),
      },
      // Une seule demande en cours par champ, comme le serveur.
      ...modifications.filter((m) => m.champ !== champ),
    ]
    return wait({ envoye_a: profile.email_parent })
  },

  async getModificationsEnAttente() {
    exigerSession()
    return wait([...modifications])
  },

  async lireAccord() {
    throw new RepositoryError("Aucun lien n'est envoyé en mode démonstration.", undefined, true)
  },

  // Rappels : en demonstration, aucun email ne part ; l'etat est simule pour
  // montrer l'ecran, et l'ecran dit que rien n'est envoye (mode demo).
  async getRappel() {
    exigerSession()
    return wait(rappelMock)
  },

  async activerRappel(heure) {
    const session = exigerSession()
    if (session.profile.jours_travail.length === 0) {
      throw new RepositoryError('Choisis d’abord tes jours de travail : le rappel ne part que ces jours-là.', undefined, true)
    }
    const naissance = session.profile.date_naissance
    const age = naissance ? ageFrom(naissance) : null
    const pourParent = age !== null && age < MINIMUM_AGE_WITHOUT_CONSENT
    rappelMock = {
      destinataire: pourParent ? (session.profile.email_parent ?? '') : session.profile.email,
      pour_parent: pourParent,
      heure,
      etat: pourParent ? 'en_attente' : 'actif',
      motif_arret: null,
      pause_jusqu_au: null,
    }
    return wait(rappelMock)
  },

  async reglerRappel(reglage) {
    exigerSession()
    if (!rappelMock) throw new RepositoryError('Aucun rappel à régler.', undefined, true)
    rappelMock = { ...rappelMock, ...reglage }
    return wait(rappelMock)
  },

  async desactiverRappel() {
    exigerSession()
    if (rappelMock) rappelMock = { ...rappelMock, etat: 'arrete', motif_arret: 'eleve' }
    return wait(rappelMock)
  },

  async saveOffer(offre, id) {
    const session = exigerSession()
    const cat = catalogueCourant()
    const enregistree: CourseOffer = { ...offre, id: id ?? newId(), prof_id: session.profile.id }
    catalogue = {
      ...cat,
      offers: id ? cat.offers.map((o) => (o.id === id ? enregistree : o)) : [...cat.offers, enregistree],
    }
    persister()
    return wait(enregistree)
  },

  async deleteOffer(id) {
    exigerSession()
    const cat = catalogueCourant()
    catalogue = {
      ...cat,
      offers: cat.offers.filter((o) => o.id !== id),
      slots: cat.slots.map((s) => (s.offer_id === id ? { ...s, offer_id: null } : s)),
    }
    persister()
    await wait(undefined)
  },

  async saveProfilProf(profil) {
    const session = exigerSession()
    const cat = catalogueCourant()
    catalogue = { ...cat, teachers: cat.teachers.map((t) => (t.id === session.profile.id ? { ...t, ...profil } : t)) }
    persister()
    await wait(undefined)
  },

  async envoyerPhotoProf(photo) {
    const session = exigerSession()
    // En demonstration, la photo reste dans le navigateur, en data URI.
    const url = await new Promise<string>((ok, ko) => {
      const lecteur = new FileReader()
      lecteur.onload = () => ok(String(lecteur.result))
      lecteur.onerror = () => ko(new RepositoryError('Lecture de la photo impossible'))
      lecteur.readAsDataURL(photo)
    })
    const cat = catalogueCourant()
    // Comme en ligne, elle attend la validation de l'administrateur.
    catalogue = {
      ...cat,
      teachers: cat.teachers.map((t) => (t.id === session.profile.id ? { ...t, photo_attente_url: url } : t)),
    }
    persister()
  },

  async retirerPhotoProf() {
    const session = exigerSession()
    const cat = catalogueCourant()
    catalogue = {
      ...cat,
      teachers: cat.teachers.map((t) =>
        t.id === session.profile.id ? { ...t, photo_url: null, photo_attente_url: null } : t,
      ),
    }
    persister()
    await wait(undefined)
  },

  async getInscrits(slotId) {
    const session = exigerSession()
    // Demonstration : les inscrits sont les reservations simulees, nommees.
    return wait(
      session.bookings
        .filter((b) => b.slot_id === slotId)
        .map((b) => ({ eleve_id: b.eleve_id, prenom: b.eleve_id === 'eleve-lea' ? 'Léa' : 'Élève', partage: true, skill_id: b.skill_id })),
    )
  },

  async getLienVisio(slotId) {
    exigerSession()
    // Un lien fictif : en demonstration, aucune salle n'est reservee.
    return wait(`https://meet.jit.si/Racine-demo-${slotId.replace(/[^a-z0-9]/gi, '').slice(0, 12)}`)
  },

  async getSeance(slotId) {
    exigerSession()
    return wait(seances.get(slotId) ?? null)
  },

  async pousserEnSeance(slotId, type, elementId) {
    const session = exigerSession()
    if (session.profile.role !== 'prof') throw new RepositoryError('Séance réservée à son professeur', undefined, true)
    const tour = (seances.get(slotId)?.tour ?? 0) + 1
    seances.set(slotId, {
      slot_id: slotId,
      tour,
      element_type: type,
      element_id: type ? elementId : null,
      pousse_le: new Date().toISOString(),
    })
    signalerSeance(slotId)
    return wait(tour)
  },

  async getReponsesSeance(slotId) {
    const session = exigerSession()
    const toutes = reponsesSeance.filter((r) => r.slot_id === slotId)
    return wait(session.profile.role === 'prof' ? toutes : toutes.filter((r) => r.eleve_id === session.profile.id))
  },

  async repondreEnSeance(slotId, exerciseId, reponse) {
    const session = exigerSession()
    const etat = seances.get(slotId)
    if (etat?.element_type !== 'exercice' || etat.element_id !== exerciseId) {
      throw new RepositoryError('Le professeur est passé à autre chose.', undefined, true)
    }
    if (reponsesSeance.some((r) => r.slot_id === slotId && r.tour === etat.tour && r.eleve_id === session.profile.id)) {
      throw new RepositoryError('Tu as déjà répondu à cet exercice.', undefined, true)
    }
    const correction = await mockRepository.corriger(exerciseId, reponse)
    reponsesSeance = [
      ...reponsesSeance,
      {
        id: `rep-${reponsesSeance.length + 1}`,
        slot_id: slotId,
        tour: etat.tour,
        eleve_id: session.profile.id,
        exercise_id: exerciseId,
        reponse,
        juste: correction.isCorrect,
        cree_le: new Date().toISOString(),
      },
    ]
    signalerSeance(slotId)
    return { ...correction, tour: etat.tour }
  },

  ecouterSeance(slotId, surChangement) {
    const ecouteurs = ecouteursSeance.get(slotId) ?? new Set()
    ecouteurs.add(surChangement)
    ecouteursSeance.set(slotId, ecouteurs)
    return () => {
      ecouteurs.delete(surChangement)
    }
  },

  async getProgressionEleve(eleveId) {
    const session = exigerSession()
    // Le parent de demonstration voit Lea, son enfant rattache (D7).
    if (session.profile.id === parentDemoProfile.id && eleveId === buildLeaProfile().id) return wait(buildLeaSnapshot().progress)
    return wait(null)
  },

  // Suivi : en demonstration, un fil local, sans professeur reel.
  async getMesSuivis() {
    const { profile } = exigerSession()
    // Un eleve visible des professeurs recoit, en demonstration, une
    // proposition d'un professeur du catalogue (une seule fois).
    if (profile.role === 'eleve' && profile.visible_profs && !suivisMock.some((s) => s.prof_id === PROF_QUI_PROPOSE)) {
      suivisMock = [
        ...suivisMock,
        {
          id: newId(),
          prof_id: PROF_QUI_PROPOSE,
          eleve_id: profile.id,
          etat: 'demande',
          demande_par: 'prof',
          demande_le: new Date().toISOString(),
          accepte_le: null,
          termine_le: null,
        },
      ]
    }
    return wait([...suivisMock])
  },

  async getSuivisProf() {
    exigerSession()
    return wait([...propositionsMock])
  },

  async demanderSuivi(profId) {
    const session = exigerSession()
    const existant = suivisMock.find((s) => s.prof_id === profId)
    if (existant?.etat === 'demande' && existant.demande_par === 'prof') {
      // Proposition deja recue : la demande l'accepte, comme demander_suivi.
      suivisMock = suivisMock.map((s) =>
        s.id === existant.id ? { ...s, etat: 'actif', accepte_le: new Date().toISOString() } : s,
      )
    } else if (!existant || existant.etat === 'refuse' || existant.etat === 'termine') {
      suivisMock = [
        ...suivisMock.filter((s) => s.prof_id !== profId),
        {
          id: newId(),
          prof_id: profId,
          eleve_id: session.profile.id,
          etat: 'demande',
          demande_par: 'eleve',
          demande_le: new Date().toISOString(),
          accepte_le: null,
          termine_le: null,
        },
      ]
    }
    await wait(undefined)
  },

  async proposerSuivi(eleveId) {
    const { profile } = exigerSession()
    if (profile.role !== 'prof') throw new RepositoryError('Seul un professeur propose un suivi.', undefined, true)
    const eleve = ELEVES_VISIBLES_DEMO.find((e) => e.eleve_id === eleveId)
    if (!eleve) throw new RepositoryError('Cet élève n’est plus visible des professeurs.', undefined, true)
    if (propositionsMock.some((p) => p.eleve_id === eleveId)) return wait(undefined)
    const depuis = Date.now() - 24 * 3600 * 1000
    if (propositionsMock.filter((p) => new Date(p.demande_le).getTime() > depuis).length >= 10) {
      throw new RepositoryError('Dix propositions par jour au plus : tu pourras en envoyer d’autres demain.', undefined, true)
    }
    propositionsMock = [
      ...propositionsMock,
      {
        suivi_id: newId(),
        eleve_id: eleveId,
        prenom: eleve.prenom,
        niveau_scolaire: eleve.niveau_scolaire,
        etat: 'demande',
        partage: false,
        demande_le: new Date().toISOString(),
        demande_par: 'prof',
      },
    ]
    await wait(undefined)
  },

  async getElevesVisibles(classe) {
    const { profile } = exigerSession()
    if (profile.role !== 'prof') throw new RepositoryError('Réservé aux professeurs.', undefined, true)
    const classes = classe ? [classe] : (catalogueCourant().teachers.find((t) => t.id === profile.id)?.niveaux ?? [])
    return wait(
      ELEVES_VISIBLES_DEMO.filter((e) => classes.length === 0 || classes.includes(e.niveau_scolaire ?? '')).map((e) => {
        const suivi = propositionsMock.find((p) => p.eleve_id === e.eleve_id)
        return { ...e, etat_suivi: suivi?.etat ?? null, demande_par: suivi?.demande_par ?? null }
      }),
    )
  },

  async repondreSuivi(suiviId, accepte) {
    const { profile } = exigerSession()
    const suivi = suivisMock.find((s) => s.id === suiviId && s.etat === 'demande' && s.demande_par === 'prof')
    if (profile.role !== 'eleve' || !suivi) {
      throw new RepositoryError('Cette demande a déjà reçu une réponse ou a été annulée.', undefined, true)
    }
    suivisMock = suivisMock.map((s) =>
      s.id === suiviId
        ? { ...s, etat: accepte ? 'actif' : 'refuse', accepte_le: accepte ? new Date().toISOString() : null }
        : s,
    )
    await wait(undefined)
  },

  async terminerSuivi(suiviId) {
    exigerSession()
    suivisMock = suivisMock.map((s) => (s.id === suiviId ? { ...s, etat: 'termine', termine_le: new Date().toISOString() } : s))
    await wait(undefined)
  },

  // Controles prevus : gardes dans la session de demonstration, avec la meme
  // regle de date que la RLS de 0036.
  async prevoirControle(controle, id) {
    const session = exigerSession()
    if (controle.date_controle < jourLocal()) {
      throw new RepositoryError('La date du contrôle est déjà passée.', undefined, true)
    }
    const avant = id ? session.controles.find((c) => c.id === id) : undefined
    const enregistre: ControlePrevu = {
      id: avant?.id ?? newId(),
      eleve_id: session.profile.id,
      cree_le: avant?.cree_le ?? new Date().toISOString(),
      ...controle,
    }
    const controles = [...session.controles.filter((c) => c.id !== enregistre.id), enregistre].sort((a, b) =>
      a.date_controle.localeCompare(b.date_controle),
    )
    courante = { ...session, controles }
    persister()
    return wait(enregistre)
  },

  async enregistrerTestControle(id, resultat) {
    const session = exigerSession()
    const avant = session.controles.find((c) => c.id === id)
    if (!avant) throw new RepositoryError('Contrôle introuvable.', undefined, true)
    const enregistre = { ...avant, test_fait_le: new Date().toISOString(), test_resultat: resultat }
    courante = { ...session, controles: session.controles.map((c) => (c.id === id ? enregistre : c)) }
    persister()
    return wait(enregistre)
  },

  // Meme regle que noter_controle (0039) : le jour meme ou apres seulement.
  async noterControle(id, ressenti, note, noteSur) {
    const session = exigerSession()
    const avant = session.controles.find((c) => c.id === id)
    if (!avant || avant.date_controle > jourLocal()) {
      throw new RepositoryError('Contrôle introuvable, ou pas encore passé.', undefined, true)
    }
    const note_ = note ?? null
    const maj = { ...avant, ressenti, note: note_, note_sur: note_ === null ? null : (noteSur ?? 20), ressenti_le: new Date().toISOString() }
    courante = { ...session, controles: session.controles.map((c) => (c.id === id ? maj : c)) }
    persister()
    await wait(undefined)
  },

  async retirerControle(id) {
    const session = exigerSession()
    courante = { ...session, controles: session.controles.filter((c) => c.id !== id) }
    persister()
    await wait(undefined)
  },

  async getControlesEleve(eleveId) {
    const session = exigerSession()
    return wait(session.profile.id === eleveId ? session.controles : [])
  },

  // Devoirs, objectif, note : en demonstration, aucun eleve n'est suivi, ces
  // ecrans restent vides ; les ecritures sont gardees en memoire.
  async getMentorats() {
    const { profile } = exigerSession()
    // Comme la RLS : le mentor, l'eleve (le parent de demonstration n'a pas d'enfant suivi).
    return wait(mentoratsMock.filter((m) => m.prof_id === profile.id || m.eleve_id === profile.id))
  },

  async proposerMentorat(suiviId, objectifs) {
    const { profile } = exigerSession()
    const suivi = propositionsMock.find((s) => s.suivi_id === suiviId && s.etat === 'actif')
    if (profile.role !== 'prof' || !suivi) throw new RepositoryError('Un suivi actif avec cet élève est nécessaire.')
    const textes = objectifs.map((o) => o.trim()).filter(Boolean)
    if (textes.length < 1 || textes.length > 3) throw new RepositoryError('De 1 à 3 objectifs.')
    const ouverts = mentoratsMock.filter((m) => m.prof_id === profile.id && (m.etat === 'propose' || m.etat === 'actif'))
    if (ouverts.some((m) => m.suivi_id === suiviId)) throw new RepositoryError('Déjà proposé ou en cours pour cet élève.')
    if (ouverts.length >= 2) throw new RepositoryError('Deux élèves au plus par mentor.')
    const m: Mentorat = {
      id: newId(),
      suivi_id: suiviId,
      prof_id: profile.id,
      eleve_id: suivi.eleve_id,
      etat: 'propose',
      propose_le: new Date().toISOString(),
      debut: null,
      accepte_le: null,
      termine_le: null,
      objectifs: textes.map((texte, i) => ({ rang: i + 1, texte })),
      semaines: [],
      bilans: [],
    }
    mentoratsMock = [m, ...mentoratsMock]
    return wait(m.id)
  },

  async repondreMentorat(mentoratId, accepte) {
    const { profile } = exigerSession()
    const m = mentoratsMock.find((x) => x.id === mentoratId && x.etat === 'propose')
    if (!m || m.eleve_id !== profile.id) throw new RepositoryError('Ce mentorat n’existe plus ou a déjà reçu une réponse.')
    const jour = jourLocal()
    mentoratsMock = mentoratsMock.map((x) =>
      x.id === mentoratId
        ? { ...x, etat: accepte ? 'actif' : 'refuse', debut: accepte ? jour : null, accepte_le: accepte ? new Date().toISOString() : null }
        : x,
    )
    return wait(undefined)
  },

  async terminerMentorat(mentoratId) {
    const { profile } = exigerSession()
    const m = mentoratsMock.find((x) => x.id === mentoratId && (x.etat === 'propose' || x.etat === 'actif'))
    if (!m || (m.eleve_id !== profile.id && m.prof_id !== profile.id)) {
      throw new RepositoryError('Ce mentorat n’existe plus ou a déjà reçu une réponse.')
    }
    mentoratsMock = mentoratsMock.map((x) => (x.id === mentoratId ? { ...x, etat: 'termine', termine_le: new Date().toISOString() } : x))
    return wait(undefined)
  },

  async ecrirePointMentorat(mentoratId, texte) {
    const { profile } = exigerSession()
    const m = mentoratsMock.find((x) => x.id === mentoratId && x.etat === 'actif' && x.eleve_id === profile.id)
    if (!m) throw new RepositoryError('Seul l’élève écrit son point, pendant le mentorat.')
    const semaine = semaineEnCours(m.debut, jourLocal())
    if (semaine === null) throw new RepositoryError('En dehors des 9 semaines.')
    const ligne = { semaine, point: texte.trim(), point_le: new Date().toISOString(), reponse: null, reponse_le: null }
    mentoratsMock = mentoratsMock.map((x) =>
      x.id === mentoratId ? { ...x, semaines: [...x.semaines.filter((s) => s.semaine !== semaine), ligne].sort((a, b) => a.semaine - b.semaine) } : x,
    )
    return wait(semaine)
  },

  async repondrePointMentorat(mentoratId, semaine, texte) {
    const { profile } = exigerSession()
    const m = mentoratsMock.find((x) => x.id === mentoratId && x.etat === 'actif' && x.prof_id === profile.id)
    if (!m || !m.semaines.some((s) => s.semaine === semaine && s.point)) throw new RepositoryError('Aucun point à cette semaine.')
    mentoratsMock = mentoratsMock.map((x) =>
      x.id === mentoratId
        ? { ...x, semaines: x.semaines.map((s) => (s.semaine === semaine ? { ...s, reponse: texte.trim(), reponse_le: new Date().toISOString() } : s)) }
        : x,
    )
    return wait(undefined)
  },

  async ecrireBilanMentorat(mentoratId, semaine, texte) {
    const { profile } = exigerSession()
    const m = mentoratsMock.find((x) => x.id === mentoratId && x.etat === 'actif' && x.prof_id === profile.id)
    const en = m ? semaineEnCours(m.debut, jourLocal()) : null
    if (!m || en === null || en < semaine) throw new RepositoryError('Bilan des semaines 3, 6 ou 9, une fois la semaine atteinte.')
    const bilan = { semaine, texte: texte.trim(), ecrit_le: new Date().toISOString() }
    mentoratsMock = mentoratsMock.map((x) => (x.id === mentoratId ? { ...x, bilans: [...x.bilans.filter((b) => b.semaine !== semaine), bilan] } : x))
    return wait(undefined)
  },

  // --- Espace Mentorat v2 (0056) : memes regles que les fonctions de la base ---
  async fixerObjectifMentorat(mentoratId, rang, o) {
    const { profile } = exigerSession()
    const m = mentoratsMock.find((x) => x.id === mentoratId && (x.etat === 'actif' || x.etat === 'propose') && x.prof_id === profile.id)
    if (!m) throw new RepositoryError('Seul le mentor fixe les objectifs, pendant le mentorat.')
    if (rang < 1 || rang > 3) throw new RepositoryError('Objectif 1, 2 ou 3.')
    if (o.notions.length < 1 || o.notions.length > 6) throw new RepositoryError('De 1 à 6 notions par objectif.')
    if (!o.notions.includes(o.visee)) throw new RepositoryError('La notion visée fait partie des notions de l’objectif.')
    const objectif: ObjectifMentorat = {
      rang,
      texte: o.pourquoi?.trim() || o.titre.trim(),
      skill_id: o.visee,
      notions: o.notions,
      titre: o.titre.trim(),
      etat: 'en_cours',
      fixe_le: new Date().toISOString(),
      atteint_le: null,
    }
    mentoratsMock = mentoratsMock.map((x) =>
      x.id === mentoratId ? { ...x, objectifs: [...x.objectifs.filter((y) => y.rang !== rang), objectif].sort((a, b) => a.rang - b.rang) } : x,
    )
    return wait(undefined)
  },

  async retirerObjectifMentorat(mentoratId, rang) {
    const { profile } = exigerSession()
    const m = mentoratsMock.find((x) => x.id === mentoratId && x.prof_id === profile.id)
    if (!m) throw new RepositoryError('Seul le mentor retire un objectif.')
    if (m.objectifs.length <= 1) throw new RepositoryError('Un objectif au moins.')
    mentoratsMock = mentoratsMock.map((x) => (x.id === mentoratId ? { ...x, objectifs: x.objectifs.filter((y) => y.rang !== rang) } : x))
    return wait(undefined)
  },

  async ecrireSemaineMentorat(mentoratId, c) {
    const { profile } = exigerSession()
    const m = mentoratsMock.find((x) => x.id === mentoratId && x.etat === 'actif' && x.eleve_id === profile.id)
    if (!m) throw new RepositoryError('Seul l’élève écrit sa semaine, pendant le mentorat.')
    const semaine = semaineEnCours(m.debut, jourLocal())
    if (semaine === null) throw new RepositoryError('En dehors des 9 semaines.')
    if (c.avis && ![3, 6, 9].includes(semaine)) throw new RepositoryError('L’avis avant le bilan se donne aux semaines 3, 6 et 9.')
    const avant = m.semaines.find((s) => s.semaine === semaine)
    const point = c.point?.trim() || null
    const ligne: SemaineMentorat = {
      semaine,
      point: point ?? avant?.point ?? null,
      point_le: point ? new Date().toISOString() : (avant?.point_le ?? null),
      reponse: avant?.reponse ?? null,
      reponse_le: avant?.reponse_le ?? null,
      avancee: c.avancee ?? avant?.avancee ?? null,
      ressenti: c.ressenti ?? avant?.ressenti ?? null,
      avis_verdict: c.avis ?? avant?.avis_verdict ?? null,
      avis_texte: c.avisTexte?.trim() || avant?.avis_texte || null,
    }
    mentoratsMock = mentoratsMock.map((x) =>
      x.id === mentoratId ? { ...x, semaines: [...x.semaines.filter((s) => s.semaine !== semaine), ligne].sort((a, b) => a.semaine - b.semaine) } : x,
    )
    return wait(semaine)
  },

  async ecrireBilanStructure(mentoratId, semaine, b) {
    const { profile } = exigerSession()
    const m = mentoratsMock.find((x) => x.id === mentoratId && x.etat === 'actif' && x.prof_id === profile.id)
    const en = m ? semaineEnCours(m.debut, jourLocal()) : null
    if (!m || en === null || en < semaine) throw new RepositoryError('Bilan des semaines 3, 6 ou 9, une fois la semaine atteinte.')
    const maintenant = new Date().toISOString()
    const bilan: BilanMentorat = { semaine, texte: b.texte.trim(), ecrit_le: maintenant, verdicts: b.verdicts, raisons: b.raisons, suite: b.suite, avancements: b.avancements }
    mentoratsMock = mentoratsMock.map((x) =>
      x.id === mentoratId
        ? {
            ...x,
            objectifs: x.objectifs.map((o) => {
              const v = b.verdicts[String(o.rang)]
              return v ? { ...o, etat: v, atteint_le: v === 'atteint' ? (o.atteint_le ?? maintenant) : null } : o
            }),
            bilans: [...x.bilans.filter((y) => y.semaine !== semaine), bilan],
          }
        : x,
    )
    return wait(undefined)
  },

  async getDevoirsSujetsEleve(eleveId) {
    exigerSession()
    return wait(devoirsSujetsMock.filter((d) => d.eleve_id === eleveId))
  },

  async donnerDevoirSujet(eleveId, sujetId, echeance) {
    const session = exigerSession()
    const avant = devoirsSujetsMock.find((d) => d.eleve_id === eleveId && d.sujet_id === sujetId && d.prof_id === session.profile.id)
    const devoir: DevoirSujet = avant
      ? { ...avant, echeance }
      : { id: newId(), prof_id: session.profile.id, eleve_id: eleveId, sujet_id: sujetId, exercice: null, echeance, cree_le: new Date().toISOString() }
    devoirsSujetsMock = [...devoirsSujetsMock.filter((d) => d.id !== devoir.id), devoir]
    return wait(devoir)
  },

  async getComptesRendus() {
    const session = exigerSession()
    // Comme la RLS : le prof de ses creneaux, l'eleve de ses cours (le parent, en
    // demonstration, n'a pas d'enfant inscrit).
    const mesCreneaux = new Set(catalogueCourant().slots.filter((s) => s.prof_id === session.profile.id).map((s) => s.id))
    const mesCours = new Set(session.bookings.map((b) => b.slot_id))
    return wait(comptesRendusMock.filter((c) => mesCreneaux.has(c.slot_id) || mesCours.has(c.slot_id)))
  },

  async enregistrerCompteRendu(slotId, champs) {
    const session = exigerSession()
    const slot = catalogueCourant().slots.find((s) => s.id === slotId)
    if (!slot || slot.prof_id !== session.profile.id) throw new RepositoryError('Seul le professeur du cours écrit son compte rendu.')
    if (new Date(slot.start_at).getTime() > Date.now()) throw new RepositoryError('Le compte rendu s’écrit une fois le cours commencé.')
    if (!champs.travaille.trim()) throw new RepositoryError('Écris au moins ce qui a été travaillé.')
    const maintenant = new Date().toISOString()
    const avant = comptesRendusMock.find((c) => c.slot_id === slotId)
    const cr: CompteRendu = { slot_id: slotId, prof_id: session.profile.id, ...champs, cree_le: avant?.cree_le ?? maintenant, modifie_le: maintenant }
    comptesRendusMock = [cr, ...comptesRendusMock.filter((c) => c.slot_id !== slotId)]
    return wait(cr)
  },

  async getDevoirsEleve(eleveId) {
    exigerSession()
    return wait(devoirsMock.filter((d) => d.eleve_id === eleveId))
  },

  async donnerDevoir(eleveId, skillId, echeance) {
    const session = exigerSession()
    const devoir: Devoir = {
      id: newId(),
      prof_id: session.profile.id,
      eleve_id: eleveId,
      skill_id: skillId,
      echeance,
      cree_le: new Date().toISOString(),
    }
    devoirsMock = [...devoirsMock.filter((d) => !(d.eleve_id === eleveId && d.skill_id === skillId)), devoir]
    return wait(devoir)
  },

  async retirerDevoir(devoirId) {
    exigerSession()
    devoirsMock = devoirsMock.filter((d) => d.id !== devoirId)
    devoirsSujetsMock = devoirsSujetsMock.filter((d) => d.id !== devoirId)
    await wait(undefined)
  },

  async getObjectifsEleve(eleveId) {
    exigerSession()
    return wait(objectifsMock.filter((o) => o.eleve_id === eleveId))
  },

  async fixerObjectif(eleveId, texte, echeance) {
    const session = exigerSession()
    const objectif: ObjectifPeriode = {
      id: newId(),
      prof_id: session.profile.id,
      eleve_id: eleveId,
      texte: texte.trim(),
      echeance,
      modifie_le: new Date().toISOString(),
    }
    objectifsMock = [...objectifsMock.filter((o) => o.eleve_id !== eleveId), objectif]
    return wait(objectif)
  },

  async retirerObjectif(objectifId) {
    exigerSession()
    objectifsMock = objectifsMock.filter((o) => o.id !== objectifId)
    await wait(undefined)
  },

  async getNoteProf(eleveId) {
    exigerSession()
    return wait(notesMock.get(eleveId) ?? null)
  },

  async enregistrerNoteProf(eleveId, texte) {
    exigerSession()
    const note: NoteProf = { eleve_id: eleveId, texte, modifie_le: new Date().toISOString() }
    notesMock.set(eleveId, note)
    return wait(note)
  },

  // Demonstration de 0053 : lectures par fil, avis des cours.
  async marquerFilLu(suiviId) {
    const session = exigerSession()
    luesMock.set(`${session.profile.id}:${suiviId}`, new Date().toISOString())
    await wait(undefined)
  },

  async getNonLus() {
    const session = exigerSession()
    const parFil = new Map<string, number>()
    for (const m of messagesMock) {
      if (m.auteur_id === session.profile.id) continue
      const lu = luesMock.get(`${session.profile.id}:${m.suivi_id}`)
      if (lu && m.cree_le <= lu) continue
      parFil.set(m.suivi_id, (parFil.get(m.suivi_id) ?? 0) + 1)
    }
    return wait([...parFil].map(([suivi_id, non_lus]) => ({ suivi_id, non_lus })))
  },

  async getAnciensEleves() {
    exigerSession()
    return wait([])
  },

  async getAnciensProfs() {
    exigerSession()
    return wait([])
  },

  async proposerMentoratAncien() {
    exigerSession()
    throw new RepositoryError('En démonstration, aucun ancien élève : propose un mentorat depuis un suivi.', undefined, true)
  },

  async ecrireMotEleve(slotId, eleveId, mot) {
    exigerSession()
    motsMock = [...motsMock.filter((m) => !(m.slot_id === slotId && m.eleve_id === eleveId)), { slot_id: slotId, eleve_id: eleveId, mot: mot.trim() }]
    await wait(undefined)
  },

  async getMotsEleves() {
    const session = exigerSession()
    return wait(session.profile.role === 'prof' ? motsMock : motsMock.filter((m) => m.eleve_id === session.profile.id))
  },

  async getAvisCours() {
    const session = exigerSession()
    return wait(avisMock.filter((a) => a.eleve_id === session.profile.id || a.prof_id === session.profile.id))
  },

  async noterCours(creneauId, note, commentaire) {
    const session = exigerSession()
    if (note < 1 || note > 5) throw new RepositoryError('Une note de 1 à 5 étoiles.', undefined, true)
    if (avisMock.some((a) => a.creneau_id === creneauId && a.eleve_id === session.profile.id)) {
      throw new RepositoryError('Tu as déjà noté ce cours.', undefined, true)
    }
    const slot = buildCatalog().slots.find((s) => s.id === creneauId)
    avisMock = [
      ...avisMock,
      {
        id: newId(),
        creneau_id: creneauId,
        eleve_id: session.profile.id,
        prof_id: slot?.prof_id ?? 'prof-marc',
        note,
        commentaire: commentaire?.trim() || null,
        cree_le: new Date().toISOString(),
      },
    ]
    await wait(undefined)
  },

  async getCoursANoter() {
    const session = exigerSession()
    const maintenant = Date.now()
    const catalogue = buildCatalog()
    return wait(
      session.bookings
        .map((b) => catalogue.slots.find((s) => s.id === b.slot_id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s))
        .filter((s) => {
          const fin = new Date(s.start_at).getTime() + s.duree_min * 60_000
          return fin < maintenant && fin >= maintenant - 14 * 86_400_000
        })
        .filter((s) => !avisMock.some((a) => a.creneau_id === s.id && a.eleve_id === session.profile.id))
        .map((s) => ({
          creneau_id: s.id,
          prof_id: s.prof_id,
          nom_court: catalogue.teachers.find((t) => t.id === s.prof_id)?.nom_court ?? 'Professeur',
          start_at: s.start_at,
        })),
    )
  },

  async getNoteMoyenneProf(profId) {
    exigerSession()
    const siens = avisMock.filter((a) => a.prof_id === profId)
    if (siens.length < 3) return wait(null)
    const moyenne = Math.round((10 * siens.reduce((s, a) => s + a.note, 0)) / siens.length) / 10
    return wait({ moyenne, nombre: siens.length })
  },

  async getMessages(suiviId) {
    exigerSession()
    return wait(messagesMock.filter((m) => m.suivi_id === suiviId))
  },

  async enregistrerAppareil() {
    // Demonstration : pas de telephone a inscrire.
  },

  async envoyerMessage(suiviId, texte) {
    const session = exigerSession()
    const suivi = suivisMock.find((s) => s.id === suiviId)
    if (!suivi || suivi.etat !== 'actif') {
      throw new RepositoryError('Le fil s’ouvre quand le professeur accepte le suivi.', undefined, true)
    }
    // Comme 0053 : messages seulement dans un mentorat actif.
    if (!mentoratsMock.some((m) => m.suivi_id === suiviId && m.etat === 'actif')) {
      throw new RepositoryError('Les messages s’ouvrent avec un mentorat.', undefined, true)
    }
    const message = {
      id: newId(),
      suivi_id: suiviId,
      auteur_id: session.profile.id,
      texte: texte.trim(),
      cree_le: new Date().toISOString(),
      signale_le: null,
    }
    messagesMock = [...messagesMock, message]
    return wait(message)
  },

  async signalerMessage(messageId) {
    exigerSession()
    messagesMock = messagesMock.map((m) => (m.id === messageId ? { ...m, signale_le: new Date().toISOString() } : m))
    await wait(undefined)
  },

  // Espace parent : en demonstration, aucun enfant n'est rattache.
  async rattacherEnfants() {
    exigerSession()
    return wait(0)
  },

  async getEnfants() {
    const session = exigerSession()
    if (session.profile.id !== parentDemoProfile.id) return wait([])
    const lea = buildLeaProfile()
    return wait([{ lien_id: 'lien-demo-lea', eleve_id: lea.id, prenom: lea.prenom, niveau_scolaire: lea.niveau_scolaire, rapport_hebdo: false }])
  },

  async reglerRapport() {
    throw new RepositoryError('Aucun enfant rattaché en mode démonstration.', undefined, true)
  },

  async getTentativesEleve(eleveId) {
    const session = exigerSession()
    return wait(eleveId === session.profile.id ? session.attempts : [])
  },

  async getCorrigesParent() {
    exigerSession()
    return wait([])
  },

  async exporterDonnees(eleveId) {
    const session = exigerSession()
    if (eleveId !== session.profile.id) return wait({})
    return wait({
      exporte_le: new Date().toISOString(),
      profiles: [session.profile],
      skill_progress: Object.values(session.progress),
      exercise_attempts: session.attempts,
      placement_results: session.placement ? [session.placement] : [],
      flashcard_progress: Object.values(session.defis),
      super_attempts: session.superAttempts,
    })
  },

  async supprimerCompte() {
    exigerSession()
    // Demonstration : rien n'est stocke hors du navigateur ; on repart de zero.
    courante = null
    persister()
    await wait(undefined)
  },

  async lireLienRapport() {
    throw new RepositoryError("Aucun lien n'est envoyé en mode démonstration.", undefined, true)
  },

  async desinscrireRapport() {
    throw new RepositoryError("Aucun lien n'est envoyé en mode démonstration.", undefined, true)
  },

  async lireLienRappel() {
    throw new RepositoryError("Aucun lien n'est envoyé en mode démonstration.", undefined, true)
  },

  async repondreLienRappel() {
    throw new RepositoryError("Aucun lien n'est envoyé en mode démonstration.", undefined, true)
  },

  async repondreAccord() {
    throw new RepositoryError("Aucun lien n'est envoyé en mode démonstration.", undefined, true)
  },

  async getCatalog() {
    return wait(catalogueCourant())
  },

  async getRecette() {
    return wait({ relecteur: relecteurMock, reviews: relecteurMock ? [...verdicts] : [] })
  },

  async saveReview(review) {
    exigerSession()
    if (!relecteurMock) throw new RepositoryError("Ce compte n'est pas relecteur.", undefined, true)
    const commentaire = review.commentaire.trim()
    // Meme regle que la contrainte SQL invalide_avec_commentaire.
    if (review.verdict === 'invalide' && commentaire === '') {
      throw new RepositoryError('Un refus doit dire ce qui ne va pas.', undefined, true)
    }
    const enregistre: ContentReview = {
      ...review,
      commentaire,
      mis_a_jour_le: new Date().toISOString(),
      traite_le: null,
    }
    verdicts = [
      ...verdicts.filter((v) => !(v.item_type === review.item_type && v.item_id === review.item_id)),
      enregistre,
    ]
    return wait(enregistre)
  },
}

/** Fait du compte de demonstration un relecteur. Reserve aux tests. */
export function activerRecetteMock() {
  relecteurMock = true
}

/** Remet le mock a zero. Reserve aux tests. */
export function resetMockRepository() {
  courante = null
  modifications = []
  catalogue = null
  placesDesAutres = null
  relecteurMock = false
  verdicts = []
  abonnes.clear()
  passagesSujetsMock = []
  comptesRendusMock = []
  devoirsSujetsMock = []
  mentoratsMock = []
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // sans importance
  }
}
