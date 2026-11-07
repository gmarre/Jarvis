import { describe, expect, it } from 'vitest'

import { actionRetour } from './retourAndroid'

describe('actionRetour', () => {
  it("reduit l'application sur un accueil, meme avec un historique", () => {
    expect(actionRetour('/travail', true)).toBe('reduire')
    expect(actionRetour('/parent', false)).toBe('reduire')
    expect(actionRetour('/prof/agenda', true)).toBe('reduire')
  })
  it("revient a l'ecran precedent ailleurs", () => {
    expect(actionRetour('/exercice/A012', true)).toBe('revenir')
    expect(actionRetour('/parcours', true)).toBe('revenir')
  })
  it("rejoint l'accueil sans historique (lien de notification)", () => {
    expect(actionRetour('/cartes/C-A-01', false)).toBe('accueil')
  })
})
