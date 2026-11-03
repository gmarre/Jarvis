import { Link, NavLink, useLocation } from 'react-router-dom'
import type { ComponentType, ReactNode, SVGProps } from 'react'

import { cn } from '@/lib/cn'
import { initials } from '@/lib/format'
import type { UserRole } from '@/types/domain'
import { useRecette } from '@/state/recette'
import { useSession } from '@/state/session'
import { ReglageApparence } from './ReglageApparence'
import { Avatar, Level } from '@/components/ui/Misc'
import {
  IconCalendar,
  IconCards,
  IconCheck,
  IconPath,
  IconSearch,
  IconStreak,
  IconUser,
  IconWorkspace,
} from '@/components/ui/icons'

// Coquille de navigation : rail lateral en desktop, barre du bas au pouce en
// mobile (maquettes 1f, 1h, 1l, 1n). Un seul composant pour les deux, la
// navigation ne doit pas diverger entre les deux surfaces.

interface NavItem {
  to: string
  label: string
  shortLabel: string
  icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number }>
}

const STUDENT_NAV: NavItem[] = [
  { to: '/travail', label: 'Espace de travail', shortLabel: 'Travail', icon: IconWorkspace },
  { to: '/parcours', label: 'Mon parcours', shortLabel: 'Parcours', icon: IconPath },
  { to: '/cartes', label: 'Cartes mémoire', shortLabel: 'Cartes', icon: IconCards },
  { to: '/cours', label: 'Cours particuliers', shortLabel: 'Cours', icon: IconCalendar },
  { to: '/profil', label: 'Mon profil', shortLabel: 'Profil', icon: IconUser },
]

const TEACHER_NAV: NavItem[] = [
  { to: '/prof/agenda', label: 'Mon agenda', shortLabel: 'Agenda', icon: IconWorkspace },
  { to: '/prof/eleves', label: 'Mes élèves', shortLabel: 'Élèves', icon: IconPath },
  // Annuaire des eleves visibles (sprint C10).
  { to: '/prof/trouver', label: 'Trouver des élèves', shortLabel: 'Trouver', icon: IconSearch },
  { to: '/prof/cours', label: 'Mes créneaux', shortLabel: 'Créneaux', icon: IconCalendar },
  { to: '/profil', label: 'Mon profil', shortLabel: 'Profil', icon: IconUser },
]

const PARENT_NAV: NavItem[] = [
  { to: '/parent', label: 'Espace parent', shortLabel: 'Parent', icon: IconWorkspace },
  { to: '/profil', label: 'Mon profil', shortLabel: 'Profil', icon: IconUser },
]

/** Ajoute pour les seuls relecteurs du contenu (migration 0008). */
const RECETTE_NAV: NavItem = {
  to: '/recette',
  label: 'Recette du contenu',
  shortLabel: 'Recette',
  icon: IconCheck,
}

/** La navigation depend du role : personne ne voit l'espace d'un autre. */
function navFor(role: UserRole | undefined): NavItem[] {
  if (role === 'prof') return TEACHER_NAV
  if (role === 'parent') return PARENT_NAV
  return STUDENT_NAV
}

/**
 * Symbole du logo et nom. Sur fond fonce ou sur photo (`surFonce`), le symbole
 * garde ses racines blanches ; sur fond clair, elles passent en bleu. Dans la
 * navigation (`surNav`), c'est l'ambiance qui decide (--nav-logo-*, themes.css).
 */
export function Wordmark({
  className,
  surFonce = false,
  surNav = false,
}: {
  className?: string
  surFonce?: boolean
  surNav?: boolean
}) {
  if (surNav) {
    return (
      <span className={cn('inline-flex items-center gap-2 font-display text-lg font-semibold leading-none text-nav-ink', className)}>
        <img
          src="/brand/racine-symbole-fond-clair.png"
          alt=""
          width={28}
          height={28}
          className="h-[1.6em] w-[1.6em] shrink-0"
          style={{ display: 'var(--nav-logo-clair)' }}
        />
        <img
          src="/brand/racine-symbole.png"
          alt=""
          width={28}
          height={28}
          className="h-[1.6em] w-[1.6em] shrink-0"
          style={{ display: 'var(--nav-logo-fonce)' }}
        />
        Racine
      </span>
    )
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 font-display text-lg font-semibold leading-none',
        surFonce ? 'text-white' : 'text-ink',
        className,
      )}
    >
      <img
        src={surFonce ? '/brand/racine-symbole.png' : '/brand/racine-symbole-fond-clair.png'}
        alt=""
        width={28}
        height={28}
        className="h-[1.6em] w-[1.6em] shrink-0"
      />
      Racine
    </span>
  )
}

interface AppShellProps {
  children: ReactNode
  /** Encart place juste sous la navigation (filtres, domaines). */
  railTop?: ReactNode
  /** Encart cale en bas du rail lateral (serie de jours, rappel). */
  railBottom?: ReactNode
}

export function AppShell({ children, railTop, railBottom }: AppShellProps) {
  const { session } = useSession()
  const location = useLocation()
  const profile = session?.profile
  const { relecteur } = useRecette()
  const nav = relecteur && profile?.role === 'eleve' ? [...navFor('eleve'), RECETTE_NAV] : navFor(profile?.role)
  const current = nav.find((item) => location.pathname.startsWith(item.to))

  return (
    <div className="flex min-h-full bg-canvas">
      {/* Rail lateral, desktop uniquement */}
      <nav
        aria-label="Navigation principale"
        className="hidden w-[232px] shrink-0 flex-col border-r border-nav-line bg-nav px-4 py-6 lg:flex"
      >
        <Wordmark surNav className="px-2.5 pb-6" />
        {profile?.role === 'eleve' && (
          // La recherche, a un geste de chaque ecran eleve (sprint C8).
          <Link
            to="/recherche"
            className="mb-4 flex min-h-[44px] items-center gap-2.5 rounded-[10px] border border-nav-line px-3 text-[13px] font-medium text-nav-ink-soft transition hover:bg-nav-active hover:text-nav-active-ink"
          >
            <IconSearch size={17} />
            Rechercher
          </Link>
        )}
        <ul className="flex flex-col gap-0.5">
          {nav.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13.5px] transition-colors',
                    isActive
                      ? 'bg-nav-active font-semibold text-nav-active-ink'
                      : 'font-medium text-nav-ink-soft hover:bg-nav-active/60 hover:text-nav-ink',
                  )
                }
              >
                <item.icon size={18} />
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
        {/* Sur une carte : la navigation peut etre foncee, le contenu du rail
            (filtres) garde les couleurs de la page. */}
        {railTop && <div className="mt-7 rounded-card border border-divider bg-surface p-3.5">{railTop}</div>}
        <div className="flex-1" />
        {railBottom}
      </nav>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Desktop : l'apparence en haut a droite (sprint C9), sur une barre a
            elle pour ne jamais recouvrir les actions d'un en-tete de page. */}
        {profile && (
          <div className="hidden justify-end px-9 pt-4 lg:flex">
            <ReglageApparence avecLibelle />
          </div>
        )}
        {/* En-tete mobile */}
        <header className="flex items-center justify-between border-b border-nav-line bg-nav px-5 py-3.5 lg:hidden">
          <Wordmark surNav className="text-base" />
          <div className="flex items-center gap-1">
            <ReglageApparence surNav />
            {profile?.role === 'eleve' && (
              <Link
                to="/recherche"
                aria-label="Rechercher"
                className="grid min-h-[44px] min-w-[44px] place-items-center rounded-xl text-nav-ink-soft transition-colors hover:bg-nav-active hover:text-nav-active-ink"
              >
                <IconSearch size={21} />
              </Link>
            )}
            {profile && (
              // L'avatar est la porte d'entree attendue vers le profil : un rond
              // d'initiales qui ne reagit pas au toucher passe pour un bug.
              <Link
                to="/profil"
                aria-label="Mon profil"
                className="-mr-1.5 flex min-h-[44px] items-center gap-2.5 rounded-xl px-1.5 transition-colors hover:bg-nav-active"
              >
                {profile.niveau_scolaire && (
                  <span className="rounded-[10px] border border-nav-line px-2.5 py-1.5 text-xs font-semibold text-nav-ink-soft">
                    <Level value={profile.niveau_scolaire} />
                  </span>
                )}
                <Avatar initials={initials(profile.prenom, profile.nom)} size="sm" />
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 pb-[86px] lg:pb-0">{children}</main>

        {/* Barre du bas, mobile uniquement */}
        <nav
          aria-label="Navigation principale"
          className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-nav-line bg-nav px-2 pb-[max(12px,env(safe-area-inset-bottom))] pt-2.5 lg:hidden"
        >
          {nav.map((item) => {
            const isActive = current?.to === item.to
            return (
              <NavLink
                key={item.to}
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex min-h-[52px] w-full max-w-[76px] flex-col items-center justify-center gap-1.5 rounded-xl transition-colors',
                  isActive ? 'text-accent' : 'text-ink-subtle',
                )}
              >
                {/* Le trait des maquettes C9 : a l'accent sur l'onglet courant. */}
                <span aria-hidden className={cn('block h-1 w-[22px] rounded', isActive ? 'bg-accent' : 'bg-locked-200')} />
                <item.icon size={21} strokeWidth={isActive ? 2 : 1.6} />
                <span className={cn('text-[10.5px] leading-none', isActive ? 'font-bold' : 'font-semibold')}>
                  {item.shortLabel}
                </span>
              </NavLink>
            )
          })}
        </nav>
      </div>
    </div>
  )
}

/**
 * Encart « serie de N jours » du bas de rail (maquette 1f). La serie est
 * calculee depuis les tentatives (lib/serie.ts). Le texte encourage sans
 * jamais menacer : pas de « tu vas perdre ta serie ».
 */
export function StreakCard({
  days,
  today,
  surSept,
  semaine,
}: {
  days: number
  today: boolean
  /** Jours travailles sur les 7 derniers (lib/serie.ts). */
  surSept?: number
  /** Seances faites cette semaine et seances visees (rythme choisi, migration 0017). */
  semaine?: { faites: number; visees: number }
}) {
  // Une serie pardonne un jour manque (lib/serie.ts) : on parle de jours de
  // travail, pas de jours « de suite ».
  const titre =
    days === 0 ? 'Pas encore de série' : days === 1 ? '1 jour de travail' : `${days} jours de travail`
  const message =
    days === 0
      ? 'Un exercice aujourd’hui lance ta série.'
      : today
        ? 'Tu as travaillé aujourd’hui. À demain !'
        : 'Un exercice aujourd’hui prolonge ta série.'
  return (
    <div className="rounded-card border border-divider bg-canvas p-3.5">
      <div className="mb-1 flex items-center gap-2 text-[12.5px] font-semibold leading-snug text-ink">
        <IconStreak size={16} className={days > 0 ? 'text-flamme' : 'text-ink-faint'} />
        {titre}
      </div>
      <p className="text-[11.5px] leading-relaxed text-ink-subtle">{message}</p>
      {surSept !== undefined && surSept > 0 && (
        <p className="mt-1.5 text-[11.5px] font-medium leading-relaxed text-ink-muted">
          {surSept} jour{surSept > 1 ? 's' : ''} sur les 7 derniers
        </p>
      )}
      {semaine && (
        <p className="mt-1.5 text-[11.5px] font-medium leading-relaxed text-ink-muted">
          {Math.min(semaine.faites, semaine.visees)} séance{semaine.faites > 1 ? 's' : ''} sur {semaine.visees}{' '}
          cette semaine
        </p>
      )}
    </div>
  )
}

/** En-tete de page : titre serif, sous-titre, actions a droite. */
export function PageHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('mb-6 flex flex-wrap items-start justify-between gap-4', className)}>
      <div>
        <h1 className="font-display text-[26px] font-medium leading-tight tracking-[-0.015em] text-ink sm:text-[28px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-ink-subtle">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </div>
  )
}

/** Conteneur de page : marges et largeur maximale communes a tous les ecrans. */
export function PageBody({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('mx-auto w-full max-w-[1180px] px-5 py-6 sm:px-7 lg:px-9 lg:py-8', className)}>
      {children}
    </div>
  )
}
