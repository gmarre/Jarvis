import { describe, expect, it } from 'vitest'

import { checkAnswer } from './exercise'

// Relecture de CM2_PAB (25 novembre 2026) : une reponse en liste dont l'enonce
// n'impose aucun ordre (diviseurs ou multiples communs, A027) se corrige avec
// la forme `solutions`, qui trie : « 4, 2, 1 » est aussi juste que « 1, 2, 4 ».

const liste = (value: string) => ({
  type: 'texte' as const,
  answer: { value, forme: 'solutions' as const },
  solution_steps: [],
})

describe('réponse en liste sans ordre imposé (forme solutions)', () => {
  it('accepte la liste dans n’importe quel ordre, avec virgules, points-virgules ou « et »', () => {
    for (const r of ['1, 2, 4', '4, 2, 1', '2 ; 4 ; 1', '1,2,4', '1, 2 et 4']) expect(checkAnswer(liste('1, 2, 4'), r).isCorrect).toBe(true)
    for (const r of ['36, 12, 24', '12 ; 24 ; 36']) expect(checkAnswer(liste('12, 24, 36'), r).isCorrect).toBe(true)
  })

  it('refuse une liste incomplète, trop longue ou avec un doublon', () => {
    for (const r of ['1, 2', '1, 2, 4, 8', '1, 2, 2, 4', '1, 3, 4']) expect(checkAnswer(liste('1, 2, 4'), r).isCorrect).toBe(false)
  })
})
