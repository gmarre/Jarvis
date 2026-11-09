import { useCallback, useEffect, useState } from 'react'

import { repository, RepositoryError } from '@/data'
import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { BetaOuverte, PastillesDomaines } from '@/components/relation/MiseEnRelation'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Field, Select } from '@/components/ui/Field'
import { EmptyState, LoadingScreen, Notice } from '@/components/ui/Misc'
import { SCHOOL_LEVELS } from '@/types/content'
import type { EleveVisible } from '@/types/domain'
import { classeEnClair } from '@/lib/format'

// Annuaire des eleves pour le professeur verifie (sprint C10, retour n° 14) :
// seulement les eleves « visibles des professeurs », accord du parent avant
// 15 ans ; prenom, classe et domaines a travailler, ni nom, ni photo, ni graphe
// avant que l'eleve accepte (decision de Gauthier du 2 novembre 2026).

const MES_CLASSES = ''

export default function TrouverElevesPage() {
  const [classe, setClasse] = useState(MES_CLASSES)
  const [eleves, setEleves] = useState<EleveVisible[] | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, setEnCours] = useState<string | null>(null)

  const charger = useCallback(
    () =>
      repository
        .getElevesVisibles(classe || null)
        .then((liste) => {
          setEleves(liste)
          setErreur(null)
        })
        .catch((cause) => {
          setEleves([])
          setErreur(cause instanceof RepositoryError ? cause.message : 'L’annuaire n’a pas pu être lu.')
        }),
    [classe],
  )

  useEffect(() => {
    void charger()
  }, [charger])

  async function proposer(eleveId: string) {
    setEnCours(eleveId)
    setErreur(null)
    try {
      await repository.proposerSuivi(eleveId)
      await charger()
    } catch (cause) {
      setErreur(cause instanceof RepositoryError ? cause.message : 'La proposition n’a pas pu partir.')
    } finally {
      setEnCours(null)
    }
  }

  if (eleves === null) return <LoadingScreen label="Lecture de l’annuaire…" />

  return (
    <AppShell>
      <PageBody className="max-w-[860px]">
        <PageHeader
          title="Trouver des élèves"
          subtitle="Les élèves qui acceptent d’être vus des professeurs, avec l’accord de leur parent avant 15 ans. Leur nom et leur graphe viennent avec le suivi accepté."
          actions={
            <ButtonLink to="/prof/eleves" variant="secondary" size="sm">
              Mes élèves
            </ButtonLink>
          }
        />
        <BetaOuverte className="mb-5" />

        <Field label="Classe" htmlFor="annuaire-classe" className="mb-5 max-w-[260px]">
          <Select id="annuaire-classe" value={classe} onChange={(e) => setClasse(e.target.value)}>
            <option value={MES_CLASSES}>Mes classes</option>
            {SCHOOL_LEVELS.map((n) => (
              <option key={n} value={n}>
                {classeEnClair(n)}
              </option>
            ))}
          </Select>
        </Field>

        {erreur && (
          <Notice tone="progress" className="mb-4">
            {erreur}
          </Notice>
        )}

        {eleves.length === 0 ? (
          !erreur && (
            <Card tone="dashed" className="py-10">
              <EmptyState
                title="Aucun élève visible pour ce choix"
                description="Les élèves se rendent visibles depuis leur profil. Essaie une autre classe, ou reviens dans quelques jours."
              />
            </Card>
          )
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {eleves.map((e) => (
              <li key={e.eleve_id}>
                <Card className="h-full">
                  <p className="text-[15px] font-semibold text-ink">
                    {e.prenom || 'Élève'}
                    {e.niveau_scolaire && <span className="font-medium text-ink-subtle"> · {e.niveau_scolaire}</span>}
                  </p>
                  {e.domaines.length > 0 ? (
                    <>
                      <p className="mb-1.5 mt-2.5 text-[11.5px] font-semibold text-ink-subtle">À travailler</p>
                      <PastillesDomaines ids={e.domaines} />
                    </>
                  ) : (
                    <p className="mt-2.5 text-[12px] text-ink-subtle">Test d’entrée pas encore passé.</p>
                  )}
                  <div className="mt-3.5">
                    <EtatOuAction eleve={e} occupe={enCours !== null} onProposer={() => void proposer(e.eleve_id)} />
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </PageBody>
    </AppShell>
  )
}

function EtatOuAction({ eleve, occupe, onProposer }: { eleve: EleveVisible; occupe: boolean; onProposer: () => void }) {
  if (eleve.etat_suivi === 'actif') return <p className="text-[12.5px] font-semibold text-mastered-700">Tu le suis déjà</p>
  if (eleve.etat_suivi === 'demande') {
    return eleve.demande_par === 'prof' ? (
      <p className="text-[12.5px] font-semibold text-ink-muted">Proposition envoyée, en attente de sa réponse</p>
    ) : (
      <ButtonLink to="/prof/eleves" size="sm">
        Il te demande un suivi : répondre
      </ButtonLink>
    )
  }
  return (
    <Button size="sm" disabled={occupe} onClick={onProposer}>
      Proposer un suivi
    </Button>
  )
}
