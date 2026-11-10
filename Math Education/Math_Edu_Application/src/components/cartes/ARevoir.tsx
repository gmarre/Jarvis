import { Link } from 'react-router-dom'

import { cn } from '@/lib/cn'
import { adresseRappel } from '@/lib/prochainPas'
import { Card, CardTitle } from '@/components/ui/Card'
import { IconChevronRight } from '@/components/ui/icons'
import type { ReviewItem } from '@/state/usePlan'

// La liste complete de ce qui est a revoir aujourd'hui, en tete de Lecons
// (audit UX, C12). Sur /travail, le bouton n'en prend que trois par seance ;
// ici, l'eleve qui veut en faire plus trouve tout.

export function ARevoir({ rappels, className }: { rappels: ReviewItem[]; className?: string }) {
  if (rappels.length === 0) return null
  return (
    <Card className={className}>
      <CardTitle action={<span className="text-xs font-semibold text-accent">{rappels.length} à faire</span>}>
        À revoir aujourd’hui
      </CardTitle>
      <ul className="flex flex-col gap-2">
        {rappels.map((item) => (
          <li key={`${item.kind}-${item.skill.id}`}>
            <Link
              to={adresseRappel(item)}
              className="flex min-h-[52px] items-center gap-3 rounded-xl border border-divider px-3.5 py-2.5 transition hover:border-line hover:bg-canvas"
            >
              <span aria-hidden className={cn('h-2 w-2 shrink-0 rounded-full', item.overdue ? 'bg-progress' : 'bg-mastered')} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-semibold leading-snug text-ink">{item.skill.label}</span>
                <span className="block text-[11.5px] leading-relaxed text-ink-faint">
                  {item.verification
                    ? 'Vérification : ton test de départ l’a supposée acquise, un exercice pour le confirmer'
                    : item.kind === 'controle'
                    ? 'Rappel : un exercice pour vérifier que c’est toujours acquis'
                    : item.kind === 'defi'
                      ? `${item.label} : retrouve la réponse de tête`
                      : `Leçon à relire${item.mindmap ? ` : ${item.mindmap.title}` : ''}`}
                </span>
              </span>
              <IconChevronRight size={16} className="shrink-0 text-locked-200" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}
