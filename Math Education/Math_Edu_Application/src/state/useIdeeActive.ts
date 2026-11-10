import { useEffect, useState } from 'react'

import { ancreIdee } from '@/lib/leconEnCartes'

// Le sommaire de la lecon (R2) suit la lecture : l'idee en haut de l'ecran
// est surlignee, et toucher une idee y amene.

/** L'idee en haut de l'ecran, pour surligner le sommaire. */
export function useIdeeActive(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(null)
  useEffect(() => {
    const surDefilement = () => {
      let courant: string | null = null
      for (const id of ids) {
        const el = document.getElementById(ancreIdee(id))
        if (el && el.getBoundingClientRect().top < 140) courant = id
      }
      setActive(courant)
    }
    surDefilement()
    window.addEventListener('scroll', surDefilement, { passive: true })
    return () => window.removeEventListener('scroll', surDefilement)
  }, [ids])
  return active
}

export function allerA(id: string) {
  document.getElementById(id)?.scrollIntoView({ block: 'start' })
}

