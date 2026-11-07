import { useMemo } from 'react'
import { Link } from 'react-router-dom'

import { domains, getMindmap, getSkill } from '@/content'
import { cn } from '@/lib/cn'
import { COULEURS_DOMAINES } from '@/lib/couleurs'
import { domainProgress, isCleared } from '@/lib/dag'
import { formatHour } from '@/lib/format'
import { seancesCetteSemaine, texteSemaine } from '@/lib/serie'
import { evenementsAVenir, semaineDeTravail, semaineEnCours, type TypeEvenement } from '@/lib/tableauDeBord'
import { Card, CardTitle } from '@/components/ui/Card'
import { Level } from '@/components/ui/Misc'
import { IconChevronRight, IconStreak } from '@/components/ui/icons'
import { useAuthenticatedSession } from '@/state/session'
import { useBookings } from '@/state/useBookings'
import type { SchoolLevel } from '@/types/content'

// Blocs propres aux tableaux de bord « Semaine » et « Progrès » de /travail
// (sprint C9, maquettes validees par Gauthier le 3 novembre 2026). Les autres
// blocs (priorite, revisions, progression, cours) sont ceux de WorkspacePage.

const JOUR_LONG = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric' })

const PASTILLE: Record<TypeEvenement, string> = {
  controle: 'bg-progress',
  devoir: 'bg-accent',
  cours: 'bg-ink-subtle',
}

const NATURE: Record<TypeEvenement, string> = {
  controle: 'Contrôle',
  devoir: 'Devoir',
  cours: 'Cours',
}

/** Semaine en cours et ce qui arrive dans les 7 jours : contrôles, devoirs, cours. */
export function SemaineCard({ className }: { className?: string }) {
  const { session } = useAuthenticatedSession()
  const { upcoming } = useBookings()

  const entree = useMemo(
    () => ({
      maintenant: new Date(),
      joursTravail: session.profile.jours_travail,
      controles: (session.controles ?? []).map((c) => ({
        date_controle: c.date_controle,
        titre: c.chapitres.map((id) => getMindmap(id)?.title ?? id).join(', '),
      })),
      devoirs: (session.devoirs ?? []).map((d) => ({
        echeance: d.echeance,
        titre: getSkill(d.skill_id)?.label ?? d.skill_id,
        skillId: d.skill_id,
        fait: isCleared(session.progress, d.skill_id),
      })),
      cours: upcoming.map((b) => ({
        debut: b.slot.start_at,
        titre: `${b.teacher.nom_court}${b.skill ? ` · ${b.skill.label}` : ''}`,
      })),
    }),
    [session, upcoming],
  )
  const semaine = semaineEnCours(entree)
  const aVenir = evenementsAVenir(entree)

  return (
    <Card className={className}>
      <CardTitle>Ma semaine</CardTitle>
      <ol className="grid grid-cols-7 gap-1.5" aria-label="Jours de la semaine">
        {semaine.map((j) => (
          <li
            key={j.jour.getTime()}
            aria-current={j.aujourdhui ? 'date' : undefined}
            className={cn(
              'flex flex-col items-center gap-1 rounded-xl py-2',
              j.aujourdhui ? 'bg-accent text-on-accent' : 'bg-muted text-ink',
              j.passe && 'opacity-55',
              j.jourDeTravail && !j.aujourdhui && 'ring-1 ring-inset ring-accent-200',
            )}
          >
            <span className="text-[10.5px] font-semibold uppercase">{j.lettre}</span>
            <span className="text-[15px] font-semibold leading-none">{j.numero}</span>
            <span className="flex h-1.5 gap-0.5" aria-hidden>
              {j.evenements.slice(0, 3).map((e, i) => (
                <span key={i} className={cn('h-1.5 w-1.5 rounded-full', j.aujourdhui ? 'bg-on-accent' : PASTILLE[e.type])} />
              ))}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-2.5 text-[11.5px] text-ink-subtle">
        {session.profile.jours_travail.length > 0 ? 'Cadre bleu : tes jours de travail.' : 'Choisis tes jours de travail dans ton profil.'}
      </p>

      <h3 className="mb-2 mt-4 text-[12.5px] font-semibold text-ink-muted">Dans les 7 jours</h3>
      {aVenir.length === 0 ? (
        <p className="rounded-xl border border-divider bg-canvas p-4 text-[13px] leading-relaxed text-ink-subtle">
          Rien de prévu.{' '}
          <Link to="/parcours?onglet=controle" className="font-semibold text-accent hover:text-accent-600">
            Annoncer un contrôle
          </Link>
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {aVenir.map((e, i) => (
            <li key={i}>
              <Link
                to={e.lien}
                className="flex min-h-[52px] items-center gap-3 rounded-xl border border-divider px-3.5 py-2.5 transition hover:border-line hover:bg-canvas"
              >
                <span aria-hidden className={cn('h-2.5 w-2.5 shrink-0 rounded-full', PASTILLE[e.type])} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[11.5px] font-semibold capitalize text-ink-subtle">
                    {JOUR_LONG.format(e.jour)}
                    {e.heure && `, ${formatHour(e.heure.toISOString())}`}
                  </span>
                  <span className="block truncate text-[13.5px] font-semibold text-ink">
                    {NATURE[e.type]} : {e.titre}
                  </span>
                </span>
                <IconChevronRight size={16} className="shrink-0 text-locked-200" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

/**
 * La flamme, comptee a la semaine sur le rythme choisi (audit UX,
 * AUDIT_UX.md §2.8) : une flamme par jour travaille, du lundi au dimanche.
 * Un jour de repos n'eteint rien.
 */
export function SerieCard({ className, compacte = false }: { className?: string; compacte?: boolean }) {
  const { session } = useAuthenticatedSession()
  const dates = useMemo(() => session.attempts.map((a) => a.created_at), [session.attempts])
  const maintenant = new Date()
  const jours = semaineDeTravail(dates, maintenant)
  const faites = seancesCetteSemaine(dates, maintenant)
  const aujourdhui = jours.some((j) => j.aujourdhui && j.travaille)
  const { titre, message } = texteSemaine(faites, session.profile.rythme_jours, aujourdhui)

  return (
    <Card className={cn(compacte ? 'p-4' : undefined, className)}>
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-flamme-50">
          <IconStreak size={20} className={faites > 0 ? 'text-flamme' : 'text-ink-faint'} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold leading-tight text-ink">{titre}</p>
          <p className="mt-0.5 text-[12px] text-ink-subtle">{message}</p>
        </div>
      </div>
      <ol className={cn('grid grid-cols-7 gap-1.5', compacte ? 'mt-3' : 'mt-4')} aria-label="Cette semaine">
        {jours.map((j, i) => (
          <li key={i} className="flex flex-col items-center gap-1">
            <span
              aria-hidden
              className={cn(
                'grid w-full max-w-[32px] place-items-center rounded-lg',
                compacte ? 'h-7' : 'h-8',
                j.travaille ? 'bg-flamme-50' : 'bg-muted',
                j.futur && 'opacity-50',
              )}
            >
              {j.travaille && <IconStreak size={15} className="text-flamme" />}
            </span>
            <span className={cn('text-[11px] font-semibold', j.aujourdhui ? 'text-ink' : 'text-ink-subtle')}>
              {j.lettre}
              <span className="sr-only">{j.travaille ? ', travaillé' : j.futur ? ', à venir' : ', repos'}</span>
            </span>
          </li>
        ))}
      </ol>
    </Card>
  )
}

/** Avancee par domaine sur la classe de l'eleve, une couleur par domaine (celle du graphe). */
export function DomainesCard({ niveau, className }: { niveau: SchoolLevel | null; className?: string }) {
  const { session } = useAuthenticatedSession()
  const lignes = domains
    .map((d) => domainProgress(session.progress, d.id, niveau ?? undefined))
    .filter((d) => d.total > 0)

  return (
    <Card className={className}>
      <CardTitle>{niveau ? <>Mes domaines en <Level value={niveau} /></> : 'Mes domaines'}</CardTitle>
      <ul className="flex flex-col gap-3">
        {lignes.map((d) => (
          <li key={d.id}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-[12.5px]">
              <span className="font-semibold text-ink">{d.name}</span>
              <span className="shrink-0 text-ink-subtle">
                {d.mastered} sur {d.total}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full"
                style={{ width: `${Math.round(d.ratio * 100)}%`, background: COULEURS_DOMAINES[d.id] }}
              />
            </div>
          </li>
        ))}
      </ul>
      <Link
        to="/parcours?onglet=graphe"
        className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-semibold text-accent hover:text-accent-600"
      >
        Voir mon graphe
        <IconChevronRight size={14} />
      </Link>
    </Card>
  )
}
