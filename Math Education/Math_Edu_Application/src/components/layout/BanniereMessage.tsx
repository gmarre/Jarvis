import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { IconClose, IconMessage } from '@/components/ui/icons'
import { useNonLus } from '@/state/useNonLus'

// Retours du 25 novembre 2026 (E3) : une notification « marquante ». Quand un
// message arrive pendant que l'application est ouverte, une banniere glisse en
// haut de l'ecran, 8 secondes, avec l'icone et « Lire ». Pas au premier
// releve : la carte de l'accueil et la pastille disent deja ce qui attendait.

const DUREE_MS = 8000

export function BanniereMessage() {
  const { total, releve } = useNonLus()
  const precedent = useRef<number | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (releve === 0) return
    const avant = precedent.current
    precedent.current = total
    if (avant === null || total <= avant) return
    setVisible(true)
    const minuterie = window.setTimeout(() => setVisible(false), DUREE_MS)
    return () => window.clearTimeout(minuterie)
  }, [total, releve])

  if (!visible) return null
  return (
    <div role="status" aria-live="polite" className="fixed inset-x-0 top-2 z-50 flex justify-center px-3 motion-safe:animate-fade-up">
      <div className="flex w-full max-w-[480px] items-center gap-3 rounded-panel bg-accent px-4 py-3 text-on-accent shadow-panel">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-on-accent/15">
          <IconMessage size={22} />
        </span>
        <span className="min-w-0 flex-1 text-[15px] font-semibold">Nouveau message</span>
        <Link
          to="/messages"
          onClick={() => setVisible(false)}
          className="shrink-0 rounded-btn bg-on-accent px-3 py-2 text-[14px] font-bold text-accent-700"
        >
          Lire
        </Link>
        <button
          type="button"
          aria-label="Fermer"
          onClick={() => setVisible(false)}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl hover:bg-on-accent/15"
        >
          <IconClose size={18} />
        </button>
      </div>
    </div>
  )
}
