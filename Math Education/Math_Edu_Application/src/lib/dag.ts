// Moteur de progression sur le DAG.
//
// C'est la brique differenciante du produit (CLAUDE.md, Jalon 4) : on ne se
// contente pas de dire "c'est faux", on remonte au prerequis fautif.
//
// Trois regles, et rien d'autre :
//  1. une competence est proposable si tous ses prerequis sont maitrises ;
//  2. elle est maitrisee quand son `mastery_threshold` est atteint ;
//  3. en cas d'echec repete, on redescend sur ses prerequis.

import {
  countUnlockedBy,
  getExercisesForSkill,
  getSkill,
  levelRank,
  requireSkill,
  skills,
} from '@/content'
import type { SchoolLevel, Skill } from '@/types/content'
import { apresPassageSuper, apresTentative, estSupposeeAVerifier, SANS_EPREUVE, type DerniereReponse, type Epreuve, type IssueControle } from './maitrise'
import type { SkillProgress, SkillStatus } from '@/types/domain'

/** Etat de progression de l'eleve, indexe par competence. */
export type ProgressMap = Record<string, SkillProgress>

export function isMastered(progress: ProgressMap, skillId: string): boolean {
  return progress[skillId]?.status === 'mastered'
}

/**
 * Un prerequis est franchi s'il est maitrise, ou s'il n'a encore aucun
 * exercice. Le second cas est voulu (etape 4a, octobre 2026) : une competence
 * qui attend ses figures (lire une regle, une horloge, un quadrillage) ne peut
 * pas etre travaillee, et ne doit pas verrouiller pour toujours ce qui en
 * depend. Des que ses exercices arrivent, elle redevient un prerequis normal.
 *
 * La transparence est transitive : une competence vide n'est franchie que si
 * ses propres prerequis le sont. Sinon elle ferait sauter tout ce qui est en
 * amont (A -> vide -> C ouvrirait C sans que A soit acquis).
 */
export function isCleared(progress: ProgressMap, skillId: string): boolean {
  if (isMastered(progress, skillId)) return true
  if (isExercisable(skillId)) return false
  return (getSkill(skillId)?.prerequisites ?? []).every((id) => isCleared(progress, id))
}

/**
 * Statut effectif d'une competence. Le verrouillage n'est jamais stocke : il se
 * deduit des prerequis, sinon la moindre correction du DAG laisserait des
 * statuts perimes en base.
 */
export function statusOf(progress: ProgressMap, skillId: string): SkillStatus {
  const stored = progress[skillId]
  if (stored?.status === 'mastered') return 'mastered'

  const skill = getSkill(skillId)
  if (!skill) return 'locked'

  const prerequisitesReady = skill.prerequisites.every((id) => isCleared(progress, id))
  if (!prerequisitesReady) return 'locked'
  if (stored && stored.attempts > 0) return 'in_progress'
  return 'available'
}

/** Ligne de progression par defaut d'une competence jamais travaillee. */
export function emptyProgress(skillId: string): SkillProgress {
  return {
    skill_id: skillId,
    status: 'locked',
    recent: [],
    score: 0,
    attempts: 0,
    next_review_at: null,
    review_box: 0,
    updated_at: null,
    niveau: 0,
    exercices_reussis: [],
    controles_reussis: 0,
    prochain_controle: null,
    valide_par_test: false,
  }
}

/** Tous les prerequis, directs et indirects, d'une competence. */
export function ancestorsOf(skillId: string): string[] {
  const seen = new Set<string>()
  const queue = [...(getSkill(skillId)?.prerequisites ?? [])]
  while (queue.length > 0) {
    const current = queue.shift() as string
    if (seen.has(current)) continue
    seen.add(current)
    queue.push(...(getSkill(current)?.prerequisites ?? []))
  }
  return [...seen]
}

/**
 * Tri topologique d'un ensemble de competences : un prerequis apparait toujours
 * avant ce qu'il debloque. A egalite, on suit l'ordre du cursus scolaire.
 */
export function topologicalOrder(ids: string[]): string[] {
  const inSet = new Set(ids)
  const visited = new Set<string>()
  const ordered: string[] = []

  const visit = (id: string) => {
    if (visited.has(id) || !inSet.has(id)) return
    visited.add(id)
    const prerequisites = (getSkill(id)?.prerequisites ?? [])
      .filter((p) => inSet.has(p))
      .sort(byCursus)
    for (const prereq of prerequisites) visit(prereq)
    ordered.push(id)
  }

  for (const id of [...ids].sort(byCursus)) visit(id)
  return ordered
}

export function byCursus(a: string, b: string): number {
  const skillA = getSkill(a)
  const skillB = getSkill(b)
  if (!skillA || !skillB) return 0
  const rank = levelRank(skillA.school_level) - levelRank(skillB.school_level)
  if (rank !== 0) return rank
  const difficulty = skillA.difficulty - skillB.difficulty
  if (difficulty !== 0) return difficulty
  return skillA.id.localeCompare(skillB.id)
}

/**
 * Les lacunes racines qui bloquent un objectif : les competences non maitrisees
 * dont, elles, tous les prerequis sont acquis. Ce sont les seules sur
 * lesquelles l'eleve peut travailler utilement maintenant.
 *
 * Rendues de la plus ancienne a la plus recente : c'est l'ordre de reparation.
 */
export function findRootGaps(progress: ProgressMap, targetSkillId: string): string[] {
  // Une competence sans exercice n'est jamais une lacune : on ne peut pas la
  // travailler (voir isCleared).
  const missing = [targetSkillId, ...ancestorsOf(targetSkillId)].filter(
    (id) => !isCleared(progress, id),
  )
  return missing
    .filter((id) => (getSkill(id)?.prerequisites ?? []).every((p) => isCleared(progress, p)))
    .sort(byCursus)
}

/**
 * Une competence n'est travaillable que si sa banque d'exercices existe. Le
 * contenu pilote ne couvre pas encore tout le DAG.
 */
export function isExercisable(skillId: string): boolean {
  return getExercisesForSkill(skillId).length > 0
}

/**
 * Lacune racine unique servant de "priorite du jour". On prend la plus
 * ancienne dans le cursus : c'est elle qui bloque tout le reste.
 *
 * On saute les lacunes sans exercice : annoncer "0 exercices" puis ouvrir un
 * ecran vide est pire que proposer la lacune suivante. Rend null quand aucune
 * lacune n'est exercable, a l'appelant d'en tirer un message honnete.
 */
export function findPrimaryRootGap(
  progress: ProgressMap,
  targetSkillId: string,
): string | null {
  return findRootGaps(progress, targetSkillId).find(isExercisable) ?? null
}

export interface PathStep {
  skill: Skill
  status: SkillStatus
  /** Vrai pour la competence sur laquelle l'eleve doit travailler maintenant. */
  isRootGap: boolean
  /** Vrai pour la competence visee en bout de chaine. */
  isTarget: boolean
}

/**
 * Le chemin "ce qui manque, dans l'ordre" jusqu'a un objectif : c'est la
 * lecture lineaire du DAG (variante B des maquettes).
 *
 * On y ajoute en tete le dernier prerequis deja acquis, pour que l'eleve voie
 * d'ou il part et pas seulement ce qui lui reste.
 */
export function buildPathToTarget(
  progress: ProgressMap,
  targetSkillId: string,
  options: { includeAcquiredAnchor?: boolean } = {},
): PathStep[] {
  const { includeAcquiredAnchor = true } = options
  const target = getSkill(targetSkillId)
  if (!target) return []

  // Une competence sans exercice n'est pas une etape : on ne peut pas la travailler.
  const missing = topologicalOrder(
    ancestorsOf(targetSkillId).filter((id) => !isCleared(progress, id) && isExercisable(id)),
  )
  const rootGaps = new Set(findRootGaps(progress, targetSkillId))

  const chain: string[] = []
  if (includeAcquiredAnchor) {
    const anchor = pickAcquiredAnchor(progress, missing[0] ?? targetSkillId)
    if (anchor) chain.push(anchor)
  }
  chain.push(...missing, targetSkillId)

  return chain.map((id) => ({
    skill: requireSkill(id),
    status: statusOf(progress, id),
    isRootGap: rootGaps.has(id),
    isTarget: id === targetSkillId,
  }))
}

/** Etapes affichees apres l'etape en cours, avant de replier le reste du chemin. */
export const ETAPES_SUIVANTES_VISIBLES = 5

/**
 * Un chemin peut compter jusqu'a 90 competences pour un eleve tres en retard :
 * l'ecran n'en montre que le debut utile (le dernier acquis, l'etape en cours
 * et les 5 suivantes) et l'objectif, le reste replie (sprint C2). Rien n'est
 * replie quand il n'y aurait qu'une ou deux etapes a cacher.
 */
export function fenetreDuChemin<E extends { status: SkillStatus; isTarget: boolean }>(
  chemin: E[],
  suivantes: number = ETAPES_SUIVANTES_VISIBLES,
): { tete: E[]; cachees: E[]; fin: E[] } {
  const enCours = Math.max(0, chemin.findIndex((e) => e.status !== 'mastered'))
  const debut = Math.max(0, enCours - 1)
  const finTete = enCours + 1 + suivantes
  const cible = chemin.length > 0 && chemin[chemin.length - 1].isTarget ? 1 : 0
  if (chemin.length - finTete - cible <= 2) return { tete: chemin, cachees: [], fin: [] }
  return {
    tete: chemin.slice(debut, finTete),
    cachees: chemin.slice(finTete, chemin.length - cible),
    fin: chemin.slice(chemin.length - cible),
  }
}

/** Le prerequis acquis le plus avance en amont d'une competence. */
function pickAcquiredAnchor(progress: ProgressMap, skillId: string): string | null {
  const acquired = (getSkill(skillId)?.prerequisites ?? []).filter((id) =>
    isMastered(progress, id),
  )
  if (acquired.length === 0) return null
  return [...acquired].sort(byCursus).reverse()[0]
}

export interface AttemptOutcome {
  progress: SkillProgress
  /** La competence vient d'etre acquise (niveau 4) par cette reponse. */
  justMastered: boolean
  /** Cette reponse etait un controle d'une competence acquise (ou la verification d'une supposee). */
  controle: IssueControle
  /** Exercices faits : le super exercice de la competence reste a reussir. */
  attendEpreuve: boolean
  /** Reponse juste qui ne compte pas : l'exercice a ete rate il y a moins de 24 h. */
  nonComptee: boolean
  /** Erreur hors controle : la competence reste acquise, controle avance au lendemain. */
  rappelAvance: boolean
  /**
   * L'eleve echoue de facon repetee : l'application doit lui reproposer les
   * prerequis plutot que s'acharner. C'est la regle 3 du moteur.
   */
  shouldDescend: boolean
  /** Prerequis a retravailler quand `shouldDescend` est vrai. */
  descendTo: string[]
}

/**
 * Applique la reponse a un exercice a la progression d'une competence.
 *
 * Depuis le sprint 2 (20 octobre 2026), la maitrise suit le niveau sur 5 de
 * lib/maitrise.ts : acquise quand deux exercices differents sont reussis, dont
 * un de niveau maitrise, puis controlee a J+3, J+10 et J+30. La fenetre des
 * dernieres tentatives (`recent`, `mastery_threshold.out_of`) ne sert plus
 * qu'a reperer l'echec repete qui fait redescendre vers les prerequis.
 */
export function applyAttempt(
  progress: ProgressMap,
  skillId: string,
  exerciseId: string,
  isCorrect: boolean,
  now: Date = new Date(),
  epreuve: Epreuve = SANS_EPREUVE,
  dernierEchec: string | null = null,
  derniere: DerniereReponse | null = null,
): AttemptOutcome {
  const skill = requireSkill(skillId)
  const base = { ...emptyProgress(skillId), ...progress[skillId] }
  // Meme calcul que le serveur (supabase/functions/_shared/maitrise.ts).
  const r = apresTentative(base, skill.mastery_threshold.out_of, exerciseId, isCorrect, now, epreuve, dernierEchec, derniere)
  const next = r.ligne as SkillProgress
  const descente = descenteVers(progress, skillId, next)
  return {
    progress: next,
    justMastered: r.vientDEtreAcquise,
    controle: r.controle,
    attendEpreuve: r.attendEpreuve,
    nonComptee: r.nonComptee,
    rappelAvance: r.rappelAvance,
    shouldDescend: descente.length > 0,
    descendTo: descente,
  }
}

/**
 * Prerequis vers lesquels redescendre : fenetre pleine sans la moindre
 * reussite, competence pas encore acquise. S'acharner n'apporte rien, le
 * blocage est en amont. On ne renvoie jamais vers un prerequis sans exercice.
 * Calcule aussi apres une reponse enregistree par le serveur.
 */
export function descenteVers(progress: ProgressMap, skillId: string, ligne: SkillProgress): string[] {
  const skill = requireSkill(skillId)
  const outOf = skill.mastery_threshold.out_of
  const aucuneReussite = ligne.niveau < 4 && ligne.recent.length >= outOf && ligne.score === 0
  if (!aucuneReussite) return []
  return skill.prerequisites.filter((id) => !isCleared(progress, id))
}

export interface EpreuveOutcome {
  progress: SkillProgress
  /** Le super exercice vient de faire passer la competence au niveau 4. */
  justMastered: boolean
  niveauAvant: SkillProgress['niveau']
}

/**
 * Applique un passage du super exercice a sa competence porteuse (decision de
 * Gauthier du 20 octobre 2026) : reussi, il la fait acquerir (niveau 4).
 * Le niveau 5 vient des controles seuls (audit R4, D2, 10 novembre 2026).
 */
export function applySuper(
  progress: ProgressMap,
  skillId: string,
  passage: { reussie: boolean; sansFaute: boolean },
  now: Date = new Date(),
): EpreuveOutcome {
  const base = { ...emptyProgress(skillId), ...progress[skillId] }
  const r = apresPassageSuper(base, passage, now)
  return { progress: r.ligne as SkillProgress, justMastered: r.vientDEtreAcquise, niveauAvant: base.niveau }
}

/** Echeances de revision espacee, methode de Leitner : J+1, J+3, J+7, J+21. */
export const REVIEW_INTERVALS_DAYS = [1, 3, 7, 21] as const

export function nextReviewDate(box: number, from: Date = new Date()): Date {
  const index = Math.min(Math.max(box, 1), REVIEW_INTERVALS_DAYS.length) - 1
  const date = new Date(from)
  date.setDate(date.getDate() + REVIEW_INTERVALS_DAYS[index])
  date.setHours(6, 0, 0, 0)
  return date
}

/** Libelle d'une echeance : "J+3". */
export function reviewLabel(box: number): string {
  const index = Math.min(Math.max(box, 1), REVIEW_INTERVALS_DAYS.length) - 1
  return `J+${REVIEW_INTERVALS_DAYS[index]}`
}

export interface DomainProgress {
  id: string
  name: string
  total: number
  mastered: number
  inProgress: number
  /** Parmi les acquises, celles seulement supposees au test d'entree. */
  supposees: number
  locked: number
  ratio: number
}

/**
 * Supposee acquise au test d'entree (migration 0033), et pas encore verifiee :
 * une reponse juste la verifie (controles a J+14, J+45), une erreur la rouvre
 * (audit R4, D4). Meme regle que le serveur (estSupposeeAVerifier).
 */
export function estSupposee(ligne: SkillProgress | undefined): boolean {
  return ligne !== undefined && estSupposeeAVerifier(ligne)
}

/**
 * `niveau` restreint le compte aux competences d'une classe : « Ma progression »
 * se mesure a la classe de l'eleve, pas au programme du CP a la 3e, ce qui
 * decourageait (Gauthier, 2 novembre 2026).
 */
export function domainProgress(
  progress: ProgressMap,
  domainId: string,
  niveau?: SchoolLevel,
  /**
   * Toutes les classes jusqu'a `niveau` compris, au lieu de `niveau` seul : le
   * bandeau des domaines de /travail (audit UX, Q1). Mesuree sur sa seule
   * classe, la barre restait vide des semaines pour l'eleve en difficulte.
   */
  jusqua = false,
): DomainProgress {
  const plafond = niveau ? levelRank(niveau) : 0
  const list = skills.filter(
    (s) =>
      s.domain === domainId &&
      (!niveau || (jusqua ? levelRank(s.school_level) <= plafond : s.school_level === niveau)),
  )
  let mastered = 0
  let inProgress = 0
  let supposees = 0
  for (const skill of list) {
    const status = statusOf(progress, skill.id)
    if (status === 'mastered') mastered += 1
    else if (status === 'in_progress') inProgress += 1
    if (status === 'mastered' && estSupposee(progress[skill.id])) supposees += 1
  }
  return {
    id: domainId,
    name: list[0]?.domain_name ?? domainId,
    total: list.length,
    mastered,
    inProgress,
    supposees,
    locked: list.length - mastered - inProgress,
    ratio: list.length === 0 ? 0 : mastered / list.length,
  }
}

export interface OverallProgress {
  total: number
  mastered: number
  inProgress: number
  upcoming: number
  ratio: number
  /** Domaine ou l'eleve a le plus de retard, hors domaines vierges. */
  weakestDomain: DomainProgress | null
}

export function overallProgress(progress: ProgressMap, domainIds: string[], niveau?: SchoolLevel): OverallProgress {
  const perDomain = domainIds.map((id) => domainProgress(progress, id, niveau)).filter((d) => d.total > 0)
  const total = perDomain.reduce((sum, d) => sum + d.total, 0)
  const mastered = perDomain.reduce((sum, d) => sum + d.mastered, 0)
  const inProgress = perDomain.reduce((sum, d) => sum + d.inProgress, 0)
  const started = perDomain.filter((d) => d.mastered + d.inProgress > 0)
  const weakestDomain =
    started.length > 0
      ? started.reduce((worst, d) => (d.ratio < worst.ratio ? d : worst))
      : null

  return {
    total,
    mastered,
    inProgress,
    upcoming: total - mastered - inProgress,
    ratio: total === 0 ? 0 : mastered / total,
    weakestDomain,
  }
}

/** Combien de competences se debloquent si celle-ci est reparee. */
export function unlockCount(skillId: string): number {
  return countUnlockedBy(skillId)
}
