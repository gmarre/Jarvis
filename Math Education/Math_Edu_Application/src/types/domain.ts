// Types de l'etat eleve : ce qui vivra en base Supabase (cf. CLAUDE.md, section
// 6 "Modele de donnees"). Le contenu pedagogique, lui, reste en JSON versionne
// et vit dans `types/content.ts`.

import type { SchoolLevel } from './content'
import type { OptionMaths, SerieTechno, VoieLycee } from '@/lib/parcoursLycee'

export type UserRole = 'eleve' | 'prof' | 'parent'

/** Table `profiles`. */
export interface Profile {
  id: string
  role: UserRole
  prenom: string
  nom: string
  email: string
  niveau_scolaire: SchoolLevel | null
  /** Voie et maths en 1re et en terminale (migration 0041, lib/parcoursLycee.ts) ; null et vide sinon. */
  voie_lycee: VoieLycee | null
  serie_techno: SerieTechno | null
  options_maths: OptionMaths[]
  date_naissance: string | null
  email_parent: string | null
  /** Null tant que le parent n'a pas confirme (RGPD mineurs, < 15 ans). */
  consentement_parental_at: string | null
  /** Le parent a refuse le consentement (migration 0026) : travail bloque, compte supprime a 30 jours. */
  consentement_refuse_le: string | null
  /**
   * Moment ou le role a ete fixe (migration 0010). Null : compte Google qui
   * n'a pas encore complete son profil, il peut encore choisir son role, une fois.
   */
  role_choisi_le: string | null
  cree_le: string
  /** Preferences de confidentialite, ecran Profil. */
  partage_progression_prof: boolean
  /** Montre dans l'annuaire des professeurs (0038), avec l'accord du parent avant 15 ans. */
  visible_profs: boolean
  resume_hebdo_parent: boolean
  rappels_revision: boolean
  abonnement: Abonnement | null
  /** Chemins de /parcours choisis (lettres de domaine), migration 0012. */
  chemins_choisis: string[]
  /** Seances visees par semaine, 2 a 5 (migration 0017). */
  rythme_jours: number
  /** Jours de travail choisis, 1 lundi a 7 dimanche ; les rappels ne partent que ces jours-la. */
  jours_travail: number[]
  /** Ambiance choisie (migration 0037) ; null = le defaut selon la classe (lib/themes.ts). */
  theme: ThemeId | null
  /** Tableau de bord de /travail (migration 0037) ; null = Complet. */
  tableau: TableauId | null
}

/** Les cinq ambiances (decision de Gauthier du 3 novembre 2026). */
export type ThemeId = 'clair' | 'nuit' | 'vif' | 'lagon' | 'foret' | 'cahier' | 'ardoise' | 'contraste'

/** Les quatre tableaux de bord de /travail. */
export type TableauId = 'complet' | 'essentiel' | 'progres' | 'semaine'

/** Rappel de travail par email (migration 0017), ecrit par le serveur seul. */
export interface Rappel {
  destinataire: string
  /** Avant 15 ans, le rappel va au parent, qui l'a accepte. */
  pour_parent: boolean
  /** « 17:00 ». */
  heure: string
  etat: 'en_attente' | 'actif' | 'arrete'
  motif_arret: 'eleve' | 'desinscription' | 'sans_effet' | 'refus' | null
  pause_jusqu_au: string | null
}

/** Suivi d'un eleve par un professeur (migration 0020). */
export interface Suivi {
  id: string
  prof_id: string
  eleve_id: string
  etat: 'demande' | 'actif' | 'refuse' | 'termine'
  /** Qui a fait le premier pas (0038) : l'autre repond. */
  demande_par: 'eleve' | 'prof'
  demande_le: string
  accepte_le: string | null
  termine_le: string | null
}

/** Un suivi vu par son professeur, eleve nomme (mes_suivis_prof). */
export interface SuiviProf {
  suivi_id: string
  eleve_id: string
  prenom: string
  niveau_scolaire: string | null
  etat: Suivi['etat']
  partage: boolean
  demande_le: string
  demande_par: Suivi['demande_par']
}

/** Un eleve de l'annuaire du professeur (eleves_visibles, 0038) : ni nom, ni photo. */
export interface EleveVisible {
  eleve_id: string
  prenom: string
  niveau_scolaire: string | null
  /** Jusqu'a trois domaines a travailler, du plus faible au moins faible ; vide sans test d'entree. */
  domaines: string[]
  /** Suivi deja noue avec ce professeur, s'il y en a un. */
  etat_suivi: Suivi['etat'] | null
  demande_par: Suivi['demande_par'] | null
}

/** Un message du fil d'un suivi, lu par le professeur, l'eleve et son parent. */
export interface MessageSuivi {
  id: string
  suivi_id: string
  auteur_id: string | null
  texte: string
  cree_le: string
  signale_le: string | null
}

/** Un enfant rattache au compte parent (migration 0019, mes_enfants). */
export interface Enfant {
  lien_id: string
  eleve_id: string
  prenom: string
  niveau_scolaire: string | null
  rapport_hebdo: boolean
}

/** Reponse et corrige d'un exercice, rendus au seul parent rattache (corriges_pour_parent). */
export interface CorrigeParent {
  exercise_id: string
  answer: { value: string | number | boolean; unit?: string | null; accepted?: (string | number)[] }
  solution_steps: string[]
  misconceptions: Record<string, string | null>
}

/** Ce que voit le parent (ou le destinataire) sur /rappels/:jeton, sans compte. */
export interface RappelPublic {
  prenom: string
  etat: 'en_attente' | 'actif' | 'arrete' | 'expire'
  heure: string
  /** Lien d'accord envoye au parent, plutot que lien de desinscription d'un rappel. */
  accord: boolean
}

/** Ce qu'un mineur ne change qu'avec l'accord de son parent (migration 0011). */
export type ChampModifiable = 'date_naissance' | 'email' | 'niveau_scolaire' | 'visible_profs'

/** Demande de modification envoyee au parent, pas encore tranchee. */
export interface ModificationEnAttente {
  id: string
  champ: ChampModifiable
  nouvelle_valeur: string
  email_parent: string
  cree_le: string
  expire_le: string
}

/** Ce que la page publique /accord/:jeton montre au parent. */
export interface AccordPublic {
  type: 'consentement' | 'modification'
  /** Eleve de 15 ans ou plus : le lien invite le parent, sans accord exige (A4). */
  invitation?: boolean
  /** Adresse qui a recu le lien (consentement ou invitation) : pre-remplie pour creer l'espace parent. */
  email_parent?: string
  prenom: string
  champ: ChampModifiable | null
  nouvelle_valeur: string | null
  etat: 'en_attente' | 'confirme' | 'expire' | 'annule'
}

export interface Abonnement {
  prix_mensuel: number
  engagement_mois: number
  actif: boolean
  jour_renouvellement: number
}

/**
 * Statut d'une competence pour un eleve donne.
 * - `locked` : au moins un prerequis n'est pas maitrise.
 * - `available` : tous les prerequis sont maitrises, jamais travaillee.
 * - `in_progress` : commencee, seuil de maitrise pas encore atteint.
 * - `mastered` : seuil de maitrise atteint.
 */
export type SkillStatus = 'locked' | 'available' | 'in_progress' | 'mastered'

/** Table `super_attempts` (migration 0016) : un passage d'un super exercice. */
export interface SuperAttempt {
  id: string
  super_id: string
  skill_id: string
  score: number
  total: number
  reussi: boolean
  reponses: Record<string, { reponse: string; juste: boolean }>
  duree_s: number
  created_at: string
}

/** Table `flashcard_progress` (migration 0014) : revision espacee d'une carte defi. */
export interface FlashcardProgress {
  card_id: string
  skill_id: string
  /** Boite de Leitner, 1 (demain) a 5 (dans un mois). Voir lib/defis.ts. */
  box: number
  next_review_at: string
  reviews: number
  /** Derniere reponse de l'eleve : « je savais » ou non. */
  last_knew: boolean
  updated_at: string
}

/** Table `skill_progress`. */
export interface SkillProgress {
  skill_id: string
  status: SkillStatus
  /**
   * Les `out_of` dernieres tentatives, de la plus ancienne a la plus recente.
   * C'est la fenetre glissante sur laquelle se juge la maitrise. En base, elle
   * sera recalculable depuis `exercise_attempts` : on la stocke ici pour eviter
   * une requete a chaque affichage.
   */
  recent: boolean[]
  /** Reussites dans la fenetre courante. Derive de `recent`. */
  score: number
  /** Taille de la fenetre courante. Derive de `recent`. */
  attempts: number
  /**
   * Echeance de relecture de la carte mentale (Leitner), null si rien a
   * revoir. Distincte des controles de la competence (`prochain_controle`).
   */
  next_review_at: string | null
  /** Rang Leitner de la carte : 0 = jamais revue, puis J+1, J+3, J+7, J+21. */
  review_box: number
  updated_at: string | null
  /** Niveau de maitrise de 0 a 5 (lib/maitrise.ts, migration 0013). */
  niveau: 0 | 1 | 2 | 3 | 4 | 5
  /** Exercices differents reussis depuis la derniere ouverture. */
  exercices_reussis: string[]
  /** Controles reussis d'affilee au niveau 4. */
  controles_reussis: number
  /** Date du prochain controle de la competence, null si aucun. */
  prochain_controle: string | null
  /** Acquise par le test d'entree : controles plus espaces. */
  valide_par_test: boolean
  /** Supposee acquise au test d'entree, sans y avoir ete posee (migration 0033). */
  suppose?: boolean
}

/** Table `exercise_attempts`. */
export interface ExerciseAttempt {
  id: string
  exercise_id: string
  skill_id: string
  answer: string
  is_correct: boolean
  duration_s: number
  created_at: string
}

/** Resultat d'un test de positionnement, ecran 2. */
export interface PlacementResult {
  questions_posees: number
  competences_maitrisees: number
  competences_totales: number
  /** Competences a reparer en priorite, de la plus profonde a la plus proche. */
  lacunes_racines: string[]
  /** Competence visee, generalement du niveau scolaire de l'eleve. */
  objectif_skill_id: string
  estimation_semaines: number
}

export interface Teacher {
  id: string
  prenom: string
  nom_court: string
  titre: string
  note: number
  nb_cours: number
  /** Domaines du DAG couverts par ce professeur. */
  domaines: string[]
  /** Profil public (migration 0018). */
  experience: string
  methode: string
  /** Classes enseignees (CP a terminale). */
  niveaux: string[]
  /** Ville du professeur (0042), libre ; vide s'il ne l'a pas dite. */
  ville: string
  /** Verifie par l'administrateur : seul un professeur verifie est visible des eleves. */
  verifie: boolean
  /** Adresse publique de la photo validee par l'administrateur (0028, 0031), null sans photo. */
  photo_url: string | null
  /** Photo envoyee, en attente de validation (0031) : montree au seul professeur. */
  photo_attente_url: string | null
}

/** Ce que le professeur ecrit de son profil public. */
/** Ce que le professeur montre pendant la seance (migration 0029). */
export interface SeanceDirect {
  slot_id: string
  /** Augmente a chaque envoi : une reponse vaut pour un tour. */
  tour: number
  element_type: 'carte' | 'exercice' | null
  element_id: string | null
  pousse_le: string
}

/** Reponse d'un eleve pendant la seance, corrigee par le serveur. */
export interface ReponseSeance {
  id: string
  slot_id: string
  tour: number
  eleve_id: string
  exercise_id: string
  reponse: string
  juste: boolean
  cree_le: string
}

export type ProfilProf = Pick<Teacher, 'titre' | 'experience' | 'methode' | 'niveaux' | 'domaines'> & {
  /** Envoyee seulement si elle change : un profil s'enregistre aussi avant la migration 0042. */
  ville?: string
}

/** Table `course_offers` (migration 0018) : un type de cours propose par un professeur. */
export interface CourseOffer {
  id: string
  prof_id: string
  titre: string
  description: string
  skill_ids: string[]
  niveau: string
  /** 30 a 120 minutes. */
  duree_min: number
  /** 3 eleves au plus. */
  places: number
  /** Prix affiche, non encaisse pendant la beta. */
  prix_eur: number
  active: boolean
}

export type NewCourseOffer = Omit<CourseOffer, 'id' | 'prof_id'>

/** Un eleve inscrit a un creneau, vu par son professeur (inscrits_du_creneau). */
export interface Inscrit {
  eleve_id: string
  prenom: string
  /** L'eleve partage sa progression : le professeur peut voir son graphe. */
  partage: boolean
  skill_id: string | null
}

/** Table `availability_slots`. */
export interface AvailabilitySlot {
  id: string
  prof_id: string
  /** ISO 8601. */
  start_at: string
  duree_min: number
  /** Max 3 eleves par cours (cf. CLAUDE.md section 2). */
  capacite: number
  places_prises: number
  prix_eur: number
  domaines: string[]
  /** Offre de cours dont le creneau est issu (migration 0018), null pour un cours libre. */
  offer_id: string | null
  /** Reserve aux eleves suivis par ce professeur (migration 0020). */
  reserve_suivi: boolean
}

/** Table `bookings`. */
export interface Booking {
  id: string
  slot_id: string
  eleve_id: string
  /** Competence sur laquelle la seance est preparee. */
  skill_id: string | null
  cree_le: string
  paid_at: string | null
}

/** Table `content_reviews` : verdict de recette sur un exercice ou une carte. */
export type ReviewItemType = 'exercise' | 'mindmap'
export type ReviewVerdict = 'accepte' | 'invalide'

export interface ContentReview {
  item_type: ReviewItemType
  item_id: string
  verdict: ReviewVerdict
  /** Obligatoire pour un refus : c'est ce que lira celui qui corrige. */
  commentaire: string
  /** ISO 8601. */
  mis_a_jour_le: string
  /** Pose par scripts/recette.py une fois le verdict reporte dans le contenu. */
  traite_le: string | null
}

/** Ce que l'ecran de recette envoie. */
export type NewContentReview = Pick<ContentReview, 'item_type' | 'item_id' | 'verdict' | 'commentaire'>

/** Etat de recette du compte connecte. */
export interface Recette {
  /** Le compte figure dans content_reviewers. Sinon, rien de la recette ne s'affiche. */
  relecteur: boolean
  reviews: ContentReview[]
}

/**
 * Compte rendu d'un cours (migration 0049, R9 P3) : ecrit par le professeur du
 * creneau une fois le cours commence, lu par les inscrits et leurs parents.
 */
export interface CompteRendu {
  slot_id: string
  prof_id: string
  travaille: string
  a_revoir: string | null
  devoir: string | null
  cree_le: string
  modifie_le: string
}

/** Ce que le professeur ecrit dans un compte rendu. */
export interface ChampsCompteRendu {
  travaille: string
  a_revoir: string | null
  devoir: string | null
}

/**
 * Devoir d'entrainement (migration 0049, R9 P4) : un sujet entier (devoir blanc,
 * sujet d'examen) a faire avant une date, donne par le professeur d'un suivi
 * actif. A part des devoirs de competence, qui pilotent le plan du jour.
 */
export interface DevoirSujet {
  id: string
  prof_id: string
  eleve_id: string
  sujet_id: string
  exercice: string | null
  /** « 2026-12-02 ». */
  echeance: string
  cree_le: string
}

/**
 * Mentorat, formule A (migration 0050, M1) : un mentor verifie suit un eleve
 * 9 semaines, avec 1 a 3 objectifs, un point par semaine et trois bilans.
 */
export interface Mentorat {
  id: string
  suivi_id: string
  prof_id: string
  eleve_id: string
  etat: 'propose' | 'actif' | 'refuse' | 'termine'
  propose_le: string
  /** « 2026-11-24 » : la semaine 1 commence ce jour-la. Null avant l'accord. */
  debut: string | null
  accepte_le: string | null
  termine_le: string | null
  objectifs: ObjectifMentorat[]
  semaines: SemaineMentorat[]
  bilans: BilanMentorat[]
}

/**
 * Un objectif du mentorat. Depuis 0056 (espace Mentorat v2, 3 decembre 2026),
 * il se rattache au graphe : notion visee, 1 a 6 notions, titre, etat. Les
 * objectifs d'avant 0056 n'ont que `texte` : ils restent affiches en liste.
 */
export interface ObjectifMentorat {
  rang: number
  /** Avant 0056 : l'objectif en texte libre ; depuis : « pourquoi ça compte ». */
  texte: string
  skill_id?: string | null
  notions?: string[] | null
  titre?: string | null
  etat?: EtatObjectifMentorat
  fixe_le?: string | null
  atteint_le?: string | null
}

export type EtatObjectifMentorat = 'en_cours' | 'atteint' | 'en_partie' | 'pas_atteint' | 'abandonne'
export type VerdictMentorat = 'atteint' | 'en_partie' | 'pas_atteint'
export type AvanceeMentorat = 'bien' | 'un_peu' | 'bloque'
export type RaisonBilan = 'classe_ancienne' | 'moins_de_temps' | 'trop_difficile' | 'pas_assez_exercices' | 'objectif_trop_large' | 'autre'
export type SuiteBilan = 'garder' | 'passer' | 'reduire' | 'rythme'

export interface SemaineMentorat {
  semaine: number
  point: string | null
  point_le: string | null
  reponse: string | null
  reponse_le: string | null
  /** 0056 : comment j'avance, mon ressenti avec mon mentor (1 a 4, lu par le mentor et le parent), mon avis avant un bilan. */
  avancee?: AvanceeMentorat | null
  ressenti?: number | null
  avis_verdict?: VerdictMentorat | null
  avis_texte?: string | null
}

export interface BilanMentorat {
  semaine: 3 | 6 | 9
  texte: string
  ecrit_le: string
  /** 0056 : verdict par objectif ({"1": "atteint"}), raisons, suite, avancement fige ({"1": 56}). */
  verdicts?: Record<string, VerdictMentorat> | null
  raisons?: RaisonBilan[] | null
  suite?: SuiteBilan | null
  avancements?: Record<string, number> | null
}

/** Competence a travailler avant une date, donnee par le professeur d'un suivi actif (migration 0027). */
export interface Devoir {
  id: string
  prof_id: string
  eleve_id: string
  skill_id: string
  /** « 2026-11-02 ». */
  echeance: string
  cree_le: string
}

/**
 * Controle de classe annonce par l'eleve (migration 0036) : des chapitres
 * (cartes mentales) et les competences qu'il en garde, avant une date. Lu par
 * son parent et le professeur qui le suit.
 */
export interface ControlePrevu {
  id: string
  eleve_id: string
  /** « 2026-11-12 ». */
  date_controle: string
  chapitres: string[]
  competences: string[]
  cree_le: string
  /** Test du controle (migration 0039) : quand il a ete passe, et ce qu'il a trouve. */
  test_fait_le?: string | null
  test_resultat?: ResultatTestControle | null
  /** Le lendemain : comment il s'est passe (0039). */
  ressenti?: 'bien' | 'moyen' | 'difficile' | null
  note?: number | null
  note_sur?: number | null
  ressenti_le?: string | null
}

/** Ce que garde le test de 15 questions d'un controle (lib/testControle.ts). */
export interface ResultatTestControle {
  /** Competences reussies pendant le test. */
  reussies: string[]
  /** Competences ratees ou « je ne sais pas encore ». */
  ratees: string[]
  /** Les racines trouvees : ratees, et dont les prerequis testes sont reussis. */
  racines: string[]
}

export type Ressenti = NonNullable<ControlePrevu['ressenti']>

/** Ce que l'eleve saisit pour prevoir ou modifier un controle. */
export type NouveauControle = Pick<ControlePrevu, 'date_controle' | 'chapitres' | 'competences'>

/** Objectif de periode fixe ensemble, lu par l'eleve, son parent et le prof (migration 0027). */
export interface ObjectifPeriode {
  id: string
  prof_id: string
  eleve_id: string
  texte: string
  echeance: string
  modifie_le: string
}

/** Note privee du professeur sur un eleve : lue par ce professeur seul (migration 0027). */
export interface NoteProf {
  eleve_id: string
  texte: string
  modifie_le: string
}

/**
 * Plan de revision accepte apres un sujet (devoir blanc, brevet blanc,
 * annales ; migration 0052, retours du 25 novembre 2026, B3 et B4).
 */
export interface PlanRevision {
  id: string
  eleve_id: string
  passage_id: string | null
  sujet_id: string
  /** Competences dans l'ordre ou les travailler. */
  etapes: string[]
  notions_par_semaine: number
  accepte_le: string
  termine_le: string | null
}

// --- Mentorat et cours ponctuels (0053, R13) -----------------------------------------------

/** Un ancien eleve du professeur (au moins un cours fini), sans nom de famille ni photo. */
export interface AncienEleve {
  eleve_id: string
  prenom: string
  niveau_scolaire: string | null
  nb_cours: number
  dernier_cours: string
  /** Etat du dernier mentorat avec lui, ou null. */
  mentorat: Mentorat['etat'] | null
}

/** Un ancien professeur de l'eleve. */
export interface AncienProf {
  prof_id: string
  nom_court: string
  nb_cours: number
  dernier_cours: string
  mentorat: Mentorat['etat'] | null
}

/** Note d'un cours fini, sur 5 etoiles, par un eleve inscrit (une fois, dans les 14 jours). */
export interface AvisCours {
  id: string
  creneau_id: string
  eleve_id: string
  prof_id: string
  note: number
  commentaire: string | null
  cree_le: string
}

/** A qui un creneau est ouvert (0053). */
export type OuvertA = 'tous' | 'anciens' | 'mentores'
