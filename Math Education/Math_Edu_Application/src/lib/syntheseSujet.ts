// Synthese apres un devoir blanc, un brevet blanc ou des annales (retours de
// Gauthier du 25 novembre 2026, B1 a B3) : ce qui est reussi, ce qui ne l'est
// pas, et dans quel ordre reprendre (« commence par ça, puis ça »), reparti
// sur les semaines qui viennent. Module pur : le bilan par competence du
// passage (sujet_attempts.bilan, 0045) et la progression arrivent en
// parametre. Le plan propose s'accepte ensuite (plans_revision, 0052).

import { getSkill } from '@/content'
import { findPrimaryRootGap, findRootGaps, isCleared, isExercisable, topologicalOrder, type ProgressMap } from './dag'
import type { BilanCompetence } from './sujet'
import type { Skill } from '@/types/content'

/** Six notions au plus : au-dela, un plan ne se suit plus. */
export const ETAPES_MAX = 6

export interface EtapePlan {
  skill: Skill
  /** « racine » : une notion plus ancienne qui bloque une notion ratee ; « ratee » : ratee dans le sujet. */
  pourquoi: 'racine' | 'ratee'
  /** Les notions ratees du sujet que cette etape debloque (pour la phrase « parce que »). */
  debloque: Skill[]
}

export interface SyntheseSujet {
  reussies: Skill[]
  ratees: Skill[]
  /** Dans l'ordre ou les travailler. */
  etapes: EtapePlan[]
  /** Les etapes reparties par semaine, de la premiere a la derniere. */
  semaines: Skill[][]
}

/** Notions par semaine selon le rythme choisi (jours de travail par semaine). */
export function notionsParSemaine(rythmeJours: number): number {
  if (rythmeJours >= 5) return 3
  if (rythmeJours >= 3) return 2
  return 1
}

export function syntheseSujet(bilan: BilanCompetence[], progress: ProgressMap, rythmeJours: number): SyntheseSujet {
  const parId = (id: string) => getSkill(id)
  const reussies: Skill[] = []
  const rateesBilan: BilanCompetence[] = []
  for (const b of bilan) {
    if (!parId(b.skill_id) || b.total === 0) continue
    if (b.justes >= b.total) reussies.push(parId(b.skill_id) as Skill)
    else rateesBilan.push(b)
  }
  // La plus couteuse d'abord, comme la liste « À revoir » du sujet.
  rateesBilan.sort((a, b) => b.perdus - a.perdus || a.justes / a.total - b.justes / b.total)
  const ratees = rateesBilan.map((b) => parId(b.skill_id) as Skill)

  // Pour chaque notion ratee : ses lacunes racines encore ouvertes, puis elle.
  const debloque = new Map<string, Set<string>>()
  const ajouter = (id: string, cible: string) => {
    if (!debloque.has(id)) debloque.set(id, new Set())
    debloque.get(id)!.add(cible)
  }
  for (const r of ratees) {
    for (const id of findRootGaps(progress, r.id)) if (id !== r.id && isExercisable(id)) ajouter(id, r.id)
    if (isExercisable(r.id)) ajouter(r.id, r.id)
  }
  // L'ordre du graphe : une racine passe toujours avant ce qu'elle debloque.
  const ordre = topologicalOrder([...debloque.keys()]).slice(0, ETAPES_MAX)
  const rateeIds = new Set(ratees.map((r) => r.id))
  const etapes: EtapePlan[] = ordre.map((id) => ({
    skill: parId(id) as Skill,
    pourquoi: rateeIds.has(id) ? 'ratee' : 'racine',
    debloque: [...debloque.get(id)!].filter((c) => c !== id).map((c) => parId(c) as Skill),
  }))

  const parSemaine = notionsParSemaine(rythmeJours)
  const semaines: Skill[][] = []
  etapes.forEach((e, i) => {
    const s = Math.floor(i / parSemaine)
    ;(semaines[s] ??= []).push(e.skill)
  })
  return { reussies, ratees, etapes, semaines }
}

/** « Commence par A, puis B, puis C. » */
export function phraseDuPlan(etapes: EtapePlan[]): string {
  if (etapes.length === 0) return ''
  const noms = etapes.map((e) => e.skill.label)
  if (noms.length === 1) return `Commence par ${noms[0]}.`
  return `Commence par ${noms[0]}, puis ${noms.slice(1).join(', puis ')}.`
}

export interface AvanceeDuPlan {
  /** La competence que Go travaille aujourd'hui pour ce plan (une racine nouvelle passe d'abord). */
  priorite: string | null
  /** Etapes du plan acquises. */
  faites: number
  total: number
  /** Semaine du plan ou l'on en est (1 pour la premiere). */
  semaine: number
}

/**
 * Ou en est un plan accepte (B4) : la premiere etape pas encore acquise, et
 * sa propre lacune racine si une nouvelle est apparue. Toutes acquises : le
 * plan est fini, priorite nulle.
 */
export function avanceeDuPlan(plan: { etapes: string[]; notions_par_semaine: number }, progress: ProgressMap): AvanceeDuPlan {
  const faites = plan.etapes.filter((id) => isCleared(progress, id)).length
  const suivante = plan.etapes.find((id) => !isCleared(progress, id)) ?? null
  const priorite = suivante ? (findPrimaryRootGap(progress, suivante) ?? null) : null
  const semaine = Math.min(Math.ceil(plan.etapes.length / plan.notions_par_semaine), Math.floor(faites / plan.notions_par_semaine) + 1)
  return { priorite, faites, total: plan.etapes.length, semaine }
}
