// Sujets d'examen (etape A12, decisions de Gauthier du 10 novembre 2026) :
// le calcul des points et du bilan d'une copie, partage par la fonction
// `rendre-sujet` et par l'application (src/lib/sujet.ts le re-exporte).
//
// Un sujet est fait d'exercices, eux-memes faits de questions. Chaque question
// se corrige par des etapes (au format d'une question de super exercice, donc
// par correction.ts) et, pour ce qui ne se corrige pas seul (redaction,
// construction), par une grille d'auto-evaluation face au corrige.
//
// Regles (PLAN_CONTENU.md, decisions 15 et 19) :
//   - un sujet ne change pas les niveaux de maitrise : il donne un bilan par
//     competence, et les competences a revoir ouvrent la revision ciblee ;
//   - la note affiche les points corriges par Racine, et a part les points
//     que l'eleve s'est donnes face au corrige ; la redaction n'est pas notee ;
//   - en mode guide, un seul exercice est corrige a la fois.
//
// Module pur : aucune lecture, aucune ecriture.

import type { Correction } from './correction.ts'

export type ModeSujet = 'epreuve' | 'guide'

export interface EtapePublique {
  key: string
  /** Null pour une notion hors du graphe (latitude, homothetie...). */
  skill_id: string | null
  statement: string
  type: string
  points: number
  hint?: string | null
  answer_unit?: string | null
  choices?: { key: string; text: string }[]
}

export interface QuestionPublique {
  key: string
  enonce: string
  points: number
  skill_ids: string[]
  hors_dag?: string | null
  /** Points de la grille d'auto-evaluation (la grille elle-meme reste cote serveur). */
  points_grille: number
  etapes: EtapePublique[]
}

export interface ExercicePublic {
  key: string
  titre: string
  points: number
  /** Format 2027 : « automatismes » ou « problemes ». */
  partie?: string | null
  contexte: string
  images: string[]
  questions: QuestionPublique[]
}

export interface CritereGrille {
  critere: string
  points: number
}

/** Corrige et grille d'une question : renvoyes apres la correction seulement. */
export interface CleQuestion {
  exercice: string
  key: string
  corrige: string[]
  grille: CritereGrille[]
}

export interface EtapeSituee {
  etape: EtapePublique
  exercice: string
  question: string
}

/** Les etapes a corriger : tout le sujet, ou un exercice en mode guide. */
export function etapesDuSujet(exercices: ExercicePublic[], exercice?: string | null): EtapeSituee[] {
  return exercices
    .filter((ex) => !exercice || ex.key === exercice)
    .flatMap((ex) => ex.questions.flatMap((q) => q.etapes.map((etape) => ({ etape, exercice: ex.key, question: q.key }))))
}

export interface BilanCompetence {
  skill_id: string
  justes: number
  total: number
  /** Points perdus sur cette competence : ordonne la liste « a revoir ». */
  perdus: number
}

export interface BilanSujet {
  points: number
  total: number
  parCompetence: BilanCompetence[]
  /** Competences avec au moins une etape fausse, la plus couteuse d'abord. */
  aRevoir: string[]
}

export function bilanSujet(etapes: EtapeSituee[], juste: (key: string) => boolean): BilanSujet {
  let points = 0
  let total = 0
  const parCompetence = new Map<string, BilanCompetence>()
  for (const { etape } of etapes) {
    const ok = juste(etape.key)
    total += etape.points
    if (ok) points += etape.points
    if (!etape.skill_id) continue
    const b = parCompetence.get(etape.skill_id) ?? { skill_id: etape.skill_id, justes: 0, total: 0, perdus: 0 }
    b.total += 1
    if (ok) b.justes += 1
    else b.perdus += etape.points
    parCompetence.set(etape.skill_id, b)
  }
  const liste = [...parCompetence.values()]
  const aRevoir = liste
    .filter((b) => b.justes < b.total)
    .sort((a, b) => b.perdus - a.perdus || a.skill_id.localeCompare(b.skill_id))
    .map((b) => b.skill_id)
  return { points, total, parCompetence: liste, aRevoir }
}

/** Cle d'un critere de grille : « exercice.question.rang ». */
export function cleCritere(exercice: string, question: string, rang: number): string {
  return `${exercice}.${question}.${rang}`
}

/**
 * Points que l'eleve s'est donnes face au corrige. Seuls les criteres des
 * questions corrigees comptent ; une cle inconnue est ignoree.
 */
export function pointsAutoEvalues(
  cles: CleQuestion[],
  coches: Record<string, unknown>,
  exercice?: string | null,
): { points: number; total: number; retenues: Record<string, boolean> } {
  let points = 0
  let total = 0
  const retenues: Record<string, boolean> = {}
  for (const q of cles) {
    if (exercice && q.exercice !== exercice) continue
    q.grille.forEach((c, rang) => {
      const cle = cleCritere(q.exercice, q.key, rang)
      const coche = coches[cle] === true
      total += c.points
      if (coche) points += c.points
      retenues[cle] = coche
    })
  }
  return { points, total, retenues }
}

/** La note telle qu'elle s'affiche (decision 19) : jamais une note unique trompeuse. */
export function phraseDeLaNote(corriges: { points: number; total: number }, auto: { points: number; total: number } | null): string {
  const base = `${corriges.points} sur ${corriges.total} corrigés par Racine`
  if (!auto || auto.total === 0) return `${base}. La rédaction n’est pas notée.`
  return `${base}, et ${auto.points} sur ${auto.total} que tu t’es donnés face au corrigé. La rédaction n’est pas notée.`
}

// --- Ce que l'application lit et recoit -----------------------------------------

export interface SujetResume {
  id: string
  /** 'devoir' : devoir blanc d'un chapitre du college (A11, migration 0046), chapitre dans `serie`. */
  examen: 'dnb' | 'eam' | 'bac' | 'devoir'
  serie: string | null
  nature: 'officiel' | 'type'
  school_level: string
  titre: string
  duree_min: number
  calculatrice: boolean
  /** Format 2027 : [{key, duree_min, calculatrice, points}], null avant. */
  parties: { key: string; duree_min: number; calculatrice: boolean; points: number }[] | null
  total_points: number
  inspire_de: string | null
}

export interface SujetPublic extends SujetResume {
  consignes: string
  source: Record<string, unknown>
  programme_ref: string | null
  notions_hors_dag: string[]
  exercices: ExercicePublic[]
}

/** Un passage, tel que la table sujet_attempts le garde. */
export interface SujetAttempt {
  id: string
  sujet_id: string
  mode: ModeSujet
  exercice: string | null
  points_corriges: number
  total_corriges: number
  points_auto: number
  total_auto: number
  auto_evaluation: Record<string, boolean> | null
  auto_le: string | null
  reponses: Record<string, { reponse: string; juste: boolean }>
  bilan: BilanCompetence[]
  duree_s: number
  created_at: string
  /**
   * Sujet assemble (decision D5, migration 0047) : exercice -> sujet frere
   * d'ou il vient, en mode epreuve. Null pour un sujet servi tel quel (et
   * absent avant 0047).
   */
  composition: Composition | null
}

export interface SujetRendu {
  corrections: Record<string, Correction>
  bilan: BilanSujet
  questions: CleQuestion[]
  passage: SujetAttempt
}

// --- Forme complete (source du contenu, demonstration) ---------------------------

/** Une etape telle qu'ecrite dans le contenu : avec sa reponse et son corrige. */
export interface EtapeComplete extends Omit<EtapePublique, 'choices' | 'answer_unit'> {
  choices?: { key: string; text: string; misconception: string | null }[]
  answer: { value: string | number | boolean; unit?: string | null; [k: string]: unknown }
  solution_steps: string[]
}

export interface SujetComplet extends Omit<SujetPublic, 'exercices'> {
  exercices: (Omit<ExercicePublic, 'questions'> & {
    questions: (Omit<QuestionPublique, 'etapes' | 'points_grille'> & {
      etapes: EtapeComplete[]
      corrige: string[]
      grille: CritereGrille[]
    })[]
  })[]
}

/**
 * Ce que publier_contenu (0045) garde lisible : meme coupe, ecrite une fois
 * de plus pour la demonstration. Le test SQL 300 verifie la version serveur.
 */
export function versSujetPublic(s: SujetComplet): SujetPublic {
  return {
    ...s,
    exercices: s.exercices.map((ex) => ({
      ...ex,
      questions: ex.questions.map((q) => ({
        key: q.key,
        enonce: q.enonce,
        points: q.points,
        skill_ids: q.skill_ids,
        hors_dag: q.hors_dag ?? null,
        points_grille: q.grille.reduce((n, c) => n + c.points, 0),
        etapes: q.etapes.map((e) => ({
          key: e.key,
          skill_id: e.skill_id,
          statement: e.statement,
          type: e.type,
          points: e.points,
          hint: e.hint ?? null,
          answer_unit: e.answer.unit ?? null,
          ...(e.choices ? { choices: e.choices.map(({ key, text }) => ({ key, text })) } : {}),
        })),
      })),
    })),
  }
}

/** Corriges et grilles d'un sujet complet (demonstration). */
export function clesDesQuestions(s: SujetComplet): CleQuestion[] {
  return s.exercices.flatMap((ex) => ex.questions.map((q) => ({ exercice: ex.key, key: q.key, corrige: q.corrige, grille: q.grille })))
}

// --- Modeles et sujets assembles (decision D5) ------------------------------------
//
// Un modele est l'ensemble des sujets freres : meme examen (jamais un devoir
// blanc), nature « type », meme `inspire_de`. Les freres ont les memes
// exercices, questions et etapes (memes cles, memes points : controle par
// scripts/controle_sujets.py), seuls les nombres et les situations changent.
// Un sujet assemble prend chaque exercice dans un frere : l'eleve qui refait
// le sujet de 2018 tombe sur un sujet neuf, que `rendre-sujet` corrige etape
// par etape avec les cles du frere d'ou vient l'etape.

/** Exercice (cle) -> identifiant du sujet frere d'ou il est pris. */
export type Composition = Record<string, string>

type SujetDeModele = Pick<SujetResume, 'id' | 'examen' | 'nature' | 'inspire_de'>

/** Cle du modele d'un sujet ; un sujet sans frere possible est son propre modele. */
export function cleDuModele(s: SujetDeModele): string {
  if (s.examen === 'devoir' || s.nature !== 'type' || !s.inspire_de) return `seul:${s.id}`
  return `${s.examen}:${s.inspire_de}`
}

export function memeModele(a: SujetDeModele, b: SujetDeModele): boolean {
  return a.id === b.id || cleDuModele(a) === cleDuModele(b)
}

/** Refus d'assemblage : la fonction le rend en 400, l'application en message. */
export class ErreurAssemblage extends Error {}

interface ExerciceAssemblable {
  key: string
  points: number
  partie?: string | null
  questions: { key: string; points: number; etapes: { key: string; points: number }[] }[]
}

/** Ce qui doit etre identique entre l'exercice de la base et celui de sa source. */
function empreinte(ex: ExerciceAssemblable): string {
  return JSON.stringify([
    ex.points,
    ex.partie ?? null,
    ex.questions.map((q) => [q.key, q.points, q.etapes.map((e) => [e.key, e.points])]),
  ])
}

/**
 * Le sujet assemble : les exercices dans l'ordre de la base, chacun pris dans
 * la source que la composition lui donne. La base peut etre l'une des
 * sources. Refuse une source d'un autre modele ou absente, un exercice sans
 * source, une cle inconnue, et un exercice dont les questions, les etapes ou
 * les points different de ceux de la base. Le total est recompte sur les
 * exercices servis.
 */
export function assemblerSujet<S extends SujetDeModele & { total_points: number; exercices: ExerciceAssemblable[] }>(
  base: S,
  sources: S[],
  composition: Composition,
): S {
  const parId = new Map<string, S>([[base.id, base], ...sources.map((s) => [s.id, s] as [string, S])])
  const cles = new Set(base.exercices.map((ex) => ex.key))
  for (const cle of Object.keys(composition)) {
    if (!cles.has(cle)) throw new ErreurAssemblage(`Exercice inconnu dans la composition : ${cle}`)
  }
  const exercices = base.exercices.map((exBase) => {
    const id = composition[exBase.key]
    if (typeof id !== 'string') throw new ErreurAssemblage(`Exercice ${exBase.key} sans source`)
    const source = parId.get(id)
    if (!source) throw new ErreurAssemblage(`Source introuvable : ${id}`)
    if (!memeModele(base, source)) throw new ErreurAssemblage(`${id} n'est pas du même modèle que ${base.id}`)
    const ex = source.exercices.find((x) => x.key === exBase.key)
    if (!ex) throw new ErreurAssemblage(`${id} n'a pas d'exercice ${exBase.key}`)
    if (empreinte(ex) !== empreinte(exBase)) {
      throw new ErreurAssemblage(`L'exercice ${exBase.key} de ${id} n'a pas les questions ou les points de ${base.id}`)
    }
    return ex
  })
  return { ...base, exercices, total_points: exercices.reduce((n, ex) => n + ex.points, 0) }
}

/** Le sujet d'ou vient un exercice : sa source, ou la base sans composition. */
export function sourceDeLExercice(baseId: string, composition: Composition | null | undefined, exercice: string): string {
  return composition?.[exercice] ?? baseId
}

/**
 * Corriges et grilles d'un sujet assemble : pour chaque exercice, les
 * questions de sa source. `cles` est indexe par identifiant de sujet.
 */
export function questionsAssemblees(
  baseId: string,
  composition: Composition | null | undefined,
  cles: Record<string, { questions: CleQuestion[] } | undefined>,
  exercices: string[],
): CleQuestion[] {
  return exercices.flatMap((ex) => {
    const id = sourceDeLExercice(baseId, composition, ex)
    const c = cles[id]
    if (!c) throw new ErreurAssemblage(`Clés introuvables pour ${id}`)
    return c.questions.filter((q) => q.exercice === ex)
  })
}

/**
 * Cles des etapes d'un sujet assemble : chaque etape servie prend la cle de
 * la source de son exercice (les freres partagent leurs cles d'etape, pas
 * leurs reponses). Une etape sans cle est un refus, jamais une etape comptee
 * fausse en silence.
 */
export function etapesAssemblees<K extends { key: string }>(
  baseId: string,
  composition: Composition | null | undefined,
  cles: Record<string, { etapes: K[] } | undefined>,
  etapes: EtapeSituee[],
): Map<string, K> {
  const out = new Map<string, K>()
  for (const { etape, exercice } of etapes) {
    const id = sourceDeLExercice(baseId, composition, exercice)
    const k = cles[id]?.etapes.find((x) => x.key === etape.key)
    if (!k) throw new ErreurAssemblage(`Clé absente pour ${id}#${etape.key}`)
    out.set(etape.key, k)
  }
  return out
}
