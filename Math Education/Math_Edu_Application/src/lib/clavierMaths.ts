// Clavier de maths sous le champ de reponse (lycee, sprint L0b).
//
// Pourquoi : le clavier d'un telephone n'a ni √, ni π, ni ∞, ni exposant ;
// un eleve qui ne peut pas taper « √(x) » ou « ]-∞ ; 3] » repond faux alors
// qu'il sait. La correction lit deja ces ecritures (correction.ts) : il
// manquait le moyen de les taper.
//
// Module pur : les touches a montrer, l'insertion a la place du curseur, et
// l'apercu de la saisie en LaTeX (dessine par KaTeX dans RichText).

import { levelRank } from '@/content'
import type { SchoolLevel } from '@/types/content'

export interface Touche {
  /** Ce qui s'affiche sur la touche. */
  libelle: string
  /** Ce qui s'insere dans le champ. */
  texte: string
  /** Nom lu par le lecteur d'ecran. */
  nom: string
}

const T = (libelle: string, texte: string, nom: string): Touche => ({ libelle, texte, nom })

/** Algebre du college (5e a 3e) : lettre, carre, racine, puissance, parentheses. */
const COLLEGE: Touche[] = [
  T('x', 'x', 'x'),
  T('x²', '²', 'au carré'),
  T('√', '√(', 'racine carrée'),
  T('^', '^', 'puissance'),
  T('(', '(', 'parenthèse ouvrante'),
  T(')', ')', 'parenthèse fermante'),
]

/** En plus au lycee : constantes, fonctions, infini, intervalles. */
const LYCEE: Touche[] = [
  T('π', 'π', 'pi'),
  T('e', 'e', 'e'),
  T('ln', 'ln(', 'logarithme népérien'),
  T('∞', '∞', 'infini'),
  T(';', ' ; ', 'point-virgule'),
  T('[', '[', 'crochet ouvrant'),
  T(']', ']', 'crochet fermant'),
  T('∪', ' ∪ ', 'union'),
  // Bilan de l'etape 12 : l'ensemble vide se tapait faute de mieux en « Ø ».
  T('∅', '∅', 'ensemble vide'),
]

/**
 * Les touches pour un exercice : aucune pour un QCM, un vrai ou faux ou une
 * reponse en chiffres (le ± suffit), ni avant la 5e, ou les reponses tapees
 * sont des mots ; l'algebre de la 5e a la 3e ; tout au lycee.
 */
export function touchesPour(type: string, classe: SchoolLevel | null | undefined): Touche[] {
  if (type !== 'texte' || !classe) return []
  const rang = levelRank(classe)
  if (rang < levelRank('5e')) return []
  return rang >= levelRank('2nde') ? [...COLLEGE, ...LYCEE] : COLLEGE
}

/** Insere `texte` a la place de la selection ; rend la valeur et la place du curseur. */
export function inserer(valeur: string, debut: number, fin: number, texte: string): { valeur: string; curseur: number } {
  const a = Math.max(0, Math.min(debut, valeur.length))
  const b = Math.max(a, Math.min(fin, valeur.length))
  return { valeur: valeur.slice(0, a) + texte + valeur.slice(b), curseur: a + texte.length }
}

const FONCTIONS = ['ln', 'exp', 'sin', 'cos', 'tan']

/**
 * La saisie ecrite en LaTeX, pour l'apercu : « √(x+1) » devient
 * \sqrt{x+1}, « x^(n+1) » x^{n+1}, « ln(x) » \ln(x), « ∞ » \infty. Une
 * parenthese non fermee s'arrete au bout de la saisie : l'apercu suit la
 * frappe, il ne juge rien (c'est la correction qui juge).
 */
export function versLatex(saisie: string): string {
  let i = 0
  const s = saisie

  /** Un groupe apres √ ou ^ : entre parentheses, ou le nombre ou la lettre qui suit. */
  function groupe(): string {
    if (s[i] === '(') {
      i += 1
      const debut = i
      let profondeur = 1
      while (i < s.length && profondeur > 0) {
        if (s[i] === '(') profondeur += 1
        if (s[i] === ')') profondeur -= 1
        i += 1
      }
      const dedans = s.slice(debut, profondeur === 0 ? i - 1 : i)
      return versLatex(dedans)
    }
    if (s[i] === '-') {
      i += 1
      return '-' + groupe()
    }
    const m = /^(\d+(?:[.,]\d+)?|[a-zA-Zπ])/.exec(s.slice(i))
    if (!m) return ''
    i += m[0].length
    return versLatex(m[0])
  }

  let sortie = ''
  while (i < s.length) {
    const c = s[i]
    const fonction = FONCTIONS.find((f) => s.startsWith(f, i))
    if (fonction) {
      sortie += `\\${fonction} `
      i += fonction.length
    } else if (c === '√') {
      i += 1
      sortie += `\\sqrt{${groupe()}}`
    } else if (c === '^') {
      i += 1
      sortie += `^{${groupe()}}`
    } else if (c === '²' || c === '³') {
      i += 1
      sortie += c === '²' ? '^{2}' : '^{3}'
    } else {
      sortie += ({ '∞': '\\infty ', 'π': '\\pi ', '∪': '\\cup ', '∅': '\\varnothing ', '*': '\\times ', '×': '\\times ', '{': '\\{', '}': '\\}', '\\': '', '$': '', '%': '\\%', '#': '', '&': '', '_': '\\_', '~': '' } as Record<string, string>)[c] ?? c
      i += 1
    }
  }
  return sortie
}

/** L'apercu n'est utile que si la saisie a quelque chose a dessiner. */
export function apercuUtile(saisie: string): boolean {
  return /[√^²³∞π∪∅]|ln|exp|sin|cos|tan/.test(saisie)
}
