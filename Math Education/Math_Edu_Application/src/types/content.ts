// Types du contenu pedagogique. Ils sont le miroir exact des 3 schemas JSON
// figes avec Marius (`Specifications DAG, Exos, Mindcards/schemas/`).
// Regle : on ne change pas ces types sans changer le schema en face, sinon le
// contrat d'interface qui permet de travailler en parallele saute.

import type { FormeAttendue } from '../../supabase/functions/_shared/correction'

/** Niveaux scolaires, du CP a la Terminale, dans l'ordre du cursus. */
export const SCHOOL_LEVELS = [
  'CP',
  'CE1',
  'CE2',
  'CM1',
  'CM2',
  '6e',
  '5e',
  '4e',
  '3e',
  '2nde',
  '1ere',
  'Terminale',
] as const

export type SchoolLevel = (typeof SCHOOL_LEVELS)[number]

/** Les 3 paliers de difficulte imposes par la roadmap. */
export type ExerciseLevel = 'decouverte' | 'entrainement' | 'maitrise'

/** Determine le composant de saisie et la facon de corriger. */
/** `ordre` : remettre des etapes dans l'ordre (lycee, demonstrations). */
export type ExerciseType = 'numerique' | 'qcm' | 'texte' | 'vrai_faux' | 'ordre'

export type ReviewStatus = 'brouillon' | 'relu_agent' | 'relu_humain' | 'valide'

export interface ProgrammeRef {
  source: string
  quote: string
}

export interface MasteryThreshold {
  /** Nombre de reussites necessaires. */
  required: number
  /** Sur combien de tentatives recentes. */
  out_of: number
}

export interface Skill {
  id: string
  domain: string
  domain_name: string
  label: string
  description: string
  prerequisites: string[]
  difficulty: number
  school_level: SchoolLevel
  validation_test: string
  mastery_threshold: MasteryThreshold
  exercise_ids: string[]
  mindmap_id: string | null
  programme_ref?: ProgrammeRef[]
  /**
   * 1re et terminale seulement (decision du 3 decembre 2026) : les parcours qui
   * etudient la competence. L'eleve ne voit que les noeuds du sien
   * (lib/parcoursLycee.ts) ; la 2nde et le college sont communs a tous.
   */
  parcours?: ParcoursContenu[]
}

/** specialite maths ; maths integrees a l'enseignement scientifique ; tronc commun techno. */
export type ParcoursContenu = 'specialite' | 'integree' | 'techno'

export interface SkillsDag {
  metadata: {
    title: string
    version: string
    scope: string
    updated_at: string
    total_skills: number
    domains: { id: string; name: string; count: number }[]
  }
  skills: Skill[]
}

export interface ExerciseChoice {
  key: string
  text: string
  /** Erreur de raisonnement revelee par ce distracteur. Sert au diagnostic. */
  misconception: string | null
}

export interface ExerciseAnswer {
  value: string | number | boolean
  /** Autres ecritures acceptees, ex. "3/4" et "0,75". */
  accepted?: (string | number)[]
  /** Ecart tolere pour une reponse numerique approchee. */
  tolerance?: number
  unit?: string | null
  /** Reponse texte lue comme de l'algebre (etape 7, correction.ts). */
  forme?: FormeAttendue
  /** Lettres de l'expression, par defaut ["x"]. */
  variables?: string[]
}

export interface Exercise {
  id: string
  skill_id: string
  level: ExerciseLevel
  type: ExerciseType
  /** Markdown leger autorise, formules LaTeX entre $...$. */
  statement: string
  image: string | null
  choices?: ExerciseChoice[]
  answer: ExerciseAnswer
  solution_steps: string[]
  hint: string | null
  estimated_duration_s: number
  review_status: ReviewStatus
  programme_ref: string | null
  /** Methode principale (charte A7). Absente : exercice classique. */
  methode?: Methode | null
}

/**
 * Ce que l'application recoit d'un exercice : tout ce qui s'affiche AVANT la
 * reponse. Ni reponse, ni corrige, ni misconception (elles trahiraient la bonne
 * proposition d'un QCM) : depuis la phase 3, c'est le serveur qui corrige et
 * renvoie ces elements apres coup. Miroir de la table content_exercises.
 */
export interface PublicExercise
  extends Omit<Exercise, 'answer' | 'solution_steps' | 'choices'> {
  choices?: { key: string; text: string }[]
  /** L'unite s'affiche a cote du champ de saisie, avant la reponse. */
  answer_unit: string | null
}

/** Retire d'un exercice complet tout ce que l'eleve ne doit pas voir avant de repondre. */
export function toPublicExercise(exercise: Exercise): PublicExercise {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { answer, solution_steps, choices, ...reste } = exercise
  return {
    ...reste,
    ...(choices ? { choices: choices.map(({ key, text }) => ({ key, text })) } : {}),
    answer_unit: answer.unit ?? null,
  }
}

export interface ExercisesBank {
  metadata: {
    version: string
    scope: string
    updated_at: string
    total_exercises: number
    review_status: ReviewStatus
  }
  exercises: Exercise[]
}

/**
 * Methode d'une explication « Voir autrement » ou d'un exercice (etape A7,
 * validee le 10 novembre 2026). Liste fermee, recopiee des schemas.
 */
export type Methode =
  | 'mots'
  | 'concret'
  | 'image'
  | 'barres'
  | 'exemple_resolu'
  | 'variation'
  | 'plusieurs_methodes'
  | 'probleme_ouvert'
  | 'autocontrole'

/**
 * « Voir autrement » : une autre facon d'expliquer une idee de la lecon,
 * rattachee par le debut exact de sa ligne ### (ou ## pour un probleme ouvert).
 */
export interface Autrement {
  id: string
  idee: string
  methode: Methode
  titre: string
  /** Markdown leger et KaTeX. */
  texte: string
  /** Probleme ouvert seulement : devoilee au toucher, sans correction. */
  reponse?: string | null
  /** SVG deja dessine a la publication (ou reference "figures/<id>"). */
  image?: string | null
  review_status: ReviewStatus
}

export interface Mindmap {
  id: string
  title: string
  domain: string
  skill_ids: string[]
  school_levels: SchoolLevel[]
  review_status: ReviewStatus
  programme_ref: string | null
  /** Markdown hierarchique, rendu en carte mentale par l'application. */
  markdown: string
  /** Explications « Voir autrement » (migration 0044) ; vide avant A8. */
  autrement?: Autrement[]
}

/**
 * Carte defi, recto et verso (sprint 2, point 4). L'eleve s'auto-evalue : le
 * verso n'est pas une reponse a proteger, il voyage avec le contenu public.
 */
export interface Flashcard {
  id: string
  skill_id: string
  /** Question courte, Markdown et KaTeX. */
  recto: string
  /** Reponse, puis le pourquoi en une phrase. Markdown et KaTeX. */
  verso: string
  review_status: ReviewStatus
  /** Methode principale (charte A7). Absente : carte classique. */
  methode?: Methode | null
}

export interface FlashcardsBank {
  metadata: {
    version: string
    scope?: string
    updated_at?: string
    total_flashcards: number
  }
  flashcards: Flashcard[]
}

/**
 * Question d'un super exercice, partie lisible (sprint 2, point 7). La reponse
 * et le corrige restent cote serveur, comme pour un exercice.
 */
export interface SuperQuestion {
  /** q1 a q6. L'identifiant corrige est « <id du super exercice>#<key> ». */
  key: string
  /** Competence evaluee par cette question. */
  skill_id: string
  statement: string
  type: Exercise['type']
  /** Bareme de la question, 1 a 4 points. */
  points: number
  hint?: string | null
  answer_unit?: string | null
  choices?: { key: string; text: string }[]
}

/** Super exercice, partie lisible : un probleme long porte par une competence. */
export interface SuperExercise {
  id: string
  /** Competence porteuse : le super exercice est son epreuve finale. */
  skill_id: string
  /** Competences mobilisees, porteuse comprise. */
  skill_ids: string[]
  school_level: SchoolLevel
  title: string
  /** Enonce commun, avec des donnees a trier (dont des inutiles). */
  contexte: string
  image: string | null
  duree_estimee_min: number
  questions: SuperQuestion[]
  review_status: ReviewStatus
  programme_ref: string | null
}

/** Question complete, telle que dans le contenu Git (reponse comprise). */
export interface SuperQuestionComplete extends Omit<SuperQuestion, 'answer_unit' | 'choices'> {
  choices?: ExerciseChoice[]
  answer: Exercise['answer']
  solution_steps: string[]
}

export interface SuperExerciseComplet extends Omit<SuperExercise, 'questions'> {
  questions: SuperQuestionComplete[]
}

export interface SuperBank {
  metadata: { version: string; scope?: string; updated_at?: string; total_super: number }
  super: SuperExerciseComplet[]
}

/** Retire d'un super exercice complet les reponses, corriges et misconceptions. */
export function toPublicSuper(complet: SuperExerciseComplet): SuperExercise {
  return {
    ...complet,
    questions: complet.questions.map((q) => ({
      key: q.key,
      skill_id: q.skill_id,
      statement: q.statement,
      type: q.type,
      points: q.points,
      hint: q.hint ?? null,
      answer_unit: q.answer.unit ?? null,
      ...(q.choices ? { choices: q.choices.map(({ key, text }) => ({ key, text })) } : {}),
    })),
  }
}

/** Identifiant corrige d'une question : « SX-C012-01#q2 ». */
export function idQuestionSuper(superId: string, key: string): string {
  return `${superId}#${key}`
}

/**
 * Une question vue comme un exercice : la saisie (AnswerInput) et la
 * correction (repository.corriger) la traitent sans cas particulier.
 */
export function questionCommeExercice(sx: SuperExercise, q: SuperQuestion): PublicExercise {
  return {
    id: idQuestionSuper(sx.id, q.key),
    skill_id: q.skill_id,
    level: 'maitrise',
    type: q.type,
    statement: q.statement,
    image: null,
    ...(q.choices ? { choices: q.choices } : {}),
    hint: q.hint ?? null,
    answer_unit: q.answer_unit ?? null,
    estimated_duration_s: 0,
    review_status: sx.review_status,
    programme_ref: sx.programme_ref,
  }
}

export interface MindmapsBank {
  metadata: {
    version: string
    scope: string
    updated_at: string
    total_mindmaps: number
  }
  mindmaps: Mindmap[]
}
