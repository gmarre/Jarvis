import { useEffect, useState } from 'react'

import { repository } from '@/data'
import { useSession } from '@/state/session'

// Messages non lus par fil (0053, R14) : la pastille de l'icone Messages, la
// carte du mentor sur l'accueil et la banniere d'arrivee. Un seul releve pour
// tout l'ecran (l'icone est montee dans les deux en-tetes) : toutes les
// minutes et au retour sur l'onglet ; sans 0053, toujours vide.

const INTERVALLE_MS = 60_000

type Etat = { parFil: Map<string, number>; total: number; releve: number }

let etat: Etat = { parFil: new Map(), total: 0, releve: 0 }
const abonnes = new Set<(e: Etat) => void>()
let minuteur: number | null = null

function relire() {
  repository
    .getNonLus()
    .then((l) => {
      const parFil = new Map(l.map((x) => [x.suivi_id, x.non_lus]))
      let total = 0
      for (const n of parFil.values()) total += n
      etat = { parFil, total, releve: etat.releve + 1 }
      for (const f of abonnes) f(etat)
    })
    .catch(() => undefined)
}

const auRetour = () => document.visibilityState === 'visible' && relire()

function abonner(f: (e: Etat) => void): () => void {
  abonnes.add(f)
  if (abonnes.size === 1) {
    relire()
    minuteur = window.setInterval(relire, INTERVALLE_MS)
    document.addEventListener('visibilitychange', auRetour)
  }
  return () => {
    abonnes.delete(f)
    if (abonnes.size === 0 && minuteur !== null) {
      window.clearInterval(minuteur)
      minuteur = null
      document.removeEventListener('visibilitychange', auRetour)
    }
  }
}

/** `releve` compte les releves : 0 tant que rien n'est revenu du serveur. */
export function useNonLus(): { parFil: Map<string, number>; total: number; releve: number; relire: () => void } {
  const { session } = useSession()
  const [courant, setCourant] = useState<Etat>(etat)
  const connecte = Boolean(session)
  useEffect(() => {
    if (!connecte) return
    return abonner(setCourant)
  }, [connecte])
  return { ...courant, relire }
}
