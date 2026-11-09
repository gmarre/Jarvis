// Couleurs pour les rendus qui ne passent pas par une classe Tailwind
// (traits SVG du graphe, branches des cartes mentales, degrade conique).
//
// Depuis le sprint C9, ce ne sont plus des #hex mais des references aux
// variables de styles/themes.css : le graphe suit l'ambiance choisie sans etre
// redessine par React, et une couleur ne se change plus qu'a un seul endroit.
// Une variable CSS marche dans un attribut SVG (fill, stroke, stop-color) :
// verifie dans Chromium, donc dans la WebView Android, le 3 novembre 2026.

import { LETTRES_DOMAINES } from './domaines'

const c = (nom: string) => `rgb(var(--c-${nom}))`

export const COULEURS = {
  ink: c('ink'),
  accent: c('accent'),
  accent700: c('accent-700'),
  mastered: c('mastered'),
  progress: c('progress'),
  locked200: c('locked-200'),
  wrong: c('wrong'),
  line: c('line'),
  divider: c('divider'),
  surface: c('surface'),
  inkFaint: c('ink-faint'),
  accent50: c('accent-50'),
  racine: c('racine'),
  solHaut: c('sol-haut'),
  solBas: c('sol-bas'),
  ciel: c('ciel'),
} as const

/** Une couleur par domaine (graphe v2, sprint C7), `domaine` de themes.css. */
export const COULEURS_DOMAINES: Record<string, string> = Object.fromEntries(
  LETTRES_DOMAINES.map((d) => [d, c(`domaine-${d}`)]),
)
