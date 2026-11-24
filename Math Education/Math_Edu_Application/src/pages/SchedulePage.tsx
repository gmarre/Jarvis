import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { domains, type Domain } from '@/content'
import { repository } from '@/data'
import { FILTRES_PAR_DEFAUT, filtrerCreneaux, profRetenu, profsDeLaBarre, villesDesProfs, type FiltresCours } from '@/lib/filtreCours'

import { cn } from '@/lib/cn'
import { seanceOuverte } from '@/lib/seance'
import {
  addDays,
  classeEnClair,
  formatDateShort,
  formatEuros,
  formatHour,
  formatTimeRange,
  formatWeekday,
  formatWeekdayShort,
  isSameDay,
  startOfWeek,
} from '@/lib/format'
import { dayLabel } from '@/lib/schedule'
import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { ComptesRendusDeMesCours } from '@/components/prof/CompteRendu'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, CardTitle } from '@/components/ui/Card'
import { Checkbox } from '@/components/ui/Field'
import { Avatar, EmptyState, Notice } from '@/components/ui/Misc'
import { IconChevronLeft, IconChevronRight, IconVideo } from '@/components/ui/icons'
import { LienVisio } from '@/components/cours/LienVisio'
import { useAuthenticatedSession } from '@/state/session'
import { useBookings, useSlots, type EnrichedSlot } from '@/state/useBookings'
import type { Teacher } from '@/types/domain'
import { useDailyPlan } from '@/state/usePlan'

// Ecran 7 : calendrier de cours, vue eleve (maquettes 1m desktop, 1n mobile).
//
// Le calendrier n'est pas un annuaire de profs : il est trie par pertinence
// pedagogique. Un creneau qui couvre la lacune racine de l'eleve remonte, et le
// professeur recoit le graphe avant la seance. C'est ce qui justifie la
// commission de la plateforme.

// La semaine entiere, dimanche compris : le professeur peut publier un creneau
// n'importe quel jour, et un jour masque ici rendrait ses creneaux introuvables.
const DAYS_SHOWN = 7

export default function SchedulePage() {
  const { session, catalog, bookSlot, cancelBooking } = useAuthenticatedSession()
  const plan = useDailyPlan()
  const { upcoming } = useBookings()

  const gapDomains = useMemo(
    () => [...new Set(plan.rootGaps.map((skill) => skill.domain))],
    [plan.rootGaps],
  )

  const slots = useSlots(gapDomains)

  const [weekOffset, setWeekOffset] = useState(0)
  // Tous les professeurs par defaut (retours de Gauthier du 9 novembre 2026) :
  // l'eleve ne voyait que ceux qui couvraient ses lacunes.
  const [filtres, setFiltres] = useState<FiltresCours>(FILTRES_PAR_DEFAUT)
  const changer = (suite: Partial<FiltresCours>) => setFiltres((f) => ({ ...f, ...suite }))
  const [tuteurs, setTuteurs] = useState<ReadonlySet<string>>(new Set())
  useEffect(() => {
    let actif = true
    repository
      .getMesSuivis()
      .then((suivis) => actif && setTuteurs(new Set(suivis.filter((s) => s.etat === 'actif').map((s) => s.prof_id))))
      // Sans la liste, le filtre « Mes professeurs » ne s'affiche pas : rien n'est cache a tort.
      .catch(() => undefined)
    return () => {
      actif = false
    }
  }, [])
  const filtresEffectifs = useMemo(
    () => ({ ...filtres, tuteurs, aMesLacunes: gapDomains.length > 0, classe: session.profile.niveau_scolaire }),
    [filtres, tuteurs, gapDomains, session.profile.niveau_scolaire],
  )
  const barre = useMemo(() => profsDeLaBarre(catalog.teachers, tuteurs), [catalog.teachers, tuteurs])
  const domainesEnseignes = useMemo(() => {
    const couverts = new Set(catalog.teachers.flatMap((t) => t.domaines))
    return domains.filter((d) => couverts.has(d.id))
  }, [catalog.teachers])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedDayIndex, setSelectedDayIndex] = useState(() => {
    const today = new Date()
    return Math.min(Math.max((today.getDay() + 6) % 7, 0), DAYS_SHOWN - 1)
  })

  const weekStart = useMemo(
    () => addDays(startOfWeek(new Date()), weekOffset * 7),
    [weekOffset],
  )
  const days = useMemo(
    () => Array.from({ length: DAYS_SHOWN }, (_, index) => addDays(weekStart, index)),
    [weekStart],
  )

  const weekSlots = useMemo(
    () =>
      filtrerCreneaux(
        slots.filter((item) => {
          const start = new Date(item.slot.start_at)
          return start >= weekStart && start < addDays(weekStart, DAYS_SHOWN)
        }),
        filtresEffectifs,
      ),
    [slots, weekStart, filtresEffectifs],
  )

  const hours = useMemo(() => {
    const set = new Set(weekSlots.map((item) => new Date(item.slot.start_at).getHours()))
    if (set.size === 0) return [14, 15, 16, 17, 18]
    return [...set].sort((a, b) => a - b)
  }, [weekSlots])

  // Le detail suit le jour choisi dans le bandeau du telephone (audit UX,
  // 01 n° 24) : samedi choisi, il montrait jeudi ou lundi.
  const jourChoisi = days[selectedDayIndex] ?? days[0]
  const duJour = weekSlots.filter((item) => isSameDay(new Date(item.slot.start_at), jourChoisi))
  const selected =
    weekSlots.find((item) => item.slot.id === selectedId) ??
    duJour.find((item) => item.isBooked) ??
    duJour[0] ??
    weekSlots.find((item) => item.isBooked) ??
    weekSlots[0] ??
    null

  const bookingForSelected = selected
    ? session.bookings.find((b) => b.slot_id === selected.slot.id)
    : undefined

  const recommendedTeachers = useMemo(() => {
    const counts = new Map<string, { teacher: EnrichedSlot['teacher']; free: number }>()
    for (const item of weekSlots) {
      if (item.isFull || item.isBooked || !item.matchesGaps) continue
      const entry = counts.get(item.teacher.id)
      if (entry) entry.free += 1
      else counts.set(item.teacher.id, { teacher: item.teacher, free: 1 })
    }
    return [...counts.values()].sort((a, b) => b.free - a.free).slice(0, 3)
  }, [weekSlots])

  const daySlots = duJour

  return (
    <AppShell>
      <PageBody>
        <PageHeader
          title="Calendrier des cours"
          subtitle="Jusqu'à 3 élèves par cours. Le professeur reçoit ton graphe et prépare la séance sur ce que tu dois débloquer."
          actions={
            <div className="flex flex-wrap items-center gap-2">
            {/* Les suivis et leurs messages (sprint 5). */}
            <ButtonLink to="/mes-profs" variant="secondary" size="sm">
              Mes professeurs
            </ButtonLink>
            <div className="flex items-center overflow-hidden rounded-[10px] border border-line bg-surface">
              <button
                type="button"
                aria-label="Semaine précédente"
                onClick={() => setWeekOffset((current) => current - 1)}
                className="grid h-10 w-10 place-items-center text-ink-muted hover:bg-muted"
              >
                <IconChevronLeft size={16} />
              </button>
              <span className="border-x border-line px-4 text-[14px] font-semibold text-ink">
                {formatDateShort(weekStart.toISOString())} –{' '}
                {formatDateShort(addDays(weekStart, DAYS_SHOWN - 1).toISOString())}
              </span>
              <button
                type="button"
                aria-label="Semaine suivante"
                onClick={() => setWeekOffset((current) => current + 1)}
                className="grid h-10 w-10 place-items-center text-ink-muted hover:bg-muted"
              >
                <IconChevronRight size={16} />
              </button>
            </div>
            </div>
          }
        />

        <FiltresDesProfs
          filtres={filtres}
          changer={changer}
          barre={barre}
          tuteurs={tuteurs}
          domainesEnseignes={domainesEnseignes}
          aDesLacunes={gapDomains.length > 0}
          lacunes={plan.rootGaps}
          classe={session.profile.niveau_scolaire}
        />

        {/* Un professeur choisi sans creneau cette semaine : on le dit, et sa page reste a un clic. */}
        {[...filtres.profs]
          .map((id) => barre.find((t) => t.id === id))
          // Sur toute la semaine, sans les autres filtres : sinon le message accuserait le professeur d'un filtre.
          .filter(
            (t): t is Teacher =>
              Boolean(t) &&
              !slots.some((c) => {
                const debut = new Date(c.slot.start_at)
                return c.teacher.id === t?.id && debut >= weekStart && debut < addDays(weekStart, DAYS_SHOWN)
              }),
          )
          .map((t) => (
            <Notice key={t.id} className="mb-3">
              {t.nom_court} n’a pas de créneau cette semaine.{' '}
              <Link to={`/profs/${t.id}`} className="font-semibold underline">
                Voir son profil
              </Link>
            </Notice>
          ))}

        {upcoming.length > 0 && (
          <Notice className="mb-5">
            Prochain cours : {upcoming[0].teacher.nom_court}, {formatWeekday(upcoming[0].slot.start_at)}{' '}
            {formatTimeRange(upcoming[0].slot.start_at, upcoming[0].slot.duree_min)}
            {upcoming[0].skill && <> · séance préparée sur « {upcoming[0].skill.label} »</>}.
          </Notice>
        )}

        {/* Le calendrier reste affiche, meme vide (retours du 9 novembre 2026). */}
        {weekSlots.length === 0 && (
          <Notice className="mb-4">
            Aucun créneau cette semaine avec ces filtres.{' '}
            <button type="button" onClick={() => setFiltres(FILTRES_PAR_DEFAUT)} className="font-semibold underline">
              Tout montrer
            </button>{' '}
            ou{' '}
            <button type="button" onClick={() => setWeekOffset((c) => c + 1)} className="font-semibold underline">
              semaine suivante
            </button>
            .
          </Notice>
        )}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
            {/* Grille hebdomadaire, desktop */}
            <div className="hidden overflow-hidden rounded-panel border border-line bg-surface md:block">
              <div
                className="grid border-b border-divider bg-canvas"
                style={{ gridTemplateColumns: `64px repeat(${DAYS_SHOWN}, 1fr)` }}
              >
                <div />
                {days.map((day) => {
                  const ofDay = weekSlots.filter((item) =>
                    isSameDay(new Date(item.slot.start_at), day),
                  )
                  const hasBooking = ofDay.some((item) => item.isBooked)
                  return (
                    <div
                      key={day.toISOString()}
                      className={cn(
                        'border-l border-divider px-2 py-3 text-center',
                        hasBooking && 'bg-accent-50',
                      )}
                    >
                      <p
                        className={cn(
                          'text-[14px] font-semibold capitalize',
                          hasBooking ? 'text-accent-700' : 'text-ink',
                        )}
                      >
                        {formatWeekdayShort(day.toISOString())} {day.getDate()}
                      </p>
                      <p
                        className={cn(
                          'text-[14px] leading-relaxed',
                          hasBooking ? 'text-accent' : 'text-ink-faint',
                        )}
                      >
                        {hasBooking ? 'ton cours' : dayLabel(ofDay)}
                      </p>
                    </div>
                  )
                })}
              </div>

              <div
                className="grid"
                style={{
                  gridTemplateColumns: `64px repeat(${DAYS_SHOWN}, 1fr)`,
                  // Une ligne grandit quand plusieurs creneaux tombent dans la meme heure.
                  gridTemplateRows: `repeat(${hours.length}, minmax(92px, auto))`,
                }}
              >
                {hours.map((hour, rowIndex) => (
                  <div
                    key={`h-${hour}`}
                    className="px-2 py-2.5 text-right text-[14px] font-medium text-ink-faint"
                    style={{ gridColumn: 1, gridRow: rowIndex + 1 }}
                  >
                    {hour}h
                  </div>
                ))}

                {hours.map((hour, rowIndex) =>
                  days.map((day, columnIndex) => {
                    // Tous les creneaux qui commencent dans cette heure, pas le
                    // premier : avec des debuts au quart d'heure, deux profs a 9h
                    // et 9h30 se masquaient l'un l'autre.
                    const items = weekSlots
                      .filter((candidate) => {
                        const start = new Date(candidate.slot.start_at)
                        return isSameDay(start, day) && start.getHours() === hour
                      })
                      .sort((a, b) => a.slot.start_at.localeCompare(b.slot.start_at))

                    return (
                      <div
                        key={`${hour}-${day.toISOString()}`}
                        className={cn(
                          'flex flex-col gap-1.5 border-l border-divider p-1.5',
                          rowIndex < hours.length - 1 && 'border-b border-divider/60',
                        )}
                        style={{ gridColumn: columnIndex + 2, gridRow: rowIndex + 1 }}
                      >
                        {items.map((item) => (
                          <SlotCell
                            key={item.slot.id}
                            item={item}
                            selected={selected?.slot.id === item.slot.id}
                            onSelect={() => setSelectedId(item.slot.id)}
                          />
                        ))}
                      </div>
                    )
                  }),
                )}
              </div>
            </div>

            {/* Bandeau de jours + liste, mobile */}
            <div className="md:hidden">
              {/* Sept colonnes egales : a 360 px, samedi etait coupe et dimanche hors ecran. */}
              <div className="mb-4 grid grid-cols-7 gap-1">
                {days.map((day, index) => {
                  const isSelected = index === selectedDayIndex
                  const count = weekSlots.filter(
                    (item) => isSameDay(new Date(item.slot.start_at), day) && !item.isFull,
                  ).length
                  return (
                    <button
                      key={day.toISOString()}
                      type="button"
                      onClick={() => {
                        setSelectedDayIndex(index)
                        setSelectedId(null)
                      }}
                      className={cn(
                        'min-h-[52px] min-w-0 rounded-xl border py-2.5 text-center transition',
                        isSelected
                          ? 'border-transparent bg-accent text-on-accent'
                          : count === 0
                            ? 'border-transparent bg-muted text-ink-faint opacity-70'
                            : 'border-line bg-surface',
                      )}
                    >
                      <span
                        className={cn(
                          'block text-[14px] capitalize',
                          isSelected ? 'text-on-accent/80' : 'text-ink-faint',
                        )}
                      >
                        {formatWeekdayShort(day.toISOString())}
                      </span>
                      <span
                        className={cn(
                          'block text-[15px] font-semibold',
                          isSelected ? 'text-on-accent' : 'text-ink',
                        )}
                      >
                        {day.getDate()}
                      </span>
                    </button>
                  )
                })}
              </div>

              {daySlots.length === 0 ? (
                <Card tone="dashed" className="py-8">
                  <EmptyState
                    title="Rien ce jour-là"
                    description="Choisis un autre jour dans le bandeau, ou change de semaine."
                  />
                </Card>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {daySlots.map((item) => (
                    <li key={item.slot.id}>
                      <SlotRow
                        item={item}
                        onBook={() => bookSlot(item.slot.id, plan.priority?.id ?? null)}
                        onCancel={() => {
                          const booking = session.bookings.find(
                            (b) => b.slot_id === item.slot.id,
                          )
                          if (booking) cancelBooking(booking.id)
                        }}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Panneau lateral */}
            <div className="flex flex-col gap-4">
              {selected && (
                <Card>
                  <CardTitle>Créneau sélectionné</CardTitle>
                  <div className="mb-4 flex items-center gap-3">
                    <Avatar
                      initials={selected.teacher.nom_court.replace(/[^A-ZÀ-Ý]/g, '').slice(0, 2)}
                      photo={selected.teacher.photo_url}
                      tone="neutral"
                      size="lg"
                    />
                    <div className="min-w-0">
                      {/* Le profil public (sprint 3) : experience, methode, offres. */}
                      <Link
                        to={`/profs/${selected.teacher.id}`}
                        className="block truncate text-[14px] font-semibold text-accent hover:text-accent-600"
                      >
                        {selected.teacher.nom_court}
                      </Link>
                      <p className="text-[14px] leading-[18px] text-ink-faint">
                        {selected.teacher.titre} · {selected.teacher.note} ★ ·{' '}
                        {selected.teacher.nb_cours} cours
                      </p>
                    </div>
                  </div>

                  <dl className="flex flex-col gap-2.5 border-y border-divider py-3.5 text-[14px] font-medium text-ink-muted">
                    <DetailLine
                      label={`${formatWeekday(selected.slot.start_at)} ${formatDateShort(selected.slot.start_at)}`}
                      value={formatTimeRange(selected.slot.start_at, selected.slot.duree_min)}
                    />
                    {(() => {
                      const offre = catalog.offers.find((o) => o.id === selected.slot.offer_id)
                      return offre ? <DetailLine label="Cours" value={offre.titre} /> : null
                    })()}
                    <DetailLine label="Format" value="Visio" />
                    <DetailLine
                      label="Places"
                      value={`${selected.slot.capacite - selected.slot.places_prises} sur ${selected.slot.capacite}`}
                    />
                    <DetailLine label="Tarif" value={formatEuros(selected.slot.prix_eur)} />
                  </dl>

                  {plan.priority && (
                    <p className="my-3.5 rounded-[11px] bg-accent-50 p-3 text-[14px] leading-relaxed text-accent-700">
                      Séance préparée sur <b>{plan.priority.label}</b>, ce que tu as à débloquer en ce moment.
                    </p>
                  )}

                  {selected.isBooked ? (
                    <>
                      <LienVisio slotId={selected.slot.id} />
                      {seanceOuverte(selected.slot.start_at, selected.slot.duree_min) && (
                        <ButtonLink to={`/seance/${selected.slot.id}`} variant="secondary" fullWidth className="mb-2">
                          Séance en direct
                        </ButtonLink>
                      )}
                      <div className="mb-2 flex items-center justify-center gap-2 rounded-xl bg-muted py-3.5 text-[14px] font-semibold text-ink-faint">
                        <IconVideo size={16} />
                        Déjà réservé
                      </div>
                      <button
                        type="button"
                        onClick={() => bookingForSelected && cancelBooking(bookingForSelected.id)}
                        className="w-full text-center text-[14px] font-semibold text-wrong-600 hover:underline"
                      >
                        Annuler (gratuit jusqu'à 24h avant)
                      </button>
                    </>
                  ) : selected.isStarted ? (
                    <Button variant="disabled" fullWidth disabled>
                      Cours commencé : inscription fermée
                    </Button>
                  ) : selected.isFull ? (
                    <Button variant="disabled" fullWidth disabled>
                      Complet
                    </Button>
                  ) : (
                    <Button
                      fullWidth
                      onClick={() => bookSlot(selected.slot.id, plan.priority?.id ?? null)}
                    >
                      Réserver ce créneau
                    </Button>
                  )}
                </Card>
              )}

              <Card>
                <CardTitle>Profs conseillés</CardTitle>
                <p className="mb-3.5 text-[14px] leading-relaxed text-ink-subtle">
                  Ceux qui couvrent ce que tu dois débloquer.
                </p>
                {recommendedTeachers.length === 0 ? (
                  <p className="text-[14px] text-ink-faint">
                    Plus de disponibilité cette semaine.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2.5">
                    {recommendedTeachers.map(({ teacher, free }) => (
                      <li
                        key={teacher.id}
                        className="flex items-center gap-3 rounded-xl border border-divider p-2.5"
                      >
                        <Avatar
                          initials={teacher.nom_court.replace(/[^A-ZÀ-Ý]/g, '').slice(0, 2)}
                          photo={teacher.photo_url}
                          tone="neutral"
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/profs/${teacher.id}`}
                            className="block truncate text-[14px] font-semibold text-accent hover:text-accent-600"
                          >
                            {teacher.nom_court}
                          </Link>
                          <p className="text-[14px] leading-[18px] text-ink-faint">
                            {free} créneau{free > 1 ? 'x' : ''} libre{free > 1 ? 's' : ''}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          </div>
        {/* R9, P3 : les comptes rendus des cours passes (0049) ; rien s'il n'y en a pas. */}
        <ComptesRendusDeMesCours className="mt-6" />
      </PageBody>
    </AppShell>
  )
}

function DetailLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="capitalize">{label}</dt>
      <dd className="font-semibold text-ink">{value}</dd>
    </div>
  )
}

/** Case de la grille hebdomadaire. */
function SlotCell({
  item,
  selected,
  onSelect,
}: {
  item: EnrichedSlot
  selected: boolean
  onSelect: () => void
}) {
  if (item.isFull && !item.isBooked) {
    return (
      <div className="flex min-h-[44px] flex-1 flex-col justify-center rounded-[10px] border border-dashed border-line bg-muted px-2.5 py-2">
        <p className="text-[14px] font-semibold leading-tight text-ink-faint">Complet</p>
        <p className="truncate text-[14px] text-ink-faint">{item.teacher.nom_court}</p>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'flex min-h-[44px] w-full flex-1 flex-col justify-center rounded-[10px] border px-2.5 py-2 text-left transition',
        item.isBooked
          ? 'border-transparent bg-accent'
          : selected
            ? 'border-[1.5px] border-accent bg-surface shadow-focus'
            : 'border-line bg-canvas hover:bg-surface',
      )}
    >
      <p
        className={cn(
          'truncate text-[14px] font-semibold leading-tight',
          item.isBooked ? 'text-on-accent' : 'text-ink',
        )}
      >
        {item.teacher.nom_court}
        {item.isBooked && ' · réservé'}
      </p>
      <p
        className={cn(
          'truncate text-[14px] leading-relaxed',
          item.isBooked ? 'text-on-accent/80' : 'text-ink-subtle',
        )}
      >
        {item.isBooked
          ? 'Séance préparée'
          : `${formatHour(item.slot.start_at)} · ${formatEuros(item.slot.prix_eur)}`}
      </p>
    </button>
  )
}

/** Ligne de creneau, vue mobile. */
function SlotRow({
  item,
  onBook,
  onCancel,
}: {
  item: EnrichedSlot
  onBook: () => void
  onCancel: () => void
}) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-card border p-3.5',
        item.isBooked
          ? 'border-accent-100 bg-accent-50'
          : item.isFull
            ? 'border-dashed border-line bg-canvas opacity-75'
            : 'border-line bg-surface',
      )}
    >
      <Avatar
        initials={item.teacher.nom_court.replace(/[^A-ZÀ-Ý]/g, '').slice(0, 2)}
        photo={item.teacher.photo_url}
        tone={item.isBooked ? 'accent' : 'neutral'}
        size="md"
      />
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'truncate text-[14px] font-semibold leading-snug',
            item.isFull && !item.isBooked ? 'text-ink-faint' : 'text-ink',
          )}
        >
          {/* Sur telephone, c'est le seul endroit ou l'eleve voit le professeur. */}
          <Link to={`/profs/${item.teacher.id}`} className="text-accent underline-offset-2 hover:underline">
            {item.teacher.nom_court}
          </Link>{' '}
          · {formatHour(item.slot.start_at)}
        </p>
        <p className="truncate text-[14px] leading-relaxed text-ink-faint">
          {item.isFull && !item.isBooked
            ? 'Complet'
            : `${item.slot.duree_min} min · ${formatEuros(item.slot.prix_eur)}`}
        </p>
      </div>

      {item.isBooked ? (
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Badge tone="accent">Réservé</Badge>
          <button
            type="button"
            onClick={onCancel}
            className="text-[14px] font-semibold text-wrong-600"
          >
            Annuler
          </button>
        </div>
      ) : (
        !item.isFull &&
        !item.isStarted && (
          <Button variant="dark" size="sm" onClick={onBook} className="shrink-0">
            Réserver
          </Button>
        )
      )}
    </div>
  )
}

const initiales = (nom: string) => nom.replace(/[^A-ZÀ-Ý]/g, '').slice(0, 2)

/** Une puce de la barre des professeurs : 44 px de haut, cochee ou non. */
function Puce({ actif, onClick, children }: { actif: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={actif}
      onClick={onClick}
      className={cn(
        'flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-[14px] font-semibold transition',
        actif ? 'border-accent bg-accent-50 text-accent-700' : 'border-line bg-surface text-ink-muted hover:bg-muted',
      )}
    >
      {children}
    </button>
  )
}

/**
 * Choisir ses professeurs (retours de Gauthier du 9 novembre 2026) : par nom,
 * dans une barre qui defile (tuteurs en tete), ses seuls tuteurs, ou par
 * domaine. La ville viendra avec une colonne en base.
 */
function FiltresDesProfs({
  filtres,
  changer,
  barre,
  tuteurs,
  domainesEnseignes,
  aDesLacunes,
  lacunes,
  classe,
}: {
  filtres: FiltresCours
  changer: (suite: Partial<FiltresCours>) => void
  barre: Teacher[]
  tuteurs: ReadonlySet<string>
  domainesEnseignes: Domain[]
  aDesLacunes: boolean
  /** Les notions a debloquer : la plus fine des recherches que les donnees permettent. */
  lacunes: { id: string; label: string; domain: string }[]
  classe: string | null
}) {
  const villes = villesDesProfs(barre)
  // La case n'apparait que si des professeurs ont dit leurs classes : sinon elle viderait tout.
  const classesDites = barre.some((t) => t.niveaux.length > 0)
  const notions = lacunes.filter((k) => domainesEnseignes.some((d) => d.id === k.domain))
  const valeurDuChoix = filtres.notion ? `s:${filtres.notion}` : filtres.domaine ? `d:${filtres.domaine}` : ''
  const choisir = (v: string) => {
    if (v.startsWith('s:')) {
      const k = lacunes.find((x) => x.id === v.slice(2))
      changer({ notion: k?.id ?? null, domaine: k?.domain ?? null })
    } else changer({ notion: null, domaine: v.startsWith('d:') ? v.slice(2) : null })
  }
  const basculer = (id: string) => {
    const choisis = new Set(filtres.profs)
    if (choisis.has(id)) choisis.delete(id)
    else choisis.add(id)
    changer({ profs: choisis })
  }
  // La barre suit la recherche par nom : avec des centaines de professeurs, on s'y retrouve.
  const visibles = barre.filter((t) =>
    profRetenu(t, { nom: filtres.nom, profs: new Set(), mesProfs: false, tuteurs, ville: filtres.ville, maClasse: filtres.maClasse, classe }),
  )
  return (
    <section aria-label="Choisir les professeurs" className="mb-5 flex min-w-0 flex-col gap-3 rounded-card border border-line bg-surface p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={filtres.nom}
          onChange={(e) => changer({ nom: e.target.value })}
          placeholder="Chercher un professeur par son nom"
          aria-label="Chercher un professeur par son nom"
          className="min-h-[44px] min-w-0 flex-1 basis-[220px] rounded-[10px] border border-line bg-surface px-3 text-[14px] text-ink placeholder:text-ink-faint"
        />
        {(domainesEnseignes.length > 1 || notions.length > 0) && (
          <select
            value={valeurDuChoix}
            onChange={(e) => choisir(e.target.value)}
            aria-label="Domaine ou notion"
            className="min-h-[44px] min-w-0 flex-1 basis-[180px] rounded-[10px] border border-line bg-surface px-3 text-[14px] text-ink sm:flex-none"
          >
            <option value="">Tous les domaines</option>
            {notions.length > 0 && (
              <optgroup label="Ce que je dois débloquer">
                {notions.map((k) => (
                  <option key={k.id} value={`s:${k.id}`}>
                    {k.label}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label="Domaines">
              {domainesEnseignes.map((d) => (
                <option key={d.id} value={`d:${d.id}`}>
                  {d.name}
                </option>
              ))}
            </optgroup>
          </select>
        )}
        {villes.length > 1 && (
          <select
            value={filtres.ville ?? ''}
            onChange={(e) => changer({ ville: e.target.value || null })}
            aria-label="Ville du professeur"
            className="min-h-[44px] min-w-0 flex-1 basis-[150px] rounded-[10px] border border-line bg-surface px-3 text-[14px] text-ink sm:flex-none"
          >
            <option value="">Toutes les villes</option>
            {villes.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        )}
      </div>
      <div role="group" aria-label="Professeurs" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <Puce actif={filtres.profs.size === 0 && !filtres.mesProfs} onClick={() => changer({ profs: new Set(), mesProfs: false })}>
          Tous ({barre.length})
        </Puce>
        {tuteurs.size > 0 && (
          <Puce actif={filtres.mesProfs} onClick={() => changer({ mesProfs: !filtres.mesProfs })}>
            Mes professeurs
          </Puce>
        )}
        {visibles.map((t) => (
          <Puce key={t.id} actif={filtres.profs.has(t.id)} onClick={() => basculer(t.id)}>
            <Avatar initials={initiales(t.nom_court)} photo={t.photo_url} tone="neutral" size="sm" />
            {t.nom_court}
            {tuteurs.has(t.id) && <span className="text-[14px] font-medium text-ink-faint">tuteur</span>}
          </Puce>
        ))}
      </div>
      <div className="flex flex-wrap gap-4">
        {aDesLacunes && (
          <Checkbox checked={filtres.surMesLacunes} onChange={(v) => changer({ surMesLacunes: v })}>
            Sur ce que je dois débloquer
          </Checkbox>
        )}
        {classe && classesDites && (
          <Checkbox checked={filtres.maClasse} onChange={(v) => changer({ maClasse: v })}>
            Qui enseigne en {classeEnClair(classe)}
          </Checkbox>
        )}
        <Checkbox checked={filtres.apres17h} onChange={(v) => changer({ apres17h: v })}>
          Après 17h
        </Checkbox>
      </div>
    </section>
  )
}
