import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'

import { domains, getSkill } from '@/content'
import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { DessinComplet } from '@/components/graphe/DessinComplet'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { IconChevronLeft } from '@/components/ui/icons'
import { EmptyState } from '@/components/ui/Misc'
import { statusOf } from '@/lib/dag'
import { useAuthenticatedSession } from '@/state/session'
import { useDailyPlan } from '@/state/usePlan'

// « Voir le dessin complet » du graphe par domaine (retours de Gauthier du
// 9 novembre 2026). Avant, ce lien ouvrait l'onglet graphe de /parcours, avec
// les onglets que la refonte avait retires de la navigation. Cet ecran ne
// montre que le dessin, et ramene au domaine d'ou l'on vient.

export default function DessinCompletPage() {
  const { session } = useAuthenticatedSession()
  const plan = useDailyPlan()
  const navigate = useNavigate()
  const [parametres] = useSearchParams()
  const depuis = parametres.get('depuis')
  const retour = depuis && domains.some((d) => d.id === depuis) ? `/graphe/${depuis}` : '/graphe'
  const [selectedId, setSelectedId] = useState<string | null>(() => plan.priority?.id ?? null)

  // Une competence verrouillee ne s'ouvre pas : on la montre sur le dessin.
  const commencer = (skillId: string) => {
    if (!getSkill(skillId)) return
    if (statusOf(session.progress, skillId) === 'locked') {
      setSelectedId(skillId)
      return
    }
    navigate(`/exercice/${skillId}`)
  }

  return (
    <AppShell>
      <PageBody>
        <Link
          to={retour}
          className="mb-2 inline-flex min-h-[44px] items-center gap-1 text-[13px] font-semibold text-accent-700 hover:text-accent"
        >
          <IconChevronLeft size={18} strokeWidth={2} />
          {depuis ? 'Retour au domaine' : 'Retour aux domaines'}
        </Link>
        <PageHeader title="Tout le programme" subtitle="Comment tes compétences se tiennent, tous domaines ensemble." />
        {plan.needsPlacement ? (
          <Card tone="dashed" className="py-12">
            <EmptyState
              title="Ton graphe n'existe pas encore"
              description="Fais le test de départ (10 à 15 minutes, rien n'est noté) : Racine saura par où commencer."
              action={
                <ButtonLink to="/test" size="lg">
                  Faire le test
                </ButtonLink>
              }
            />
          </Card>
        ) : (
          <DessinComplet selectedId={selectedId} onSelect={setSelectedId} onStart={commencer} />
        )}
      </PageBody>
    </AppShell>
  )
}
