import { useEffect, useState } from 'react'

import { repository, RepositoryError } from '@/data'
import { formatDateShort } from '@/lib/format'
import { EXAMENS, duree, origineDuSujet } from '@/lib/annales'
import type { SujetAttempt, SujetResume } from '@/lib/sujet'
import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, LoadingScreen, Notice } from '@/components/ui/Misc'

// Annales (etape A12, decisions de Gauthier du 10 novembre 2026,
// `pilotage/PLAN_CONTENU.md`) : les sujets du brevet, puis de l'epreuve
// anticipee et du bac. Un sujet « type » est ecrit par Racine d'apres un sujet
// officiel ; un sujet officiel n'apparait qu'avec l'accord ecrit du ministere.

export default function AnnalesPage() {
  const [sujets, setSujets] = useState<SujetResume[] | null>(null)
  const [passages, setPassages] = useState<SujetAttempt[]>([])
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([repository.getSujets(), repository.getMesPassagesSujets()])
      .then(([s, p]) => {
        setSujets(s)
        setPassages(p)
      })
      .catch((cause) => {
        setSujets([])
        setErreur(cause instanceof RepositoryError ? cause.message : 'Les sujets n’ont pas pu être lus.')
      })
  }, [])

  if (sujets === null) return <LoadingScreen label="Lecture des sujets…" />

  const examens = (Object.keys(EXAMENS) as SujetResume['examen'][]).filter((e) => sujets.some((s) => s.examen === e))

  return (
    <AppShell>
      <PageBody className="max-w-[860px]">
        <PageHeader
          title="Annales"
          subtitle="Des sujets d’examen complets, que Racine corrige. Un sujet ne change pas tes niveaux : il te dit ce qui est à revoir."
        />
        {erreur && (
          <Notice tone="progress" className="mb-4">
            {erreur}
          </Notice>
        )}
        {sujets.length === 0 && !erreur && (
          <Card tone="dashed" className="py-10">
            <EmptyState title="Aucun sujet pour l’instant" description="Les premiers sujets du brevet arrivent bientôt." />
          </Card>
        )}
        {examens.map((examen) => (
          <section key={examen} aria-label={EXAMENS[examen]} className="mb-8 flex flex-col gap-3">
            <h2 className="font-display text-[20px] font-medium text-ink">{EXAMENS[examen]}</h2>
            {sujets
              .filter((s) => s.examen === examen)
              .map((s) => {
                const derniers = passages.filter((p) => p.sujet_id === s.id)
                const epreuve = derniers.find((p) => p.mode === 'epreuve')
                return (
                  <Card key={s.id} className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <span className="text-[16px] font-semibold text-ink">{s.titre}</span>
                      <span className="text-[14px] text-ink-subtle">{origineDuSujet(s)}</span>
                      <span className="flex flex-wrap gap-2">
                        <Badge>{duree(s.duree_min)}</Badge>
                        <Badge>{s.calculatrice ? 'Calculatrice permise' : 'Sans calculatrice'}</Badge>
                        <Badge>{s.total_points} points</Badge>
                        {epreuve && (
                          <Badge tone="mastered">
                            Fait le {formatDateShort(epreuve.created_at)} : {epreuve.points_corriges} sur {epreuve.total_corriges}
                          </Badge>
                        )}
                        {!epreuve && derniers.length > 0 && <Badge tone="progress">Commencé en mode guidé</Badge>}
                      </span>
                    </div>
                    <ButtonLink to={`/sujet/${s.id}`} size="sm">
                      Ouvrir
                    </ButtonLink>
                  </Card>
                )
              })}
          </section>
        ))}
      </PageBody>
    </AppShell>
  )
}
