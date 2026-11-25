import { useState } from 'react'
import { Link } from 'react-router-dom'

import { NiveauMaitrise } from '@/components/ui/NiveauMaitrise'
import { IconCheck, IconChevronRight } from '@/components/ui/icons'
import { getDomain, getSkill } from '@/content'
import { cn } from '@/lib/cn'
import type { MaSeance as DonneesSeance } from '@/lib/seanceDuJour'
import type { SemaineDeLEleve } from '@/lib/resumeSemaine'
import type { EnrichedBooking, EnrichedSlot } from '@/state/useBookings'

// Les bandeaux de l'accueil retenus en R1 (10 novembre 2026, combinaison A au
// telephone, trois colonnes sur ordinateur ; maquettes
// `Management de Projet/maquettes/R1_accueil/`) : Ma séance d'aujourd'hui,
// Mes 7 derniers jours, et Mes cours sur ordinateur. Un bandeau sans rien de
// vrai a dire ne s'affiche pas.

const CARTE = 'rounded-panel border border-line bg-surface'

const STYLE_ROND: Record<DonneesSeance['etapes'][number]['etat'], string> = {
  faite: 'border-mastered bg-mastered text-on-accent',
  prochaine: 'border-accent bg-accent-50 text-accent-700 ring-2 ring-accent-200',
  a_faire: 'border-line bg-surface text-ink-soft',
}

function phraseEtape(quoi: string, etat: DonneesSeance['etapes'][number]['etat']): string {
  if (etat === 'faite') return `${quoi} : fait.`
  if (etat === 'prochaine') return `${quoi} : c’est maintenant.`
  // Pas de « ensuite » a chaque ligne (retours du 25 novembre 2026, S2) : le
  // numero du rond dit deja l'ordre.
  return `${quoi}.`
}

/** « 5 étapes, 20 min environ ». */
function enTete(n: number, minutes: number | null): string {
  const etapes = `${n} étape${n > 1 ? 's' : ''}`
  return minutes ? `${etapes}, ${minutes} min environ` : etapes
}

/**
 * Ma séance d'aujourd'hui : les etapes de Go dans l'ordre, cochees au fil de
 * la seance. Telephone : une rangee de ronds, toucher un rond le decrit.
 * Ordinateur : une liste (la colonne de suivi de seance de la feuille de route).
 */
export function BandeauSeance({
  seance,
  minutes,
  minutesFaites,
  liste,
}: {
  seance: DonneesSeance
  minutes: number | null
  /** Minutes de travail aujourd'hui, pour « Faite » ; null si rien n'est compte. */
  minutesFaites: number | null
  liste?: boolean
}) {
  const i = seance.etapes.findIndex((e) => e.etat === 'prochaine')
  const [choisie, setChoisie] = useState(i >= 0 ? i : 0)
  const n = seance.etapes.length
  if (n === 0 && !seance.faite) return null

  const titre = <h2 className={cn('font-semibold text-ink', liste ? 'text-[16px]' : 'text-[14px]')}>Ma séance d’aujourd’hui</h2>
  const sous = seance.faite
    ? minutesFaites
      ? `Faite : ${minutesFaites} min de travail aujourd’hui.`
      : 'Faite pour aujourd’hui.'
    : enTete(n, minutes)

  if (liste) {
    return (
      <section aria-label="Ma séance d’aujourd’hui" className={cn(CARTE, 'flex flex-col gap-3 px-5 py-4')}>
        <div className="flex flex-col gap-0.5">
          {titre}
          <span className="text-[14px] text-ink-muted">{sous}</span>
        </div>
        {n > 0 && (
          <ol className="flex flex-col">
            {seance.etapes.map((e, k) => (
              <li key={`${e.adresse}-${k}`} className="flex items-center gap-3 border-t border-divider py-2.5 first:border-t-0">
                <span
                  className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-[14px] font-bold', STYLE_ROND[e.etat])}
                  aria-hidden
                >
                  {e.etat === 'faite' ? <IconCheck size={15} /> : k + 1}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className={cn('text-[14px] font-semibold', e.etat === 'faite' ? 'text-ink-muted' : 'text-ink')}>{e.quoi}</span>
                  {/* Rien sous une etape a venir : le numero dit l'ordre (S2). */}
                  {e.etat !== 'a_faire' && (
                    <span className={cn('text-[14px]', e.etat === 'prochaine' ? 'font-semibold text-accent-700' : 'text-ink-subtle')}>
                      {e.etat === 'faite' ? 'Fait' : 'C’est maintenant'}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ol>
        )}
        {!seance.faite && <p className="text-[14px] leading-[19px] text-ink-subtle">Go enchaîne ces étapes dans cet ordre.</p>}
      </section>
    )
  }

  const detail = seance.etapes[Math.min(choisie, n - 1)]
  return (
    <section aria-label="Ma séance d’aujourd’hui" className={cn(CARTE, 'flex flex-col gap-2 px-3 py-2.5')}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        {titre}
        <span className="text-[14px] text-ink-muted">{sous}</span>
      </div>
      {n > 0 && (
        <>
          {/* Quatre etapes au plus par ligne, trois au-dela : a 14 px (decision 22),
              six mots sur une ligne de 360 px se coupaient (« Rap… », « Exercic… »). */}
          <ol className="grid items-start gap-x-1 gap-y-2" style={{ gridTemplateColumns: `repeat(${n <= 4 ? n : 3}, minmax(0, 1fr))` }}>
            {seance.etapes.map((e, k) => (
              <li key={`${e.adresse}-${k}`} className="flex min-w-0 flex-col items-center">
                <button
                  type="button"
                  onClick={() => setChoisie(k)}
                  aria-pressed={k === choisie}
                  aria-label={phraseEtape(e.quoi, e.etat)}
                  className="flex min-h-[44px] w-full flex-col items-center gap-1"
                >
                  <span className={cn('grid h-7 w-7 place-items-center rounded-full border-2 text-[14px] font-bold', STYLE_ROND[e.etat])}>
                    {e.etat === 'faite' ? <IconCheck size={13} /> : k + 1}
                  </span>
                  <span className={cn('max-w-full truncate text-[14px] font-medium', k === choisie ? 'text-accent-700' : 'text-ink-soft')}>{e.court}</span>
                </button>
              </li>
            ))}
          </ol>
          {detail && (
            <p className="text-[14px] leading-[18px] text-ink-muted" aria-live="polite">
              {phraseEtape(detail.quoi, detail.etat)}
            </p>
          )}
        </>
      )}
    </section>
  )
}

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
        <h2 className={cn('font-semibold text-ink', grand ? 'text-[16px]' : 'text-[14px]')}>Mes 7 derniers jours</h2>
        <Link to="/profil" className="flex min-h-[44px] items-center gap-0.5 text-[14px] font-semibold text-accent-700">
          Mes progrès
          <IconChevronRight size={15} />
        </Link>
      </div>
      <div className={cn('grid gap-2', grand ? 'grid-cols-4' : 'grid-cols-3')}>
        {tuiles.map((t) => (
          <div key={t.texte} className="flex flex-col gap-0.5 rounded-xl bg-muted px-2.5 py-2">
            <span className={cn('font-display font-semibold leading-none text-ink', grand ? 'text-[24px]' : 'text-[20px]')}>{t.valeur}</span>
            <span className="text-[14px] leading-[18px] text-ink-muted">{t.texte}</span>
          </div>
        ))}
      </div>
      {niveaux.length > 0 && (
        <div className="flex flex-col gap-1">
          <span className="text-[14px] font-semibold text-ink-soft">Tes niveaux aujourd’hui, sur ce que tu as travaillé</span>
          <ul className="flex flex-col">
            {niveaux.map((n) => (
              <li key={n.skillId} className="flex min-h-[32px] items-center gap-3 text-[14px]">
                <span className="min-w-0 flex-1 truncate text-ink">{getSkill(n.skillId)?.label ?? n.skillId}</span>
                <NiveauMaitrise niveau={n.niveau} />
                <span className="w-[56px] shrink-0 whitespace-nowrap text-right text-[14px] text-ink-subtle">{n.niveau} sur 5</span>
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
        <h2 className="text-[16px] font-semibold text-ink">Mes cours</h2>
        <Link to="/cours" className="flex min-h-[44px] items-center gap-0.5 text-[14px] font-semibold text-accent-700">
          Calendrier
          <IconChevronRight size={15} />
        </Link>
      </div>
      {prochain && (
        <div className="flex flex-col gap-1.5">
          <span className="text-[14px] font-semibold text-ink-soft">Réservé</span>
          <Link to="/cours" className="flex flex-col gap-0.5 rounded-xl border border-accent-200 px-3 py-2.5 hover:bg-accent-50">
            <span className="text-[14px] font-semibold text-ink">{quand(prochain.slot.start_at)}</span>
            <span className="text-[14px] text-ink-muted">
              {prochain.slot.domaines.map((d) => getDomain(d)?.name ?? d).join(', ')} avec {prochain.teacher.nom_court},{' '}
              {duree(prochain.slot.duree_min)}
            </span>
          </Link>
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <span className="text-[14px] font-semibold text-ink-soft">Places libres dans tes domaines à travailler</span>
        {places.length === 0 ? (
          <p className="text-[14px] text-ink-subtle">Aucune place libre pour l’instant dans ces domaines.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {places.map((p) => {
              const libres = p.slot.capacite - p.slot.places_prises
              return (
                <li key={p.slot.id}>
                  <Link to="/cours" className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 hover:border-accent-200">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-[14px] font-semibold text-ink">{quand(p.slot.start_at)}</span>
                      <span className="text-[14px] leading-[18px] text-ink-muted">
                        {p.slot.domaines.map((d) => getDomain(d)?.name ?? d).join(', ')}, {p.teacher.nom_court}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full bg-mastered-50 px-2 py-0.5 text-[14px] font-bold text-mastered-700">
                      {libres} place{libres > 1 ? 's' : ''}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <p className="text-[14px] text-ink-subtle">Rien n’est encaissé pendant la bêta.</p>
    </section>
  )
}
