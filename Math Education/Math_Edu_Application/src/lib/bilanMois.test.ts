import { describe, expect, it } from 'vitest'

import { bilanDuMois, moisDe } from './bilanMois'
import type { ProgressMap } from './dag'

const t = (skill_id: string, jour: number, is_correct = true, mois = 9) => ({
  skill_id, is_correct, created_at: new Date(2026, mois, jour, 17).toISOString(),
})
const progress = { A001: { niveau: 4 }, A002: { niveau: 2 } } as unknown as ProgressMap
const devoir = (skill_id: string, echeance: string) => ({ id: skill_id, prof_id: 'p', eleve_id: 'e', skill_id, echeance, cree_le: '' })

describe('bilanDuMois', () => {
  it('compte jours de travail, exercices et super exercices reussis du mois seulement', () => {
    const b = bilanDuMois(
      '2026-10',
      [t('A001', 3), t('A001', 3, false), t('A002', 12), t('A002', 30, true, 8)],
      [{ reussi: true, created_at: new Date(2026, 9, 12).toISOString() }, { reussi: false, created_at: new Date(2026, 9, 13).toISOString() }],
      progress,
      [],
    )
    expect(b.joursDeTravail).toBe(2)
    expect(b.exercicesReussis).toBe(2)
    expect(b.superReussis).toBe(1)
  })

  it('acquises : travaillees dans le mois et acquises aujourd hui', () => {
    expect(bilanDuMois('2026-10', [t('A001', 3), t('A002', 4)], [], progress, []).acquises).toEqual(['A001'])
  })

  it('devoirs du mois et devoirs faits', () => {
    const b = bilanDuMois('2026-10', [], [], progress, [devoir('A001', '2026-10-20'), devoir('A002', '2026-10-28'), devoir('A001', '2026-11-02')])
    expect(b.devoirs).toEqual({ total: 2, faits: 1 })
  })

  it('mois au format AAAA-MM', () => {
    expect(moisDe(new Date(2026, 0, 5))).toBe('2026-01')
  })
})
