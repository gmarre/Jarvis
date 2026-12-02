import { BoutonMessages } from '@/components/layout/BoutonMessages'
import { BanniereMessage } from '@/components/layout/BanniereMessage'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useState, type ComponentType, type ReactNode, type SVGProps } from 'react'

import { barreVisible } from '@/lib/barreAuDefilement'
import { cn } from '@/lib/cn'
import { avecHistorique } from '@/lib/historique'
import { MOTS } from '@/lib/mots'
import { palierDe, type Palier } from '@/lib/palier'
import type { UserRole } from '@/types/domain'
import { useRecette } from '@/state/recette'
import { useSession } from '@/state/session'
import { useNonLus } from '@/state/useNonLus'
import {
  IconArrowLeft,
  IconCalendar,
  IconCards,
  IconCheck,
  IconPath,
  IconSearch,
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
  /** Onglet du collège seulement (audit UX, AUDIT_UX.md §5). */
  college?: boolean
  /**
   * Barre du haut de l'ordinateur seulement : au telephone, quatre onglets au
   * pouce, et les cours se reservent depuis le bandeau de l'accueil.
   */
  ordinateurSeul?: boolean
}

// Les memes mots sur ordinateur et au telephone (lib/mots.ts). Quatre onglets
// depuis la refonte de l'accueil (decisions de Gauthier du 8 novembre 2026) :
// les cours se reservent depuis le bandeau de l'accueil (college), les
// contrôles s'ajoutent depuis le bandeau revision ; Parcours, Leçons et Profs
// ne sont plus des onglets (les pages restent, atteintes par des liens).
const STUDENT_NAV: NavItem[] = [
  { to: '/travail', label: MOTS.accueil, shortLabel: MOTS.accueil, icon: IconWorkspace },
  { to: '/graphe', label: MOTS.graphe, shortLabel: MOTS.graphe, icon: IconPath },
  { to: '/cartable', label: MOTS.cartable, shortLabel: MOTS.cartable, icon: IconCards },
  // Retours de Gauthier du 9 novembre 2026 : un onglet en haut pour reserver
  // un cours (nom provisoire). Au primaire, c'est le parent qui reserve.
  { to: '/cours', label: MOTS.calendrier, shortLabel: MOTS.calendrier, icon: IconCalendar, college: true, ordinateurSeul: true },
  // Mentorat (M1, decision 8 du 23 novembre 2026) : au telephone, par le profil
  // et la carte « Mon mentor » de l'accueil. Cache au primaire comme Messages
  // (choix du chef de projet du 2 decembre 2026, a confirmer par Gauthier).
  { to: '/mentorat', label: 'Mentorat', shortLabel: 'Mentorat', icon: IconCheck, college: true, ordinateurSeul: true },
  { to: '/profil', label: MOTS.monProfil, shortLabel: MOTS.profil, icon: IconUser },
]

const TEACHER_NAV: NavItem[] = [
  { to: '/prof/agenda', label: 'Mon agenda', shortLabel: 'Agenda', icon: IconWorkspace },
  { to: '/prof/eleves', label: 'Mes élèves', shortLabel: 'Élèves', icon: IconPath },
  // Annuaire des eleves visibles (sprint C10).
  { to: '/prof/trouver', label: 'Trouver des élèves', shortLabel: 'Trouver', icon: IconSearch },
  { to: '/prof/cours', label: 'Mes créneaux', shortLabel: 'Créneaux', icon: IconCalendar },
  { to: '/mentorat', label: 'Mentorat', shortLabel: 'Mentorat', icon: IconCheck, ordinateurSeul: true },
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
function navFor(role: UserRole | undefined, palier: Palier = 'college'): NavItem[] {
  if (role === 'prof') return TEACHER_NAV
  if (role === 'parent') return PARENT_NAV
  return palier === 'primaire' ? STUDENT_NAV.filter((item) => !item.college) : STUDENT_NAV
}

/**
 * Second toucher d'un onglet deja ouvert : retour en haut de l'ecran, le
 * reflexe des applications de telephone. Le changement d'adresse, lui, remonte
 * deja tout seul (RemonteeEnHaut, App.tsx).
 */
function remonterSiActif(actif: boolean) {
  if (actif) window.scrollTo({ top: 0, behavior: 'smooth' })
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
  /** Filtres de l'ecran, places en tete du contenu sur ordinateur. */
  railTop?: ReactNode
  /**
   * Ecran plein au telephone, sans en-tete ni barre d'onglets : l'ecran porte
   * son propre en-tete avec un retour (graphe d'un domaine, Comprendre ma
   * revision ; maquettes C13). Rien ne change sur ordinateur.
   */
  pleinEcranMobile?: boolean
}

/**
 * Barre du bas visible ou non selon le defilement (regle dans
 * lib/barreAuDefilement). Elle revient a chaque changement d'ecran : on ne doit
 * jamais arriver sur une page sans navigation.
 */
function useBarreAuDefilement(chemin: string): boolean {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    setVisible(true)
    let yAvant = window.scrollY
    let prevu = false
    const surDefilement = () => {
      if (prevu) return
      prevu = true
      window.requestAnimationFrame(() => {
        prevu = false
        const y = window.scrollY
        setVisible((v) => barreVisible(v, yAvant, y))
        yAvant = y
      })
    }
    window.addEventListener('scroll', surDefilement, { passive: true })
    return () => window.removeEventListener('scroll', surDefilement)
  }, [chemin])
  return visible
}

export function AppShell({ children, railTop, pleinEcranMobile = false }: AppShellProps) {
  const { session } = useSession()
  const location = useLocation()
  const profile = session?.profile
  const { relecteur } = useRecette()
  const palier = palierDe(profile)
  const nav =
    relecteur && profile?.role === 'eleve' ? [...navFor('eleve', palier), RECETTE_NAV] : navFor(profile?.role, palier)
  const current = nav.find((item) => location.pathname.startsWith(item.to))
  // Messages, fil et Mentorat n'ont pas d'onglet au telephone : Profil s'allume,
  // c'est par lui qu'on y arrive (audit de l'accueil du 1er decembre 2026).
  const courantBas =
    current && !current.ordinateurSeul
      ? current
      : /^\/(messages|suivi|mentorat)/.test(location.pathname)
        ? nav.find((item) => item.to === '/profil')
        : undefined
  const barreDuBas = useBarreAuDefilement(location.pathname)
  // Eleve (hors primaire), professeur et parent ont des fils ; pas le visiteur.
  const aDesMessages = Boolean(profile) && !(profile?.role === 'eleve' && palier === 'primaire')
  // Option M2 (2 decembre 2026) : l'eleve n'a plus d'icone Messages dans l'en-tete ;
  // ses non-lus sont sur la carte « Mon mentor » et sur l'onglet Mentorat.
  const iconeMessages = aDesMessages && profile?.role !== 'eleve'
  const { total: nonLus } = useNonLus()

  return (
    <div className="flex min-h-full flex-col bg-canvas">
      {/* Ordinateur : une barre du haut, logo a gauche et onglets a droite
          (maquettes de la refonte ; decision de Gauthier du 9 novembre 2026,
          a la place du rail lateral, pour laisser toute la largeur au contenu).
          Des 768 px depuis l'audit des ecrans R5 du 9 novembre 2026 : une
          tablette recevait la barre du bas du telephone, etiree. */}
      <header className="hidden border-b border-nav-line bg-nav md:block">
        <div className="mx-auto flex min-h-16 w-full max-w-[1360px] flex-wrap items-center justify-between gap-3 px-6">
          <Wordmark surNav className="text-titre" />
          <div className="flex flex-wrap items-center gap-1">
          <nav aria-label="Navigation principale" className="flex flex-wrap gap-1">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => remonterSiActif(current?.to === item.to)}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-11 items-center rounded-btn px-3 text-petit transition-colors lg:px-4',
                    isActive
                      ? 'bg-accent-50 font-semibold text-accent-700'
                      : 'font-medium text-nav-ink-soft hover:bg-nav-active/60 hover:text-nav-ink',
                  )
                }
              >
                {item.label}
                {item.to === '/mentorat' && profile?.role === 'eleve' && nonLus > 0 && (
                  <span
                    aria-label={`${nonLus} non lu${nonLus > 1 ? 's' : ''}`}
                    className="ml-2 grid h-5 min-w-5 place-items-center rounded-full bg-wrong px-1 text-petit font-bold leading-none text-on-accent"
                  >
                    {nonLus > 9 ? '9+' : nonLus}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
          {/* Retours du 25 novembre 2026 (E2) : l'icone Messages et sa pastille (professeur, parent). */}
          {iconeMessages && <BoutonMessages />}
          </div>
        </div>
      </header>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* En-tete mobile, reduit au logo (audit UX, sprint C12) : l'ambiance
            est dans Profil, la recherche en tete du Cartable, le profil a son
            onglet ; la palette, le badge de classe et l'avatar sont retires. */}
        <header className={cn('flex items-center justify-between border-b border-nav-line bg-nav px-5 py-1.5 md:hidden', pleinEcranMobile && 'hidden')}>
          <Wordmark surNav className="text-base" />
          {iconeMessages && <BoutonMessages />}
        </header>

        {/* Les filtres que certains ecrans placaient dans le rail : en tete du contenu, sur ordinateur. */}
        {railTop && (
          <div className="mx-auto hidden w-full max-w-[1180px] px-9 pt-6 lg:block">
            <div className="rounded-card border border-divider bg-surface p-3.5">{railTop}</div>
          </div>
        )}

        <main className={cn('flex-1 md:pb-0', !pleinEcranMobile && 'pb-[86px] md:pb-0')}>{children}</main>
        {/* Une seule banniere d'arrivee de message (E3), quel que soit l'ecran. */}
        {aDesMessages && <BanniereMessage />}

        {/* Barre du bas, mobile uniquement */}
        <nav
          aria-label="Navigation principale"
          className={cn(
            'fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-nav-line bg-nav px-2 pb-[max(12px,env(safe-area-inset-bottom))] pt-2.5 transition-transform duration-200 motion-reduce:transition-none md:hidden',
            // Cachee en descendant, de retour en remontant (retour du 1/12/2026).
            !barreDuBas && 'translate-y-full',
            pleinEcranMobile && 'hidden',
          )}
        >
          {nav.filter((item) => !item.ordinateurSeul).map((item) => {
            const isActive = courantBas?.to === item.to
            return (
              <NavLink
                key={item.to}
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => remonterSiActif(isActive)}
                className={cn(
                  'flex min-h-[52px] w-full max-w-[76px] flex-col items-center justify-center gap-1.5 rounded-xl transition-colors',
                  isActive ? 'text-accent' : 'text-ink-subtle',
                )}
              >
                {/* Le trait des maquettes C9 : a l'accent sur l'onglet courant. */}
                <span aria-hidden className={cn('block h-1 w-[22px] rounded', isActive ? 'bg-accent' : 'bg-locked-200')} />
                <item.icon size={21} strokeWidth={isActive ? 2 : 1.6} />
                <span className={cn('text-petit leading-none', isActive ? 'font-bold' : 'font-semibold')}>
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
 * Fleche retour des ecrans ouverts depuis un autre (fil de suivi, seance) :
 * sans elle, l'eleve n'avait que le bouton du telephone. Sans historique (lien
 * ouvert depuis un email), elle mene a `secours`.
 */
export function BoutonRetour({ secours, className }: { secours: string; className?: string }) {
  const navigate = useNavigate()
  return (
    <button
      type="button"
      onClick={() => (avecHistorique() ? navigate(-1) : navigate(secours))}
      className={cn(
        '-ml-2 mb-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-2 text-petit font-semibold text-ink-muted hover:bg-muted hover:text-ink',
        className,
      )}
    >
      <IconArrowLeft size={16} />
      Retour
    </button>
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
        <h1 className="font-display text-grand font-medium leading-tight tracking-[-0.015em] text-ink sm:text-grand">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 max-w-2xl text-petit leading-relaxed text-ink-subtle">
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
