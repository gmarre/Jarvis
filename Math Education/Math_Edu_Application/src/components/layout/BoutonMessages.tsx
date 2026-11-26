import { Link } from 'react-router-dom'

import { IconMessage } from '@/components/ui/icons'
import { cn } from '@/lib/cn'
import { useNonLus } from '@/state/useNonLus'

// L'icone Messages de l'en-tete, avec une pastille vive du nombre de non-lus
// (retours du 25 novembre 2026, E2 : « une belle notification »).

export function BoutonMessages({ surNav = true, className }: { surNav?: boolean; className?: string }) {
  const { total } = useNonLus()
  const libelle = total > 0 ? `Messages, ${total} non lu${total > 1 ? 's' : ''}` : 'Messages'
  return (
    <Link
      to="/messages"
      aria-label={libelle}
      className={cn(
        'relative grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors',
        surNav ? 'text-nav-ink-soft hover:bg-nav-active/60 hover:text-nav-ink' : 'text-ink-muted hover:bg-muted',
        className,
      )}
    >
      <IconMessage size={22} />
      {total > 0 && (
        <span
          aria-hidden
          className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full bg-wrong px-1 text-[14px] font-bold text-on-accent ring-2 ring-nav motion-safe:animate-pulse"
        >
          {total > 9 ? '9+' : total}
        </span>
      )}
    </Link>
  )
}
