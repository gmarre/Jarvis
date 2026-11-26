import { describe, expect, it } from 'vitest'

import { getSkill, levelRank, skills } from '@/content'
import { ancestorsOf, isExercisable, type ProgressMap } from './dag'
import { notionsParSemaine, phraseDuPlan, syntheseSujet, ETAPES_MAX } from './syntheseSujet'

/** Une notion de 3e qui a au moins une lacune possible en dessous. */
const cible = skills.find((s) => s.school_level === '3e' && isExercisable(s.id) && [...ancestorsOf(s.id)].some(isExercisable))!
const reussie = skills.find((s) => s.school_level === '3e' && isExercisable(s.id) && s.id !== cible.id)!

function tout(rangMax: number, sauf: Set<string> = new Set()): ProgressMap {
  const p: ProgressMap = {}
  for (const s of skills) {
    if (levelRank(s.school_level) <= rangMax && !sauf.has(s.id)) {
      p[s.id] = { skill_id: s.id, status: 'mastered', niveau: 5, attempts: 3 } as ProgressMap[string]
    }
  }
  return p
}

describe('synthese apres un devoir blanc ou un brevet blanc (retours du 25 novembre, B1 a B3)', () => {
  const bilan = [
    { skill_id: reussie.id, justes: 3, total: 3, perdus: 0 },
    { skill_id: cible.id, justes: 1, total: 3, perdus: 4 },
  ]

  it('separe reussites et echecs', () => {
    const s = syntheseSujet(bilan, tout(levelRank('4e')), 3)
    expect(s.reussies.map((x) => x.id)).toEqual([reussie.id])
    expect(s.ratees.map((x) => x.id)).toEqual([cible.id])
  })

  it('une racine ouverte passe avant la notion ratee, et dit ce qu elle debloque', () => {
    const racine = [...ancestorsOf(cible.id)].find(isExercisable)!
    const s = syntheseSujet(bilan, tout(levelRank('4e'), new Set([racine])), 3)
    const ids = s.etapes.map((e) => e.skill.id)
    expect(ids).toContain(cible.id)
    const premiere = s.etapes[0]
    expect(premiere.pourquoi).toBe('racine')
    expect(premiere.debloque.map((d) => d.id)).toContain(cible.id)
    expect(ids.indexOf(cible.id)).toBeGreaterThan(0)
    expect(s.etapes.length).toBeLessThanOrEqual(ETAPES_MAX)
  })

  it('reparti par semaine selon le rythme', () => {
    expect(notionsParSemaine(1)).toBe(1)
    expect(notionsParSemaine(3)).toBe(2)
    expect(notionsParSemaine(6)).toBe(3)
    const s = syntheseSujet(bilan, {}, 1)
    expect(s.semaines.every((sem) => sem.length === 1)).toBe(true)
    expect(s.semaines.flat().length).toBe(s.etapes.length)
  })

  it('tout juste : aucun plan', () => {
    const s = syntheseSujet([{ skill_id: reussie.id, justes: 2, total: 2, perdus: 0 }], {}, 3)
    expect(s.etapes).toEqual([])
    expect(phraseDuPlan(s.etapes)).toBe('')
  })

  it('la phrase du plan', () => {
    const a = getSkill(reussie.id)!
    const b = getSkill(cible.id)!
    expect(phraseDuPlan([{ skill: a, pourquoi: 'racine', debloque: [] }, { skill: b, pourquoi: 'ratee', debloque: [] }])).toBe(
      `Commence par ${a.label}, puis ${b.label}.`,
    )
  })
})

describe('avancee d un plan accepte (B4)', () => {
  it('la premiere etape non acquise donne la priorite ; tout acquis : plan fini', async () => {
    const { avanceeDuPlan } = await import('./syntheseSujet')
    const a = skills.find((s) => s.school_level === 'CP' && isExercisable(s.id) && s.prerequisites.length === 0)!
    const b = skills.find((s) => s.school_level === 'CP' && isExercisable(s.id) && s.prerequisites.length === 0 && s.id !== a.id)!
    const plan = { etapes: [a.id, b.id], notions_par_semaine: 1 }
    const vide = avanceeDuPlan(plan, {})
    expect(vide.priorite).toBe(a.id)
    expect(vide.faites).toBe(0)
    expect(vide.semaine).toBe(1)
    const aFait = { [a.id]: { skill_id: a.id, status: 'mastered', niveau: 5, attempts: 3 } } as ProgressMap
    const suite = avanceeDuPlan(plan, aFait)
    expect(suite.priorite).toBe(b.id)
    expect(suite.semaine).toBe(2)
    const tout = { ...aFait, [b.id]: { skill_id: b.id, status: 'mastered', niveau: 5, attempts: 3 } } as ProgressMap
    expect(avanceeDuPlan(plan, tout).priorite).toBeNull()
  })
})
