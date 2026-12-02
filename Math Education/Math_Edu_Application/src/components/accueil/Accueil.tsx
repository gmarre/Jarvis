import { Link } from 'react-router-dom'

import { ButtonLink } from '@/components/ui/Button'
import { IconCalendar, IconChevronRight } from '@/components/ui/icons'
import { cn } from '@/lib/cn'
import { formatHour } from '@/lib/format'
import { seanceOuverte } from '@/lib/seance'
import type { useBookings } from '@/state/useBookings'

// Cartes de l'accueil gardees par l'option A du 2 decembre 2026 : le test de
// depart (avant tout travail) et le cours qui commence. Le bandeau du jour, la
// carte « Mon mentor » et la semaine sont dans AccueilA.tsx.

const CARTE = 'rounded-panel border border-line bg-surface'

/** Avant le test de depart : une seule carte. */
export function CarteTestDepart({ adresse, libelle }: { adresse: string; libelle: string }) {
  return (
    <section aria-label="Test de départ" className="flex flex-col gap-2.5 rounded-panel border-2 border-accent bg-surface p-4">
      <span className="self-start rounded-full bg-accent px-2.5 py-0.5 text-petit font-semibold text-on-accent">
        Pour commencer
      </span>
      <h2 className="font-display text-titre font-semibold text-ink">On fait le point ?</h2>
      <p className="text-petit text-ink-muted">
        Un test de départ, 15 minutes environ. Rien n’est noté : il sert à ne te faire travailler que ce qui te manque.
      </p>
      <ButtonLink to={adresse} size="lg" fullWidth>
        {libelle}
      </ButtonLink>
    </section>
  )
}

type ProchainCours = ReturnType<typeof useBookings>['next']

/** College seulement : reserver un cours, ou rejoindre celui qui commence. */
export function BandeauCours({ prochainCours }: { prochainCours: ProchainCours }) {
  if (prochainCours && seanceOuverte(prochainCours.slot.start_at, prochainCours.slot.duree_min)) {
    const commence = new Date(prochainCours.slot.start_at).getTime() <= Date.now()
    return (
      <div className="flex h-16 items-center gap-2.5 rounded-panel bg-hero px-3 text-on-hero">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-petit font-semibold">
            {commence ? 'Ton cours a commencé' : `Ton cours commence à ${formatHour(prochainCours.slot.start_at)}`}
          </span>
          <span className="truncate text-petit text-on-hero-soft">Avec {prochainCours.teacher.nom_court}</span>
        </span>
        <ButtonLink to={`/seance/${prochainCours.slot.id}`} variant="hero" size="sm" className="shrink-0">
          Rejoindre
        </ButtonLink>
      </div>
    )
  }
  const sous = prochainCours
    ? `Prochain cours : ${new Intl.DateTimeFormat('fr-FR', { weekday: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(prochainCours.slot.start_at))}`
    : 'Prochains créneaux'
  return (
    <Link to="/cours" className={cn(CARTE, 'flex h-16 shrink-0 items-center gap-3 px-3 text-ink hover:border-accent-200')}>
      <IconCalendar size={22} className="shrink-0 text-accent" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-corps font-semibold">Réserver un cours</span>
        <span className="truncate text-petit text-ink-muted">{sous}</span>
      </span>
      <IconChevronRight size={16} className="shrink-0 text-ink-muted" />
    </Link>
  )
}
