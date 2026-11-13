import { useEffect, useState } from 'react'

import { repository, RepositoryError } from '@/data'
import { EXAMENS, modeles, sujetsDesAnnales } from '@/lib/annales'
import type { SujetAttempt, SujetResume } from '@/lib/sujet'
import { CarteDuSujet } from '@/components/annales/CarteDuSujet'
import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { Card } from '@/components/ui/Card'
import { EmptyState, LoadingScreen, Notice } from '@/components/ui/Misc'

// Annales (etape A12, decisions de Gauthier du 10 novembre 2026,
// `pilotage/PLAN_CONTENU.md`) : les sujets du brevet, puis de l'epreuve
// anticipee et du bac. Un sujet « type » est ecrit par Racine d'apres un sujet
// officiel ; un sujet officiel n'apparait qu'avec l'accord ecrit du ministere.
// Les sujets freres (meme examen, meme `inspire_de`, decision D5) forment un
// modele : une seule carte, qui ouvre le premier ou un sujet assemble.

export default function AnnalesPage() {
  const [sujets, setSujets] = useState<SujetResume[] | null>(null)
  const [passages, setPassages] = useState<SujetAttempt[]>([])
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([repository.getSujets(), repository.getMesPassagesSujets()])
      .then(([s, p]) => {
        // Les devoirs blancs (A11) ont leur page : /devoirs-blancs.
        setSujets(sujetsDesAnnales(s))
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
            {modeles(sujets.filter((s) => s.examen === examen)).map((m) => (
              <CarteDuSujet key={m.base.id} sujet={m.base} versions={m.versions} passages={passages} />
            ))}
          </section>
        ))}
      </PageBody>
    </AppShell>
  )
}
