import { describe, expect, it } from 'vitest'

import { arrondiCinq, deuxSemaines, joursDuRythme, planning, resumeDuJour, texteSemainePlanning, type Travail } from './planning'

// Dimanche 8 novembre 2026, midi (heure locale).
const DIMANCHE = new Date(2026, 10, 8, 12)
const MERCREDI_4 = new Date(2026, 10, 4, 12)
const iso = (j: number, mois = 10, h = 17) => new Date(2026, mois, j, h).toISOString()
const exo = (j: number, mois = 10, duree_s = 120): Travail => ({ date: iso(j, mois), genre: 'exercice', duree_s })

describe('planning', () => {
  it('montre les séances faites, puis les jours prévus et le contrôle à sa date', () => {
    const p = planning({
      travaux: [exo(2), exo(2), exo(4), exo(7), { date: iso(7), genre: 'defi' }],
      joursTravail: [1, 3, 6],
      rythme: 3,
      dateControle: '2026-11-13',
      minutesSeance: 20,
      minutesAujourdhui: null,
      maintenant: DIMANCHE,
    })
    expect(p.seances.map((s) => `${s.jourCourt}${s.numero}:${s.type}`)).toEqual([
      'mer.4:faite',
      'sam.7:faite',
      'lun.9:avenir',
      'mer.11:avenir',
      'ven.13:controle',
      'sam.14:avenir',
    ])
    expect(p.seances.find((s) => s.numero === 9)?.minutes).toBe(20)
    expect(p.seances.find((s) => s.numero === 7)?.detail).toBe('Samedi 7 : 2 min, 1 exercice, 1 carte défi.')
    expect(p.faitesSemaine).toBe(3)
    expect(p.joursSupposes).toBe(false)
  })

  it('montre les jours prévus manqués depuis le premier travail, et la séance du jour', () => {
    const p = planning({
      travaux: [exo(26, 9), exo(28, 9)],
      joursTravail: [1, 3, 6],
      rythme: 3,
      dateControle: null,
      minutesSeance: 20,
      minutesAujourdhui: 15,
      maintenant: MERCREDI_4,
    })
    // Mer. 28 (faite), sam. 31 et lun. 2 (manquées), aujourd'hui, puis trois séances :
    // sept cases, la plus ancienne sort pour tenir dans six.
    expect(p.seances.map((s) => s.type)).toEqual(['manquee', 'manquee', 'aujourdhui', 'avenir', 'avenir', 'avenir'])
    expect(p.seances[2].jourCourt).toBe('auj.')
    expect(p.seances[2].detail).toBe('Aujourd’hui : environ 15 min.')
    expect(p.faitesSemaine).toBe(0)
  })

  it('suppose des jours répartis quand l’élève n’en a pas choisi, sans passé avant le premier travail', () => {
    const p = planning({
      travaux: [],
      joursTravail: [],
      rythme: 3,
      dateControle: null,
      minutesSeance: null,
      minutesAujourdhui: null,
      maintenant: DIMANCHE,
    })
    expect(p.joursSupposes).toBe(true)
    expect(p.seances.every((s) => s.type === 'avenir')).toBe(true)
    expect(p.seances[0].detail).toBe('Lundi 9 : ta séance.')
    expect(texteSemainePlanning(p, false)).toBe('Ta première flamme t’attend')
  })

  it('marque la séance du jour faite', () => {
    const p = planning({
      travaux: [exo(8, 10, 600)],
      joursTravail: [7],
      rythme: 2,
      dateControle: null,
      minutesSeance: 20,
      minutesAujourdhui: 20,
      maintenant: DIMANCHE,
    })
    const auj = p.seances.find((s) => s.jourCourt === 'auj.')
    expect(auj?.type).toBe('aujourdhui_faite')
    expect(auj?.detail).toBe('Aujourd’hui : 10 min, 1 exercice.')
    expect(texteSemainePlanning(p, true)).toBe('1 sur 2 cette semaine')
  })
})

describe('deuxSemaines', () => {
  it('donne la semaine en cours et la suivante, repos compris', () => {
    const [cette, suivante] = deuxSemaines({
      travaux: [exo(2), exo(4)],
      joursTravail: [1, 3, 6],
      rythme: 3,
      dateControle: '2026-11-13',
      minutesSeance: 20,
      minutesAujourdhui: null,
      maintenant: DIMANCHE,
    })
    expect(cette.jours.map((j) => j.type)).toEqual(['faite', 'repos', 'faite', 'repos', 'repos', 'manquee', 'repos'])
    expect(cette.jours[6].jourCourt).toBe('auj.')
    expect(suivante.jours.map((j) => j.type)).toEqual(['avenir', 'repos', 'avenir', 'repos', 'controle', 'avenir', 'repos'])
    expect(suivante.jours[0].minutes).toBe(20)
  })
})

describe('petits outils', () => {
  it('arrondit aux cinq minutes, jamais sous cinq', () => {
    expect(arrondiCinq(2)).toBe(5)
    expect(arrondiCinq(18)).toBe(20)
    expect(arrondiCinq(22)).toBe(20)
  })
  it('garde les jours choisis, sinon ceux du rythme', () => {
    expect(joursDuRythme([2, 4], 3)).toEqual({ jours: [2, 4], supposes: false })
    expect(joursDuRythme([], 2)).toEqual({ jours: [2, 5], supposes: true })
  })
  it('résume seulement ce qui a été fait', () => {
    expect(resumeDuJour({ exercices: 0, defis: 2, supers: 0, duree_s: 20 })).toBe('2 cartes défi')
  })
})
