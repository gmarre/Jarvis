import { useState } from 'react'

import { getSkill } from '@/content'
import { Card, CardTitle } from '@/components/ui/Card'
import { bilanDuMois, moisDe } from '@/lib/bilanMois'
import { cn } from '@/lib/cn'
import type { ProgressMap } from '@/lib/dag'
import type { Devoir } from '@/types/domain'

// Page « Mon mois » (sprint C3, decision du 26 octobre 2026) : le bilan du mois
// en cours ou du precedent, pour l'eleve, son parent et ses professeurs.
// Calcule a l'affichage (lib/bilanMois.ts) : rien n'est stocke en plus.

interface Props {
  titre: string
  tentatives: { skill_id: string; is_correct: boolean; created_at: string }[]
  /** Passages des super exercices ; null quand cet ecran ne les lit pas. */
  passagesSuper: { reussi: boolean; created_at: string }[] | null
  progress: ProgressMap
  devoirs: Devoir[]
  className?: string
}

const NOM_MOIS = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' })

export function BilanMoisCard({ titre, tentatives, passagesSuper, progress, devoirs, className }: Props) {
  const maintenant = new Date()
  const precedent = new Date(maintenant.getFullYear(), maintenant.getMonth() - 1, 1)
  const [choix, setChoix] = useState<'courant' | 'precedent'>('courant')
  const date = choix === 'courant' ? maintenant : precedent
  const b = bilanDuMois(moisDe(date), tentatives, passagesSuper ?? [], progress, devoirs)

  const chiffres: [number | string, string][] = [
    [b.joursDeTravail, b.joursDeTravail > 1 ? 'jours de travail' : 'jour de travail'],
    [b.exercicesReussis, b.exercicesReussis > 1 ? 'exercices réussis' : 'exercice réussi'],
    ...(passagesSuper ? [[b.superReussis, b.superReussis > 1 ? 'super exercices réussis' : 'super exercice réussi'] as [number, string]] : []),
    ...(b.devoirs.total > 0 ? [[`${b.devoirs.faits} / ${b.devoirs.total}`, 'devoirs faits'] as [string, string]] : []),
  ]

  return (
    <Card className={className}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <CardTitle className="mb-0">{titre}</CardTitle>
        <div className="flex gap-1" role="radiogroup" aria-label="Mois">
          {(['precedent', 'courant'] as const).map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={choix === c}
              onClick={() => setChoix(c)}
              className={cn(
                'min-h-[44px] rounded-xl border px-3 text-[12.5px] font-semibold capitalize',
                choix === c ? 'border-accent bg-accent-50 text-accent-700' : 'border-line text-ink-soft',
              )}
            >
              {NOM_MOIS.format(c === 'courant' ? maintenant : precedent)}
            </button>
          ))}
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {chiffres.map(([valeur, libelle]) => (
          <div key={libelle} className="rounded-xl bg-canvas p-3">
            <dt className="text-[11.5px] text-ink-subtle">{libelle}</dt>
            <dd className="font-display text-[22px] font-medium text-ink">{valeur}</dd>
          </div>
        ))}
      </dl>

      <p className="mb-1 mt-4 text-[12.5px] font-semibold text-ink-soft">
        Travaillées ce mois-là et acquises aujourd’hui
      </p>
      {b.acquises.length === 0 ? (
        <p className="text-[12.5px] text-ink-subtle">Aucune pour l’instant.</p>
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {b.acquises.map((id) => (
            <li key={id} className="rounded-lg bg-mastered-50 px-2 py-1 text-[12px] text-mastered-700">
              {getSkill(id)?.label ?? id}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
