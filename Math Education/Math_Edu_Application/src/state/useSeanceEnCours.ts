import { useEffect, useState } from 'react'

import { ecrireSeance, lireSeance, marquerFaite, suiteDeSeance, type EtapeSeance } from '@/lib/seanceEnCours'

// La seance Go en cours, vue depuis un ecran d'etape (lecon, defi, exercice) :
// cet ecran compte comme fait, et la suite est proposee (lib/seanceEnCours.ts).

export interface SeanceVue {
  /** L'etape suivante et son rang, ou null quand la seance est finie. */
  suite: { etape: EtapeSeance; rang: number; total: number } | null
}

/** Null hors seance Go : l'ecran garde alors sa suite habituelle. */
export function useSeanceEnCours(ici: string): SeanceVue | null {
  const [seance, setSeance] = useState(() => lireSeance(new Date()))
  const marquee = seance ? marquerFaite(seance, ici) : null

  useEffect(() => {
    if (!seance) return
    const m = marquerFaite(seance, ici)
    if (m !== seance) {
      ecrireSeance(m)
      setSeance(m)
    }
  }, [seance, ici])

  if (!marquee) return null
  // Un ecran qui n'est pas une etape de la seance (une marche d'en dessous,
  // un ecran ouvert depuis le Cartable) ne la montre pas.
  const estUneEtape = marquee.etapes.some((e) => e.adresse.split('?')[0] === ici)
  return estUneEtape ? { suite: suiteDeSeance(marquee) } : null
}
