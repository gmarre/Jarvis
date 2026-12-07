import { describe, expect, it } from 'vitest'

import { checkAnswer, type ExerciceACorriger, type ReponseAttendue } from '../../supabase/functions/_shared/correction'

// Etape 15 (1re), reglages releves aux lots R4 a R6 (decembre 2026).
// Caracteres speciaux par leur code : voir « Pieges connus » de .claude/rules/app.md.

const c = (...codes: number[]) => String.fromCharCode(...codes)
const PI = c(0x3c0)
const R = c(0x221a)
const INTER = c(0x2229)
const BARRE = c(0x304)
const INF = c(0x2a7d)

const juste = (type: 'numerique' | 'texte', answer: ReponseAttendue, saisie: string) =>
  checkAnswer({ type, answer, solution_steps: [] } as ExerciceACorriger, saisie).isCorrect

function verifier(type: 'numerique' | 'texte', answer: ReponseAttendue, acceptees: string[], refusees: string[]) {
  for (const s of acceptees) expect(juste(type, answer, s), `accepter ${s}`).toBe(true)
  for (const s of refusees) expect(juste(type, answer, s), `refuser ${s}`).toBe(false)
}

describe('réglages de 1re : fonctions absentes de la réponse attendue (R4)', () => {
  it('refuse cos, sin, tan quand la réponse n en contient pas', () => {
    verifier(
      'texte',
      { value: `(${R}3 - 1)/2`, forme: 'expression', variables: [] },
      [`(${R}3 - 1)/2`, `${R}3/2 - 1/2`, `-1/2 + ${R}3/2`, `(racine de 3 - 1)/2`],
      [`cos(${PI}/6) - cos(${PI}/3)`, `sin(${PI}/3) - sin(${PI}/6)`, `${R}3/2 - cos(${PI}/3)`, `COS(pi/6) - 1/2`],
    )
    verifier('texte', { value: '(1/2 ; 0)', forme: 'coordonnees' }, ['(0,5 ; 0)'], [`(cos(${PI}/3) ; sin(0))`])
  })

  it('refuse e, exp, ln quand la réponse n en contient pas', () => {
    verifier('texte', { value: '8', forme: 'expression', variables: [] }, ['8'], ['3e^0 + 5', '3exp(0) + 5', '8 + ln(1)'])
    verifier('texte', { value: '0', forme: 'solutions' }, ['x = 0', '0'], ['ln(1)', 'x = ln 1'])
  })

  it('lit les fonctions de la même famille que la réponse', () => {
    verifier('texte', { value: '2e^2', forme: 'expression', variables: [] }, ['2e^2', `2e${c(0xb2)}`, '2exp(2)', 'e^2 + e^2'], [`2e^2cos(0)`])
    verifier('texte', { value: '1 + ln(2)', forme: 'expression', variables: [] }, ['ln(2) + 1', 'ln(2e)'], ['1 + ln(3)'])
    verifier('texte', { value: 'sin(x)/cos(x)', forme: 'expression' }, ['tan(x)', 'sin(x)/cos(x)'], ['cos(x)/sin(x)'])
    // Une ecriture de `accepted` suffit.
    verifier('texte', { value: '1/2', accepted: [`cos(${PI}/3)`], forme: 'expression', variables: [] }, [`cos(${PI}/3)`], [])
  })

  it('ne touche ni aux lettres de l expression ni aux réponses en mots', () => {
    verifier('texte', { value: 'tan + 1', forme: 'expression', variables: ['t', 'a', 'n'] }, ['1 + tan', '1 + nat'], [])
    verifier('texte', { value: 'a*b^2', forme: 'expression', variables: ['a', 'b', 'e'] }, ['ab^2', 'ab^2 + e^2 - e^2'], [])
    verifier('texte', { value: `${R}29`, forme: 'solutions', unit: 'cm' }, ['racine de 29', `hp = ${R}29`, 'sqrt(29)'], [])
    verifier('texte', { value: 'aucune solution', forme: 'solutions' }, ['aucune solution', 'pas de solution'], [])
  })
})

describe('réglages de 1re : forme réduite avec √, π, e (R4)', () => {
  const reduite = (value: string, variables: string[] = []): ReponseAttendue => ({ value, forme: 'reduite', variables })
  it('lit une expression sans lettre et refuse ce qui se réduit encore', () => {
    verifier('texte', reduite('2e^2'), ['2e^2', `2e${c(0xb2)}`, '2exp(2)', 'e^2*2'], ['e^2 + e^2', 'e^2*(3-2) + e^2', '2e^(3-1)', '2e*e', '2e^3'])
    verifier('texte', reduite(`2${R}2`), [`2${R}2`, `${R}2*2`], [`${R}8`, `${R}2 + ${R}2`])
    verifier('texte', reduite(`7${PI}/6`), [`7${PI}/6`, '7pi/6', `7/6*${PI}`], [`${PI} + ${PI}/6`, `2${PI}*7/12`])
    verifier('texte', reduite(`(1 + ${R}5)/2`), [`(1 + ${R}5)/2`, `1/2 + ${R}5/2`, `(${R}5+1)/2`], [`(3 - 2 + ${R}5)/2`])
    verifier('texte', reduite(`-(1 + ${R}5)/2`), [`-(1 + ${R}5)/2`, `(-1 - ${R}5)/2`], [])
    verifier('texte', reduite(`3 + ${PI}`), [`${PI} + 3`], [`1 + 2 + ${PI}`])
    verifier('texte', reduite('2ln(3)'), ['2ln(3)', '2 ln 3'], ['ln(3) + ln(3)'])
  })
  it('garde la forme réduite du collège', () => {
    verifier('texte', reduite('5x + 3', ['x']), ['3 + 5x', '5*x + 3'], ['2x + 3x + 3', '5x + 1 + 2', 'x*5 + 3*1 + 0', '2 × 2,5x + 3'])
    verifier('texte', reduite('2x', ['x']), ['2x'], [`${R}4x`, `${R}2*${R}2x`, 'x + x', '2x^2/x'])
    verifier('texte', reduite(`2${PI}x`, ['x']), [`2${PI}x`, `2x${PI}`], [`${PI}x + ${PI}x`])
  })
})

describe('réglages de 1re : radian (R4)', () => {
  it('lit radian et radians comme rad', () => {
    verifier('numerique', { value: 0.75, unit: 'rad' }, ['0,75', '0,75 rad', '0,75 radian', '0,75 radians'], ['0,75 degrés', '0,75 °', '0,75 radis'])
    verifier('texte', { value: `${PI}/4`, forme: 'expression', variables: [], unit: 'rad' }, ['pi/4 rad', 'pi/4 radians'], ['pi/3 radians'])
  })
})

describe('réglages de 1re : coordonnées nommées (R5)', () => {
  it('lit x = 9 ; y = -4, dans les deux ordres', () => {
    verifier(
      'texte',
      { value: '(9 ; -4)', forme: 'coordonnees' },
      ['x = 9 ; y = -4', 'x=9, y=-4', 'x = 9 et y = -4', '(x = 9 ; y = -4)', 'y = -4 ; x = 9', 'x_A = 9 ; y_A = -4', 'xA = 9 et yA = -4', '(x ; y) = (9 ; -4)', `u${c(0x20d7)}(9 ; -4)`, `u${c(0x20d7)} = (9 ; -4)`, 'A(9 ; -4)', '(9, -4)'],
      ['x = -4 ; y = 9', 'x = 9', 'x = 9 ; x = -4', 'x_A = 9 ; y_B = -4', 'y = 9 ; x = -4', 'x = 9 ; y = 4', '(y ; x) = (9 ; -4)'],
    )
    verifier('texte', { value: '(4,5 ; 30,5)', forme: 'coordonnees' }, ['x = 4,5 ; y = 30,5', 'x = 4,5, y = 30,5', 'x = 9/2 et y = 61/2'], ['x = 4 ; y = 5'])
    verifier('texte', { value: '(1 ; 0 ; 2)', forme: 'coordonnees' }, ['x = 1 ; y = 0 ; z = 2'], ['x = 1 ; y = 0'])
  })
})

describe('réglages de 1re : préfixes (R6)', () => {
  it('retire indice, somme de probabilités, double inégalité, espérance', () => {
    const noms = [
      `P(B_3 ${INTER} R)`, `P(B3 ${INTER} R)`, `P(B${c(0x2083)} ${INTER} R)`, `P(B_{3} ${INTER} R)`, 'P_{B_3}(R)', 'P_{A}(B)',
      `P_A(B) + P_A${BARRE}(B)`, 'P(A) + P(B)',
      `P(1 < X ${INF} 3)`, 'P(1 <= X <= 3)', 'P(-1<X<2,5)',
      'E (X)', 'E(X + Y)', 'E(X+Y)', 'E(2X - 3)', 'V (X)', `V(X ${c(0x2212)} Y)`, `${c(0x3c3)}(X)`, `${c(0x3c3)} (X)`, `E(X${c(0xb2)})`,
    ]
    for (const nom of noms) verifier('numerique', { value: 0.35 }, [`${nom} = 0,35`, `${nom}=0,35`, `${nom} = 7/20`], [`${nom} = 0,36`, `${nom}`])
  })
  it('ne lit pas un calcul comme un nom', () => {
    verifier('numerique', { value: 7 }, ['7'], ['3 + 4 = 7', 'E(3) + 4 = 7', '1 - P(A) = 7', '2X + 3 = 7'])
  })
  it('retire aussi le préfixe devant une écriture de accepted', () => {
    verifier('numerique', { value: 0.34, accepted: ['34 %', '34%'] }, ['34 %', 'P(B) = 34 %', 'P(B)=34%', 'P(B) = 0,34'], ['P(B) = 35 %', '34', 'P(B) = 34'])
  })
})

describe('réglages de 1re : préfixe et égalité acceptée', () => {
  it('ne retire pas un nom devant une égalité déjà écrite dans accepted', () => {
    // EX-J002-D-02 : antécédent 4, « g(4) = 17 » accepté tel quel seulement.
    verifier('numerique', { value: 4, accepted: ['g(4) = 17'] }, ['4', 'g(4) = 17', 'x = 4'], ['x = g(4) = 17', 'g(5) = 17'])
  })
})
