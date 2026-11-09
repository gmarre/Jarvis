import { describe, expect, it } from 'vitest'

import { decouperBlocsDeCode } from './blocsDeCode'
import { checkAnswer } from './exercise'
import type { Exercise, ExerciseAnswer, ExerciseChoice } from '@/types/content'

// Fin du sprint L0b (PLAN_LYCEE.md §5) : 20 exercices d'essai du lycee,
// rejoues contre la correction avant d'en ecrire un seul pour de vrai.
// Pour chacun : la reponse attendue, des ecritures justes qu'un eleve tape
// vraiment, et des erreurs plausibles qui doivent rester fausses. Les
// reponses ont ete recalculees a la main ; en L0a, sympy les recalculera.

interface Essai {
  nom: string
  type?: Exercise['type']
  answer: ExerciseAnswer
  choices?: ExerciseChoice[]
  justes: string[]
  fausses: string[]
  statement?: string
}

const etape = (key: string, text: string): ExerciseChoice => ({ key, text, misconception: null })

const ESSAIS: Essai[] = [
  {
    nom: '1. dérivée de x³ − 2x',
    answer: { value: '3x^2 - 2', forme: 'expression' },
    justes: ['3x² − 2', "f'(x) = 3x^2-2", '-2 + 3x*x'],
    fausses: ['3x²', '3x² − 2x', 'x² − 2'],
  },
  {
    nom: '2. dérivée de e^(2x)',
    answer: { value: '2e^(2x)', forme: 'expression' },
    justes: ['2exp(2x)', '2 e^(2x)', "f'(x)=2e^(2x)"],
    fausses: ['e^(2x)', '2xe^(2x)', '2e^x'],
  },
  {
    nom: '3. dérivée de ln(x² + 1)',
    answer: { value: '2x/(x^2+1)', forme: 'expression' },
    justes: ['2x/(1+x²)', '(2x)/(x^2+1)'],
    fausses: ['1/(x²+1)', '2x/(x²)', '2/(x²+1)'],
  },
  {
    nom: '4. une primitive de 2x e^(x²)',
    answer: { value: 'e^(x^2)', forme: 'expression' },
    justes: ['F(x) = e^(x²)', 'exp(x^2)'],
    fausses: ['2xe^(x²)', 'e^(2x)', 'x²e^(x²)'],
  },
  {
    nom: '5. limite de (2n + 1)/(n + 3)',
    type: 'numerique',
    answer: { value: 2 },
    justes: ['2', '2,0'],
    fausses: ['1/3', '0', '+∞'],
  },
  {
    nom: '6. limite de e^x en +∞',
    answer: { value: '+∞' },
    justes: ['+∞', '∞', 'plus l’infini', '+inf', 'lim = +∞'],
    fausses: ['-∞', '0', '1'],
  },
  {
    nom: '7. limite de ln(x) en 0',
    answer: { value: '-∞' },
    justes: ['−∞', 'moins l’infini', '-infini'],
    fausses: ['+∞', '0', '∞'],
  },
  {
    nom: '8. solutions de x² > 4',
    answer: { value: ']-∞ ; -2[ ∪ ]2 ; +∞[', forme: 'intervalle' },
    justes: [']−∞;−2[∪]2;+∞[', ']-inf ; -2[ U ]2 ; +inf[', 'S = ]2 ; +∞[ ∪ ]-∞ ; -2['],
    fausses: [']-2 ; 2[', ']-∞ ; -2] ∪ [2 ; +∞[', ']2 ; +∞['],
  },
  {
    nom: '9. domaine de définition de ln(x − 1)',
    answer: { value: ']1 ; +∞[', forme: 'intervalle' },
    justes: ['] 1 ; +∞ [', 'x ∈ ]1;+inf[', 'D_f = ]1 ; +∞['],
    fausses: ['[1 ; +∞[', ']0 ; +∞[', ']-∞ ; 1['],
  },
  {
    nom: '10. solution de e^x = 3',
    answer: { value: 'ln(3)', forme: 'solutions' },
    justes: ['x = ln 3', 'x=ln(3)', 'S = {ln(3)}'],
    fausses: ['x = e^3', 'x = 3', 'x = 1/3'],
  },
  {
    nom: '11. milieu de A(1 ; 2) et B(3 ; −4)',
    answer: { value: '(2 ; -1)', forme: 'coordonnees' },
    justes: ['(2;-1)', 'I(2 ; −1)', '(2, -1)'],
    fausses: ['(-1 ; 2)', '(4 ; -2)', '(2 ; 1)'],
  },
  {
    nom: '12. coordonnées du vecteur AB, A(1 ; 0 ; 2), B(3 ; 1 ; −1)',
    answer: { value: '(2 ; 1 ; -3)', forme: 'coordonnees' },
    justes: ['(2;1;-3)', 'AB(2 ; 1 ; −3)'],
    fausses: ['(-2 ; -1 ; 3)', '(4 ; 1 ; 1)', '(2 ; 1)'],
  },
  {
    nom: '13. terme général, premier terme 2 et raison 3',
    answer: { value: '3n + 2', forme: 'expression', variables: ['n'] },
    justes: ['u_n = 2 + 3n', 'un = 3n+2', 'u(n) = 3*n + 2'],
    fausses: ['2n + 3', '3n', '2 × 3^n'],
  },
  {
    nom: '14. 1 + 2 + … + n',
    answer: { value: 'n(n+1)/2', forme: 'expression', variables: ['n'] },
    justes: ['(n² + n)/2', 'n(n + 1)/2', '0,5n(n+1)'],
    fausses: ['n(n−1)/2', 'n²/2', 'n(n+1)'],
  },
  {
    nom: '15. façons de ranger 5 livres',
    answer: { value: '120', forme: 'expression', variables: [] },
    justes: ['120', '5!', '5 × 4 × 3 × 2 × 1'],
    fausses: ['5', '25', '4!'],
  },
  {
    nom: '16. nombre de paires dans un groupe de 5',
    type: 'numerique',
    answer: { value: 10 },
    justes: ['10'],
    fausses: ['20', '25', '5'],
  },
  {
    nom: '17. cos(π/3)',
    type: 'numerique',
    answer: { value: 0.5, accepted: ['1/2'] },
    justes: ['0,5', '1/2', '0.5'],
    fausses: ['√3/2', '-0,5', '2'],
  },
  {
    nom: '18. démonstration par récurrence, remise dans l’ordre',
    type: 'ordre',
    choices: [
      etape('a', 'Hérédité : on suppose $P(n)$ vraie pour un entier $n$.'),
      etape('b', 'Conclusion : $P(n)$ est vraie pour tout entier naturel $n$.'),
      etape('c', 'Initialisation : $P(0)$ est vraie.'),
      etape('d', 'On en déduit que $P(n+1)$ est vraie.'),
    ],
    answer: { value: 'c,a,d,b' },
    justes: ['c,a,d,b', 'C, A, D, B'],
    fausses: ['a,c,d,b', 'c,a,b,d', 'c,a,d'],
  },
  {
    nom: '19. que renvoie ce programme Python ?',
    type: 'numerique',
    statement: 'Que renvoie `f(4)` ?\n\n```python\ndef f(n):\n    s = 0\n    for k in range(n):\n        s = s + k\n    return s\n```',
    answer: { value: 6 },
    justes: ['6'],
    fausses: ['10', '4', '0'],
  },
  {
    nom: '20. tangente à x² en 1',
    answer: { value: 'y = 2x - 1', forme: 'equation', variables: ['x', 'y'] },
    justes: ['y=2x−1', 'y = -1 + 2x', '2x - y - 1 = 0'],
    fausses: ['y = 2x + 1', 'y = x - 1', 'y = 2x'],
  },
]

function exo(e: Essai): Exercise {
  return {
    id: 'EX-N900-E-01',
    skill_id: 'N900',
    level: 'entrainement',
    type: e.type ?? 'texte',
    statement: e.statement ?? e.nom,
    image: null,
    ...(e.choices ? { choices: e.choices } : {}),
    answer: e.answer,
    solution_steps: ['Essai.'],
    hint: null,
    estimated_duration_s: 60,
    review_status: 'brouillon',
    programme_ref: null,
  }
}

describe('vingt exercices d essai du lycée', () => {
  it('en compte bien vingt', () => {
    expect(ESSAIS).toHaveLength(20)
  })

  for (const e of ESSAIS) {
    it(e.nom, () => {
      const exercice = exo(e)
      expect(checkAnswer(exercice, String(e.answer.value)).isCorrect, 'la réponse attendue elle-même').toBe(true)
      for (const saisie of e.justes) expect(checkAnswer(exercice, saisie).isCorrect, `juste : ${saisie}`).toBe(true)
      for (const saisie of e.fausses) expect(checkAnswer(exercice, saisie).isCorrect, `fausse : ${saisie}`).toBe(false)
    })
  }

  it('garde le programme Python de l essai 19 avec son indentation', () => {
    const morceaux = decouperBlocsDeCode(ESSAIS[18].statement as string)
    expect(morceaux[1]).toEqual({
      code: 'def f(n):\n    s = 0\n    for k in range(n):\n        s = s + k\n    return s',
      langue: 'python',
    })
  })
})
