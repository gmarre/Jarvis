import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { repository, RepositoryError } from '@/data'
import { domainesATravailler, nomDuDomaine, profsPourEleve } from '@/lib/annuaire'
import { cn } from '@/lib/cn'
import { initials } from '@/lib/format'
import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { BetaOuverte, PastillesDomaines } from '@/components/relation/MiseEnRelation'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Avatar, EmptyState, Level, Notice } from '@/components/ui/Misc'
import { useAuthenticatedSession } from '@/state/session'
import type { Suivi } from '@/types/domain'

// Annuaire des professeurs pour l'eleve (sprint C10, retour n° 13) : ceux qui
// enseignent sa classe, ceux qui couvrent ses domaines a travailler d'abord.
// La demande de suivi part d'ici ou du profil public du professeur.

export default function AnnuaireProfsPage() {
  const { session, catalog } = useAuthenticatedSession()
  const niveau = session.profile.niveau_scolaire
  const faibles = useMemo(() => domainesATravailler(session.progress, niveau), [session.progress, niveau])
  const [domaine, setDomaine] = useState<string | null>(null)
  const [toutesClasses, setToutesClasses] = useState(false)
  const [suivis, setSuivis] = useState<Suivi[]>([])
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, setEnCours] = useState<string | null>(null)

  const relire = () =>
    repository
      .getMesSuivis()
      .then(setSuivis)
      .catch(() => setSuivis([]))
  useEffect(() => {
    void relire()
  }, [])

  const liste = profsPourEleve(catalog.teachers, { niveau, domainesFaibles: faibles, domaine, toutesClasses })
  // Les domaines du filtre : ceux que couvre au moins un professeur.
  const domainesProposes = [...new Set(catalog.teachers.filter((t) => t.verifie).flatMap((t) => t.domaines))].sort()

  async function demander(profId: string) {
    setEnCours(profId)
    setErreur(null)
    try {
      await repository.demanderSuivi(profId)
      await relire()
    } catch (cause) {
      setErreur(cause instanceof RepositoryError ? cause.message : 'La demande n’a pas pu partir.')
    } finally {
      setEnCours(null)
    }
  }

  return (
    <AppShell>
      <PageBody className="max-w-[860px]">
        <PageHeader
          title="Trouver un professeur"
          subtitle={
            faibles.length > 0 ? (
              <>Tes domaines à travailler d’abord : {faibles.map(nomDuDomaine).join(', ')}.</>
            ) : (
              'Les professeurs vérifiés de ta classe.'
            )
          }
          actions={
            <ButtonLink to="/mes-profs" variant="secondary" size="sm">
              Mes professeurs
            </ButtonLink>
          }
        />
        <BetaOuverte className="mb-5" />

        <div className="mb-5 flex flex-wrap items-center gap-2" role="group" aria-label="Filtrer par domaine">
          <FiltreBouton actif={domaine === null} onClick={() => setDomaine(null)}>
            Tous les domaines
          </FiltreBouton>
          {domainesProposes.map((id) => (
            <FiltreBouton key={id} actif={domaine === id} onClick={() => setDomaine(domaine === id ? null : id)}>
              {nomDuDomaine(id)}
            </FiltreBouton>
          ))}
          {niveau && (
            <label className="ml-auto flex min-h-[44px] items-center gap-2 text-[12.5px] font-medium text-ink-muted">
              <input
                type="checkbox"
                checked={toutesClasses}
                onChange={(e) => setToutesClasses(e.target.checked)}
                className="h-4 w-4 accent-accent"
              />
              Autres classes que la <Level value={niveau} />
            </label>
          )}
        </div>

        {erreur && (
          <Notice tone="progress" className="mb-4">
            {erreur}
          </Notice>
        )}

        {liste.length === 0 ? (
          <Card tone="dashed" className="py-10">
            <EmptyState
              title="Aucun professeur pour ce choix"
              description="Essaie un autre domaine, ou ouvre aux autres classes. De nouveaux professeurs arrivent pendant la bêta."
            />
          </Card>
        ) : (
          <ul className="flex flex-col gap-3">
            {liste.map(({ teacher, couverts }) => {
              const suivi = suivis.find((s) => s.prof_id === teacher.id && (s.etat === 'demande' || s.etat === 'actif'))
              return (
                <li key={teacher.id}>
                  <Card>
                    <div className="flex flex-wrap items-start gap-3">
                      <Avatar
                        // « Marc B. » donne MB, comme dans « Mes professeurs ».
                        initials={teacher.nom_court.replace(/[^A-ZÀ-Ý]/g, '').slice(0, 2) || initials(teacher.prenom, '')}
                        photo={teacher.photo_url}
                        tone="neutral"
                      />
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/profs/${teacher.id}`}
                          className="text-[15px] font-semibold text-ink hover:text-accent"
                        >
                          {teacher.nom_court}
                        </Link>
                        <p className="text-[12px] text-ink-subtle">
                          {teacher.titre}
                          {teacher.niveaux.length > 0 && ` · ${teacher.niveaux.join(', ')}`}
                        </p>
                        <PastillesDomaines ids={teacher.domaines} forts={couverts} className="mt-2.5" />
                        {couverts.length > 0 && (
                          <p className="mt-2 text-[12px] font-semibold text-accent-700">
                            Couvre {couverts.length > 1 ? `${couverts.length} de tes domaines` : 'un de tes domaines'} à
                            travailler
                          </p>
                        )}
                      </div>
                      <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:flex-col">
                        {suivi?.etat === 'actif' ? (
                          <p className="text-[12.5px] font-semibold text-mastered-700">Te suit déjà</p>
                        ) : suivi?.demande_par === 'prof' ? (
                          <ButtonLink to="/mes-profs" size="sm">
                            Répondre à sa proposition
                          </ButtonLink>
                        ) : suivi ? (
                          <p className="text-[12.5px] font-semibold text-ink-muted">Demande envoyée</p>
                        ) : (
                          <Button size="sm" disabled={enCours !== null} onClick={() => void demander(teacher.id)}>
                            Demander un suivi
                          </Button>
                        )}
                        <ButtonLink to={`/profs/${teacher.id}`} size="sm" variant="secondary">
                          Voir son profil
                        </ButtonLink>
                      </div>
                    </div>
                  </Card>
                </li>
              )
            })}
          </ul>
        )}
      </PageBody>
    </AppShell>
  )
}

function FiltreBouton({ actif, onClick, children }: { actif: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={actif}
      onClick={onClick}
      className={cn(
        'min-h-[44px] rounded-full border px-3.5 text-[12.5px] font-semibold transition-colors',
        actif ? 'border-accent bg-accent text-on-accent' : 'border-line bg-surface text-ink-muted hover:bg-muted',
      )}
    >
      {children}
    </button>
  )
}
