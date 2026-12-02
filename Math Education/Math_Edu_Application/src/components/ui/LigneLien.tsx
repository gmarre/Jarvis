import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { IconChevronRight } from '@/components/ui/icons'
import { cn } from '@/lib/cn'

// Ligne de liste qui mene ailleurs (decision de design du 2 decembre 2026,
// audit de l'accueil §3.3) : 64 px fixes, titre et sous-titre sur une ligne
// chacun, tronques au besoin. Toutes les listes de raccourcis s'alignent.

export function LigneLien({
  to,
  icone,
  titre,
  sous,
  className,
}: {
  to: string
  icone: ReactNode
  titre: string
  sous?: string
  className?: string
}) {
  return (
    <Link
      to={to}
      className={cn(
        'flex h-16 items-center gap-3 rounded-panel border border-line bg-surface px-3 text-ink transition-colors hover:border-accent-200',
        className,
      )}
    >
      <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-50 text-accent">
        {icone}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-corps font-semibold">{titre}</span>
        {sous && <span className="truncate text-petit text-ink-muted">{sous}</span>}
      </span>
      <IconChevronRight size={16} className="shrink-0 text-ink-muted" />
    </Link>
  )
}
