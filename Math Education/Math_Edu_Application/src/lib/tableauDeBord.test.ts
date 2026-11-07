import { describe, expect, it } from 'vitest'

import { evenementsAVenir, semaineDeTravail } from './tableauDeBord'

describe('semaineDeTravail', () => {
  // Jeudi 22 octobre 2026 : la semaine va du lundi 19 au dimanche 25.
  const JEUDI = new Date(2026, 9, 22, 12, 0)
  it('du lundi au dimanche, les jours a venir sans flamme ni manque', () => {
    const dates = [
      new Date(2026, 9, 18, 10).toISOString(), // dimanche d'avant : hors semaine
      new Date(2026, 9, 19, 9).toISOString(),
      new Date(2026, 9, 22, 8).toISOString(),
    ]
    const semaine = semaineDeTravail(dates, JEUDI)
    expect(semaine.map((j) => j.lettre).join('')).toBe('LMMJVSD')
    expect(semaine.map((j) => j.travaille)).toEqual([true, false, false, true, false, false, false])
    expect(semaine.map((j) => j.futur)).toEqual([false, false, false, false, true, true, true])
    expect(semaine.findIndex((j) => j.aujourdhui)).toBe(3)
  })
  it('le dimanche ferme la semaine', () => {
    const semaine = semaineDeTravail([], new Date(2026, 9, 25, 20))
    expect(semaine[6].aujourdhui).toBe(true)
    expect(semaine.some((j) => j.futur)).toBe(false)
  })
})

describe('evenementsAVenir', () => {
  it('garde les 7 jours a venir, sans les devoirs faits, controle d abord le meme jour', () => {
    const liste = evenementsAVenir({
      maintenant: new Date(2026, 10, 3, 10, 0),
      controles: [
        { date_controle: '2026-11-05', titre: 'Théorème de Pythagore' },
        { date_controle: '2026-11-20', titre: 'Trop loin' },
      ],
      devoirs: [
        { echeance: '2026-11-04', titre: 'Racine carrée', skillId: 'G050', fait: false },
        { echeance: '2026-11-04', titre: 'Déjà fait', skillId: 'G051', fait: true },
      ],
      cours: [{ debut: new Date(2026, 10, 5, 17, 0).toISOString(), titre: 'Mme Leroy' }],
    })
    expect(liste.map((e) => `${e.jour.getDate()} ${e.type} ${e.titre}`)).toEqual([
      '4 devoir Racine carrée',
      '5 controle Théorème de Pythagore',
      '5 cours Mme Leroy',
    ])
    expect(liste[0].lien).toBe('/exercice/G050')
  })
})
