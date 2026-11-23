import type { ReactNode } from 'react'

import type { Autrement } from '@/types/content'

// Un pictogramme par methode de « Voir autrement » (R8, Gauthier le 23 novembre
// 2026 : « beaucoup plus visuel »). Dessines au trait en couleur du texte
// (currentColor), pour suivre les cinq ambiances sans jeton de plus. Decoratifs :
// le libelle de la methode est toujours ecrit a cote.

const TRAITS: Record<Autrement['methode'], ReactNode> = {
  // Une image : un cadre, une montagne, un soleil.
  image: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 16l5-5 4 4 3-3 6 6" />
      <circle cx="16" cy="9" r="1.6" />
    </>
  ),
  // Dans la vie : un cube.
  concret: (
    <>
      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
      <path d="M12 12l8-4.5M12 12L4 7.5M12 12v9" />
    </>
  ),
  // Barres : trois barres de longueurs differentes.
  barres: (
    <>
      <rect x="3" y="5" width="18" height="4" rx="1" />
      <rect x="3" y="11" width="11" height="4" rx="1" />
      <rect x="3" y="17" width="7" height="3" rx="1" />
    </>
  ),
  // Pas a pas : un escalier.
  exemple_resolu: <path d="M3 20h5v-5h5v-5h5V5h3" />,
  // Avec des mots : une bulle.
  mots: (
    <>
      <path d="M4 5h16v11H9l-5 4z" />
      <path d="M8 9h8M8 12h5" />
    </>
  ),
  // Un cran a la fois : un curseur.
  variation: (
    <>
      <path d="M3 12h18" />
      <circle cx="9" cy="12" r="3" />
      <path d="M15 8v8M19 9v6" />
    </>
  ),
  // Deux chemins : une fourche.
  plusieurs_methodes: (
    <>
      <path d="M12 21v-7M12 14L6 5M12 14l6-9" />
      <path d="M4 7l2-2 2 2M16 7l2-2 2 2" />
    </>
  ),
  // Cherche d'abord : une loupe.
  probleme_ouvert: (
    <>
      <circle cx="10" cy="10" r="6" />
      <path d="M15 15l6 6" />
    </>
  ),
  // Je verifie seul : une coche dans un rond.
  autocontrole: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l3 3 5-6" />
    </>
  ),
}

export function PictoMethode({ methode, size = 22, className }: { methode: Autrement['methode']; size?: number; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {TRAITS[methode]}
    </svg>
  )
}
