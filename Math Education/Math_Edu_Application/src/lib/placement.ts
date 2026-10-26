// Test de positionnement, domaine par domaine (sprint C4, decision de Gauthier
// du 26 octobre 2026).
//
// Le principe : situer l'eleve en supposant qu'il sait, sans jamais le vexer
// avec une question trop facile, puis faire machine arriere pendant les
// exercices (la redescente vers les prerequis, lib/dag.ts). Pour un eleve de
// 6e, dans chaque domaine :
//   1. une competence de CM2 (la classe d'en dessous) ;
//   2. juste : une competence de 6e qui en depend ; faux : une competence de
//      CM1 dont elle depend (le meme chemin du graphe, un cran plus bas).
// Deux questions au plus par domaine, jamais plus de deux classes sous la
// sienne : un eleve de 6e ne voit jamais de CP.
//
// A la fin, tout ce qui est en dessous d'une question posee est suppose
// acquis, sauf les competences ratees et ce qui en depend. Une competence
// reussie est acquise, avec ses prerequis.

import { domains, getDependents, getExercisesForSkill, getSkill, levelRank, skills } from '@/content'
import type { PublicExercise, SchoolLevel, Skill } from '@/types/content'

/** Questions au plus par domaine. */
export const QUESTIONS_PAR_DOMAINE = 2
/** Classes au plus sous celle de l'eleve. */
export const PLANCHER = 2

export interface PlacementState {
  /** Rang de la classe de l'eleve dans le cursus (levelRank). */
  rang: number
  /** Domaines testes, dans l'ordre du test. */
  domaines: string[]
  domaineIndex: number
  /** Competence en cours d'evaluation. */
  current: string | null
  /** Reponses du domaine en cours, dans l'ordre. */
  enCours: { skillId: string; juste: boolean }[]
  /** Competences reussies pendant le test. */
  correct: string[]
  /** Competences ratees (ou passees) pendant le test. */
  failed: string[]
  /** Competences posees, dans l'ordre. */
  asked: string[]
  /** Competences jugees acquises (reussies, ou supposees, voir l'en-tete). */
  mastered: string[]
  questionIndex: number
  /** Borne haute du nombre de questions : deux par domaine. */
  maxQuestions: number
  done: boolean
}

function byCursusAsc(a: Skill, b: Skill): number {
  const rank = levelRank(a.school_level) - levelRank(b.school_level)
  if (rank !== 0) return rank
  const difficulty = a.difficulty - b.difficulty
  if (difficulty !== 0) return difficulty
  return a.id.localeCompare(b.id)
}

/** Une competence n'est interrogeable que si elle possede au moins un exercice. */
export function isTestable(skillId: string): boolean {
  return getExercisesForSkill(skillId).length > 0
}

/** Tous les prerequis, directs et indirects, d'une competence. */
function ancestors(skillId: string): Set<string> {
  const seen = new Set<string>()
  const queue = [...(getSkill(skillId)?.prerequisites ?? [])]
  while (queue.length > 0) {
    const id = queue.shift() as string
    if (seen.has(id)) continue
    seen.add(id)
    queue.push(...(getSkill(id)?.prerequisites ?? []))
  }
  return seen
}

/** Tout ce qui depend, directement ou non, d'une competence. */
function descendants(skillId: string): Set<string> {
  const seen = new Set<string>()
  const queue = [...getDependents(skillId)]
  while (queue.length > 0) {
    const id = queue.shift() as string
    if (seen.has(id)) continue
    seen.add(id)
    queue.push(...getDependents(id))
  }
  return seen
}

/** Competences interrogeables d'un domaine a un rang donne, de la plus simple a la plus avancee. */
function aRang(domaine: string, rang: number): Skill[] {
  return skills
    .filter((s) => s.domain === domaine && levelRank(s.school_level) === rang && isTestable(s.id))
    .sort(byCursusAsc)
}

/**
 * Rang de la classe de l'eleve ; sans classe connue, le CM2 (milieu du
 * parcours). Au-dela du contenu (le lycee, tant qu'il s'arrete en 3e), la
 * classe la plus haute qui en a : un eleve de Terminale passe le test de 3e.
 */
function rangDe(niveau: SchoolLevel | null): number {
  const plusHaut = Math.max(...skills.map((s) => levelRank(s.school_level)))
  return Math.min(levelRank(niveau ?? 'CM2'), plusHaut)
}

/**
 * Premiere question d'un domaine : la competence la plus avancee de la classe
 * d'en dessous ; a defaut (un CP, ou un domaine qui commence plus tard), de la
 * classe de l'eleve ; a defaut, deux classes en dessous. Null si le domaine
 * n'a rien dans cette fenetre : il n'est pas teste.
 */
function premiereQuestion(domaine: string, rang: number): Skill | null {
  for (const r of [rang - 1, rang, rang - PLANCHER]) {
    if (r < 0 || r < rang - PLANCHER || r > rang) continue
    const candidates = aRang(domaine, r)
    if (candidates.length > 0) return candidates[candidates.length - 1]
  }
  return null
}

/**
 * Le plus proche d'un ensemble sur le meme chemin : on prefere ce qui est dans
 * `chemin` (prerequis ou dependants de la question precedente), puis le reste
 * du domaine au meme rang.
 */
function surLeChemin(domaine: string, rang: number, chemin: Set<string>, dejaPosees: Set<string>): Skill | null {
  const candidates = aRang(domaine, rang).filter((s) => !dejaPosees.has(s.id))
  const proches = candidates.filter((s) => chemin.has(s.id))
  const liste = proches.length > 0 ? proches : candidates
  return liste.length > 0 ? liste[liste.length - 1] : null
}

/** Seconde question du domaine, ou null si le domaine est fini. */
function questionSuivante(state: PlacementState, domaine: string): Skill | null {
  if (state.enCours.length >= QUESTIONS_PAR_DOMAINE) return null
  const [premiere] = state.enCours
  if (!premiere) return null
  const rangPremiere = levelRank(getSkill(premiere.skillId)?.school_level ?? 'CP')
  const posees = new Set(state.asked)
  if (premiere.juste) {
    // Juste : on monte a la classe de l'eleve, sur ce qui en depend.
    if (rangPremiere >= state.rang) return null
    return surLeChemin(domaine, state.rang, descendants(premiere.skillId), posees)
  }
  // Faux : on descend d'une classe, sur ce dont elle depend, jamais sous le plancher.
  const rangBas = rangPremiere - 1
  if (rangBas < 0 || rangBas < state.rang - PLANCHER) return null
  return surLeChemin(domaine, rangBas, ancestors(premiere.skillId), posees)
}

/**
 * Competences jugees acquises : les reussies et leurs prerequis, et tout ce
 * qui est sous une question posee, sauf les ratees et ce qui en depend.
 */
export function deduireAcquises(asked: string[], correct: string[], failed: string[]): string[] {
  const rates = new Set(failed.filter((id) => !correct.includes(id)))
  const bloquees = new Set<string>()
  for (const id of rates) {
    bloquees.add(id)
    for (const d of descendants(id)) bloquees.add(d)
  }
  const acquises = new Set<string>()
  for (const id of asked) {
    for (const a of ancestors(id)) if (!bloquees.has(a)) acquises.add(a)
  }
  for (const id of correct) {
    acquises.add(id)
    // Une reussite prouve ses prerequis, sauf ceux rates explicitement.
    for (const a of ancestors(id)) if (!rates.has(a)) acquises.add(a)
  }
  return [...acquises]
}

function avecQuestion(state: PlacementState, domaineIndex: number): PlacementState {
  // Premier domaine, a partir de domaineIndex, qui a une question a poser.
  for (let i = domaineIndex; i < state.domaines.length; i++) {
    const premiere = premiereQuestion(state.domaines[i], state.rang)
    if (premiere && !state.asked.includes(premiere.id)) {
      return { ...state, domaineIndex: i, current: premiere.id, enCours: [], asked: [...state.asked, premiere.id] }
    }
  }
  return { ...state, current: null, enCours: [], done: true }
}

/** Debut du test : les domaines qui ont du contenu pres de la classe de l'eleve. */
export function startPlacement(niveau: SchoolLevel | null): PlacementState {
  const rang = rangDe(niveau)
  const testes = domains.map((d) => d.id).filter((d) => premiereQuestion(d, rang) !== null)
  const vide: PlacementState = {
    rang,
    domaines: testes,
    domaineIndex: 0,
    current: null,
    enCours: [],
    correct: [],
    failed: [],
    asked: [],
    mastered: [],
    questionIndex: 1,
    maxQuestions: testes.length * QUESTIONS_PAR_DOMAINE,
    done: false,
  }
  return avecQuestion(vide, 0)
}

/** Applique une reponse et choisit la question suivante. */
export function answerPlacement(state: PlacementState, isCorrect: boolean): PlacementState {
  if (!state.current || state.done) return state

  const enCours = [...state.enCours, { skillId: state.current, juste: isCorrect }]
  const correct = isCorrect ? [...state.correct, state.current] : state.correct
  const failed = isCorrect ? state.failed : [...state.failed, state.current]
  let next: PlacementState = { ...state, enCours, correct, failed, current: null }

  const domaine = state.domaines[state.domaineIndex]
  const suivante = questionSuivante(next, domaine)
  if (suivante) {
    next = { ...next, current: suivante.id, asked: [...next.asked, suivante.id] }
  } else {
    next = avecQuestion(next, state.domaineIndex + 1)
  }

  return {
    ...next,
    mastered: deduireAcquises(next.asked.filter((id) => id !== next.current), next.correct, next.failed),
    questionIndex: next.done ? state.questionIndex : state.questionIndex + 1,
  }
}

/** Exercice servant de question : niveau entrainement de preference. */
export function placementExercise(skillId: string): PublicExercise | null {
  const list = getExercisesForSkill(skillId)
  return list.find((e) => e.level === 'entrainement') ?? list[0] ?? null
}

/**
 * Competence visee a l'issue du test : la plus exigeante du niveau de l'eleve
 * qui ne soit pas acquise. C'est ce sur quoi il est evalue en classe.
 */
export function pickObjectif(mastered: string[], level: SchoolLevel | null): string | null {
  const masteredSet = new Set(mastered)
  const remaining = skills.filter((s) => !masteredSet.has(s.id))
  // On vise en priorite une competence exercable : c'est sur l'objectif que
  // l'eleve va reellement travailler. On ne retombe sur les autres que si le
  // contenu ne couvre encore rien a son niveau.
  const exercisable = remaining.filter((s) => isTestable(s.id))
  const candidates = (exercisable.length > 0 ? exercisable : remaining).sort(byCursusAsc)
  if (candidates.length === 0) return null

  if (level) {
    const rank = levelRank(level)
    const atLevel = candidates.filter((s) => levelRank(s.school_level) <= rank)
    if (atLevel.length > 0) return atLevel[atLevel.length - 1].id
  }

  return candidates[candidates.length - 1].id
}

/** Estimation de duree, a raison d'un quart d'heure par jour. */
export function estimateWeeks(remainingSkills: number): number {
  // Une competence demande en moyenne deux seances de 15 minutes.
  const sessions = remainingSkills * 2
  return Math.max(1, Math.round(sessions / 7))
}
