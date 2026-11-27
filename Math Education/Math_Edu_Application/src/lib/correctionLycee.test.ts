import { describe, expect, it } from 'vitest'

import { checkAnswer } from './exercise'
import type { Exercise, ExerciseAnswer } from '@/types/content'

// Correction des notations du lycee (sprint L0b, PLAN_LYCEE.md §5). Meme
// regle qu'au college : une reponse juste ecrite autrement est comptee juste,
// une ecriture ambigue est refusee, jamais devinee.

function exo(answer: ExerciseAnswer): Exercise {
  return {
    id: 'EX-N900-E-01',
    skill_id: 'N900',
    level: 'entrainement',
    type: 'texte',
    statement: 'Essai',
    image: null,
    answer,
    solution_steps: ['Essai.'],
    hint: null,
    estimated_duration_s: 60,
    review_status: 'brouillon',
    programme_ref: null,
  }
}

const juste = (answer: ExerciseAnswer, saisie: string) => checkAnswer(exo(answer), saisie).isCorrect

describe('fonctions du lycée : ln, exp, e, sin, cos, tan', () => {
  const derivee = { value: '2x e^(x^2)', forme: 'expression' as const }

  it('lit e comme la constante, et exp comme e^', () => {
    expect(juste(derivee, '2x*e^(x^2)')).toBe(true)
    expect(juste(derivee, '2x exp(x²)')).toBe(true)
    expect(juste(derivee, "f'(x) = 2xe^(x²)")).toBe(true)
    expect(juste(derivee, 'e^(x^2)')).toBe(false)
  })

  it('lit ln avec ou sans parenthèses', () => {
    const r = { value: '1 + ln(x)', forme: 'expression' as const }
    expect(juste(r, 'ln x + 1')).toBe(true)
    expect(juste(r, 'ln(x)+1')).toBe(true)
    expect(juste(r, 'log(x) + 1')).toBe(false)
  })

  it('accepte une écriture équivalente de ln', () => {
    expect(juste({ value: 'ln(6)', forme: 'expression', variables: [] }, 'ln 2 + ln 3')).toBe(true)
    expect(juste({ value: '3ln(2)', forme: 'expression', variables: [] }, 'ln(8)')).toBe(true)
    expect(juste({ value: '3ln(2)', forme: 'expression', variables: [] }, 'ln(6)')).toBe(false)
  })

  it('lit sin, cos et tan', () => {
    const r = { value: 'cos(x) - x sin(x)', forme: 'expression' as const }
    expect(juste(r, 'cos x − x sin x')).toBe(true)
    expect(juste(r, 'cos(x)+x*sin(x)')).toBe(false)
    expect(juste({ value: 'tan(x)', forme: 'expression' }, 'sin(x)/cos(x)')).toBe(true)
  })

  it('garde un produit quand toutes les lettres du nom sont des lettres de l expression', () => {
    expect(juste({ value: 't*a*n', forme: 'expression', variables: ['t', 'a', 'n'] }, 'tan')).toBe(true)
  })

  it('garde e comme lettre quand l exercice la déclare', () => {
    expect(juste({ value: '2e', forme: 'expression', variables: ['e'] }, 'e + e')).toBe(true)
  })
})

describe('suites et factorielle', () => {
  it('retire « u_n = » quand n est la lettre de l expression', () => {
    const r = { value: '3n + 2', forme: 'expression' as const, variables: ['n'] }
    expect(juste(r, 'u_n = 3n + 2')).toBe(true)
    expect(juste(r, 'u_{n} = 2 + 3n')).toBe(true)
    expect(juste(r, 'u(n) = 3n+2')).toBe(true)
    expect(juste(r, 'u_n = 3n')).toBe(false)
  })

  it('compte n! juste, et compare des factorielles écrites autrement', () => {
    expect(juste({ value: '120', forme: 'expression', variables: [] }, '5!')).toBe(true)
    const r = { value: '(n+1)!', forme: 'expression' as const, variables: ['n'] }
    expect(juste(r, '(n+1) × n!')).toBe(true)
    expect(juste(r, 'n! + 1')).toBe(false)
  })
})

describe('infini', () => {
  it('lit +∞ de plusieurs façons', () => {
    const r = { value: '+∞' }
    for (const saisie of ['+∞', '∞', '+ ∞', 'plus l’infini', '+infini', '+inf', 'lim = +∞']) {
      expect(juste(r, saisie)).toBe(true)
    }
    expect(juste(r, '-∞')).toBe(false)
    expect(juste(r, '0')).toBe(false)
  })

  it('lit −∞', () => {
    expect(juste({ value: '-∞' }, 'moins l infini')).toBe(true)
    expect(juste({ value: '-∞' }, '−∞')).toBe(true)
    expect(juste({ value: '-∞' }, '∞')).toBe(false)
  })
})

describe('intervalles', () => {
  const r = { value: ']-∞ ; 3] ∪ [5 ; +∞[', forme: 'intervalle' as const }

  it('accepte les écritures usuelles d une réunion', () => {
    expect(juste(r, ']−∞;3]∪[5;+∞[')).toBe(true)
    expect(juste(r, ']-inf ; 3] U [5 ; +inf[')).toBe(true)
    expect(juste(r, 'x ∈ ]-∞ ; 3] ∪ [5 ; +∞[')).toBe(true)
    expect(juste(r, '[5 ; +∞[ ∪ ]-∞ ; 3]')).toBe(true)
  })

  it('refuse un crochet mal tourné ou fermé sur l infini', () => {
    expect(juste(r, ']-∞ ; 3[ ∪ [5 ; +∞[')).toBe(false)
    expect(juste(r, '[-∞ ; 3] ∪ [5 ; +∞[')).toBe(false)
    expect(juste(r, ']-∞ ; 3]')).toBe(false)
  })

  it('lit des bornes calculées et la virgule décimale', () => {
    expect(juste({ value: '[1/2 ; √2[', forme: 'intervalle' }, '[0,5 ; √2[')).toBe(true)
    expect(juste({ value: '[2,5 ; 3]', forme: 'intervalle' }, '[2.5, 3]')).toBe(true)
    expect(juste({ value: ']0 ; +∞[', forme: 'intervalle' }, ']0 ; ln(1) + ∞[')).toBe(false)
  })

  it('lit ℝ et l ensemble vide', () => {
    expect(juste({ value: ']-∞ ; +∞[', forme: 'intervalle' }, 'ℝ')).toBe(true)
    expect(juste({ value: '∅', forme: 'intervalle' }, 'S = ∅')).toBe(true)
    expect(juste({ value: '∅', forme: 'intervalle' }, '[0 ; 1]')).toBe(false)
    // La lettre barree du clavier du telephone (bilan de l'etape 12).
    for (const s of ['Ø', 'ø', 'S = Ø', 'x ∈ Ø']) expect(juste({ value: '∅', forme: 'intervalle' }, s)).toBe(true)
    expect(juste({ value: ']0 ; 1[', forme: 'intervalle' }, 'Ø')).toBe(false)
  })
})

describe('coordonnées', () => {
  const r = { value: '(2 ; -3)', forme: 'coordonnees' as const }

  it('accepte le nom du point, les parenthèses facultatives et la virgule', () => {
    expect(juste(r, '(2;-3)')).toBe(true)
    expect(juste(r, 'A(2 ; −3)')).toBe(true)
    expect(juste(r, "A' = (2 ; -3)")).toBe(true)
    expect(juste(r, '(2, -3)')).toBe(true)
    expect(juste(r, '2 ; -3')).toBe(true)
  })

  it('refuse l ordre inversé ou une coordonnée de trop', () => {
    expect(juste(r, '(-3 ; 2)')).toBe(false)
    expect(juste(r, '(2 ; -3 ; 0)')).toBe(false)
  })

  it('lit des coordonnées calculées, et l espace', () => {
    expect(juste({ value: '(1/2 ; √3/2)', forme: 'coordonnees' }, '(0,5 ; √(3)/2)')).toBe(true)
    expect(juste({ value: '(1 ; 0 ; 2)', forme: 'coordonnees' }, 'u(1;0;2)')).toBe(true)
  })
})
