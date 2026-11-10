import { useEffect, useState, type RefObject } from 'react'

// Le graphe par domaine et « Comprendre ma révision » n'ont pas la meme
// structure au telephone et a l'ordinateur (feuille en bas ou colonne de
// gauche, chemin vertical ou horizontal) : le choix se fait au rendu, pas en
// CSS seul. Meme seuil que la coquille (lg de Tailwind, 1024 px).

const ORDINATEUR = '(min-width: 1024px)'
const TRES_LARGE = '(min-width: 1280px)'

function correspond(requete: string): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(requete).matches
}

/** Vrai sur un ecran d'ordinateur ; suit le redimensionnement de la fenetre. */
export function useEcranLarge(): boolean {
  const [large, setLarge] = useState(() => correspond(ORDINATEUR))
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const liste = window.matchMedia(ORDINATEUR)
    const suivre = () => setLarge(liste.matches)
    suivre()
    liste.addEventListener('change', suivre)
    return () => liste.removeEventListener('change', suivre)
  }, [])
  return large
}

/** Vrai a partir de 1280 px : l'accueil passe a trois colonnes (R6). */
export function useEcranTresLarge(): boolean {
  const [large, setLarge] = useState(() => correspond(TRES_LARGE))
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const liste = window.matchMedia(TRES_LARGE)
    const suivre = () => setLarge(liste.matches)
    suivre()
    liste.addEventListener('change', suivre)
    return () => liste.removeEventListener('change', suivre)
  }, [])
  return large
}

/**
 * Largeur utile d'un element, mise a jour quand il change de taille ; null
 * avant la premiere mesure. `cle` change quand l'element lui-meme est
 * remplace (passage du telephone a l'ordinateur).
 */
export function useLargeur(ref: RefObject<HTMLElement>, cle?: unknown): number | null {
  const [largeur, setLargeur] = useState<number | null>(null)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    setLargeur(element.clientWidth)
    if (typeof ResizeObserver === 'undefined') return
    const observateur = new ResizeObserver(() => setLargeur(element.clientWidth))
    observateur.observe(element)
    return () => observateur.disconnect()
  }, [ref, cle])
  return largeur
}
