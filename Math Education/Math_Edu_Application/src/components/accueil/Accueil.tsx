import { useState } from 'react'
import { Link } from 'react-router-dom'

import { IconCalendar, IconChevronRight, IconStreak } from '@/components/ui/icons'
import { NiveauEnClair } from '@/components/ui/NiveauEnClair'
import { cn } from '@/lib/cn'
import { formatHour } from '@/lib/format'
import { texteSemainePlanning, type JourDeSemaine, type Planning, type SeancePlanning, type TypeJour } from '@/lib/planning'
import type { Bandeau, EtatEtape } from '@/lib/revision'
import { seanceOuverte } from '@/lib/seance'
import type { useBookings } from '@/state/useBookings'
import type { SkillProgress } from '@/types/domain'

// Les bandeaux de l'accueil (refonte du 8 novembre 2026, maquettes
// Main.dc.html et Ordinateur.dc.html, validees par Gauthier) : le planning,
// le bandeau revision qui bascule entre le controle et la competence a
// debloquer, et la reservation de cours au college.

const CARTE = 'rounded-panel border border-line bg-surface'

// --- Planning ---------------------------------------------------------------------------

const STYLE_JOUR: Record<TypeJour, string> = {
  faite: 'border-flamme-50 bg-flamme-50 text-ink',
  aujourdhui_faite: 'border-flamme-50 bg-flamme-50 text-ink',
  manquee: 'border-muted bg-muted text-ink-muted',
  avenir: 'border-line bg-surface text-ink',
  aujourdhui: 'border-accent-200 bg-accent-50 text-accent-700',
  controle: 'border-hero bg-hero text-on-hero',
  repos: 'border-dashed border-line bg-surface text-ink-subtle',
}

function ContenuJour({ s, grand }: { s: SeancePlanning | JourDeSemaine; grand?: boolean }) {
  const faite = s.type === 'faite' || s.type === 'aujourdhui_faite'
  return (
    <>
      <span className={cn('font-medium leading-none', grand ? 'text-[14px]' : 'text-[14px]')}>{s.jourCourt}</span>
      <span className={cn('font-bold leading-tight', grand ? 'text-[16px]' : 'text-[15px]')}>{s.numero}</span>
      {faite && <IconStreak size={grand ? 15 : 14} className="text-flamme" />}
      {s.type === 'manquee' && <span className="text-[14px] leading-none">raté</span>}
      {(s.type === 'avenir' || s.type === 'aujourdhui') && s.minutes && (
        <span className="text-[14px] font-semibold leading-none">{s.minutes} min</span>
      )}
      {s.type === 'controle' && <span className="text-[14px] font-semibold leading-none">{grand ? 'Contrôle' : '◎'}</span>}
      {s.type === 'repos' && <span className="text-[14px] leading-none">repos</span>}
    </>
  )
}

function choixParDefaut<T extends { type: TypeJour }>(liste: T[]): number {
  const i = liste.findIndex((s) => s.type === 'aujourdhui' || s.type === 'aujourdhui_faite')
  if (i >= 0) return i
  const j = liste.findIndex((s) => s.type === 'avenir')
  return j >= 0 ? j : Math.max(0, liste.length - 1)
}

function PastilleSemaine({ planning, aDejaTravaille }: { planning: Planning; aDejaTravaille: boolean }) {
  return (
    <span className="flex shrink-0 items-center gap-1 rounded-full bg-flamme-50 px-2 py-0.5 text-[14px] font-semibold text-ink">
      <IconStreak size={13} className="text-flamme" />
      {texteSemainePlanning(planning, aDejaTravaille)}
    </span>
  )
}

/** Telephone : les seances passees et a venir ; toucher un jour en donne le detail. */
export function BarrePlanning({ planning, aDejaTravaille }: { planning: Planning; aDejaTravaille: boolean }) {
  const [choisi, setChoisi] = useState(() => choixParDefaut(planning.seances))
  const seances = planning.seances
  const detail = seances[Math.min(choisi, seances.length - 1)]?.detail ?? ''

  return (
    <section aria-label="Mon planning" className={cn(CARTE, 'flex flex-col gap-2 px-3 py-2.5')}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[14px] font-semibold text-ink">Mon planning</h2>
        <PastilleSemaine planning={planning} aDejaTravaille={aDejaTravaille} />
      </div>
      {seances.length > 0 && (
        <div className="flex gap-1.5">
          {seances.map((s, i) => (
            <button
              key={s.cle}
              type="button"
              onClick={() => setChoisi(i)}
              aria-label={s.detail}
              aria-pressed={i === choisi}
              className={cn(
                'flex h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl border',
                STYLE_JOUR[s.type],
                i === choisi && 'ring-2 ring-accent ring-offset-0',
              )}
            >
              <ContenuJour s={s} />
            </button>
          ))}
        </div>
      )}
      <p className="min-h-[18px] text-[14px] leading-[18px] text-ink-muted" aria-live="polite">
        {detail}
        {planning.joursSupposes && (
          <>
            {' '}
            <Link to="/rythme?retour=/travail" className="font-semibold text-accent-700 underline-offset-2 hover:underline">
              Choisis tes jours
            </Link>
          </>
        )}
      </p>
    </section>
  )
}

/** Ordinateur : deux semaines entieres, jours de repos compris. */
export function PlanningSemaines({
  semaines,
  planning,
  aDejaTravaille,
}: {
  semaines: { titre: string; jours: JourDeSemaine[] }[]
  planning: Planning
  aDejaTravaille: boolean
}) {
  const tous = semaines.flatMap((s) => s.jours)
  const [choisi, setChoisi] = useState(() => tous[choixParDefaut(tous)]?.cle ?? '')
  const detail = tous.find((j) => j.cle === choisi)?.detail ?? ''

  return (
    <section aria-label="Mon planning" className={cn(CARTE, 'flex flex-col gap-3 px-5 py-4')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[16px] font-semibold text-ink">Mon planning</h2>
        <PastilleSemaine planning={planning} aDejaTravaille={aDejaTravaille} />
      </div>
      {semaines.map((s) => (
        <div key={s.titre} className="flex flex-col gap-1.5">
          <span className="text-[14px] font-semibold text-ink-muted">{s.titre}</span>
          <div className="grid grid-cols-7 gap-1.5">
            {s.jours.map((j) => (
              <button
                key={j.cle}
                type="button"
                onClick={() => setChoisi(j.cle)}
                aria-label={j.detail}
                aria-pressed={j.cle === choisi}
                className={cn(
                  'flex h-[72px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border',
                  STYLE_JOUR[j.type],
                  j.cle === choisi && 'ring-2 ring-accent',
                )}
              >
                <ContenuJour s={j} grand />
              </button>
            ))}
          </div>
        </div>
      ))}
      <p className="text-[14px] leading-[18px] text-ink-muted" aria-live="polite">
        {detail}
      </p>
    </section>
  )
}

// --- Bandeau revision ---------------------------------------------------------------------

const COULEUR_ETAPE: Record<EtatEtape, string> = { pret: 'bg-mastered', cours: 'bg-progress', faire: 'bg-line' }

export function BandeauRevision({
  bandeau,
  go,
  className,
  grand,
  competence,
  ligne,
}: {
  bandeau: Bandeau
  go: string
  className?: string
  grand?: boolean
  /** La competence a debloquer, pour les parcours e2e (data-competence). */
  competence?: string
  /** Progres de la competence a debloquer : son niveau s'affiche a cote de l'etiquette (P6). */
  ligne?: SkillProgress
}) {
  const b = bandeau
  return (
    <section
      aria-label="Ma révision"
      data-competence={bandeau.mode === 'debloquer' ? competence : undefined}
      className={cn(
        'flex flex-col rounded-panel bg-surface',
        grand ? 'gap-2 px-5 py-4' : 'gap-1.5 p-3',
        b.mode === 'controle' ? 'border-2 border-accent' : b.mode === 'fait' ? 'border border-mastered-200' : 'border border-line',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        {/* Etiquette et niveau sur une ligne a 360 px : a 14 px (decision 22), il manquait
            2 px, et la ligne de plus poussait la revision sous la barre d'onglets a 640 px de haut. */}
        <span className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-[14px] font-semibold',
              b.mode === 'controle'
                ? 'bg-accent text-on-accent'
                : b.mode === 'fait'
                  ? 'bg-mastered-50 text-mastered-700'
                  : 'bg-progress-50 text-progress-700',
            )}
          >
            {b.etiquette}
          </span>
          {b.mode === 'debloquer' && <NiveauEnClair ligne={ligne} court />}
        </span>
        {b.autre && <span className="text-[14px] font-medium text-ink-muted">{b.autre}</span>}
      </div>
      <h2 className={cn('font-display font-semibold text-ink', grand ? 'text-[26px] leading-8' : 'text-[21px] leading-[26px]')}>
        {b.titre}
      </h2>
      <p className={cn('text-ink-muted', grand ? 'text-[14px] leading-5' : 'text-[14px] leading-[18px]')}>{b.sous}</p>
      {b.etapesTexte && (
        <div className={cn('flex flex-col gap-1.5', grand && 'max-w-[420px]')}>
          <span className="text-[14px] font-medium text-ink-soft">{b.etapesTexte}</span>
          {b.etapes && (
            <div className="flex gap-1" aria-hidden>
              {b.etapes.map((e, i) => (
                <span key={i} className={cn('h-1.5 flex-1 rounded-full', COULEUR_ETAPE[e])} />
              ))}
            </div>
          )}
        </div>
      )}
      {b.note && <p className="rounded-[10px] bg-muted px-2.5 py-1.5 text-[14px] leading-[18px] text-ink">{b.note}</p>}
      <div className="mt-0.5 flex gap-2">
        <Link
          to="/comprendre"
          className={cn(
            'flex min-w-0 flex-1 items-center justify-center rounded-btn bg-accent-50 px-2 text-center text-[14px] font-semibold text-accent-700',
            grand ? 'h-[50px]' : 'h-12',
          )}
        >
          Comprendre ma révision
        </Link>
        <Link
          to={go}
          className={cn(
            'flex min-w-0 flex-1 items-center justify-center rounded-btn px-2 text-center font-bold',
            grand ? 'h-[50px]' : 'h-12',
            b.go.length > 4 ? 'text-[14px]' : 'text-[18px]',
            b.goPlein ? 'bg-accent text-on-accent' : 'border-2 border-accent bg-surface text-accent',
          )}
        >
          {b.go}
        </Link>
      </div>
      {b.ajoutControle && (
        <Link
          to="/parcours?onglet=controle&nouveau=1"
          className="flex h-11 items-center justify-between border-t border-divider pt-1 text-[14px] font-medium text-accent-700"
        >
          Un contrôle bientôt ? Ajoute-le
          <IconChevronRight size={16} />
        </Link>
      )}
    </section>
  )
}

/** Avant le test de depart : une seule carte. */
export function CarteTestDepart({ adresse, libelle }: { adresse: string; libelle: string }) {
  return (
    <section aria-label="Test de départ" className="flex flex-col gap-2.5 rounded-panel border-2 border-accent bg-surface p-4">
      <span className="self-start rounded-full bg-accent px-2.5 py-0.5 text-[14px] font-semibold text-on-accent">
        Pour commencer
      </span>
      <h2 className="font-display text-[22px] font-semibold leading-[26px] text-ink">On fait le point ?</h2>
      <p className="text-[14px] leading-5 text-ink-muted">
        Un test de départ, 15 minutes environ. Rien n’est noté : il sert à ne te faire travailler que ce qui te manque.
      </p>
      <Link to={adresse} className="flex h-12 items-center justify-center rounded-btn bg-accent text-[16px] font-bold text-on-accent">
        {libelle}
      </Link>
    </section>
  )
}

// --- Cours ---------------------------------------------------------------------------------

type ProchainCours = ReturnType<typeof useBookings>['next']

/** College seulement : reserver un cours, ou rejoindre celui qui commence. */
export function BandeauCours({ prochainCours }: { prochainCours: ProchainCours }) {
  if (prochainCours && seanceOuverte(prochainCours.slot.start_at, prochainCours.slot.duree_min)) {
    const commence = new Date(prochainCours.slot.start_at).getTime() <= Date.now()
    return (
      <div className="flex items-center gap-2.5 rounded-panel bg-hero px-3 py-2.5 text-on-hero">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-[14px] font-semibold">
            {commence ? 'Ton cours a commencé' : `Ton cours commence à ${formatHour(prochainCours.slot.start_at)}`}
          </span>
          <span className="truncate text-[14px] text-on-hero-soft">Avec {prochainCours.teacher.nom_court}</span>
        </span>
        <Link
          to={`/seance/${prochainCours.slot.id}`}
          className="flex h-11 shrink-0 items-center rounded-btn bg-surface px-3.5 text-[14px] font-bold text-ink"
        >
          Rejoindre
        </Link>
      </div>
    )
  }
  const sous = prochainCours
    ? `Prochain cours : ${new Intl.DateTimeFormat('fr-FR', { weekday: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(prochainCours.slot.start_at))}`
    : 'Créneaux des prochaines semaines, ajouter un prof'
  return (
    <Link to="/cours" className={cn(CARTE, 'flex h-[58px] shrink-0 items-center gap-3 px-3 text-ink hover:border-accent-200')}>
      <IconCalendar size={22} className="shrink-0 text-accent" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[14px] font-semibold">Réserver un cours</span>
        <span className="truncate text-[14px] text-ink-muted">{sous}</span>
      </span>
      <IconChevronRight size={16} className="shrink-0 text-ink-muted" />
    </Link>
  )
}

// --- Chemin compact (ordinateur) ------------------------------------------------------------

export interface MarcheCompacte {
  nom: string
  etat: 'racine' | 'cours' | 'faire' | 'acquis' | 'cible'
  pourquoi: string
}

const STYLE_MARCHE: Record<MarcheCompacte['etat'], { point: string; pastille: string; texte: string }> = {
  racine: { point: 'border-2 border-flamme bg-flamme', pastille: 'bg-flamme-50 text-ink', texte: 'ta racine' },
  cours: { point: 'border-2 border-progress bg-progress', pastille: 'bg-progress-50 text-progress-700', texte: 'en cours' },
  faire: { point: 'border-[3px] border-locked bg-surface', pastille: 'bg-muted text-ink-soft', texte: 'étape' },
  acquis: { point: 'border-2 border-mastered bg-mastered', pastille: 'bg-mastered-50 text-mastered-700', texte: 'acquis' },
  cible: { point: 'border-2 border-accent bg-accent', pastille: 'bg-accent text-on-accent', texte: 'le but' },
}

/** De la racine (en haut) au but (en bas), en quelques marches : chacune debloque la suivante (H1, H2). */
export function CheminCompact({ titre, marches }: { titre: string; marches: MarcheCompacte[] }) {
  return (
    <section aria-label={titre} className={cn(CARTE, 'flex flex-col gap-3 px-5 py-4')}>
      <h2 className="text-[16px] font-semibold text-ink">{titre}</h2>
      <ol className="flex flex-col">
        {marches.map((m, i) => {
          const s = STYLE_MARCHE[m.etat]
          return (
            <li key={`${m.nom}-${i}`} className="flex gap-3">
              <div className="flex w-[22px] shrink-0 flex-col items-center">
                <span className={cn('mt-0.5 h-[18px] w-[18px] rounded-full', s.point)} />
                {i < marches.length - 1 && <span className="min-h-[18px] w-0.5 flex-1 bg-line" />}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5 pb-3.5">
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <span className="text-[14px] font-semibold text-ink">{m.nom}</span>
                  <span className={cn('rounded-full px-1.5 text-[14px] font-semibold', s.pastille)}>{s.texte}</span>
                </div>
                <span className="text-[14px] leading-[18px] text-ink-muted">{m.pourquoi}</span>
              </div>
            </li>
          )
        })}
      </ol>
      <Link to="/comprendre" className="flex h-11 items-center justify-center rounded-btn bg-accent-50 text-[14px] font-semibold text-accent-700">
        Voir le chemin en grand
      </Link>
    </section>
  )
}

