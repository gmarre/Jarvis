// Couche d'acces aux donnees.
//
// Tout l'etat eleve passe par cette interface, et uniquement par elle. Deux
// implementations la respectent : `supabaseRepository` (la vraie) et
// `mockRepository` (demonstration hors ligne et tests). Le choix se fait dans
// `data/index.ts`, aucun ecran n'a a savoir laquelle tourne.
//
// CHANGEMENT DE MODELE (sprint 2a). L'ancienne interface exposait
// `save(session)` : le provider reecrivait la session entiere a chaque
// changement d'etat. Acceptable contre localStorage, intenable contre Postgres,
// ou une seule reponse d'exercice aurait reecrit les 38 lignes de progression et
// tout l'historique des tentatives.
//
// L'interface expose donc maintenant une mutation par intention. Chacune ecrit
// le minimum et rend ce que le serveur a reellement enregistre.

import type { ProgressMap } from '@/lib/dag'
import type { ParcoursLycee } from '@/lib/parcoursLycee'
import type { DefiProgressMap } from '@/lib/defis'
import type { Correction } from '@/lib/exercise'
import type { IssueControle } from '@/lib/maitrise'
import type { SuperExercise } from '@/types/content'
import type { Composition, SujetAttempt, SujetPublic, SujetRendu, SujetResume } from '@/lib/sujet'
import type { ExerciceResume } from '@/lib/annales'
import type {
  AvailabilitySlot,
  Booking,
  AccordPublic,
  CourseOffer,
  CorrigeParent,
  Enfant,
  Inscrit,
  EleveVisible,
  MessageSuivi,
  Suivi,
  SuiviProf,
  NewCourseOffer,
  ProfilProf,
  ReponseSeance,
  SeanceDirect,
  ChampModifiable,
  ContentReview,
  ExerciseAttempt,
  FlashcardProgress,
  ModificationEnAttente,
  SuperAttempt,
  NewContentReview,
  PlacementResult,
  Profile,
  Rappel,
  RappelPublic,
  Recette,
  SkillProgress,
  Teacher,
  UserRole,
  ControlePrevu,
  Devoir,
  NouveauControle,
  ResultatTestControle,
  Ressenti,
  NoteProf,
  ObjectifPeriode,
  ChampsCompteRendu,
  CompteRendu,
  DevoirSujet,
  AvanceeMentorat,
  Mentorat,
  RaisonBilan,
  SuiteBilan,
  VerdictMentorat,
  PlanRevision,
  AncienEleve,
  AncienProf,
  AvisCours,
} from '@/types/domain'
import type { SchoolLevel } from '@/types/content'

/** Session complete d'un utilisateur connecte. */
export interface Session {
  profile: Profile
  progress: ProgressMap
  /** Competence visee, definie par le test de positionnement. */
  objectifSkillId: string | null
  placement: PlacementResult | null
  bookings: Booking[]
  attempts: ExerciseAttempt[]
  /** Revision espacee des cartes defi, par identifiant de carte (migration 0014). */
  defis: DefiProgressMap
  /** Passages des super exercices, du plus recent au plus ancien (migration 0016). */
  superAttempts: SuperAttempt[]
  /** Devoirs de l'eleve, tous professeurs confondus (migration 0027). */
  devoirs: Devoir[]
  /** Objectifs de periode de l'eleve (migration 0027). */
  objectifs: ObjectifPeriode[]
  /** Controles de classe annonces par l'eleve, le plus proche d'abord (migration 0036). */
  controles: ControlePrevu[]
  /** Plan de revision en cours apres un sujet (0052) ; absent avant la migration. */
  planRevision?: PlanRevision | null
}

/**
 * Inscription par email : l'identite seulement.
 *
 * Niveau scolaire, date de naissance et email parent ne sont PAS demandes ici.
 * Quand la confirmation d'email est active, `auth.signUp` cree le compte sans
 * ouvrir de session : toute ecriture dans `profiles` partirait alors sans JWT,
 * filtree par le RLS. Ces champs sont donc completes sur /bienvenue, une fois
 * connecte, exactement comme pour un compte Google. Une seule implementation de
 * la regle des 15 ans, et aucune date de naissance de mineur dans les
 * metadonnees d'authentification, que Supabase recopie dans le JWT.
 */
export interface SignUpInput {
  role: UserRole
  prenom: string
  nom: string
  email: string
  motDePasse: string
}

/** Champs que l'ecran /bienvenue complete apres la premiere connexion. */
export interface ProfileCompletion {
  role: UserRole
  prenom: string
  nom: string
  niveau_scolaire: SchoolLevel | null
  /** Voie et maths en 1re et en terminale ; absent ou vide ailleurs (parcoursPourLaClasse). */
  parcours?: ParcoursLycee
  date_naissance: string | null
  email_parent: string | null
}

export interface Catalog {
  teachers: Teacher[]
  slots: AvailabilitySlot[]
  /** Offres de cours actives des professeurs verifies (et les siennes). */
  offers: CourseOffer[]
}

/** Creneau a ouvrir, avant que le serveur ne lui attribue son identifiant. */
export type NewSlot = Omit<AvailabilitySlot, 'id' | 'places_prises' | 'offer_id' | 'reserve_suivi'> & {
  offer_id?: string | null
  reserve_suivi?: boolean
  /** A qui le creneau est ouvert (0053) ; « mentores » passe aussi par reserve_suivi. */
  ouvert_a?: 'tous' | 'anciens' | 'mentores'
}

/**
 * Un profil est incomplet tant qu'il manque de quoi construire un parcours.
 * Google ne fournit ni niveau scolaire, ni date de naissance, ni email parent :
 * sans ce controle, impossible d'appliquer la regle des 15 ans a un compte
 * cree par OAuth.
 */
export function isProfileComplete(profile: Profile): boolean {
  if (!profile.prenom.trim()) return false
  if (profile.role !== 'eleve') return true
  return Boolean(profile.niveau_scolaire) && Boolean(profile.date_naissance)
}

/** Ce que le serveur a enregistre apres une reponse d'exercice (sprint 6). */
export interface ReponseEnregistree {
  correction: Correction
  /** La ligne de progression de la competence, telle qu'ecrite. */
  ligne: SkillProgress
  /** La competence vient d'etre acquise (niveau 4) par cette reponse. */
  vientDEtreAcquise: boolean
  /** Cette reponse etait un controle d'une competence acquise (ou la verification d'une supposee). */
  controle: IssueControle
  /** Exercices faits : le super exercice de la competence reste a reussir. */
  attendEpreuve: boolean
  /** Juste, mais l'exercice a ete rate il y a moins de 24 h : la reussite ne compte pas encore. */
  nonComptee: boolean
  /** Erreur hors controle : la competence reste acquise, controle avance au lendemain. */
  rappelAvance: boolean
  tentative: ExerciseAttempt
}

/** Ce que le serveur a enregistre apres un super exercice rendu (sprint 6). */
export interface SuperRendu {
  /** La correction de chaque question, par cle (q1, q2...). */
  corrections: Record<string, Correction>
  passage: SuperAttempt
  /** La ligne de la porteuse quand son niveau change, null sinon. */
  ligne: SkillProgress | null
  vientDEtreAcquise: boolean
}

export interface DataRepository {
  // --- Authentification ---------------------------------------------------

  /** Session courante, ou null si personne n'est connecte. */
  getSession(): Promise<Session | null>
  /**
   * Notifie les changements d'authentification (connexion, deconnexion,
   * rafraichissement de jeton, retour de redirection OAuth). Rend la fonction
   * de desabonnement.
   */
  onAuthChange(handler: (session: Session | null) => void): () => void
  /** Redirige vers Google. Le retour repasse par `onAuthChange`. */
  signInWithGoogle(): Promise<void>
  signInWithPassword(email: string, motDePasse: string): Promise<Session>
  /**
   * Cree le compte. Rend la session ouverte, ou `null` quand le compte attend la
   * confirmation de son adresse : aucune session n'existe alors, et l'ecran doit
   * le dire au lieu de faire comme si l'utilisateur etait connecte.
   */
  signUp(input: SignUpInput): Promise<Session | null>
  /**
   * Renvoie le lien de confirmation d'une inscription par email. Ne dit pas si
   * l'adresse a un compte : la reponse est la meme dans les deux cas.
   */
  resendConfirmation(email: string): Promise<void>
  signOut(): Promise<void>
  /** Complete un profil cree par OAuth ou par email (ecran /bienvenue). */
  completeProfile(completion: ProfileCompletion): Promise<Profile>

  // --- Correction ---------------------------------------------------------

  /**
   * Corrige une reponse. En production c'est le serveur qui corrige (Edge
   * Function `corriger`) : l'application n'a pas les reponses. Sans mode, rien
   * n'est enregistre, et le serveur le refuse a un eleve (migration 0023). En mode « positionnement », le serveur garde le verdict :
   * c'est la preuve qu'exige enregistrer_positionnement (migration 0021).
   */
  corriger(exerciseId: string, reponse: string, mode?: 'positionnement'): Promise<Correction>
  /**
   * Une reponse d'exercice (sprint 6) : le serveur la corrige, enregistre la
   * tentative et fait avancer la progression de la competence, puis rend ce
   * qu'il a ecrit. En demonstration, le meme calcul se fait localement.
   */
  repondre(exercise: { id: string; skill_id: string }, reponse: string, dureeS: number): Promise<ReponseEnregistree>
  /**
   * Super exercice rendu (sprint 6) : le serveur corrige toute la copie, compte
   * les points, enregistre le passage et applique la regle de maitrise a la
   * competence porteuse.
   */
  rendreSuper(sx: SuperExercise, reponses: Record<string, string>, dureeS: number): Promise<SuperRendu>

  // --- Sujets d'examen (A12, migration 0045) ------------------------------

  /** Les sujets publies, sans leurs exercices (liste de /annales). */
  getSujets(): Promise<SujetResume[]>
  /** Un sujet, partie lisible seulement : ni reponse, ni corrige, ni grille. */
  getSujet(id: string): Promise<SujetPublic | null>
  /**
   * Les exercices des sujets demandes, reduits a ce que la liste « par theme »
   * range (titre, partie, points, competence et points de chaque etape) :
   * lus dans la partie lisible de `content_sujets`, sans enonce ni reponse.
   * Sujets inconnus omis ; liste vide sans requete pour aucun identifiant.
   */
  getExercicesDesSujets(ids: string[]): Promise<{ id: string; exercices: ExerciceResume[] }[]>
  /** Les passages de l'eleve connecte, du plus recent au plus ancien. */
  getMesPassagesSujets(): Promise<SujetAttempt[]>
  /**
   * Copie rendue : le serveur corrige chaque etape, compte les points et
   * renvoie corriges et grilles. Un sujet ne change aucun niveau.
   * `composition` (mode epreuve, decision D5) : sujet assemble, exercice ->
   * sujet frere d'ou il vient ; `sujetId` est alors la base. En mode guide,
   * `sujetId` est directement le frere de l'exercice.
   */
  rendreSujet(
    sujetId: string,
    mode: 'epreuve' | 'guide',
    exercice: string | null,
    reponses: Record<string, string>,
    dureeS: number,
    composition?: Composition | null,
  ): Promise<SujetRendu>
  /** Auto-evaluation face au corrige, une seule fois par passage. */
  autoEvaluerSujet(passageId: string, coches: Record<string, boolean>): Promise<SujetAttempt>

  // --- Plan de revision apres un sujet (0052, B3 a B5) ---------------------------
  /** L'eleve accepte le plan tire d'un de ses passages ; l'ancien plan se clot. */
  accepterPlanRevision(passageId: string, etapes: string[], notionsParSemaine: number): Promise<PlanRevision>
  terminerPlanRevision(): Promise<void>
  /** Passages et plan d'un eleve, pour son parent ou le professeur qui le suit. */
  getPassagesSujetsEleve(eleveId: string): Promise<SujetAttempt[]>
  getPlanRevisionEleve(eleveId: string): Promise<PlanRevision | null>

  // --- Mutations, une par intention --------------------------------------

  updateProfile(patch: Partial<Profile>): Promise<Profile>
  /**
   * Carte mentale revue : avance l'echeance de revision espacee. Seules
   * review_box, next_review_at et updated_at sont ecrites (migration 0021).
   */
  saveProgress(progress: SkillProgress): Promise<void>
  /** Carte defi retournee : sa boite et sa prochaine echeance. */
  saveDefi(progress: FlashcardProgress): Promise<void>
  /**
   * Cloture du positionnement : le resultat, et la progression initiale en
   * lot. Le serveur n'accepte comme acquises que les competences reussies
   * pendant le test et leurs prerequis.
   */
  savePlacement(result: PlacementResult, progress: SkillProgress[]): Promise<void>
  /**
   * Test d'entree par domaine (migration 0033) : ouvre la session, classe
   * figee ; rend la classe du test et les exercices deja vus.
   */
  commencerPositionnement(): Promise<{ niveau: SchoolLevel; debut: string; vus: string[] }>
  /**
   * Test d'entree commence et pas termine, de moins de 7 jours : sa classe,
   * son debut, les exercices vus avant lui et ses reponses dans l'ordre, pour
   * le reprendre sur un autre appareil ou apres la perte de la sauvegarde
   * locale (sprint C6). Null s'il n'y en a pas.
   */
  reprendrePositionnement(): Promise<{
    niveau: SchoolLevel
    debut: string
    vus: string[]
    reponses: { exercise_id: string; skill_id: string; juste: boolean }[]
  } | null>
  /**
   * Clot le test : le serveur calcule lui-meme ce qui est acquis a partir des
   * reponses qu'il a corrigees, et le rend. `etat` ne sert qu'au mode
   * demonstration, qui n'a pas de serveur.
   */
  terminerPositionnement(
    result: PlacementResult,
    etat: { asked: string[]; correct: string[]; failed: string[] },
  ): Promise<string[]>
  createBooking(slotId: string, skillId: string | null): Promise<Booking>
  deleteBooking(bookingId: string): Promise<void>
  createSlots(slots: NewSlot[]): Promise<AvailabilitySlot[]>

  // --- Professeur v1 (migration 0018) -------------------------------------

  /** Cree (sans id) ou modifie une offre de cours du professeur connecte. */
  saveOffer(offre: NewCourseOffer, id?: string): Promise<CourseOffer>
  deleteOffer(id: string): Promise<void>
  /** Profil public du professeur connecte. */
  saveProfilProf(profil: ProfilProf): Promise<void>
  /** Photo du professeur connecte, deja reduite en JPEG (lib/photo.ts). */
  envoyerPhotoProf(photo: Blob): Promise<void>
  retirerPhotoProf(): Promise<void>
  /** Inscrits d'un creneau du professeur connecte, nommes. */
  getInscrits(slotId: string): Promise<Inscrit[]>
  /** Lien de visio d'une seance, pour son professeur et ses inscrits ; null sinon. */
  getLienVisio(slotId: string): Promise<string | null>

  // --- Seance en temps reel (migration 0029) ---------------------------------
  /** Ce que le professeur montre en ce moment ; null avant le premier envoi. */
  getSeance(slotId: string): Promise<SeanceDirect | null>
  /** Professeur : montre une carte, envoie un exercice, ou retire tout (null). Rend le tour. */
  pousserEnSeance(slotId: string, type: 'carte' | 'exercice' | null, elementId: string | null): Promise<number>
  /** Professeur : toutes les reponses ; eleve : les siennes. */
  getReponsesSeance(slotId: string): Promise<ReponseSeance[]>
  /** Eleve : reponse a l'exercice envoye, corrigee et gardee par le serveur. */
  repondreEnSeance(slotId: string, exerciseId: string, reponse: string): Promise<Correction & { tour: number }>
  /** Appelle `surChangement` a chaque envoi ou reponse ; rend la fonction d'arret. */
  ecouterSeance(slotId: string, surChangement: () => void): () => void
  /** Progression d'un eleve, si elle est partagee avec le professeur connecte ; null sinon. */
  getProgressionEleve(eleveId: string): Promise<ProgressMap | null>

  // --- Compte et accord parental (migration 0011) ------------------------

  /** Vrai si le compte se connecte par mot de passe (et non seulement Google). */
  aUnMotDePasse(): Promise<boolean>
  /**
   * Change le mot de passe apres avoir verifie l'ancien. Rejette si l'ancien
   * est faux : un telephone laisse ouvert ne suffit pas a prendre le compte.
   */
  changerMotDePasse(ancien: string, nouveau: string): Promise<void>
  /**
   * Compte cree avec Google, sans mot de passe : en pose un, pour se connecter
   * aussi dans l'application Android, ou Google refuse la vue web.
   */
  creerMotDePasse(nouveau: string): Promise<void>
  /**
   * Majeur seulement : demande le changement d'adresse a Supabase Auth, qui
   * envoie un lien de confirmation a la nouvelle adresse. Rien ne change avant
   * le clic. Un mineur passe par demanderModification.
   */
  changerEmail(nouvelEmail: string): Promise<void>
  /** Envoie (ou renvoie) au parent l'email de consentement. Rend l'adresse visee. */
  demanderConsentement(): Promise<{ envoye_a: string }>
  /** Mineur : soumet un changement d'email ou de date de naissance au parent. */
  demanderModification(champ: ChampModifiable, valeur: string): Promise<{ envoye_a: string }>
  /** Demandes de modification en attente du parent, pour les afficher. */
  getModificationsEnAttente(): Promise<ModificationEnAttente[]>
  /** Page publique du parent : lit la demande liee au jeton. Sans session. */
  lireAccord(jeton: string): Promise<AccordPublic>
  /** Page publique du parent : accepte ou refuse. Rend l'etat final. */
  repondreAccord(jeton: string, reponse: 'confirmer' | 'refuser'): Promise<AccordPublic['etat']>

  // --- Rappels par email (migration 0017, fonction rappel-revision) -------

  /** Etat du rappel de l'eleve, null s'il n'en a jamais demande. */
  getRappel(): Promise<Rappel | null>
  /**
   * Active le rappel a cette heure. A 15 ans et plus, il part vers l'eleve
   * tout de suite ; avant, une demande d'accord part chez le parent.
   */
  activerRappel(heure: string): Promise<Rappel>
  /** Change l'heure ou met en pause jusqu'a une date (null : reprendre). */
  reglerRappel(reglage: { heure?: string; pause_jusqu_au?: string | null }): Promise<Rappel>
  desactiverRappel(): Promise<Rappel | null>
  // --- Suivi (migration 0020) ---------------------------------------------

  /** Suivis dont le compte est participant (eleve, ou parent d'un eleve suivi). */
  getMesSuivis(): Promise<Suivi[]>
  /** Suivis et demandes du professeur connecte, eleves nommes. */
  getSuivisProf(): Promise<SuiviProf[]>
  demanderSuivi(profId: string): Promise<void>
  /** Le professeur verifie propose un suivi a un eleve visible (0038). */
  proposerSuivi(eleveId: string): Promise<void>
  /** Annuaire du professeur verifie : eleves visibles d'une classe (null : ses classes). */
  getElevesVisibles(classe: string | null): Promise<EleveVisible[]>
  /** Repond a la demande de l'autre : l'eleve a une proposition, le prof a une demande. */
  repondreSuivi(suiviId: string, accepte: boolean): Promise<void>
  terminerSuivi(suiviId: string): Promise<void>
  getMessages(suiviId: string): Promise<MessageSuivi[]>

  // --- Devoirs, objectif de periode, note privee (migration 0027) ----------

  // --- Controles prevus (migration 0036) ---------------------------------

  /** Prevoit (sans id) ou modifie un controle de l'eleve connecte. */
  prevoirControle(controle: NouveauControle, id?: string): Promise<ControlePrevu>
  retirerControle(id: string): Promise<void>
  /** Resultat du test de 15 questions d'un controle (migration 0039). */
  enregistrerTestControle(id: string, resultat: ResultatTestControle): Promise<ControlePrevu>
  /** Le lendemain du controle : ressenti, et la note si l'eleve la donne (0039). */
  noterControle(id: string, ressenti: Ressenti, note: number | null, noteSur: number | null): Promise<void>
  /** Controles a venir d'un eleve, lus par son parent ou son professeur. */
  getControlesEleve(eleveId: string): Promise<ControlePrevu[]>

  /**
   * Comptes rendus de cours lisibles par l'utilisateur (migration 0049) : ceux de
   * ses creneaux pour un professeur, de ses cours pour un eleve, des cours de ses
   * enfants pour un parent. Vide avant 0049.
   */
  getComptesRendus(): Promise<CompteRendu[]>
  /** Le professeur du creneau ecrit (ou reecrit) le compte rendu d'un cours commence. */
  enregistrerCompteRendu(slotId: string, champs: ChampsCompteRendu): Promise<CompteRendu>
  /** Un mot personnel pour un eleve du cours (0053, C3) : lu par lui et son parent seulement. */
  ecrireMotEleve(slotId: string, eleveId: string, mot: string): Promise<void>
  /** Les mots lisibles : les siens (eleve), ceux de ses enfants (parent), ceux qu'il a ecrits (professeur). */
  getMotsEleves(): Promise<{ slot_id: string; eleve_id: string; mot: string }[]>

  /** Mentorats lisibles (0050) : les siens pour un mentor ou un eleve, ceux de ses enfants pour un parent. Vide avant 0050. */
  getMentorats(): Promise<Mentorat[]>
  /** Le mentor d'un suivi actif propose un mentorat, avec 1 a 3 objectifs ; rend son identifiant. */
  proposerMentorat(suiviId: string, objectifs: string[]): Promise<string>
  /** Le parent (avant 15 ans) ou l'eleve (15 ans et plus) accepte ou refuse. */
  repondreMentorat(mentoratId: string, accepte: boolean): Promise<void>
  /** L'eleve, son parent ou le mentor arrete le mentorat. */
  terminerMentorat(mentoratId: string): Promise<void>
  /** L'eleve ecrit (ou reecrit) son point de la semaine en cours ; rend le numero de la semaine. */
  ecrirePointMentorat(mentoratId: string, texte: string): Promise<number>
  repondrePointMentorat(mentoratId: string, semaine: number, texte: string): Promise<void>
  ecrireBilanMentorat(mentoratId: string, semaine: 3 | 6 | 9, texte: string): Promise<void>
  /** 0056 : le mentor fixe (ou remplace) l'objectif d'un rang, 1 a 3, rattache a 1 a 6 notions du graphe. */
  fixerObjectifMentorat(mentoratId: string, rang: number, objectif: ObjectifAFixer): Promise<void>
  /** 0056 : le mentor retire un objectif ; il en reste toujours un. */
  retirerObjectifMentorat(mentoratId: string, rang: number): Promise<void>
  /** 0056 : l'eleve ecrit sa semaine (avancee, ressenti, point, avis avant un bilan) ; un champ absent garde l'ancien. Rend la semaine. */
  ecrireSemaineMentorat(mentoratId: string, champs: ChampsSemaineMentorat): Promise<number>
  /** 0056 : le bilan structure du mentor (verdict par objectif, raisons, suite, avancement fige). */
  ecrireBilanStructure(mentoratId: string, semaine: 3 | 6 | 9, bilan: BilanAEcrire): Promise<void>

  /** Devoirs d'un eleve, lus par son professeur ou son parent. */
  getDevoirsEleve(eleveId: string): Promise<Devoir[]>
  /** Le prof d'un suivi actif donne (ou redonne, nouvelle echeance) une competence a travailler. */
  donnerDevoir(eleveId: string, skillId: string, echeance: string): Promise<Devoir>
  retirerDevoir(devoirId: string): Promise<void>
  /** Devoirs d'entrainement d'un eleve (0049) : lus par lui, son parent, son professeur. Vide avant 0049. */
  getDevoirsSujetsEleve(eleveId: string): Promise<DevoirSujet[]>
  /** Le prof d'un suivi actif donne (ou redonne, nouvelle echeance) un sujet a faire. */
  donnerDevoirSujet(eleveId: string, sujetId: string, echeance: string): Promise<DevoirSujet>
  getObjectifsEleve(eleveId: string): Promise<ObjectifPeriode[]>
  /** Remplace l'objectif en cours de ce prof pour cet eleve. */
  fixerObjectif(eleveId: string, texte: string, echeance: string): Promise<ObjectifPeriode>
  retirerObjectif(objectifId: string): Promise<void>
  /** Note privee du prof connecte sur cet eleve, ou null. */
  getNoteProf(eleveId: string): Promise<NoteProf | null>
  enregistrerNoteProf(eleveId: string, texte: string): Promise<NoteProf>
  envoyerMessage(suiviId: string, texte: string): Promise<MessageSuivi>
  /** Relie le jeton de ce telephone au compte connecte (notifications poussees, E4). */
  enregistrerAppareil(jeton: string): Promise<void>

  // --- Mentorat et cours ponctuels (0053, R13 et R14) --------------------------------------
  /** Le fil est lu : sa pastille de non-lus s'eteint. */
  marquerFilLu(suiviId: string): Promise<void>
  /** Messages des autres arrives apres la derniere lecture, par fil. */
  getNonLus(): Promise<{ suivi_id: string; non_lus: number }[]>
  getAnciensEleves(): Promise<AncienEleve[]>
  getAnciensProfs(): Promise<AncienProf[]>
  /** Proposer un mentorat a un ancien eleve (0053) : ouvre ou rouvre le suivi qui le porte. */
  proposerMentoratAncien(eleveId: string, objectifs: string[]): Promise<string>
  /** Les avis lisibles : les siens pour un eleve, ceux qu'il a recus pour un professeur. */
  getAvisCours(): Promise<AvisCours[]>
  noterCours(creneauId: string, note: number, commentaire: string | null): Promise<void>
  /** Cours finis depuis moins de 14 jours, pas encore notes. */
  getCoursANoter(): Promise<{ creneau_id: string; prof_id: string; nom_court: string; start_at: string }[]>
  /** Moyenne publique d'un professeur, null sous 3 avis. */
  getNoteMoyenneProf(profId: string): Promise<{ moyenne: number; nombre: number } | null>
  signalerMessage(messageId: string): Promise<void>

  // --- Espace parent (migration 0019) --------------------------------------

  /** Rattache au compte parent les enfants dont il a confirme le consentement. Rend leur nombre. */
  rattacherEnfants(): Promise<number>
  getEnfants(): Promise<Enfant[]>
  /** Active ou coupe le resume hebdomadaire d'un enfant. */
  reglerRapport(lienId: string, actif: boolean): Promise<void>
  /** Reponses aux exercices d'un eleve lisible (soi, son enfant, son eleve qui partage). */
  getTentativesEleve(eleveId: string): Promise<ExerciseAttempt[]>
  /** Reponses et corriges des exercices d'une competence, pour un parent rattache. */
  getCorrigesParent(skillId: string): Promise<CorrigeParent[]>
  /** Toutes les donnees d'un eleve lisible, pour l'export RGPD. */
  exporterDonnees(eleveId: string): Promise<Record<string, unknown>>
  /** Suppression definitive : son propre compte, ou celui d'un enfant rattache. */
  supprimerCompte(eleveId?: string): Promise<void>
  /** Lien de desinscription du resume hebdomadaire (sans compte). */
  lireLienRapport(jeton: string): Promise<{ actif: boolean; prenom: string }>
  desinscrireRapport(jeton: string): Promise<{ actif: boolean; prenom: string }>

  /** Page publique /rappels/:jeton : lit le rappel vise. Sans session. */
  lireLienRappel(jeton: string): Promise<RappelPublic>
  /** Page publique : accepte les rappels, ou ne plus les recevoir. Rend l'etat final. */
  repondreLienRappel(jeton: string, reponse: 'confirmer' | 'desinscrire'): Promise<RappelPublic['etat']>

  // --- Lectures -----------------------------------------------------------

  getCatalog(): Promise<Catalog>

  // --- Recette du contenu ------------------------------------------------

  /** Le compte est-il relecteur, et ses verdicts deja rendus. */
  getRecette(): Promise<Recette>
  /**
   * Rend (ou change) un verdict. Un seul par relecteur et par element : le
   * nouveau remplace l'ancien, et redevient a reporter par scripts/recette.py.
   */
  saveReview(review: NewContentReview): Promise<ContentReview>
}

/**
 * Erreur d'ecriture remontee aux ecrans.
 *
 * L'etat local avance avant la confirmation du serveur. Si une ecriture echoue,
 * l'eleve doit l'apprendre : il a peut-etre travaille pour rien. On ne corrige
 * jamais silencieusement.
 */
export class RepositoryError extends Error {
  constructor(
    message: string,
    readonly cause?: unknown,
    /**
     * Vrai quand la base a refuse au nom d'une regle (creneau complet, deja
     * reserve), et non a cause d'une panne. L'ecran ne doit pas alors renvoyer
     * l'eleve verifier sa connexion : il n'y a rien a reparer de son cote.
     */
    readonly refus = false,
  ) {
    super(message)
    this.name = 'RepositoryError'
  }
}

/** Objectif concret d'un mentorat (0056). */
export interface ObjectifAFixer {
  visee: string
  notions: string[]
  titre: string
  pourquoi: string | null
}

export interface ChampsSemaineMentorat {
  avancee?: AvanceeMentorat
  ressenti?: number
  point?: string
  avis?: VerdictMentorat
  avisTexte?: string
}

export interface BilanAEcrire {
  texte: string
  verdicts: Record<string, VerdictMentorat>
  raisons: RaisonBilan[]
  suite: SuiteBilan | null
  avancements: Record<string, number>
}
