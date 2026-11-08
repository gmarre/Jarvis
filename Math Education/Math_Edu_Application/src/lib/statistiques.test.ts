import { describe, expect, it } from 'vitest'

import { emptyProgress, type ProgressMap } from './dag'
import {
  controlesDuProfil,
  domainesDuProfil,
  justesDuPremierCoup,
  phraseDuMois,
  pourcent,
  reussiteParType,
  seancesTenues,
  semainesDeTravail,
  semainesTenuesDaffilee,
  titreDuMois,
} from './statistiques'
import type { ControlePrevu, FlashcardProgress } from '@/types/domain'

// Jeudi 14 novembre 2030, 17 h : la semaine en cours a commence lundi 11.
const MAINTENANT = new Date(2030, 10, 14, 17, 0)

/** Une reponse a 17 h, `jours` jours avant maintenant. */
function il_y_a(jours: number, heure = 17): string {
  const d = new Date(MAINTENANT)
  d.setDate(d.getDate() - jours)
  d.setHours(heure, 0, 0, 0)
  return d.toISOString()
}

describe('pourcent', () => {
  it('arrondit, et ne dit rien quand il n y a rien a mesurer', () => {
    expect(pourcent(2, 3)).toBe(67)
    expect(pourcent(0, 0)).toBeNull()
  })
})

describe('semaines de travail', () => {
  it('compte les jours travailles par semaine, de lundi a dimanche, la semaine en cours en dernier', () => {
    // Cette semaine : lundi et mercredi (deux reponses le meme jour = une seance).
    // La precedente : trois jours.
    const dates = [il_y_a(3), il_y_a(1), il_y_a(1, 18), il_y_a(4), il_y_a(6), il_y_a(9)]
    const s = semainesDeTravail(dates, 3, 3, null, MAINTENANT)
    expect(s.map((x) => x.lundi)).toEqual(['2030-10-28', '2030-11-04', '2030-11-11'])
    expect(s.map((x) => x.faites)).toEqual([0, 3, 2])
    expect(s.map((x) => x.tenue)).toEqual([false, true, false])
    expect(s[2].enCours).toBe(true)
  })

  it('ne compte pas les semaines finies avant l inscription', () => {
    const s = semainesDeTravail([il_y_a(1)], 4, 3, il_y_a(5), MAINTENANT)
    expect(s.map((x) => x.avantInscription)).toEqual([true, true, false, false])
    // Deux semaines comptees : 1 seance sur 6, pas 1 sur 12.
    expect(seancesTenues(s)).toEqual({ faites: 1, visees: 6 })
  })

  it('une seance en plus ne rattrape pas une semaine manquee', () => {
    const s = semainesDeTravail([il_y_a(4), il_y_a(5), il_y_a(6), il_y_a(7), il_y_a(8)], 2, 3, null, MAINTENANT)
    expect(s.map((x) => x.faites)).toEqual([5, 0])
    expect(seancesTenues(s)).toEqual({ faites: 3, visees: 6 })
  })

  it('compte les semaines tenues d affilee ; la semaine en cours ne rompt rien tant qu elle n est pas finie', () => {
    const tenue = (lundi: string, enCours = false) => ({ lundi, faites: 3, visees: 3, tenue: true, enCours, avantInscription: false })
    const ratee = (lundi: string, enCours = false) => ({ lundi, faites: 1, visees: 3, tenue: false, enCours, avantInscription: false })
    expect(semainesTenuesDaffilee([ratee('a'), tenue('b'), tenue('c'), ratee('d', true)])).toBe(2)
    expect(semainesTenuesDaffilee([tenue('a'), tenue('b'), tenue('c', true)])).toBe(3)
    expect(semainesTenuesDaffilee([tenue('a'), ratee('b'), ratee('c', true)])).toBe(0)
    expect(semainesTenuesDaffilee([])).toBe(0)
  })
})

describe('justes du premier coup', () => {
  it('juge la premiere reponse de chaque exercice, dans la fenetre seulement', () => {
    const attempts = [
      { exercise_id: 'e1', is_correct: true, created_at: il_y_a(2) },
      // Rate puis reussi : pas juste du premier coup.
      { exercise_id: 'e2', is_correct: true, created_at: il_y_a(1) },
      { exercise_id: 'e2', is_correct: false, created_at: il_y_a(3) },
      // Premiere reponse il y a 40 jours : hors des 4 semaines.
      { exercise_id: 'e3', is_correct: true, created_at: il_y_a(40) },
      { exercise_id: 'e3', is_correct: true, created_at: il_y_a(1) },
    ]
    expect(justesDuPremierCoup(attempts, MAINTENANT)).toEqual({ justes: 1, total: 2 })
  })
})

describe('ce qui marche, selon le type de travail', () => {
  it('cartes defi sues a la derniere revision, exercices du premier coup, points des grands problemes', () => {
    const carte = (id: string, sue: boolean, jours: number): FlashcardProgress => ({
      card_id: id,
      skill_id: 'C018',
      box: 2,
      next_review_at: il_y_a(-3),
      reviews: 1,
      last_knew: sue,
      updated_at: il_y_a(jours),
    })
    const r = reussiteParType(
      [{ exercise_id: 'e1', is_correct: false, created_at: il_y_a(2) }],
      { a: carte('a', true, 1), b: carte('b', false, 2), c: carte('c', true, 50) },
      [
        { score: 6, total: 9, created_at: il_y_a(3) },
        { score: 9, total: 9, created_at: il_y_a(60) },
      ],
      MAINTENANT,
    )
    expect(r).toEqual({
      defis: { sues: 1, total: 2 },
      exercices: { justes: 0, total: 1 },
      grands: { points: 6, total: 9 },
    })
  })
})

describe('domaines jusqu a sa classe', () => {
  it('compte les notions de toutes les classes jusqu a la sienne, dans l ordre du Cartable', () => {
    const progress: ProgressMap = { C001: { ...emptyProgress('C001'), status: 'mastered', niveau: 4 } }
    const d = domainesDuProfil(progress, 'CE1')
    expect(d[0].id).toBe('A')
    const fractions = d.find((x) => x.id === 'C')!
    expect(fractions.acquises).toBe(1)
    // En CE1 : pas les fractions de 4e.
    expect(fractions.total).toBeLessThan(domainesDuProfil({}, '4e').find((x) => x.id === 'C')!.total)
    // Aucun domaine sans notion a cette classe (les fonctions commencent en 5e).
    expect(d.some((x) => x.id === 'J')).toBe(false)
  })
})

describe('mes controles', () => {
  const controle = (id: string, date: string): ControlePrevu => ({
    id,
    eleve_id: 'e',
    date_controle: date,
    chapitres: ['MM-C-06'],
    competences: ['C015', 'C018'],
    cree_le: il_y_a(10),
  })

  it('a venir d abord avec les notions pretes, puis les passes, le plus recent d abord', () => {
    const lignes = controlesDuProfil(
      [controle('passe-ancien', '2030-10-02'), controle('futur', '2030-11-20'), controle('passe', '2030-10-16')],
      { progress: {}, defis: {}, attempts: [], superAttempts: [] },
      MAINTENANT,
    )
    expect(lignes.map((l) => l.controle.id)).toEqual(['futur', 'passe', 'passe-ancien'])
    expect(lignes[0]).toMatchObject({ aVenir: true, pretes: 0, notions: 2 })
    expect(lignes[0].chapitres).toEqual(['Nombres rationnels : produit, inverse, quotient, problèmes'])
    expect(lignes[1]).toMatchObject({ aVenir: false, pretes: null })
  })
})

describe('mon mois', () => {
  it('nomme le mois avec l elision', () => {
    expect(titreDuMois(new Date(2030, 9, 1))).toBe('Mon mois d’octobre')
    expect(titreDuMois(new Date(2030, 10, 1))).toBe('Mon mois de novembre')
  })

  it('dit le mois en une phrase, sans ce qui n a pas eu lieu', () => {
    const progress: ProgressMap = { C018: { ...emptyProgress('C018'), status: 'mastered', niveau: 4 } }
    const attempts = [
      { skill_id: 'C018', is_correct: true, created_at: il_y_a(1) },
      { skill_id: 'C018', is_correct: true, created_at: il_y_a(2) },
    ]
    const vide = phraseDuMois(MAINTENANT, attempts, [], progress, [], [])
    expect(vide).toEqual({ phrase: '2 séances, 1 notion acquise.', acquises: 1 })

    const plein = phraseDuMois(
      MAINTENANT,
      attempts,
      [{ reussi: true, created_at: il_y_a(1) }],
      progress,
      [{ id: 'd', prof_id: 'p', eleve_id: 'e', skill_id: 'C018', echeance: '2030-11-20', cree_le: il_y_a(5) }],
      [{ id: 'c', eleve_id: 'e', date_controle: '2030-11-20', chapitres: [], competences: [], cree_le: il_y_a(5) }],
    )
    expect(plein.phrase).toBe('2 séances, 1 notion acquise, 1 contrôle, 1 grand problème réussi, 1 devoir fait sur 1.')
  })
})
