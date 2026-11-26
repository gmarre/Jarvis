import { Link } from 'react-router-dom'

import { IconMessage } from '@/components/ui/icons'
import { cn } from '@/lib/cn'
import { useNonLus } from '@/state/useNonLus'

// Retours du 25 novembre 2026 (E1) : sur l'accueil, un message du mentor
// « pope » : carte pleine a l'accent, icone message, nombre de non-lus, en
// tete. Rien quand tout est lu (pas d'encadre vide).

export function CarteMessages({ className }: { className?: string }) {
  const { total } = useNonLus()
  if (total === 0) return null
  return (
    <Link
      to="/messages"
      className={cn(
        'flex items-center gap-3 rounded-panel bg-accent px-4 py-3.5 text-on-accent shadow-card transition hover:bg-accent-600 motion-safe:animate-fade-up',
        className,
      )}
    >
      <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-on-accent/15">
        <IconMessage size={24} />
        <span aria-hidden className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full bg-wrong ring-2 ring-accent motion-safe:animate-pulse" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[16px] font-bold">
          {total} nouveau{total > 1 ? 'x' : ''} message{total > 1 ? 's' : ''}
        </span>
        <span className="text-[14px] opacity-90">De ton mentor : lis-le maintenant.</span>
      </span>
      <span className="shrink-0 rounded-btn bg-on-accent px-3 py-2 text-[14px] font-bold text-accent-700">Lire</span>
    </Link>
  )
}
