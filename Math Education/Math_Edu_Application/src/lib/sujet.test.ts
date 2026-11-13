import { describe, expect, it } from 'vitest'

import {
  assemblerSujet,
  bilanSujet,
  cleCritere,
  cleDuModele,
  ErreurAssemblage,
  etapesAssemblees,
  etapesDuSujet,
  phraseDeLaNote,
  pointsAutoEvalues,
  questionsAssemblees,
  type ExercicePublic,
  type SujetPublic,
} from './sujet'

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

// --- Sujets assembles (decision D5) ------------------------------------------

/** Un frere du modele 2018 : memes cles et points, enonces propres a la version. */
function frere(n: number, inspire_de: string | null = 'DNB-2018-MET-06'): SujetPublic {
  const ex = (key: string, points: number, etapes: [string, number][]): ExercicePublic => ({
    key,
    titre: `${key} version ${n}`,
    points,
    contexte: `Contexte ${key} de la version ${n}`,
    images: [],
    questions: [{ key: '1', enonce: 'e', points, skill_ids: [], points_grille: 0, etapes: etapes.map(([k, p]) => etape(k, 'G042', p)) }],
  })
  return {
    id: `TB-DNB-2018-MET-06-${n}`,
    examen: 'dnb',
    serie: 'generale',
    nature: 'type',
    school_level: '3e',
    titre: `Sujet type n° ${n}`,
    duree_min: 120,
    calculatrice: true,
    parties: null,
    total_points: 9,
    inspire_de,
    consignes: '',
    source: {},
    programme_ref: null,
    notions_hors_dag: [],
    exercices: [ex('ex1', 3, [['e1a', 2], ['e1b', 1]]), ex('ex2', 2, [['e2a', 2]]), ex('ex3', 4, [['e3a', 4]])],
  }
}

describe('sujets assembles exercice par exercice (D5)', () => {
  const [v1, v2, v3] = [frere(1), frere(2), frere(3)]

  it('garde l ordre de la base et prend chaque exercice dans sa source', () => {
    const s = assemblerSujet(v1, [v2, v3], { ex1: v3.id, ex2: v1.id, ex3: v2.id })
    expect(s.id).toBe(v1.id)
    expect(s.exercices.map((ex) => ex.titre)).toEqual(['ex1 version 3', 'ex2 version 1', 'ex3 version 2'])
    expect(s.total_points).toBe(9)
  })

  it('refuse une source d un autre modele, absente, ou un exercice sans source', () => {
    const etranger = { ...frere(4, 'DNB-2019-MET-06'), id: 'TB-DNB-2027-03' }
    expect(() => assemblerSujet(v1, [etranger], { ex1: etranger.id, ex2: v1.id, ex3: v1.id })).toThrow(ErreurAssemblage)
    expect(() => assemblerSujet(v1, [], { ex1: v2.id, ex2: v1.id, ex3: v1.id })).toThrow(/introuvable/)
    expect(() => assemblerSujet(v1, [v2], { ex1: v2.id, ex2: v1.id })).toThrow(/ex3 sans source/)
    expect(() => assemblerSujet(v1, [v2], { ex1: v2.id, ex2: v1.id, ex3: v1.id, ex9: v2.id })).toThrow(/inconnu/)
  })

  it('un sujet seul (sans inspire_de) n a pas de frere', () => {
    const seul = frere(5, null)
    expect(cleDuModele(seul)).toBe(`seul:${seul.id}`)
    expect(() => assemblerSujet(frere(6, null), [seul], { ex1: seul.id, ex2: seul.id, ex3: seul.id })).toThrow(ErreurAssemblage)
  })

  it('refuse une source incomplete ou aux points differents', () => {
    const incomplet = { ...v2, exercices: v2.exercices.slice(0, 2) }
    expect(() => assemblerSujet(v1, [incomplet], { ex1: v1.id, ex2: v1.id, ex3: v2.id })).toThrow(/pas d'exercice ex3/)
    const autresPoints = frere(2)
    autresPoints.exercices[0].questions[0].etapes[0].points = 1
    autresPoints.exercices[0].questions[0].etapes[1].points = 2
    expect(() => assemblerSujet(v1, [autresPoints], { ex1: v2.id, ex2: v1.id, ex3: v1.id })).toThrow(/points/)
  })

  it('compte le total des seuls exercices servis, et chaque etape avec la cle de sa source', () => {
    const composition = { ex1: v3.id, ex2: v1.id, ex3: v2.id }
    const s = assemblerSujet(v1, [v2, v3], composition)
    const etapes = etapesDuSujet(s.exercices)
    expect(bilanSujet(etapes, () => true).total).toBe(9)
    expect(bilanSujet(etapesDuSujet(s.exercices, 'ex2'), () => true).total).toBe(2)
    const cles = Object.fromEntries(
      [v1, v2, v3].map((v) => [
        v.id,
        {
          etapes: v.exercices.flatMap((ex) => ex.questions.flatMap((q) => q.etapes.map((e) => ({ key: e.key, de: v.id })))),
          questions: v.exercices.map((ex) => ({ exercice: ex.key, key: '1', corrige: [v.id], grille: [] })),
        },
      ]),
    )
    const parCle = etapesAssemblees(v1.id, composition, cles, etapes)
    expect(parCle.get('e1a')?.de).toBe(v3.id)
    expect(parCle.get('e3a')?.de).toBe(v2.id)
    expect(questionsAssemblees(v1.id, composition, cles, ['ex1', 'ex2', 'ex3']).map((q) => q.corrige[0])).toEqual([v3.id, v1.id, v2.id])
    // Sans composition, tout vient de la base.
    expect(questionsAssemblees(v1.id, null, cles, ['ex1']).map((q) => q.corrige[0])).toEqual([v1.id])
    expect(() => etapesAssemblees(v1.id, { ex1: 'TB-INCONNU' }, cles, etapes)).toThrow(ErreurAssemblage)
  })
})
