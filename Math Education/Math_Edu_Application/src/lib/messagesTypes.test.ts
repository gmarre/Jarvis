import { describe, expect, it } from 'vitest'

import { messagesTypes, trousRestants } from './messagesTypes'

describe('messages types du professeur (R9, P7)', () => {
  it('salue l’élève par son prénom, ou sans prénom', () => {
    expect(messagesTypes('Léa')[0].texte.startsWith('Bonjour Léa,')).toBe(true)
    expect(messagesTypes('  ')[0].texte.startsWith('Bonjour,')).toBe(true)
  })

  it('chaque modèle a au moins un trou à compléter', () => {
    for (const m of messagesTypes('Léa')) expect(trousRestants(m.texte).length).toBeGreaterThan(0)
  })

  it('compte les trous qui restent, et aucun quand tout est rempli', () => {
    expect(trousRestants('Pense au devoir [lequel] pour [quel jour].')).toEqual(['[lequel]', '[quel jour]'])
    expect(trousRestants('Pense au devoir sur les fractions pour jeudi.')).toEqual([])
  })

  it('un crochet sur plusieurs lignes n’est pas un trou', () => {
    expect(trousRestants('[début\nfin]')).toEqual([])
  })
})
