import { describe, expect, it } from 'vitest'

import { planDeCours, type ExerciceNiveau } from './planDeCours'

const ex = (id: string, level: ExerciceNiveau['level']): ExerciceNiveau => ({ id, level })

describe('préparer un cours (R9, P5)', () => {
  it('une découverte, deux entraînements, une maîtrise, dans cet ordre', () => {
    const l = [ex('M1', 'maitrise'), ex('D1', 'decouverte'), ex('E1', 'entrainement'), ex('D2', 'decouverte'), ex('E2', 'entrainement'), ex('E3', 'entrainement')]
    expect(planDeCours(l).map((e) => e.id)).toEqual(['D1', 'E1', 'E2', 'M1'])
  })

  it('complète un niveau vide avec ce qui reste', () => {
    const l = [ex('D1', 'decouverte'), ex('D2', 'decouverte'), ex('E1', 'entrainement'), ex('D3', 'decouverte')]
    expect(planDeCours(l).map((e) => e.id)).toEqual(['D1', 'D2', 'D3', 'E1'])
  })

  it('rend moins de 4 exercices si la compétence en a moins, et rien sans exercice', () => {
    expect(planDeCours([ex('E1', 'entrainement')]).map((e) => e.id)).toEqual(['E1'])
    expect(planDeCours([])).toEqual([])
  })
})
