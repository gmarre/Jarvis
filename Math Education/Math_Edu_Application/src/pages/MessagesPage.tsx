import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'

import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { Card } from '@/components/ui/Card'
import { EmptyState, LoadingScreen } from '@/components/ui/Misc'
import { IconChevronRight, IconMessage } from '@/components/ui/icons'
import { repository } from '@/data'
import { activerNotificationsPoussees } from '@/lib/notificationsPoussees'
import { cn } from '@/lib/cn'
import { useAuthenticatedSession } from '@/state/session'
import { useNonLus } from '@/state/useNonLus'

// Tous ses fils de messages, les non-lus en tete (retours du 25 novembre
// 2026, E2). Les messages ne s'ecrivent que dans un mentorat (0053) ; un
// ancien fil reste lisible.

interface Fil {
  id: string
  avec: string
  etat: string
}

/**
 * L'eleve lit ses messages dans l'onglet Messages de l'espace Mentorat (option
 * M2, 2 decembre 2026) : une notification d'une application plus ancienne, ou
 * un vieux lien, l'y mene. Le professeur et le parent gardent la liste.
 */
export default function MessagesPage() {
  const { session } = useAuthenticatedSession()
  if (session.profile.role === 'eleve') return <Navigate to="/mentorat?onglet=messages" replace />
  return <ListeDesFils />
}

function ListeDesFils() {
  const { session, catalog } = useAuthenticatedSession()
  const moi = session.profile
  const { parFil } = useNonLus()
  const [fils, setFils] = useState<Fil[] | null>(null)

  // La question du systeme (« Autoriser les notifications ? ») se pose ici,
  // la ou elle a un sens : le telephone sonnera pour un message ou un devoir.
  useEffect(() => {
    void activerNotificationsPoussees(true)
  }, [])

  useEffect(() => {
    let actif = true
    const lire: Promise<Fil[]> =
      moi.role === 'prof'
        ? repository.getSuivisProf().then((l) => l.map((s) => ({ id: s.suivi_id, avec: s.prenom || 'Élève', etat: s.etat })))
        : repository
            .getMesSuivis()
            .then((l) =>
              l.map((s) => ({ id: s.id, avec: catalog.teachers.find((t) => t.id === s.prof_id)?.nom_court ?? 'Professeur', etat: s.etat })),
            )
    lire.then((l) => actif && setFils(l.filter((f) => f.etat === 'actif' || f.etat === 'termine'))).catch(() => actif && setFils([]))
    return () => {
      actif = false
    }
  }, [moi.role, catalog.teachers])

  if (fils === null) return <LoadingScreen label="Ouverture des messages…" />
  const tries = [...fils].sort((a, b) => (parFil.get(b.id) ?? 0) - (parFil.get(a.id) ?? 0))

  return (
    <AppShell>
      <PageBody className="max-w-[720px]">
        <PageHeader title="Messages" subtitle="Les messages s’échangent avec un mentor, ou avec ton mentoré ; le parent lit tout." />
        {tries.length === 0 ? (
          <Card tone="dashed" className="py-10">
            <EmptyState
              title="Aucun fil pour l’instant"
              description={
                moi.role === 'prof'
                  ? 'Les messages s’ouvrent avec un mentorat : propose-le à un élève que tu suis.'
                  : 'Les messages s’ouvrent avec un mentorat. Après un cours, tu retrouves le compte rendu de ton professeur dans « Mes profs ».'
              }
            />
          </Card>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {tries.map((f) => {
              const n = parFil.get(f.id) ?? 0
              return (
                <li key={f.id}>
                  <Link
                    to={`/suivi/${f.id}`}
                    className={cn(
                      'flex min-h-[64px] items-center gap-3 rounded-panel border bg-surface px-4 py-3 transition hover:shadow-card',
                      n > 0 ? 'border-2 border-accent' : 'border-line',
                    )}
                  >
                    <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full', n > 0 ? 'bg-accent text-on-accent' : 'bg-muted text-ink-muted')}>
                      <IconMessage size={20} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-corps font-semibold text-ink">{f.avec}</span>
                      <span className="text-petit text-ink-subtle">
                        {n > 0 ? `${n} message${n > 1 ? 's' : ''} non lu${n > 1 ? 's' : ''}` : f.etat === 'termine' ? 'Fil archivé' : 'À jour'}
                      </span>
                    </span>
                    {n > 0 && (
                      <span className="grid h-7 min-w-7 place-items-center rounded-full bg-wrong px-2 text-petit font-bold text-on-accent">{n}</span>
                    )}
                    <IconChevronRight size={18} className="shrink-0 text-ink-muted" />
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </PageBody>
    </AppShell>
  )
}
