import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { getSkill } from '@/content'
import { Button } from '@/components/ui/Button'
import { Card, CardTitle } from '@/components/ui/Card'
import { repository } from '@/data'
import { isCleared, type ProgressMap } from '@/lib/dag'
import { cn } from '@/lib/cn'
import { formatDateLong } from '@/lib/format'
import type { SujetAttempt } from '@/lib/sujet'
import { avanceeDuPlan } from '@/lib/syntheseSujet'
import { useAuthenticatedSession } from '@/state/session'
import type { PlanRevision } from '@/types/domain'

// Le plan de revision accepte apres un sujet (retours du 25 novembre 2026) :
// dans « Mes progrès » de l'eleve (B1), et lu par son parent et le professeur
// qui le suit (B5, P4, D6) avec ses derniers sujets passes.

function Etapes({ plan, progress }: { plan: PlanRevision; progress: ProgressMap }) {
  return (
    <ol className="flex flex-col gap-1.5">
      {plan.etapes.map((id, i) => {
        const fait = isCleared(progress, id)
        return (
          <li key={id} className="flex items-baseline gap-2 text-[14px]">
            <span aria-hidden className={cn('font-bold', fait ? 'text-mastered-700' : 'text-ink-muted')}>
              {fait ? '✓' : `${i + 1}.`}
            </span>
            <span className={cn(fait ? 'text-ink-muted line-through' : 'text-ink')}>{getSkill(id)?.label ?? id}</span>
            <span className="sr-only">{fait ? '(acquise)' : '(à travailler)'}</span>
          </li>
        )
      })}
    </ol>
  )
}

/** Pour l'eleve : son plan en cours, et l'arreter. Rien sans plan. */
export function MonPlanDeRevision({ className }: { className?: string }) {
  const { session, terminerPlanRevision } = useAuthenticatedSession()
  const [envoi, setEnvoi] = useState(false)
  const plan = session.planRevision
  if (!plan) return null
  const a = avanceeDuPlan(plan, session.progress)
  return (
    <Card className={className} aria-label="Mon plan de révision">
      <CardTitle>Mon plan de révision</CardTitle>
      <p className="mb-3 text-[14px] text-ink-subtle">
        Accepté le {formatDateLong(plan.accepte_le)} après un sujet ; {a.faites} sur {a.total} acquises
        {a.priorite ? `, semaine ${a.semaine}. Go le suit dans tes séances.` : '. Plan terminé, bravo.'}
      </p>
      <Etapes plan={plan} progress={session.progress} />
      <div className="mt-3 flex flex-wrap gap-2">
        {a.priorite && (
          <Link to={`/exercice/${a.priorite}`} className="inline-flex min-h-[44px] items-center rounded-btn bg-accent px-4 text-[14px] font-bold text-on-accent">
            Continuer
          </Link>
        )}
        <Button
          variant="secondary"
          size="sm"
          disabled={envoi}
          onClick={() => {
            setEnvoi(true)
            void terminerPlanRevision().finally(() => setEnvoi(false))
          }}
        >
          {a.priorite ? 'Arrêter ce plan' : 'Ranger ce plan'}
        </Button>
      </div>
    </Card>
  )
}

/** Pour le parent et le professeur : derniers sujets passes et plan en cours. Rien s'il n'y a rien. */
export function SujetsEtPlanDeLEleve({
  eleveId,
  prenom,
  progress,
  className,
}: {
  eleveId: string
  prenom: string
  progress: ProgressMap
  className?: string
}) {
  const [passages, setPassages] = useState<SujetAttempt[]>([])
  const [plan, setPlan] = useState<PlanRevision | null>(null)
  useEffect(() => {
    let actif = true
    // Avant 0052 ou sans droit, rien a montrer : on se tait plutot que d'alarmer.
    void repository.getPassagesSujetsEleve(eleveId).then((p) => actif && setPassages(p)).catch(() => undefined)
    void repository.getPlanRevisionEleve(eleveId).then((p) => actif && setPlan(p)).catch(() => undefined)
    return () => {
      actif = false
    }
  }, [eleveId])

  const complets = passages.filter((p) => p.mode === 'epreuve').slice(0, 5)
  if (complets.length === 0 && !plan) return null
  return (
    <Card className={className} aria-label={`Devoirs blancs et sujets de ${prenom}`}>
      <CardTitle>Devoirs blancs et sujets de {prenom}</CardTitle>
      {complets.length > 0 && (
        <ul className="mb-3 flex flex-col gap-1.5">
          {complets.map((p) => {
            const ratees = p.bilan.filter((b) => b.justes < b.total)
            return (
              <li key={p.id} className="flex flex-col text-[14px]">
                <span className="text-ink">
                  <strong>
                    {p.points_corriges} / {p.total_corriges}
                  </strong>{' '}
                  le {formatDateLong(p.created_at)}
                </span>
                <span className="text-ink-subtle">
                  {ratees.length === 0
                    ? 'Tout juste.'
                    : `À reprendre : ${ratees
                        .slice(0, 4)
                        .map((b) => getSkill(b.skill_id)?.label ?? b.skill_id)
                        .join(', ')}${ratees.length > 4 ? '…' : ''}`}
                </span>
              </li>
            )
          })}
        </ul>
      )}
      {plan ? (
        <>
          <p className="mb-2 text-[14px] font-semibold text-ink">Plan de révision accepté le {formatDateLong(plan.accepte_le)}</p>
          <Etapes plan={plan} progress={progress} />
        </>
      ) : (
        <p className="text-[14px] text-ink-subtle">{prenom} n’a pas de plan de révision en cours.</p>
      )}
    </Card>
  )
}
