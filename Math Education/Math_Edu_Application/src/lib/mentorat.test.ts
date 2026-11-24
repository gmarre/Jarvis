import { describe, expect, it } from 'vitest'

import { bilanAttendu, mentoratOuvert, pointDeLaSemaine, pointsSansReponse, semaineEnCours } from '@/lib/mentorat'

describe('mentorat, formule A (M1)', () => {
  it('9 semaines a partir du jour de l’accord', () => {
    expect(semaineEnCours('2026-11-24', '2026-11-24')).toBe(1)
    expect(semaineEnCours('2026-11-24', '2026-11-30')).toBe(1)
    expect(semaineEnCours('2026-11-24', '2026-12-01')).toBe(2)
    expect(semaineEnCours('2026-11-24', '2027-01-25')).toBe(9)
    expect(semaineEnCours('2026-11-24', '2027-01-26')).toBeNull()
    expect(semaineEnCours(null, '2026-11-24')).toBeNull()
  })

  it('le bilan attendu : la semaine atteinte, pas encore ecrit', () => {
    const m = { etat: 'actif' as const, debut: '2026-11-03', bilans: [] as { semaine: 3 | 6 | 9; texte: string; ecrit_le: string }[] }
    expect(bilanAttendu(m, '2026-11-10')).toBeNull()
    expect(bilanAttendu(m, '2026-11-17')).toBe(3)
    expect(bilanAttendu({ ...m, bilans: [{ semaine: 3, texte: 't', ecrit_le: 'x' }] }, '2026-11-17')).toBeNull()
    expect(bilanAttendu({ ...m, etat: 'termine' }, '2026-11-17')).toBeNull()
  })

  it('le point de la semaine et les points sans reponse', () => {
    const semaines = [
      { semaine: 1, point: 'a', point_le: 'x', reponse: 'r', reponse_le: 'x' },
      { semaine: 2, point: 'b', point_le: 'x', reponse: null, reponse_le: null },
    ]
    expect(pointDeLaSemaine({ debut: '2026-11-17', semaines }, '2026-11-24')?.point).toBe('b')
    expect(pointsSansReponse({ semaines })).toEqual([2])
  })

  it('le mentorat ouvert : en cours d’abord, sinon propose', () => {
    expect(mentoratOuvert([{ etat: 'termine' }, { etat: 'propose' }, { etat: 'actif' }])?.etat).toBe('actif')
    expect(mentoratOuvert([{ etat: 'refuse' }])).toBeNull()
  })
})
