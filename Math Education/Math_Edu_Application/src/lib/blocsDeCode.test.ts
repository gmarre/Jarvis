import { describe, expect, it } from 'vitest'

import { decouperBlocsDeCode } from './blocsDeCode'

describe('blocs de code du contenu', () => {
  it('sort un programme Python du texte, lignes vides et indentation comprises', () => {
    const texte = 'Que renvoie ce programme ?\n\n```python\ndef f(n):\n    s = 0\n\n    return s\n```\n\nRéponds avec un nombre.'
    expect(decouperBlocsDeCode(texte)).toEqual([
      { texte: 'Que renvoie ce programme ?' },
      { code: 'def f(n):\n    s = 0\n\n    return s', langue: 'python' },
      { texte: 'Réponds avec un nombre.' },
    ])
  })

  it('laisse un texte sans bloc tel quel', () => {
    expect(decouperBlocsDeCode('Calcule `x`.')).toEqual([{ texte: 'Calcule `x`.' }])
  })

  it('accepte un bloc sans langue', () => {
    expect(decouperBlocsDeCode('```\nprint(1)\n```')).toEqual([{ code: 'print(1)', langue: null }])
  })
})
