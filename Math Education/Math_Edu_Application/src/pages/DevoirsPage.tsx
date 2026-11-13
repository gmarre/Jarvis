import { useEffect, useState } from 'react'

import { repository, RepositoryError } from '@/data'
import { devoirsParClasse } from '@/lib/annales'
import type { SujetAttempt, SujetResume } from '@/lib/sujet'
import { CarteDuSujet } from '@/components/annales/CarteDuSujet'
import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { Card } from '@/components/ui/Card'
import { EmptyState, LoadingScreen, Notice } from '@/components/ui/Misc'
import { useAuthenticatedSession } from '@/state/session'

// Devoirs blancs (etape A11, decision du 13 novembre 2026) : un devoir par
// chapitre du college, comme un devoir surveille en classe, corrige par Racine
// comme un sujet d'examen. Il ne change pas les niveaux. L'eleve voit ceux de
// sa classe, puis ceux des classes d'avant pour revoir.

export default function DevoirsPage() {
  const { session } = useAuthenticatedSession()
  const classe = session.profile.niveau_scolaire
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
        setErreur(cause instanceof RepositoryError ? cause.message : 'Les devoirs n’ont pas pu être lus.')
      })
  }, [])

  if (sujets === null) return <LoadingScreen label="Lecture des devoirs…" />

  const groupes = devoirsParClasse(sujets, classe)

  return (
    <AppShell>
      <PageBody className="max-w-[860px]">
        <PageHeader
          title="Devoirs blancs"
          subtitle="Un devoir par chapitre, comme en classe : 45 à 55 minutes, sur 20, corrigé par Racine. Il ne change pas tes niveaux : il te dit ce qui est à revoir."
        />
        {erreur && (
          <Notice tone="progress" className="mb-4">
            {erreur}
          </Notice>
        )}
        {groupes.length === 0 && !erreur && (
          <Card tone="dashed" className="py-10">
            <EmptyState title="Aucun devoir pour ta classe" description="Les devoirs blancs couvrent la 6e à la 3e." />
          </Card>
        )}
        {groupes.map((g) => (
          <section key={g.classe} aria-label={`Devoirs de ${g.classe}`} className="mb-8 flex flex-col gap-3">
            <h2 className="font-display text-[20px] font-medium text-ink">
              {g.classe === classe ? `Ta classe : ${g.classe}` : `Pour revoir : ${g.classe}`}
            </h2>
            {g.devoirs.map((s) => (
              <CarteDuSujet key={s.id} sujet={s} passages={passages} />
            ))}
          </section>
        ))}
      </PageBody>
    </AppShell>
  )
}
