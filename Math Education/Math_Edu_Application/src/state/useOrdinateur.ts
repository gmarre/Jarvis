import { useSyncExternalStore } from 'react'

// Ecran d'ordinateur ou telephone (point de rupture `lg` de Tailwind, 1024 px).
//
// Le Cartable et le Profil n'ont pas la meme mise en page sur les deux
// surfaces (maquettes Ord-Cartable, Ord-Profil) : trois colonnes ou une pile
// d'ecrans, des libelles d'onglets courts ou entiers. Cacher l'une des deux
// en CSS aurait dessine deux fois la carte mentale (markmap) et double les
// libelles pour les lecteurs d'ecran.

const REQUETE = '(min-width: 1024px)'

function abonner(rappel: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  const mq = window.matchMedia(REQUETE)
  mq.addEventListener('change', rappel)
  return () => mq.removeEventListener('change', rappel)
}

function lire(): boolean {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.(REQUETE).matches)
}

export function useOrdinateur(): boolean {
  return useSyncExternalStore(abonner, lire, () => false)
}
