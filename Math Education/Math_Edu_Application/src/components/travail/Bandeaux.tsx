import { type ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { domains } from '@/content'
import { cn } from '@/lib/cn'
import { COULEURS_DOMAINES } from '@/lib/couleurs'
import { domainProgress } from '@/lib/dag'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Level } from '@/components/ui/Misc'
import { IconChevronRight } from '@/components/ui/icons'
import { useAuthenticatedSession } from '@/state/session'
import { useSeanceEnCours } from '@/state/useSeanceEnCours'
import type { DailyPlan } from '@/state/usePlan'
import type { SchoolLevel } from '@/types/content'

// Ce qui reste des bandeaux de l'ancien /travail (audit UX, AUDIT_UX.md §3) :
// les domaines, repris par l'accueil, et la suite d'une seance. Les autres
// (flammes, controle, a debloquer, seance du jour, ensuite, sept jours) ne
// servaient plus depuis la refonte du 8 novembre ; retires le 10 novembre
// (audit R4, T10) pour ne pas laisser un second affichage du niveau qui
// diverge de lib/niveaux.ts.

const CADRE = 'rounded-panel border border-line bg-surface px-4 py-3'
const TOUCHABLE = 'transition hover:border-accent-200 active:bg-muted'

function Bandeau({
  vers,
  className,
  children,
  label,
}: {
  vers?: string
  className?: string
  children: ReactNode
  label?: string
}) {
  if (!vers) return <section aria-label={label} className={cn(CADRE, className)}>{children}</section>
  return (
    <Link to={vers} aria-label={label} className={cn(CADRE, TOUCHABLE, 'flex items-center gap-3', className)}>
      <div className="min-w-0 flex-1">{children}</div>
      <IconChevronRight size={18} className="shrink-0 text-ink-faint" />
    </Link>
  )
}

function jusquA(niveau: SchoolLevel, primaire: boolean) {
  if (niveau === 'CP') return <>du CP</>
  return (
    <>
      du CP {primaire ? 'au' : 'à la'} <Level value={niveau} />
    </>
  )
}

/**
 * 4. Les domaines, jusqu'a sa classe (Q1) : de petites barres sans nom a la
 * couleur du domaine, le suppose (test de depart) en teinte claire, et un
 * total. Le premier jour, pas de total : un « 0 sur 131 » decourage.
 */
export function BandeauDomaines({ niveau, primaire, premierJour }: { niveau: SchoolLevel | null; primaire: boolean; premierJour: boolean }) {
  const { session } = useAuthenticatedSession()
  const lignes = domains
    .map((d) => domainProgress(session.progress, d.id, niveau ?? undefined, true))
    .filter((d) => d.total > 0)
  const total = lignes.reduce((n, d) => n + d.total, 0)
  const acquises = lignes.reduce((n, d) => n + d.mastered, 0)

  return (
    <Bandeau vers="/parcours?onglet=classe" label="Mes domaines">
      <p className="flex items-baseline justify-between gap-3 text-[13.5px] font-semibold text-ink">
        <span>Mes domaines {niveau ? jusquA(niveau, primaire) : ''}</span>
        {!premierJour && (
          <span className="shrink-0 text-[12.5px] text-ink-subtle">
            {acquises} sur {total}
          </span>
        )}
      </p>
      <ul className="mt-2.5 flex gap-1 lg:hidden" aria-label="Avancée par domaine">
        {lignes.map((d) => {
          const travaillees = d.mastered - d.supposees
          return (
            <li key={d.id} className="flex h-2 flex-1 overflow-hidden rounded-full bg-muted">
              <span className="sr-only">
                {d.name} : {d.mastered} sur {d.total}
              </span>
              <span aria-hidden className="h-full" style={{ width: `${(travaillees / d.total) * 100}%`, background: COULEURS_DOMAINES[d.id] }} />
              <span
                aria-hidden
                className="h-full opacity-40"
                style={{ width: `${(d.supposees / d.total) * 100}%`, background: COULEURS_DOMAINES[d.id] }}
              />
            </li>
          )
        })}
      </ul>
      {/* Sur ordinateur, la place permet le nom et le compte de chaque domaine. */}
      <ul className="mt-2.5 hidden flex-col gap-1.5 lg:flex">
        {lignes.map((d) => (
          <li key={d.id} className="grid grid-cols-[minmax(0,1fr)_96px_56px] items-center gap-3 text-[12.5px]">
            <span className="truncate font-medium text-ink">{d.name}</span>
            <span className="flex h-2 overflow-hidden rounded-full bg-muted">
              <span className="h-full" style={{ width: `${((d.mastered - d.supposees) / d.total) * 100}%`, background: COULEURS_DOMAINES[d.id] }} />
              <span className="h-full opacity-40" style={{ width: `${(d.supposees / d.total) * 100}%`, background: COULEURS_DOMAINES[d.id] }} />
            </span>
            <span className="text-right text-ink-subtle">
              {d.mastered} / {d.total}
            </span>
          </li>
        ))}
      </ul>
    </Bandeau>
  )
}

/**
 * La suite d'une seance (bilan d'un exercice, fin d'un defi) : un seul bouton
 * plein vers le prochain pas, « Continuer (2 sur 3) », et un lien « Terminer
 * pour aujourd'hui ». La journee finie, il ne reste que « Terminer ».
 */
export function SuiteDeSeance({
  plan,
  ici,
  onMemeEcran,
  sansSuite = false,
}: {
  plan: DailyPlan
  /** Adresse de l'ecran courant : le prochain pas peut y ramener. */
  ici: string
  /** Le prochain pas est cet ecran : on y repart sans changer d'adresse. */
  onMemeEcran?: () => void
  /** Une autre suite est proposee (la redescente vers un prerequis) : seulement « Terminer ». */
  sansSuite?: boolean
}) {
  const { pas } = plan
  const seance = useSeanceEnCours(ici)
  if (seance) {
    // Seance Go en cours (C19) : la suite est son etape suivante, pas le prochain pas du moteur.
    return (
      <div className="mt-7 flex flex-col items-center gap-2">
        {seance.suite ? (
          <>
            <ButtonLink to={seance.suite.etape.adresse} replace size="lg">
              Continuer ({seance.suite.rang} sur {seance.suite.total})
            </ButtonLink>
            <ButtonLink to="/travail" replace variant="ghost" size="lg">
              Terminer pour aujourd’hui
            </ButtonLink>
          </>
        ) : (
          <ButtonLink to="/travail" replace size="lg">
            C’est fait pour aujourd’hui
          </ButtonLink>
        )}
      </div>
    )
  }
  const terminer = (
    <ButtonLink to="/travail" replace variant={pas.journeeFinie || sansSuite ? 'primary' : 'ghost'} size="lg">
      Terminer pour aujourd’hui
    </ButtonLink>
  )
  const memeEcran = pas.adresse.split('?')[0] === ici
  // Le meme ecran sans moyen d'y repartir : un lien vers soi-meme ne ferait rien.
  if (pas.journeeFinie || sansSuite || pas.etat === 'test' || (memeEcran && !onMemeEcran)) {
    return <div className="mt-7 flex flex-col items-center gap-2">{terminer}</div>
  }
  const libelle =
    pas.etat === 'super'
      ? 'Faire le grand problème'
      : pas.etat === 'controle'
        ? 'Continuer mon contrôle'
        : `Continuer${pas.rang && pas.rang.total > 1 ? ` (${pas.rang.prochaine} sur ${pas.rang.total})` : ''}`
  return (
    <div className="mt-7 flex flex-col items-center gap-2">
      {memeEcran && onMemeEcran ? (
        <Button size="lg" onClick={onMemeEcran}>
          {libelle}
        </Button>
      ) : (
        <ButtonLink to={pas.adresse} replace size="lg">
          {libelle}
        </ButtonLink>
      )}
      {terminer}
    </div>
  )
}

