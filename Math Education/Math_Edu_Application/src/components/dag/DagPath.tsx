import { useState } from 'react'
import { Link } from 'react-router-dom'

import { cn } from '@/lib/cn'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Level } from '@/components/ui/Misc'
import { IconCheck } from '@/components/ui/icons'
import { estSupposee, fenetreDuChemin, type PathStep, type ProgressMap } from '@/lib/dag'
import { MOTS } from '@/lib/mots'
import { COULEURS } from '@/lib/couleurs'

// Vue DAG, variante B des maquettes (1j) : la meme donnee que le graphe, mais
// lue de haut en bas. C'est la vue par defaut apres le test.
//
// Pourquoi par defaut : un eleve de CM2 ou un parent lit une liste ordonnee
// sans effort, la ou un graphe demande d'etre dechiffre. Le graphe complet
// reste a un clic pour ceux qui veulent la vue d'ensemble.

interface DagPathProps {
  path: PathStep[]
  /** Pour distinguer l'acquis du simplement supposé par le test de départ. */
  progress: ProgressMap
  onStart?: (skillId: string) => void
}

export function DagPath({ path, progress, onStart }: DagPathProps) {
  // Jusqu'a 90 etapes pour un eleve tres en retard : le milieu se replie
  // (sprint C2), l'eleve peut le deplier.
  const [toutVoir, setToutVoir] = useState(false)
  if (path.length === 0) {
    return (
      <p className="rounded-panel border border-line bg-surface p-8 text-center text-[13px] text-ink-subtle">
        Aucun objectif défini pour le moment.
      </p>
    )
  }

  const fenetre = fenetreDuChemin(path)
  // Un seul « tu es ici » (audit UX) : la premiere competence a debloquer.
  // Les autres le sont aussi, mais l'eleve n'est qu'a un endroit a la fois.
  const ici = path.find((e) => e.isRootGap)?.skill.id
  const etape = (step: PathStep) => (
    <li key={step.skill.id} className="flex items-center gap-3 sm:gap-5">
      <span className="hidden w-14 shrink-0 text-right text-[11px] font-semibold text-ink-faint sm:block">
        <Level value={step.skill.school_level} />
      </span>
      <StepDot step={step} />
      <StepCard step={step} ici={step.skill.id === ici} suppose={estSupposee(progress[step.skill.id])} onStart={onStart} />
    </li>
  )

  return (
    <div className="relative rounded-panel border border-line bg-surface p-5 sm:p-7">
      <span
        aria-hidden
        className="absolute bottom-14 left-[76px] top-14 hidden w-0.5 bg-divider sm:block"
      />

      <ol className="flex flex-col gap-4">
        {(toutVoir ? path : fenetre.tete).map(etape)}
        {!toutVoir && fenetre.cachees.length > 0 && (
          <li className="flex items-center gap-3 sm:gap-5">
            <span className="hidden w-14 shrink-0 sm:block" />
            <span aria-hidden className="h-7 w-7 shrink-0 text-center text-[18px] leading-7 text-ink-faint">⋮</span>
            <button
              type="button"
              onClick={() => setToutVoir(true)}
              className="min-h-[44px] rounded-xl border border-dashed border-line px-4 text-left text-[13px] font-semibold text-ink-muted hover:bg-muted"
            >
              {fenetre.cachees.length} autres étapes avant l'objectif · tout afficher
            </button>
          </li>
        )}
        {!toutVoir && fenetre.fin.map(etape)}
      </ol>
    </div>
  )
}

function StepDot({ step }: { step: PathStep }) {
  const color = step.isTarget
    ? COULEURS.ink
    : step.isRootGap
      ? COULEURS.accent
      : step.status === 'mastered'
        ? COULEURS.mastered
        : step.status === 'in_progress'
          ? COULEURS.progress
          : COULEURS.locked200

  return (
    <span
      aria-hidden
      className={cn(
        'z-10 -ml-1.5 h-3.5 w-3.5 shrink-0 rounded-full border-[3px] border-surface',
        step.isTarget && 'border-2 border-ink bg-surface',
      )}
      style={
        step.isTarget
          ? undefined
          : { background: color, boxShadow: `0 0 0 2px ${color}` }
      }
    />
  )
}

function StepCard({
  step,
  ici,
  suppose,
  onStart,
}: {
  step: PathStep
  ici: boolean
  suppose: boolean
  onStart?: (skillId: string) => void
}) {
  const { skill } = step

  if (step.isTarget) {
    return (
      <div className="flex min-w-0 flex-1 items-center justify-between gap-4 rounded-card bg-hero px-4 py-4">
        <div className="min-w-0">
          <p className="break-words text-sm font-semibold leading-snug text-on-hero">{skill.label}</p>
          <p className="text-[11.5px] leading-relaxed text-ink-faint">
            Ton objectif · niveau <Level value={skill.school_level} />
          </p>
        </div>
        <span className="shrink-0 text-[11px] font-semibold text-on-hero-soft">OBJECTIF</span>
      </div>
    )
  }

  if (step.isRootGap) return <RootGapCard step={step} ici={ici} onStart={onStart} />

  if (step.status === 'mastered') {
    return (
      <div className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-card border border-mastered-200 bg-mastered-50 px-4 py-3.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold leading-snug text-mastered-900">
            {skill.label}
          </p>
          {/* Supposé n'est pas acquis : le test n'a pas pose de question dessus. */}
          <p className="text-[11.5px] leading-relaxed text-mastered-700">
            {suppose ? 'Supposé acquis · un rappel le vérifiera' : 'Acquis'}
          </p>
        </div>
        <IconCheck size={16} className="shrink-0 text-mastered-700" />
      </div>
    )
  }

  if (step.status === 'in_progress') {
    return (
      <div className="min-w-0 flex-1 rounded-card border border-progress-200 bg-progress-50 px-4 py-3.5">
        <p className="text-sm font-semibold leading-snug text-progress-900">{skill.label}</p>
        <p className="text-[11.5px] leading-relaxed text-progress-700">
          Fragile · {skill.exercise_ids.length} exercices prévus
        </p>
      </div>
    )
  }

  return (
    <div className="min-w-0 flex-1 rounded-card border border-dashed border-locked-200 bg-locked-50 px-4 py-3.5">
      <p className="text-sm font-semibold leading-snug text-ink-muted">{skill.label}</p>
      <p className="text-[11.5px] leading-relaxed text-ink-faint">
        Verrouillé · dépend de ce qui précède
      </p>
    </div>
  )
}

/**
 * Carte de la lacune racine. L'explication est souvent longue (plusieurs
 * lignes sur telephone) : repliee par defaut, l'eleve la deplie s'il veut
 * (demande de Gauthier du 2 novembre 2026).
 */
function RootGapCard({
  step,
  ici,
  onStart,
}: {
  step: PathStep
  ici: boolean
  onStart?: (skillId: string) => void
}) {
  const { skill } = step
  const [ouvert, setOuvert] = useState(false)
  return (
    <div className="min-w-0 flex-1 rounded-card border-2 border-accent bg-surface p-4 shadow-accent sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <Badge tone="accent" className="mb-2">
            {ici ? `${MOTS.aDebloquer} · tu es ici` : MOTS.aDebloquer}
          </Badge>
          <h3 className="font-display text-[17px] font-medium leading-snug text-ink sm:text-lg">
            {skill.label}
          </h3>
          {skill.description && (
            <>
              <button
                type="button"
                aria-expanded={ouvert}
                onClick={() => setOuvert((o) => !o)}
                className="-ml-1 mt-1 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-1 text-[12.5px] font-semibold text-accent hover:text-accent-600"
              >
                <span aria-hidden className={cn('inline-block transition-transform', ouvert && 'rotate-90')}>
                  ›
                </span>
                {ouvert ? 'Masquer l’explication' : 'Voir l’explication'}
              </button>
              {ouvert && (
                <p className="mt-0.5 max-w-[380px] text-xs leading-relaxed text-ink-subtle">{skill.description}</p>
              )}
            </>
          )}
        </div>
        {/* Un seul bouton plein sur le chemin : les autres competences a
            debloquer restent demarrables, en contour. */}
        {onStart && (
          <Button className="shrink-0" variant={ici ? 'primary' : 'secondary'} onClick={() => onStart(skill.id)}>
            {ici ? 'Commencer' : 'Commencer par celle-ci'}
          </Button>
        )}
      </div>
    </div>
  )
}

/** Renvoi vers la vue graphe, affiche sous le chemin. */
export function GraphHint({ onOpen }: { onOpen: () => void }) {
  return (
    <p className="mt-4 rounded-card border border-line bg-surface px-4 py-3.5 text-[12.5px] leading-relaxed text-ink-subtle">
      Tout ton programme, et comment tes compétences se tiennent, est dans ton graphe,{' '}
      <button
        type="button"
        onClick={onOpen}
        className="font-semibold text-accent underline underline-offset-2 hover:text-accent-600"
      >
        en un clic
      </button>
      .{' '}
      <Link to="/cartes" className="font-semibold text-accent hover:text-accent-600">
        Voir les leçons
      </Link>
    </p>
  )
}
