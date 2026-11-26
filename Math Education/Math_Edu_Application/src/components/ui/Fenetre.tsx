import { useEffect, useRef, type ReactNode } from 'react'

import { IconClose } from '@/components/ui/icons'
import { cn } from '@/lib/cn'

// Fenetre de modification (retours du 25 novembre 2026, R1 a R3) : un reglage
// s'ouvre au-dessus de la page, plus dans la colonne etroite des parametres
// ou un email long depassait. Feuille qui monte du bas au telephone, fenetre
// centree sur ordinateur ; Echap, le fond ou « Fermer » la ferment ; le
// premier champ prend le focus, et la page dessous ne defile plus.

export function Fenetre({
  titre,
  onFermer,
  children,
  large = false,
}: {
  titre: string
  onFermer: () => void
  children: ReactNode
  /** Formulaires longs (Mon compte) : plus de largeur sur ordinateur. */
  large?: boolean
}) {
  const boite = useRef<HTMLDivElement>(null)
  // La fonction de fermeture change a chaque affichage du parent : lue par
  // reference, sinon l'effet rejouerait et rendrait le focus au premier champ
  // a chaque frappe.
  const fermer = useRef(onFermer)
  fermer.current = onFermer

  useEffect(() => {
    const avant = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const premier = boite.current?.querySelector<HTMLElement>('input, select, textarea, button:not([data-fermer])')
    premier?.focus()
    const touche = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fermer.current()
    }
    window.addEventListener('keydown', touche)
    return () => {
      document.body.style.overflow = avant
      window.removeEventListener('keydown', touche)
    }
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <button type="button" aria-label="Fermer" tabIndex={-1} onClick={onFermer} className="absolute inset-0 bg-ink/40" />
      <div
        ref={boite}
        role="dialog"
        aria-modal="true"
        aria-label={titre}
        className={cn(
          'relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[20px] bg-surface shadow-panel sm:rounded-panel',
          large ? 'sm:max-w-[640px]' : 'sm:max-w-[520px]',
        )}
      >
        <div className="flex items-center gap-2 border-b border-divider px-5 py-3">
          <h2 className="min-w-0 flex-1 font-display text-[19px] font-medium text-ink">{titre}</h2>
          <button
            type="button"
            data-fermer
            onClick={onFermer}
            aria-label={`Fermer : ${titre}`}
            className="-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-xl text-ink-muted hover:bg-muted"
          >
            <IconClose size={20} />
          </button>
        </div>
        <div className="min-w-0 overflow-y-auto px-5 py-4 pb-[max(16px,env(safe-area-inset-bottom))] [overflow-wrap:anywhere]">
          {children}
        </div>
      </div>
    </div>
  )
}
