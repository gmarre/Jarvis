import { describe, expect, it } from 'vitest'

import { levelRank, skills } from '@/content'
import { partDeLAnnee, syntheseParent } from './syntheseParent'
import type { ProgressMap } from './dag'

/** Tout acquis jusqu'a la classe `jusqua` comprise. */
function acquisJusqua(rang: number): ProgressMap {
  const p: ProgressMap = {}
  for (const s of skills) {
    if (levelRank(s.school_level) <= rang) {
      p[s.id] = { skill_id: s.id, status: 'mastered', niveau: 5, attempts: 3 } as ProgressMap[string]
    }
  }
  return p
}

describe('synthese de l espace parent (retours du 25 novembre, D4 et D5)', () => {
  it('rien sans travail ni classe', () => {
    expect(syntheseParent({}, '3e', new Date(2027, 0, 15))).toBeNull()
    expect(syntheseParent(acquisJusqua(levelRank('4e')), null, new Date(2027, 0, 15))).toBeNull()
  })

  it('part de l annee : septembre au debut, juin a la fin, l ete compte comme fini', () => {
    expect(partDeLAnnee(new Date(2026, 8, 1))).toBeLessThan(0.05)
    expect(partDeLAnnee(new Date(2027, 1, 1))).toBeCloseTo(0.5, 1)
    expect(partDeLAnnee(new Date(2027, 6, 14))).toBe(1)
  })

  it('3e avec tout le college d avant acquis : aucune lacune, sur la bonne voie en septembre', () => {
    const s = syntheseParent(acquisJusqua(levelRank('4e')), '3e', new Date(2026, 8, 20))
    expect(s?.nbLacunes).toBe(0)
    expect(s?.priorites).toEqual([])
    expect(s?.examen?.nom).toBe('le brevet')
    expect(s?.examen?.trajectoire).toBe('bonne_voie')
  })

  it('3e avec le meme bagage en mai : en retard sur sa classe', () => {
    const s = syntheseParent(acquisJusqua(levelRank('4e')), '3e', new Date(2027, 4, 20))
    expect(s?.examen?.trajectoire).not.toBe('bonne_voie')
  })

  it('4e : pas d examen, mais les lacunes des classes passees en priorite, trois au plus', () => {
    const s = syntheseParent(acquisJusqua(levelRank('CM2')), '4e', new Date(2027, 0, 10))
    expect(s?.examen).toBeNull()
    expect(s?.nbLacunes).toBeGreaterThan(0)
    expect(s?.priorites.length).toBeLessThanOrEqual(3)
    for (const p of s?.priorites ?? []) expect(levelRank(p.school_level)).toBeLessThan(levelRank('4e'))
  })
})
