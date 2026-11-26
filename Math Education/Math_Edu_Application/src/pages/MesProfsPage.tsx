import { MesAnciensProfs } from '@/components/relation/AnciensCours'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { repository, RepositoryError } from '@/data'
import { formatDateShort } from '@/lib/format'
import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Avatar, EmptyState, LoadingScreen, Notice } from '@/components/ui/Misc'
import { useAuthenticatedSession } from '@/state/session'
import type { Suivi } from '@/types/domain'

// « Mes professeurs » (sprint 5) : les suivis de l'eleve, demandes comprises,
// avec le fil de messages de chacun. Un suivi se demande depuis l'annuaire
// (/profs) ou le profil public d'un professeur ; depuis C10, un professeur
// peut aussi le proposer, et l'eleve repond ici.

function etatDe(s: Suivi): string {
  if (s.etat === 'demande') return s.demande_par === 'prof' ? 'Te propose un suivi' : 'Demande envoyée'
  if (s.etat === 'refuse') return s.demande_par === 'prof' ? 'Proposition refusée' : 'Demande refusée'
  return s.etat === 'actif' ? 'Suivi en cours' : 'Terminé'
}

export default function MesProfsPage() {
  const { session, catalog } = useAuthenticatedSession()
  const [enCours, setEnCours] = useState(false)
  const [suivis, setSuivis] = useState<Suivi[] | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  const charger = () =>
    repository
      .getMesSuivis()
      .then(setSuivis)
      .catch((cause) => {
        setSuivis([])
        setErreur(cause instanceof RepositoryError ? cause.message : 'Tes suivis n’ont pas pu être lus.')
      })

  useEffect(() => {
    void charger()
  }, [])

  async function agir(action: () => Promise<void>) {
    setEnCours(true)
    setErreur(null)
    try {
      await action()
      await charger()
    } catch (cause) {
      setErreur(cause instanceof RepositoryError ? cause.message : 'L’opération a échoué.')
    } finally {
      setEnCours(false)
    }
  }

  if (suivis === null) return <LoadingScreen label="Lecture de tes suivis…" />

  return (
    <AppShell>
      <PageBody className="max-w-[760px]">
        <PageHeader
          title="Mes professeurs"
          subtitle="Les professeurs qui te suivent, et vos messages. Ton parent voit vos échanges."
          actions={
            <ButtonLink to="/profs" variant="secondary" size="sm">
              Trouver un professeur
            </ButtonLink>
          }
        />
        {erreur && (
          <Notice tone="progress" className="mb-4">
            {erreur}
          </Notice>
        )}
        {!session.profile.visible_profs && (
          <Notice tone="accent" className="mb-4">
            Les professeurs ne te voient pas : seuls ceux à qui tu demandes un suivi te connaissent. Pour qu’ils
            puissent te proposer un suivi, rends-toi visible dans{' '}
            <Link to="/profil" className="font-semibold underline">
              ton profil
            </Link>
            .
          </Notice>
        )}
        {suivis.length === 0 ? (
          <Card tone="dashed" className="py-10">
            <EmptyState
              title="Aucun professeur ne te suit encore"
              description="Trouve un professeur qui couvre tes domaines à travailler, et demande-lui un suivi."
              action={
                <ButtonLink to="/profs" size="sm">
                  Trouver un professeur
                </ButtonLink>
              }
            />
          </Card>
        ) : (
          <div className="flex flex-col gap-3">
            {suivis.map((s) => {
              const prof = catalog.teachers.find((t) => t.id === s.prof_id)
              return (
                <Card key={s.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar
                        initials={(prof?.nom_court ?? 'P').replace(/[^A-ZÀ-Ý]/g, '').slice(0, 2)}
                        photo={prof?.photo_url}
                        tone="neutral"
                      />
                      <div>
                        <Link to={`/profs/${s.prof_id}`} className="text-[14px] font-semibold text-accent hover:text-accent-600">
                          {prof?.nom_court ?? 'Professeur'}
                        </Link>
                        <p className="text-[14px] text-ink-faint">
                          {s.demande_par === 'prof' ? 'Proposé' : 'Demandé'} le {formatDateShort(s.demande_le)}
                        </p>
                      </div>
                    </div>
                    <Badge tone={s.etat === 'actif' ? 'mastered' : s.etat === 'demande' && s.demande_par === 'prof' ? 'accent' : 'neutral'}>
                      {etatDe(s)}
                    </Badge>
                  </div>
                  {s.etat === 'demande' && s.demande_par === 'prof' && (
                    <p className="mt-3 text-[14px] leading-relaxed text-ink-subtle">
                      Ce professeur a vu ton prénom, ta classe et tes domaines à travailler. En acceptant, il voit ta
                      progression si tu la partages, et un fil de messages s’ouvre, que ton parent lit aussi.
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {s.etat === 'demande' && s.demande_par === 'prof' && (
                      <>
                        <Button size="sm" disabled={enCours} onClick={() => void agir(() => repository.repondreSuivi(s.id, true))}>
                          Accepter
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={enCours}
                          onClick={() => void agir(() => repository.repondreSuivi(s.id, false))}
                        >
                          Refuser
                        </Button>
                      </>
                    )}
                    {(s.etat === 'actif' || s.etat === 'termine') && (
                      <ButtonLink to={`/suivi/${s.id}`} size="sm">
                        Messages
                      </ButtonLink>
                    )}
                    {(s.etat === 'actif' || (s.etat === 'demande' && s.demande_par === 'eleve')) && (
                      <Button size="sm" variant="ghost" disabled={enCours} onClick={() => void agir(() => repository.terminerSuivi(s.id))}>
                        {s.etat === 'demande' ? 'Annuler la demande' : 'Mettre fin au suivi'}
                      </Button>
                    )}
                  </div>
                </Card>
              )
            })}
          </div>
        )}
        <MesAnciensProfs className="mt-5" />
      </PageBody>
    </AppShell>
  )
}
