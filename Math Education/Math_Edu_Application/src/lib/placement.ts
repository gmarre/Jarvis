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
// A la fin (meme regle que terminer_positionnement, migration 0033, qui fait
// foi) : une competence reussie du premier coup est acquise ; sont supposees
// acquises les prerequis des questions posees et, dans chaque domaine teste,
// tout ce qui est sous la classe de sa question la plus basse ; jamais une
// competence ratee ni ce qui en depend. Une reponse juste a un exercice deja
// vu ne prouve rien (0023) : la competence compte alors comme posee, sans plus.

import { domains, getDependents, getExercisesForSkill, getSkill, levelRank, skills } from '@/content'
import type { PublicExercise, SchoolLevel, Skill } from '@/types/content'

/** Questions au plus par domaine. */
export const QUESTIONS_PAR_DOMAINE = 2
/** Classes au plus sous celle de l'eleve. */
export const PLANCHER = 2

/**
 * Choix stable dans une liste, d'apres une graine (retours de Gauthier du
 * 9 novembre 2026 : le test etait toujours le meme). La graine est l'heure de
 * debut de la session de test, donnee par le serveur : deux tests different,
 * mais une reprise (sauvegarde ou serveur) retombe sur les memes questions.
 * Sans graine, le dernier element, comme avant (les tests du moteur en dependent).
 */
export function choixGraine<T>(liste: readonly T[], graine: string | undefined, sel: string): T | undefined {
  if (liste.length === 0) return undefined
  if (!graine) return liste[liste.length - 1]
  let h = 2166136261
  for (const c of `${graine}|${sel}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return liste[(h >>> 0) % liste.length]
}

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
  /** Exercices deja vus par l'eleve (rendus par le serveur au debut, puis ceux du test). */
  vus: string[]
  /** Competences jugees acquises (reussies, ou supposees, voir l'en-tete). */
  mastered: string[]
  questionIndex: number
  /** Borne haute du nombre de questions : deux par domaine. */
  maxQuestions: number
  done: boolean
  /** Debut de la session de test : fait varier les questions d'un test a l'autre (choixGraine). */
  graine?: string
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
function premiereQuestion(domaine: string, rang: number, graine?: string): Skill | null {
  for (const r of [rang - 1, rang, rang - PLANCHER]) {
    if (r < 0 || r < rang - PLANCHER || r > rang) continue
    const candidates = aRang(domaine, r)
    if (candidates.length === 0) continue
    // De preference une competence qui a un chemin dans le domaine : une
    // suite a la classe de l'eleve et un prerequis plus bas dans la fenetre,
    // pour que la seconde question soit sur le meme chemin (revue C4, P8).
    const note = (s: Skill) => {
      const suite = r < rang && aRang(domaine, rang).some((x) => descendants(s.id).has(x.id))
      const dessous = [r - 1, r - 2]
        .filter((b) => b >= rang - PLANCHER && b >= 0)
        .some((b) => aRang(domaine, b).some((x) => ancestors(s.id).has(x.id)))
      return (suite ? 2 : 0) + (dessous ? 1 : 0)
    }
    const meilleure = Math.max(...candidates.map(note))
    // Entre competences aussi bien placees, la graine choisit : le test varie
    // sans perdre en qualite.
    const retenues = candidates.filter((s) => note(s) === meilleure)
    return choixGraine(retenues, graine, domaine) ?? null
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
  // Faux : on descend, sur ce dont elle depend, d'une classe puis jusqu'au
  // plancher (un 5e sans 6e dans le domaine descend au CM2, revue C4, P10).
  const prerequis = ancestors(premiere.skillId)
  const rangs = [rangPremiere - 1, rangPremiere - 2].filter((r) => r >= 0 && r >= state.rang - PLANCHER)
  for (const r of rangs) {
    const surChemin = aRang(domaine, r).filter((s) => prerequis.has(s.id) && !posees.has(s.id))
    if (surChemin.length > 0) return surChemin[surChemin.length - 1]
  }
  for (const r of rangs) {
    const ailleurs = surLeChemin(domaine, r, prerequis, posees)
    if (ailleurs) return ailleurs
  }
  return null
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
  const supposees = new Set<string>()
  for (const id of asked) for (const a of ancestors(id)) supposees.add(a)
  // Dans chaque domaine teste, tout ce qui est sous sa question la plus basse.
  const plusBas = new Map<string, number>()
  for (const id of asked) {
    const s = getSkill(id)
    if (!s) continue
    const r = levelRank(s.school_level)
    plusBas.set(s.domain, Math.min(plusBas.get(s.domain) ?? r, r))
  }
  for (const s of skills) {
    const bas = plusBas.get(s.domain)
    if (bas !== undefined && levelRank(s.school_level) < bas) supposees.add(s.id)
  }
  const acquises = new Set([...supposees].filter((id) => !bloquees.has(id)))
  for (const id of correct) acquises.add(id)
  return [...acquises]
}

export { estSupposee } from '@/lib/dag'

function avecQuestion(state: PlacementState, domaineIndex: number): PlacementState {
  // Premier domaine, a partir de domaineIndex, qui a une question a poser.
  for (let i = domaineIndex; i < state.domaines.length; i++) {
    const premiere = premiereQuestion(state.domaines[i], state.rang, state.graine)
    if (premiere && !state.asked.includes(premiere.id)) {
      return { ...state, domaineIndex: i, current: premiere.id, enCours: [], asked: [...state.asked, premiere.id] }
    }
  }
  return { ...state, current: null, enCours: [], done: true }
}

/**
 * Debut du test : les domaines qui ont du contenu pres de la classe de
 * l'eleve. `vus` : exercices deja vus (rendus par commencer_positionnement),
 * pour en poser de nouveaux.
 */
export function startPlacement(niveau: SchoolLevel | null, vus: string[] = [], graine?: string): PlacementState {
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
    vus,
    mastered: [],
    questionIndex: 1,
    maxQuestions: testes.length * QUESTIONS_PAR_DOMAINE,
    done: false,
    graine,
  }
  return avecQuestion(vide, 0)
}

/** Une reponse du test gardee par le serveur (placement_reponses, migration 0021). */
export interface ReponseGardee {
  exercise_id: string
  skill_id: string
  juste: boolean
}

/**
 * Reprise d'un test en cours depuis le serveur (sprint C6) : on rejoue ses
 * reponses, dans l'ordre, sur le meme moteur. La sauvegarde sur l'appareil se
 * perdait (stockage plein, application fermee : Gauthier, 2 novembre 2026) ;
 * le serveur, lui, a deja toutes les reponses. Null si les reponses ne suivent
 * pas le deroule du moteur (contenu change depuis) : le test recommence.
 * `graine` : le debut de la session, pour retomber sur les memes questions.
 */
export function rejouerPositionnement(
  niveau: SchoolLevel,
  vus: string[],
  reponses: ReponseGardee[],
  graine?: string,
): { state: PlacementState; trace: { skillId: string; correct: boolean }[] } | null {
  let state = startPlacement(niveau, vus, graine)
  const trace: { skillId: string; correct: boolean }[] = []
  for (const r of reponses) {
    if (state.done || state.current !== r.skill_id) return null
    trace.push({ skillId: r.skill_id, correct: r.juste })
    state = answerPlacement(state, r.juste, r.exercise_id)
  }
  return { state, trace }
}

/**
 * Applique une reponse et choisit la question suivante. `exerciceId` :
 * l'exercice pose ; s'il etait deja vu, une reponse juste ne prouve rien
 * (meme regle que le serveur) : le test avance comme si c'etait juste, mais
 * la competence n'est que posee.
 */
export function answerPlacement(state: PlacementState, isCorrect: boolean, exerciceId?: string): PlacementState {
  if (!state.current || state.done) return state

  const probante = !exerciceId || !state.vus.includes(exerciceId)
  const enCours = [...state.enCours, { skillId: state.current, juste: isCorrect }]
  const correct = isCorrect && probante ? [...state.correct, state.current] : state.correct
  const failed = isCorrect ? state.failed : [...state.failed, state.current]
  const vus = exerciceId && !state.vus.includes(exerciceId) ? [...state.vus, exerciceId] : state.vus
  let next: PlacementState = { ...state, enCours, correct, failed, vus, current: null }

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

/**
 * Exercice servant de question : un exercice jamais vu de preference (une
 * reponse juste a un exercice deja corrige ne prouve rien), d'entrainement si
 * possible. Avec une graine, un exercice different d'un test a l'autre.
 */
export function placementExercise(skillId: string, vus: string[] = [], graine?: string): PublicExercise | null {
  const list = getExercisesForSkill(skillId)
  const neufs = list.filter((e) => !vus.includes(e.id))
  const pool = neufs.length > 0 ? neufs : list
  if (graine) {
    const entrainement = pool.filter((e) => e.level === 'entrainement')
    return choixGraine(entrainement.length > 0 ? entrainement : pool, graine, skillId) ?? null
  }
  return pool.find((e) => e.level === 'entrainement') ?? pool[0] ?? null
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
