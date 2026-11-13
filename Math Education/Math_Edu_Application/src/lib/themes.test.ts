import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

import { LETTRES_DOMAINES, ORDRE_DISQUE, ORDRE_LISTE } from './domaines'
import { THEMES, themeDe } from './themes'

// Les palettes sont lues dans styles/themes.css, la source unique : ce test
// echoue si une ambiance oublie une couleur ou rend un texte illisible.

type Rgb = [number, number, number]

function lirePalettes(): Record<string, Record<string, Rgb>> {
  const css = readFileSync(resolve(__dirname, '../styles/themes.css'), 'utf8')
  const palettes: Record<string, Record<string, Rgb>> = {}
  for (const bloc of css.matchAll(/\[data-theme='([a-z]+)'\]\s*\{([^}]*)\}/g)) {
    const couleurs: Record<string, Rgb> = {}
    for (const [, nom, r, g, b] of bloc[2].matchAll(/--c-([a-zA-Z0-9-]+):\s*(\d+)\s+(\d+)\s+(\d+);/g)) {
      couleurs[nom] = [Number(r), Number(g), Number(b)]
    }
    palettes[bloc[1]] = couleurs
  }
  return palettes
}

/** Luminance relative et rapport de contraste (WCAG 2.1). */
function luminance([r, g, b]: Rgb): number {
  const canal = (v: number) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b)
}

function contraste(a: Rgb, b: Rgb): number {
  const [haut, bas] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (haut + 0.05) / (bas + 0.05)
}

const palettes = lirePalettes()

// Texte sur fond, 4,5 au moins (AA, texte courant). Les couleurs d'etat
// pleines (mastered, progress) servent de pastilles, pas de texte : elles
// n'y sont pas.
const PAIRES: [texte: string, fond: string][] = [
  ...['ink', 'ink-soft', 'ink-muted', 'ink-subtle', 'ink-faint'].flatMap((t) => [
    [t, 'canvas'] as [string, string],
    [t, 'surface'] as [string, string],
  ]),
  ['ink', 'muted'],
  ['ink-soft', 'muted'],
  ['ink-muted', 'muted'],
  ['on-ink', 'ink'],
  ['accent', 'surface'],
  ['accent', 'canvas'],
  ['on-accent', 'accent'],
  ['accent-700', 'accent-50'],
  ['on-hero', 'hero'],
  ['on-hero-soft', 'hero'],
  ['on-hero-btn', 'hero-btn'],
  ['nav-ink', 'nav'],
  ['nav-ink-soft', 'nav'],
  ['nav-active-ink', 'nav-active'],
  ['mastered-700', 'mastered-50'],
  ['mastered-900', 'mastered-50'],
  ['progress-700', 'progress-50'],
  ['progress-900', 'progress-50'],
  ['wrong-600', 'surface'],
  ['wrong-600', 'wrong-50'],
  // Graphe par domaine (C17) : titres « Il faut d'abord » en orange sur la
  // surface ; sur la pastille orange pale, le texte reste a l'encre (l'orange
  // y tombe a 4,4 en Vif et colore). « Autre domaine » s'ecrit sur sa pastille.
  ['racine', 'surface'],
  ['ink', 'racine-50'],
  ['lien', 'lien-50'],
  ['lien', 'surface'],
]

describe('styles/themes.css', () => {
  it('definit les cinq ambiances, avec les memes couleurs que Racine clair', () => {
    expect(Object.keys(palettes).sort()).toEqual(THEMES.map((t) => t.id).sort())
    const reference = Object.keys(palettes.clair).sort()
    expect(reference.length).toBeGreaterThan(50)
    for (const id of Object.keys(palettes)) expect(Object.keys(palettes[id]).sort(), id).toEqual(reference)
  })

  for (const { id } of THEMES) {
    it(`${id} : chaque texte se lit sur son fond (4,5 au moins)`, () => {
      const p = palettes[id]
      const illisibles = PAIRES.filter(([t, f]) => contraste(p[t], p[f]) < 4.5).map(
        ([t, f]) => `${t} sur ${f} : ${contraste(p[t], p[f]).toFixed(2)}`,
      )
      expect(illisibles).toEqual([])
    })

    it(`${id} : chaque domaine, lycee compris, a sa couleur, visible sur le fond (3 au moins pour le lycee)`, () => {
      const p = palettes[id]
      for (const d of LETTRES_DOMAINES) expect(p[`domaine-${d}`], `domaine-${d}`).toBeDefined()
      // Seules les couleurs du lycee (L0b) et de Q (A12) sont tenues a 3 : celles du
      // college, choisies avant, descendent a 2,2 en Vif et colore sur blanc.
      for (const d of ['H', 'I', 'M', 'N', 'O', 'Q']) {
        expect(contraste(p[`domaine-${d}`], p.surface), `domaine-${d}`).toBeGreaterThanOrEqual(3)
      }
    })

    it(`${id} : acquis, en cours et a venir se distinguent`, () => {
      const p = palettes[id]
      const distance = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
      expect(distance(p.mastered, p.progress)).toBeGreaterThan(100)
      expect(distance(p.mastered, p['locked-200'])).toBeGreaterThan(100)
      expect(distance(p.progress, p['locked-200'])).toBeGreaterThan(100)
      // L'accent (les boutons) ne se confond pas avec l'etat « acquis ».
      expect(distance(p.accent, p.mastered)).toBeGreaterThan(80)
    })
  }
})

describe('themeDe', () => {
  it('garde le choix de l eleve', () => {
    expect(themeDe({ theme: 'nuit', role: 'eleve', niveau_scolaire: 'CE2' })).toBe('nuit')
  })

  it('met Vif et colore du CP au CM2, Racine clair ensuite et pour les adultes', () => {
    expect(themeDe({ theme: null, role: 'eleve', niveau_scolaire: 'CM2' })).toBe('vif')
    expect(themeDe({ theme: null, role: 'eleve', niveau_scolaire: '6e' })).toBe('clair')
    expect(themeDe({ theme: null, role: 'parent', niveau_scolaire: null })).toBe('clair')
    expect(themeDe(null)).toBe('clair')
  })
})

describe('lib/domaines.ts', () => {
  it('range les dix-sept domaines dans les deux ordres, sans doublon', () => {
    expect(new Set(ORDRE_LISTE).size).toBe(17)
    expect([...ORDRE_DISQUE].sort()).toEqual([...ORDRE_LISTE].sort())
  })
})
