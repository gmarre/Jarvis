import { useSyncExternalStore } from 'react'

// Vrai sur un ecran d'ordinateur (largeur `lg` de Tailwind, 1024 px). L'accueil
// a deux dispositions qui different par leur contenu, pas seulement par leur
// mise en page (maquettes Main.dc.html et Ordinateur.dc.html) : on n'en rend
// qu'une, pour ne pas doubler les liens ni les annonces des lecteurs d'ecran.

const REQUETE = '(min-width: 1024px)'

function abonner(rappel: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  const m = window.matchMedia(REQUETE)
  m.addEventListener('change', rappel)
  return () => m.removeEventListener('change', rappel)
}

const lire = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(REQUETE).matches : false)

export function useEcranLarge(): boolean {
  return useSyncExternalStore(abonner, lire, () => false)
}
