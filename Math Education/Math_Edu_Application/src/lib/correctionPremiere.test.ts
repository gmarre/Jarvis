import { describe, expect, it } from 'vitest'

import { checkAnswer } from './exercise'
import type { Exercise } from '@/types/content'

// Etape 15 (1re), arbitrages 17 et 18 du cartographe (4 decembre 2026) :
// l'eleve ecrit la reponse comme au cours ; le prefixe est retire avant la
// lecture du nombre, et les deux racines d'un trinome s'ecrivent d'un coup.

const c = (...codes: number[]) => String.fromCharCode(...codes)
const numerique = (value: number): Exercise =>
  ({ id: 'EX-M001-D-01', skill_id: 'M001', level: 'decouverte', type: 'numerique', statement: '', answer: { value }, solution_steps: [] }) as unknown as Exercise
const solutions = (value: string): Exercise =>
  ({ id: 'EX-F086-D-01', skill_id: 'F086', level: 'decouverte', type: 'texte', statement: '', answer: { value, forme: 'solutions' }, solution_steps: [] }) as unknown as Exercise

describe('correction de 1re : préfixes et racines', () => {
  it('retire le terme d une suite : u_4 =, u_{10} =, u₄ =', () => {
    for (const s of ['u_4 = 48', 'u_{10} = 48', `u${c(0x2084)} = 48`, 'v_12=48', '48']) {
      expect(checkAnswer(numerique(48), s).isCorrect, s).toBe(true)
    }
    expect(checkAnswer(numerique(48), 'u_4 = 47').isCorrect).toBe(false)
  })

  it("retire g′(x) = devant une expression, prime typographique comprise (relecture R3)", () => {
    const ex = { id: 'EX-N009-E-01', skill_id: 'N009', level: 'entrainement', type: 'texte', statement: '', answer: { value: '6x^2-3', forme: 'expression' }, solution_steps: [] } as unknown as Exercise
    for (const s of ["g'(x) = 6x^2 - 3", `g${c(0x2032)}(x) = 6x^2 - 3`, `g${c(0x2019)}(x) = 6x^2 - 3`, '6x^2 - 3']) {
      expect(checkAnswer(ex, s).isCorrect, s).toBe(true)
    }
    expect(checkAnswer(ex, `g${c(0x2032)}(x) = 6x^2 + 3`).isCorrect).toBe(false)
  })

  it('retire u3 = (indice tapé sans tiret bas, relecture R1)', () => {
    for (const s of ['u3 = 13', 'u3=13', 'v12 = 13']) {
      expect(checkAnswer(numerique(13), s).isCorrect, s).toBe(true)
    }
    expect(checkAnswer(numerique(13), 'u3 = 12').isCorrect).toBe(false)
  })

  it('retire le nombre dérivé : f\'(-1) =, f′(2) =, avec ou sans prime', () => {
    for (const s of ["f'(-1) = -3", `f${c(0x2032)}(-1) = -3`, `g${c(0x2019)}(2) = -3`, 'f(2) = -3', '-3']) {
      expect(checkAnswer(numerique(-3), s).isCorrect, s).toBe(true)
    }
  })

  it('retire la loi d une variable aléatoire : P(X = 8) =, P(X ⩽ 0) =', () => {
    for (const s of ['P(X = 8) = 0,25', `P(X ${c(0x2a7d)} 0) = 0,25`, `P(Y${c(0x2264)}2)=0,25`, 'P(X > 3) = 0,25', 'P(X >= 3) = 0,25', '0,25']) {
      expect(checkAnswer(numerique(0.25), s).isCorrect, s).toBe(true)
    }
    expect(checkAnswer(numerique(0.25), 'P(X = 8) = 0,75').isCorrect).toBe(false)
  })

  it('retire le produit scalaire : u⃗ · v⃗ =, AB⃗·AC⃗ =, u.v =', () => {
    for (const s of [`u${c(0x20d7)} ${c(0xb7)} v${c(0x20d7)} = 12`, `AB${c(0x20d7)}${c(0x22c5)}AC${c(0x20d7)} = 12`, 'u.v = 12', '12']) {
      expect(checkAnswer(numerique(12), s).isCorrect, s).toBe(true)
    }
  })

  it('lit les deux racines d un coup : 1 ± √5, (1 ± √5)/2', () => {
    const pm = c(0xb1)
    const racine = c(0x221a)
    for (const s of [`1 ${pm} ${racine}5`, `1${pm}${racine}5`, `1 - ${racine}5 ; 1 + ${racine}5`]) {
      expect(checkAnswer(solutions(`1 - ${racine}5 ; 1 + ${racine}5`), s).isCorrect, s).toBe(true)
    }
    expect(checkAnswer(solutions(`(1 - ${racine}5)/2 ; (1 + ${racine}5)/2`), `(1 ${pm} ${racine}5)/2`).isCorrect).toBe(true)
    // Un seul signe, ou le mauvais centre : refuse.
    expect(checkAnswer(solutions(`1 - ${racine}5 ; 1 + ${racine}5`), `1 + ${racine}5`).isCorrect).toBe(false)
    expect(checkAnswer(solutions(`1 - ${racine}5 ; 1 + ${racine}5`), `2 ${pm} ${racine}5`).isCorrect).toBe(false)
  })
})
