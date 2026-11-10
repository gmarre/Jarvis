import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { Avatar } from '@/components/ui/Misc'
import { IconChevronRight } from '@/components/ui/icons'
import { repository } from '@/data'
import { cn } from '@/lib/cn'
import { jourLocal } from '@/lib/devoirs'
import { useAuthenticatedSession } from '@/state/session'
import type { MessageSuivi, Suivi } from '@/types/domain'

// Mon prof (R6, ordinateur 1 des maquettes R1, validees par Gauthier le
// 10 novembre 2026) : le professeur qui suit l'eleve, son objectif en cours
// et le dernier message du fil ; ou la proposition d'un professeur. Sans
// suivi ni proposition, rien ne s'affiche.
//
// Deux lectures a l'ouverture (suivis, puis messages du suivi actif). Une
// lecture ratee ne se lit pas comme « pas de prof » : le bandeau le dit.
// « Nouveau message » n'est jamais ecrit : la base ne sait pas ce qui a ete lu.

const DATE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' })
const JOUR = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric' })

type Lecture =
  | { etat: 'chargement' }
  | { etat: 'erreur' }
  | { etat: 'pret'; actif: Suivi | null; proposition: Suivi | null; dernier: MessageSuivi | null }

function initiales(nom: string): string {
  return nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m.charAt(0).toUpperCase())
    .join('')
}

export function BandeauMonProf() {
  const { session, catalog } = useAuthenticatedSession()
  const [lecture, setLecture] = useState<Lecture>({ etat: 'chargement' })

  useEffect(() => {
    let annule = false
    repository
      .getMesSuivis()
      .then(async (suivis) => {
        const actif = suivis.find((s) => s.etat === 'actif') ?? null
        const proposition = actif ? null : (suivis.find((s) => s.etat === 'demande' && s.demande_par === 'prof') ?? null)
        const messages = actif ? await repository.getMessages(actif.id) : []
        const dernier = [...messages].sort((a, b) => b.cree_le.localeCompare(a.cree_le))[0] ?? null
        if (!annule) setLecture({ etat: 'pret', actif, proposition, dernier })
      })
      .catch(() => !annule && setLecture({ etat: 'erreur' }))
    return () => {
      annule = true
    }
  }, [])

  const carte = 'flex flex-col gap-3 rounded-panel border border-line bg-surface px-5 py-4'
  if (lecture.etat === 'chargement') return null
  if (lecture.etat === 'erreur') {
    return (
      <section aria-label="Mon prof" className={carte}>
        <h2 className="text-[16px] font-semibold text-ink">Mon prof</h2>
        <p className="text-[12.5px] text-ink-subtle">Ton suivi n’a pas pu être lu pour l’instant. Il reste dans « Mes professeurs ».</p>
      </section>
    )
  }

  const { actif, proposition, dernier } = lecture
  const suivi = actif ?? proposition
  if (!suivi) return null
  const prof = catalog.teachers.find((t) => t.id === suivi.prof_id)
  const nom = prof?.nom_court ?? 'Ton professeur'

  if (!actif) {
    return (
      <section aria-label="Mon prof" className={carte}>
        <div className="flex items-center gap-3">
          <Avatar initials={initiales(nom)} photo={prof?.photo_url ?? undefined} />
          <span className="min-w-0 flex-1 text-[14px] font-semibold text-ink">{nom} te propose de te suivre</span>
        </div>
        <Link to="/mes-profs" className="flex min-h-[44px] items-center justify-center rounded-btn bg-accent-50 text-[14px] font-semibold text-accent-700">
          Voir la proposition
        </Link>
      </section>
    )
  }

  const aujourdhui = jourLocal()
  const objectif = session.objectifs
    .filter((o) => o.prof_id === actif.prof_id && o.echeance >= aujourdhui)
    .sort((a, b) => a.echeance.localeCompare(b.echeance))[0]

  return (
    <section aria-label="Mon prof" className={carte}>
      <div className="flex items-center gap-3">
        <Avatar initials={initiales(nom)} photo={prof?.photo_url ?? undefined} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[15px] font-semibold text-ink">{nom}</span>
          {actif.accepte_le && (
            <span className="text-[12px] text-ink-muted">Te suit depuis le {DATE.format(new Date(actif.accepte_le))}</span>
          )}
        </span>
        <Link
          to={`/suivi/${actif.id}`}
          className="flex h-11 shrink-0 items-center rounded-btn border border-accent-200 px-3.5 text-[14px] font-semibold text-accent-700 hover:bg-accent-50"
        >
          Écrire
        </Link>
      </div>
      {objectif && (
        <p className="rounded-xl bg-muted px-3 py-2 text-[13px] leading-[18px] text-ink">
          <strong>Objectif</strong> jusqu’au {DATE.format(new Date(`${objectif.echeance}T12:00:00`))} : {objectif.texte}
        </p>
      )}
      {dernier && (
        <Link
          to={`/suivi/${actif.id}`}
          className={cn('flex min-h-[44px] items-center gap-2 border-t border-divider pt-2 text-[13px] text-ink hover:text-accent-700')}
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] text-ink-subtle">Dernier message, {JOUR.format(new Date(dernier.cree_le))}</span>
            <span className="block truncate">{dernier.texte}</span>
          </span>
          <IconChevronRight size={15} className="shrink-0 text-ink-muted" />
        </Link>
      )}
    </section>
  )
}
