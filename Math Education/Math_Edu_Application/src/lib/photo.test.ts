import { describe, expect, it } from 'vitest'

import { dimensionsReduites } from './photo'

describe('dimensionsReduites', () => {
  it('ramene le plus grand cote a 400 px, proportions gardees', () => {
    expect(dimensionsReduites(4000, 3000)).toEqual({ largeur: 400, hauteur: 300 })
    expect(dimensionsReduites(1080, 1920)).toEqual({ largeur: 225, hauteur: 400 })
  })

  it('ne grossit pas une petite image', () => {
    expect(dimensionsReduites(200, 150)).toEqual({ largeur: 200, hauteur: 150 })
  })

  it('refuse une image vide', () => {
    expect(() => dimensionsReduites(0, 100)).toThrow()
  })
})
