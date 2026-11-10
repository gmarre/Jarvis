import { describe, expect, it } from 'vitest'

import { bilanSujet, cleCritere, etapesDuSujet, phraseDeLaNote, pointsAutoEvalues, type ExercicePublic } from './sujet'

const etape = (key: string, skill_id: string | null, points: number) => ({ key, skill_id, statement: 's', type: 'numerique', points })

const EXERCICES: ExercicePublic[] = [
  {
    key: '1',
    titre: 'Le jardin',
    points: 5,
    contexte: 'c',
    images: [],
    questions: [{ key: '1', enonce: 'e', points: 5, skill_ids: ['G042'], points_grille: 2, etapes: [etape('e1q1a', 'G042', 2), etape('e1q1b', 'G042', 1)] }],
  },
  {
    key: '2',
    titre: 'La carte',
    points: 4,
    contexte: 'c',
    images: [],
    questions: [
      { key: '1', enonce: 'e', points: 2, skill_ids: [], points_grille: 0, etapes: [etape('e2q1', null, 2)] },
      { key: '2', enonce: 'e', points: 2, skill_ids: ['J001'], points_grille: 0, etapes: [etape('e2q2', 'J001', 2)] },
    ],
  },
]

describe('sujets : points et bilan (A12)', () => {
  it('epreuve : toutes les etapes ; guide : celles d un exercice', () => {
    expect(etapesDuSujet(EXERCICES).map((e) => e.etape.key)).toEqual(['e1q1a', 'e1q1b', 'e2q1', 'e2q2'])
    expect(etapesDuSujet(EXERCICES, '2').map((e) => e.etape.key)).toEqual(['e2q1', 'e2q2'])
  })

  it('compte les points et liste les competences a revoir, la plus couteuse d abord', () => {
    const justes = new Set(['e1q1b', 'e2q1'])
    const b = bilanSujet(etapesDuSujet(EXERCICES), (k) => justes.has(k))
    expect(b.points).toBe(3)
    expect(b.total).toBe(7)
    expect(b.aRevoir).toEqual(['G042', 'J001'])
    expect(b.parCompetence.find((c) => c.skill_id === 'G042')).toEqual({ skill_id: 'G042', justes: 1, total: 2, perdus: 2 })
  })

  it('une notion hors du graphe compte dans la note, pas dans le bilan', () => {
    const b = bilanSujet(etapesDuSujet(EXERCICES, '2'), () => false)
    expect(b.total).toBe(4)
    expect(b.parCompetence.map((c) => c.skill_id)).toEqual(['J001'])
  })

  it('auto-evaluation : seuls les criteres des questions corrigees, cles inconnues ignorees', () => {
    const cles = [
      { exercice: '1', key: '1', corrige: [], grille: [{ critere: 'a', points: 2 }, { critere: 'b', points: 1 }] },
      { exercice: '2', key: '1', corrige: [], grille: [{ critere: 'c', points: 3 }] },
    ]
    const coches = { [cleCritere('1', '1', 0)]: true, [cleCritere('2', '1', 0)]: true, 'x.y.9': true, [cleCritere('1', '1', 1)]: 'oui' }
    expect(pointsAutoEvalues(cles, coches)).toMatchObject({ points: 5, total: 6 })
    expect(pointsAutoEvalues(cles, coches, '1')).toMatchObject({ points: 2, total: 3 })
  })

  it('la note dit toujours ce qui est corrige et ce qui est auto-evalue', () => {
    expect(phraseDeLaNote({ points: 86, total: 98 }, { points: 1, total: 2 })).toBe(
      '86 sur 98 corrigés par Racine, et 1 sur 2 que tu t’es donnés face au corrigé. La rédaction n’est pas notée.',
    )
    expect(phraseDeLaNote({ points: 3, total: 4 }, null)).toBe('3 sur 4 corrigés par Racine. La rédaction n’est pas notée.')
  })
})
