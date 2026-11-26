import { useCallback, useEffect, useState } from 'react'

import { repository } from '@/data'
import { useSession } from '@/state/session'

// Messages non lus par fil (0053, R14) : la pastille de l'icone Messages et
// la carte du mentor sur l'accueil. Relus toutes les minutes et au retour sur
// l'onglet ; sans 0053, toujours vide (rien d'annonce a tort).

const INTERVALLE_MS = 60_000

export function useNonLus(): { parFil: Map<string, number>; total: number; relire: () => void } {
  const { session } = useSession()
  const [parFil, setParFil] = useState<Map<string, number>>(new Map())
  const connecte = Boolean(session)

  const relire = useCallback(() => {
    if (!connecte) return
    repository
      .getNonLus()
      .then((l) => setParFil(new Map(l.map((x) => [x.suivi_id, x.non_lus]))))
      .catch(() => undefined)
  }, [connecte])

  useEffect(() => {
    relire()
    const minuteur = window.setInterval(relire, INTERVALLE_MS)
    const visible = () => document.visibilityState === 'visible' && relire()
    document.addEventListener('visibilitychange', visible)
    return () => {
      window.clearInterval(minuteur)
      document.removeEventListener('visibilitychange', visible)
    }
  }, [relire])

  let total = 0
  for (const n of parFil.values()) total += n
  return { parFil, total, relire }
}
