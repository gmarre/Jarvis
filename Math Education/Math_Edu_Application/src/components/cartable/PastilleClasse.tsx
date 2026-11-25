import { Level } from '@/components/ui/Misc'
import { placeDeLaClasse } from '@/lib/cartable'
import { cn } from '@/lib/cn'
import { classeEnClair } from '@/lib/format'
import type { SchoolLevel } from '@/types/content'

// La classe d'un chapitre ou d'une notion, d'un coup d'oeil (retours du
// 25 novembre 2026, K2). Neutre pour une classe passee comme pour la sienne :
// lire une notion « de 5e » en 4e n'a rien de honteux, c'est souvent la racine
// d'une lacune. Seule une classe suivante se distingue (en pointilles).

const TON = {
  avant: 'border-divider bg-canvas text-ink-muted',
  sienne: 'border-accent-200 bg-accent-50 text-accent-700',
  apres: 'border-dashed border-locked-200 bg-surface text-ink-faint',
} as const

export function PastilleClasse({
  niveaux,
  classe,
  className,
}: {
  /** Une classe (notion) ou plusieurs, triees (chapitre). */
  niveaux: SchoolLevel[]
  classe: SchoolLevel | null
  className?: string
}) {
  if (niveaux.length === 0) return null
  const premier = niveaux[0]
  const dernier = niveaux[niveaux.length - 1]
  // Un chapitre a cheval sur la classe de l'eleve compte comme le sien.
  const place = niveaux.some((n) => placeDeLaClasse(n, classe) === 'sienne') ? 'sienne' : placeDeLaClasse(premier, classe)
  const enMots = premier === dernier ? classeEnClair(premier) : `${classeEnClair(premier)} à ${classeEnClair(dernier)}`
  return (
    <span
      className={cn('inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[14px] font-semibold leading-[18px]', TON[place], className)}
      aria-label={`Niveau : ${enMots}`}
    >
      <Level value={premier} />
      {premier !== dernier && (
        <>
          <span aria-hidden>à</span>
          <Level value={dernier} />
        </>
      )}
    </span>
  )
}
