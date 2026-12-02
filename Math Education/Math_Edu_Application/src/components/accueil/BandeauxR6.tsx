import { Link } from 'react-router-dom'

import { NiveauMaitrise } from '@/components/ui/NiveauMaitrise'
import { IconChevronRight } from '@/components/ui/icons'
import { getDomain, getSkill } from '@/content'
import { cn } from '@/lib/cn'
import type { SemaineDeLEleve } from '@/lib/resumeSemaine'
import type { EnrichedBooking, EnrichedSlot } from '@/state/useBookings'

// Mes 7 derniers jours (dans Profil depuis l'option A de l'accueil, 2 decembre
// 2026) et Mes cours (accueil, ordinateur). « Ma séance d'aujourd'hui » est
// entree dans le bandeau du jour. Un bandeau sans rien de vrai a dire ne
// s'affiche pas.

const CARTE = 'rounded-panel border border-line bg-surface'

/** Mes 7 derniers jours : les chiffres du resume du parent, et les niveaux du travail recent. */
export function BandeauSemaine({ semaine, grand }: { semaine: SemaineDeLEleve; grand?: boolean }) {
  if (semaine.vide) return null
  const tuiles = [
    { valeur: semaine.jours, texte: semaine.jours > 1 ? 'jours de travail' : 'jour de travail' },
    {
      valeur: semaine.exercices,
      texte: `exercice${semaine.exercices > 1 ? 's' : ''}, dont ${semaine.justes} juste${semaine.justes > 1 ? 's' : ''}`,
    },
    { valeur: semaine.acquises, texte: semaine.acquises > 1 ? 'acquises ou confirmées' : 'acquise ou confirmée' },
    ...(grand ? [{ valeur: semaine.cartesRevues, texte: `carte${semaine.cartesRevues > 1 ? 's' : ''} défi revue${semaine.cartesRevues > 1 ? 's' : ''}` }] : []),
  ]
  const niveaux = semaine.niveaux.slice(0, grand ? 4 : 2)
  return (
    <section aria-label="Mes 7 derniers jours" className={cn(CARTE, 'flex flex-col gap-2.5', grand ? 'px-5 py-4' : 'px-3 py-2.5')}>
      <div className="flex items-center justify-between gap-2">
        <h2 className={cn('font-semibold text-ink', grand ? 'text-corps' : 'text-petit')}>Mes 7 derniers jours</h2>
        <Link to="/profil" className="flex min-h-[44px] items-center gap-0.5 text-petit font-semibold text-accent-700">
          Mes progrès
          <IconChevronRight size={15} />
        </Link>
      </div>
      <div className={cn('grid gap-2', grand ? 'grid-cols-4' : 'grid-cols-3')}>
        {tuiles.map((t) => (
          <div key={t.texte} className="flex flex-col gap-0.5 rounded-xl bg-muted px-2.5 py-2">
            <span className={cn('font-display font-semibold leading-none text-ink', grand ? 'text-grand' : 'text-titre')}>{t.valeur}</span>
            <span className="text-petit leading-[18px] text-ink-muted">{t.texte}</span>
          </div>
        ))}
      </div>
      {niveaux.length > 0 && (
        <div className="flex flex-col gap-1">
          <span className="text-petit font-semibold text-ink-soft">Tes niveaux aujourd’hui, sur ce que tu as travaillé</span>
          <ul className="flex flex-col">
            {niveaux.map((n) => (
              <li key={n.skillId} className="flex min-h-[32px] items-center gap-3 text-petit">
                <span className="min-w-0 flex-1 truncate text-ink">{getSkill(n.skillId)?.label ?? n.skillId}</span>
                <NiveauMaitrise niveau={n.niveau} />
                <span className="w-[56px] shrink-0 whitespace-nowrap text-right text-petit text-ink-subtle">{n.niveau} sur 5</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

const JOUR_HEURE = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
const quand = (iso: string) => {
  const t = JOUR_HEURE.format(new Date(iso)).replace(':00', ' h').replace(':', ' h ')
  return t.charAt(0).toUpperCase() + t.slice(1)
}
const duree = (min: number) => (min % 60 === 0 ? `${min / 60} h` : min > 60 ? `${Math.floor(min / 60)} h ${min % 60}` : `${min} min`)

/**
 * Ordinateur : Mes cours, le cours reserve et les places libres dans les
 * domaines a travailler (les « créneaux de cours » prevus par la refonte).
 * Collège seulement : au primaire, c'est le parent qui reserve.
 */
export function BandeauMesCours({ prochain, places }: { prochain: EnrichedBooking | null; places: EnrichedSlot[] }) {
  return (
    <section aria-label="Mes cours" className={cn(CARTE, 'flex flex-col gap-3 px-5 py-4')}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-corps font-semibold text-ink">Mes cours</h2>
        <Link to="/cours" className="flex min-h-[44px] items-center gap-0.5 text-petit font-semibold text-accent-700">
          Calendrier
          <IconChevronRight size={15} />
        </Link>
      </div>
      {prochain && (
        <div className="flex flex-col gap-1.5">
          <span className="text-petit font-semibold text-ink-soft">Réservé</span>
          <Link to="/cours" className="flex flex-col gap-0.5 rounded-xl border border-accent-200 px-3 py-2.5 hover:bg-accent-50">
            <span className="text-petit font-semibold text-ink">{quand(prochain.slot.start_at)}</span>
            <span className="text-petit text-ink-muted">
              {prochain.slot.domaines.map((d) => getDomain(d)?.name ?? d).join(', ')} avec {prochain.teacher.nom_court},{' '}
              {duree(prochain.slot.duree_min)}
            </span>
          </Link>
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <span className="text-petit font-semibold text-ink-soft">Places libres dans tes domaines à travailler</span>
        {places.length === 0 ? (
          <p className="text-petit text-ink-subtle">Aucune place libre pour l’instant dans ces domaines.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {places.map((p) => {
              const libres = p.slot.capacite - p.slot.places_prises
              return (
                <li key={p.slot.id}>
                  <Link to="/cours" className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 hover:border-accent-200">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-petit font-semibold text-ink">{quand(p.slot.start_at)}</span>
                      <span className="text-petit leading-[18px] text-ink-muted">
                        {p.slot.domaines.map((d) => getDomain(d)?.name ?? d).join(', ')}, {p.teacher.nom_court}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full bg-mastered-50 px-2 py-0.5 text-petit font-bold text-mastered-700">
                      {libres} place{libres > 1 ? 's' : ''}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <p className="text-petit text-ink-subtle">Rien n’est encaissé pendant la bêta.</p>
    </section>
  )
}
