import { describe, expect, it } from 'vitest'

import { barreVisible, HAUT_DE_PAGE_PX } from './barreAuDefilement'

describe('barre d onglets au defilement', () => {
  it('se cache quand on descend franchement', () => {
    expect(barreVisible(true, 200, 260)).toBe(false)
  })

  it('revient des qu on remonte', () => {
    expect(barreVisible(false, 600, 560)).toBe(true)
  })

  it('reste visible en haut de page, meme en descendant', () => {
    expect(barreVisible(true, 0, HAUT_DE_PAGE_PX)).toBe(true)
    expect(barreVisible(false, 300, 10)).toBe(true)
  })

  it('ne bouge pas pour un petit tremblement', () => {
    expect(barreVisible(true, 400, 405)).toBe(true)
    expect(barreVisible(false, 400, 395)).toBe(false)
  })
})
