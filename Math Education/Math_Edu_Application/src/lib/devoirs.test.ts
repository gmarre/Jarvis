import { describe, expect, it } from 'vitest'

import { devoirsOuverts, etatDevoir, jourLocal } from './devoirs'

const devoir = (skill_id: string, echeance: string, cree_le = '2026-10-20T10:00:00Z') => ({
  id: skill_id, prof_id: 'p', eleve_id: 'e', skill_id, echeance, cree_le,
})

describe('devoirs', () => {
  it('garde les devoirs non acquis, le plus proche de son echeance d abord', () => {
    const ouverts = devoirsOuverts(
      [devoir('C012', '2026-11-05'), devoir('A002', '2026-11-01'), devoir('B004', '2026-10-30')],
      (id) => id === 'B004',
    )
    expect(ouverts.map((d) => d.skill_id)).toEqual(['A002', 'C012'])
  })

  it('un devoir est fait quand sa competence est acquise, en retard apres l echeance', () => {
    expect(etatDevoir(devoir('A002', '2026-10-25'), true, '2026-10-26')).toBe('fait')
    expect(etatDevoir(devoir('A002', '2026-10-25'), false, '2026-10-26')).toBe('en_retard')
    expect(etatDevoir(devoir('A002', '2026-10-26'), false, '2026-10-26')).toBe('a_faire')
  })

  it('date du jour locale au format de l echeance', () => {
    expect(jourLocal(new Date(2026, 9, 5, 23, 30))).toBe('2026-10-05')
  })
})
