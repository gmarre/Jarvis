import { describe, expect, it } from 'vitest'

import { bilanAttendu, mentoratOuvert, pointDeLaSemaine, pointsSansReponse, semaineEnCours } from '@/lib/mentorat'
import type { Mentorat } from '@/types/domain'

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

describe('fiche synthese du mentorat (retours du 25 novembre, M1 a M7)', () => {
  const base = { etat: 'actif' as const, debut: '2026-11-02', semaines: [] as Mentorat['semaines'], bilans: [] as Mentorat['bilans'] }

  it('neuf semaines datees, bilans aux semaines 3, 6 et 9', async () => {
    const { planDuMentorat } = await import('./mentorat')
    const plan = planDuMentorat(base, '2026-11-02')
    expect(plan).toHaveLength(9)
    expect(plan[0]).toMatchObject({ semaine: 1, du: '2026-11-02', au: '2026-11-08', etat: 'maintenant' })
    expect(plan.filter((s) => s.bilan).map((s) => s.semaine)).toEqual([3, 6, 9])
    expect(plan[8].au).toBe('2027-01-03')
  })

  it('une semaine passee sans point manque ; avec son point (et son bilan), elle est faite', async () => {
    const { planDuMentorat, regularite } = await import('./mentorat')
    const semaines = [
      { semaine: 1, point: 'J ai travaille', point_le: '2026-11-03T10:00:00Z', reponse: 'Bien', reponse_le: '2026-11-04T10:00:00Z' },
      { semaine: 3, point: 'Fait', point_le: '2026-11-17T10:00:00Z', reponse: null, reponse_le: null },
    ]
    const plan = planDuMentorat({ ...base, semaines }, '2026-11-24')
    expect(plan[0].etat).toBe('fait')
    expect(plan[1].etat).toBe('manque')
    // Semaine 3 : point ecrit, bilan pas encore ecrit.
    expect(plan[2].etat).toBe('manque')
    expect(plan[3].etat).toBe('maintenant')
    expect(regularite(plan)).toEqual({ faits: 2, attendus: 4 })
  })

  it('propose : le plan commence aujourd hui, rien n est en retard', async () => {
    const { planDuMentorat } = await import('./mentorat')
    const plan = planDuMentorat({ ...base, etat: 'propose', debut: null }, '2026-11-26')
    expect(plan[0].du).toBe('2026-11-26')
    expect(plan.every((s) => s.etat === 'a_venir')).toBe(true)
  })
})
