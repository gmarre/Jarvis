import { describe, expect, it } from 'vitest'

import { devoirsOuverts, etatDevoir, jourLocal, entrainementsPour, etatDevoirSujet } from './devoirs'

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

describe('devoirs d’entraînement (R9, P4)', () => {
  const s = (id: string, examen: 'dnb' | 'devoir', school_level: string, autre: Record<string, unknown> = {}) => ({
    id, examen, nature: 'type' as const, inspire_de: null as string | null, school_level, serie: null as string | null, ...autre,
  })
  it('les devoirs blancs de la classe, et en 3e un sujet de brevet par modèle, jamais la banque', () => {
    const sujets = [
      s('DB-5E-C', 'devoir', '5e', { serie: 'C' }),
      s('DB-4E-A', 'devoir', '4e', { serie: 'A' }),
      s('TB-DNB-2027-03', 'dnb', '3e', { inspire_de: 'X' }),
      s('TB-DNB-2027-03-V2', 'dnb', '3e', { inspire_de: 'X' }),
      s('TB-BANQUE-1', 'dnb', '3e', { serie: 'banque' }),
      s('DB-3E-B', 'devoir', '3e', { serie: 'B' }),
    ]
    expect(entrainementsPour(sujets, '5e').map((x) => x.id)).toEqual(['DB-5E-C'])
    expect(entrainementsPour(sujets, '3e').map((x) => x.id)).toEqual(['DB-3E-B', 'TB-DNB-2027-03'])
    expect(entrainementsPour(sujets, null)).toEqual([])
  })
  it('fait quand le sujet est rendu en entier après avoir été donné', () => {
    const d = { sujet_id: 'DB-5E-C', echeance: '2026-11-30', cree_le: '2026-11-20T10:00:00Z' }
    const p = (mode: 'epreuve' | 'guide', created_at: string, sujet_id = 'DB-5E-C') => ({ sujet_id, mode, created_at })
    expect(etatDevoirSujet(d, [p('epreuve', '2026-11-22T10:00:00Z')], '2026-11-24')).toBe('fait')
    expect(etatDevoirSujet(d, [p('guide', '2026-11-22T10:00:00Z')], '2026-11-24')).toBe('a_faire')
    expect(etatDevoirSujet(d, [p('epreuve', '2026-11-10T10:00:00Z')], '2026-11-24')).toBe('a_faire')
    expect(etatDevoirSujet(d, [], '2026-12-01')).toBe('en_retard')
  })
})
