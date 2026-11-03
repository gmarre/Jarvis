// Couleurs pour les rendus qui ne passent pas par une classe Tailwind
// (traits SVG du graphe, branches des cartes mentales, dégradé conique).
//
// Miroir exact des jetons de tailwind.config.js : une couleur changée là-bas
// se change ici, sinon le graphe garderait l'ancienne palette (c'est arrivé
// lors du passage de l'indigo au bleu du logo, le 19 octobre 2026).

export const COULEURS = {
  ink: '#0F172A',
  accent: '#0265C8',
  accent700: '#034A8F',
  mastered: '#10B981',
  progress: '#F59E0B',
  locked200: '#CBD5E1',
  wrong: '#EF4444',
  line: '#E2E0D9',
  divider: '#EDEAE3',
  surface: '#FFFFFF',
  inkFaint: '#94A3B8',
  accent50: '#EAF3FC',
  racine: '#C2410C',
  solHaut: '#F3E9DC',
  solBas: '#E4D2BC',
  ciel: '#EEF5FD',
} as const

/** Une couleur par domaine (graphe v2, sprint C7), miroir de `domaine` dans tailwind.config.js. */
export const COULEURS_DOMAINES: Record<string, string> = {
  A: '#2B8FE0',
  B: '#2F5BD8',
  C: '#7048E8',
  D: '#0FA3B1',
  E: '#F07B2B',
  F: '#A142D9',
  G: '#E5484D',
  J: '#D6409F',
  K: '#6FA319',
  L: '#A0673A',
  P: '#C99A06',
}
