import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { cn } from '@/lib/cn'
import { seanceOuverte } from '@/lib/seance'
import { formatEuros, formatHour, formatWeekday, initials } from '@/lib/format'
import { AppShell, PageBody, PageHeader, StreakCard } from '@/components/layout/AppShell'
import { seancesCetteSemaine, serieDeJours } from '@/lib/serie'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, CardTitle, SectionLabel } from '@/components/ui/Card'
import { Avatar, EmptyState, Level } from '@/components/ui/Misc'
import { ConsentementNotice } from '@/components/compte/ConsentementNotice'
import { DevoirsEtObjectif } from '@/components/suivi/DevoirsEtObjectif'
import { BilanMoisCard } from '@/components/suivi/BilanMoisCard'
import { isCleared } from '@/lib/dag'
import { getFlashcardsForSkill } from '@/content'
import { ControleDuJourCard } from '@/components/parcours/RevisionCiblee'
import { DomainesCard, SemaineCard, SerieCard } from '@/components/travail/BlocsDuTableau'
import { tableauDe } from '@/lib/themes'
import { compte, MOTS } from '@/lib/mots'
import { palierDe } from '@/lib/palier'
import { ProgressRing } from '@/components/ui/Progress'
import { IconArrowRight, IconChevronRight, IconMindmap, IconVideo } from '@/components/ui/icons'
import { useAuthenticatedSession } from '@/state/session'
import { useBookings } from '@/state/useBookings'
import { useDailyPlan, type ReviewItem } from '@/state/usePlan'
import type { Skill } from '@/types/content'

// Ecran 4, variante A "plan du jour" (maquettes 1f desktop, 1h mobile + etat
// vide). La journee est deja decidee pour l'eleve : priorite, puis revisions,
// puis progression. Il n'a pas a choisir quoi travailler, c'est le role du DAG.
//
// Quatre tableaux de bord au choix (sprint C9, reglage en haut a droite) :
// Complet (l'ecran d'origine), Essentiel (le travail du jour seul), Progres
// (serie et domaines d'abord), Semaine (controles, devoirs et cours a venir).
// Le controle annonce et les devoirs restent en tete dans les quatre.

export default function WorkspacePage() {
  const { session } = useAuthenticatedSession()
  const plan = useDailyPlan()
  const { next: nextBooking } = useBookings()
  const { profile } = session
  const tableau = tableauDe(profile)
  const primaire = palierDe(profile) === 'primaire'

  const serie = useMemo(
    () => serieDeJours(session.attempts.map((a) => a.created_at)),
    [session.attempts],
  )
  const faites = useMemo(
    () => seancesCetteSemaine(session.attempts.map((a) => a.created_at)),
    [session.attempts],
  )

  return (
    <AppShell
      railBottom={
        <StreakCard days={serie.jours} today={serie.aujourdhui} semaine={{ faites, visees: profile.rythme_jours }} />
      }
    >
      <PageBody>
        <PageHeader
          title={`Bonjour ${profile.prenom}`}
          subtitle={
            plan.needsPlacement
              ? 'Fais le test de départ pour que ton parcours se construise.'
              : plan.blockedOnMissingContent
                ? 'Tes révisions sont à jour. Les exercices de ta prochaine compétence arrivent très bientôt.'
                : plan.isDayDone
                  ? "Tout est à jour. Repasse demain, ou prends de l'avance."
                  : // Plus de minutes (audit UX) : recalculees a chaque affichage, elles
                    // revenaient identiques apres la seance.
                    `Aujourd'hui : ${describePlan(
                      plan.priorityExerciseCount,
                      plan.reviews.filter((r) => r.kind === 'controle').length,
                      plan.reviews.filter((r) => r.kind === 'carte').length,
                      plan.reviews.reduce((n, r) => n + (r.cartesDefi ?? 0), 0),
                      (plan.controle?.aujourdhui.length ?? 0) > 0,
                    )}.`
          }
          actions={
            <Link
              to="/profil"
              aria-label="Mon profil"
              className="hidden items-center gap-3 rounded-xl transition-opacity hover:opacity-80 lg:flex"
            >
              {profile.niveau_scolaire && (
                <span className="rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-[12.5px] font-semibold text-ink-muted">
                  <Level value={profile.niveau_scolaire} /> · {profile.prenom}
                  {profile.nom && ` ${profile.nom.charAt(0)}.`}
                </span>
              )}
              <Avatar initials={initials(profile.prenom, profile.nom)} size="lg" />
            </Link>
          }
        />

        <ConsentementNotice className="mb-5" />
        <DevoirsEtObjectif
          className="mb-5"
          devoirs={session.devoirs ?? []}
          objectifs={session.objectifs ?? []}
          estAcquise={(id) => isCleared(session.progress, id)}
          pour="eleve"
        />

        {/* Un controle annonce passe avant tout (decision de Gauthier, 2 novembre 2026). */}
        {plan.controle && <ControleDuJourCard plan={plan.controle} className="mb-5" />}

        {tableau === 'semaine' && <SemaineCard className="mb-5" />}
        {/* Sur ordinateur, la serie est deja dans le rail. */}
        {tableau === 'essentiel' && <SerieCard compacte className="mb-5 lg:hidden" />}
        {tableau === 'progres' && !plan.needsPlacement && (
          <div className="mb-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
            <SerieCard />
            <DomainesCard niveau={plan.niveauProgression} />
          </div>
        )}

        {plan.needsPlacement ? (
          <PlacementInvite />
        ) : plan.blockedOnMissingContent ? (
          <ContentComingSoon nextSkill={plan.rootGaps[0] ?? null} />
        ) : plan.isDayDone ? (
          <DayDone />
        ) : (
          <PriorityCard plan={plan} />
        )}

        {!plan.needsPlacement && tableau === 'complet' && (
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <ReviewList reviews={plan.reviews} />

            <div className="flex flex-col gap-5">
              <ProgressCard plan={plan} />
              {!primaire && <NextLessonCard booking={nextBooking} />}
            </div>
          </div>
        )}
        {/* Essentiel : seulement ce qui reste a faire aujourd'hui. */}
        {!plan.needsPlacement && tableau === 'essentiel' && plan.reviews.length > 0 && (
          <div className="mt-5">
            <ReviewList reviews={plan.reviews} />
          </div>
        )}
        {!plan.needsPlacement && (tableau === 'progres' || tableau === 'semaine') && (
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <ReviewList reviews={plan.reviews} />
            {tableau === 'progres' ? <ProgressCard plan={plan} /> : !primaire && <NextLessonCard booking={nextBooking} />}
          </div>
        )}
        {!plan.needsPlacement && (tableau === 'complet' || tableau === 'progres') && (
          <BilanMoisCard
            className="mt-5"
            titre="Mon mois"
            tentatives={session.attempts}
            passagesSuper={session.superAttempts}
            progress={session.progress}
            devoirs={session.devoirs ?? []}
          />
        )}
      </PageBody>
    </AppShell>
  )
}

function describePlan(
  exerciseCount: number,
  controleCount: number,
  carteCount: number,
  defiCount = 0,
  revisionControle = false,
): string {
  const parts: string[] = []
  if (revisionControle) parts.push('la révision de ton contrôle')
  if (exerciseCount > 0) {
    parts.push(exerciseCount === 1 ? '1 exercice ciblé' : `${exerciseCount} exercices ciblés`)
  }
  if (controleCount > 0) {
    parts.push(controleCount === 1 ? '1 rappel' : `${controleCount} rappels`)
  }
  if (defiCount > 0) {
    parts.push(defiCount === 1 ? '1 carte défi' : `${defiCount} cartes défi`)
  }
  if (carteCount > 0) {
    parts.push(carteCount === 1 ? '1 leçon à revoir' : `${carteCount} leçons à revoir`)
  }
  if (parts.length === 0) return 'rien de prévu'
  return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} et ${parts[parts.length - 1]}`
}

/** Carte sombre "priorite du jour" : le seul appel a l'action qui compte. */
function PriorityCard({ plan }: { plan: ReturnType<typeof useDailyPlan> }) {
  const navigate = useNavigate()
  const skill = plan.priority
  if (!skill) return null

  return (
    <Card tone="dark" className="relative animate-fade-up overflow-hidden p-6 sm:p-7">
      {/* Deux pastilles de decor, aux couleurs de l'ambiance (maquettes C9). */}
      <span aria-hidden className="absolute -right-8 -top-8 h-[120px] w-[120px] rounded-full bg-deco-1" />
      <span aria-hidden className="absolute right-[60px] top-5 h-[18px] lg:right-[250px] lg:top-7 w-[18px] rounded-full bg-deco-2" />
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-[600px]">
          <SectionLabel className="mb-2.5 text-on-hero-soft">{MOTS.aDebloquer}</SectionLabel>
          <h2 className="font-display text-[21px] font-medium leading-snug text-on-hero sm:text-2xl">
            {skill.label}
          </h2>
          {/* Ni la classe de la competence (« de CP » chez une 4e fait honte), ni
              « Débloque 254 compétences » (ecrasant) : ce dont elle a besoin, en
              clair (audit UX, AUDIT_UX.md §3.5). */}
          <p className="mt-2 text-[13px] leading-relaxed text-on-hero-soft">
            {plan.objectif && plan.objectif.id !== skill.id
              ? `${MOTS.tuEnAsBesoinPour} : ${plan.objectif.label.charAt(0).toLowerCase()}${plan.objectif.label.slice(1)}. `
              : ''}
            {compte(plan.priorityExerciseCount, 'exercice')}.
          </p>
        </div>

        <div className="flex shrink-0 flex-col gap-2.5">
          <Button variant="hero" size="lg" onClick={() => navigate(`/exercice/${skill.id}`)}>
            Commencer
          </Button>
          {/* Reviser par les defis plutot que par le cours (Gauthier, 2 novembre 2026). */}
          {getFlashcardsForSkill(skill.id).length > 0 && (
            <ButtonLink
              to={`/defi/${skill.id}`}
              variant="ghost"
              className="border border-on-hero/25 text-on-hero-soft hover:bg-on-hero/5"
            >
              Cartes défi
            </ButtonLink>
          )}
          {skill.mindmap_id && (
            <ButtonLink
              to={`/cartes/${skill.mindmap_id}`}
              variant="ghost"
              className="border border-on-hero/25 text-on-hero-soft hover:bg-on-hero/5"
            >
              Revoir la leçon
            </ButtonLink>
          )}
        </div>
      </div>
    </Card>
  )
}

/** Compte neuf : rien a montrer tant que le test n'est pas passe. */
function PlacementInvite() {
  return (
    <Card tone="dashed" className="py-10">
      <EmptyState
        title="On fait le point ?"
        description={`${MOTS.promesse} Pour commencer : un test de 10 à 15 minutes. Rien n'est noté.`}
        action={
          <ButtonLink to="/test" size="lg">
            Faire le test
          </ButtonLink>
        }
      />
    </Card>
  )
}

/**
 * La prochaine lacune de l'eleve existe, mais sa banque d'exercices n'est pas
 * encore ecrite. On le dit tel quel plutot que de pretendre que tout est fait,
 * et on le renvoie vers ce qu'il peut reellement faire.
 */
function ContentComingSoon({ nextSkill }: { nextSkill: Skill | null }) {
  return (
    <Card tone="dashed" className="py-10">
      <EmptyState
        title="Les exercices arrivent"
        description={
          nextSkill
            ? `Ta prochaine compétence est « ${nextSkill.label} ». Ses exercices sont en cours d'écriture. En attendant, revois tes leçons ou explore ton parcours.`
            : "Les exercices de ta prochaine compétence sont en cours d'écriture. En attendant, revois tes leçons ou explore ton parcours."
        }
        action={
          <ButtonLink to="/cartes" size="lg">
            Revoir mes leçons
          </ButtonLink>
        }
        secondaryAction={
          <Link to="/parcours" className="text-[13px] font-semibold text-accent">
            Voir mon parcours
          </Link>
        }
      />
    </Card>
  )
}

/** Etat vide de la maquette 1h : la journee est faite. */
/**
 * Plan du jour fini : l'ecran invite a s'arreter (etude engagement, sprint 2
 * point 8 ; code de conception adapte a l'age, standards 5 et 13). Continuer
 * reste possible, en lien discret, sans reproche ni recompense.
 */
function DayDone() {
  return (
    <Card tone="flat" className="py-10">
      <EmptyState
        tone="mastered"
        title="C'est fini pour aujourd'hui"
        description="Tes révisions sont à jour et ton exercice du jour est fait. Tu peux t'arrêter là : la suite t'attend demain matin."
        secondaryAction={
          <Link to="/parcours" className="text-[13px] font-semibold text-accent">
            Prendre de l'avance sur mon parcours
          </Link>
        }
      />
    </Card>
  )
}

/** Encart "a reviser aujourd'hui" : la revision espacee, sans gamification. */
function ReviewList({ reviews }: { reviews: ReviewItem[] }) {
  const first = reviews[0]

  return (
    <Card>
      <CardTitle
        action={
          <span className="text-xs font-semibold text-accent">
            {reviews.length} à faire
          </span>
        }
      >
        À réviser aujourd'hui
      </CardTitle>

      {reviews.length === 0 ? (
        <p className="rounded-card border border-divider bg-canvas p-5 text-center text-[13px] leading-relaxed text-ink-subtle">
          Rien à réviser aujourd'hui.
        </p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {reviews.map((item) => (
            <li key={`${item.kind}-${item.skill.id}`}>
              <Link
                to={
                  item.kind === 'controle'
                    ? `/exercice/${item.skill.id}`
                    : item.kind === 'defi'
                      ? `/defi/${item.skill.id}`
                      : item.mindmap
                      ? `/cartes/${item.mindmap.id}`
                      : '/cartes'
                }
                className="flex min-h-[56px] items-center gap-3 rounded-xl border border-divider px-3.5 py-3 transition hover:border-line hover:bg-canvas"
              >
                <span
                  aria-hidden
                  className={cn(
                    'h-2 w-2 shrink-0 rounded-full',
                    item.overdue ? 'bg-progress' : 'bg-mastered',
                  )}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-semibold leading-snug text-ink">
                    {item.skill.label}
                  </span>
                  <span className="block text-[11.5px] leading-relaxed text-ink-faint">
                    {item.kind === 'controle'
                      ? 'Rappel : un exercice pour vérifier que c’est toujours acquis'
                      : item.kind === 'defi'
                        ? `${item.label} : retrouve la réponse de tête`
                        : `${item.mindmap ? item.mindmap.title : 'Carte mentale'} · ${item.label}`}
                  </span>
                </span>
                <span className="hidden shrink-0 rounded-[9px] bg-muted px-3 py-1.5 text-xs font-semibold text-ink-muted sm:block">
                  {item.kind === 'controle' ? 'Vérifier' : item.kind === 'defi' ? 'Défier' : 'Revoir'}
                </span>
                <IconChevronRight size={16} className="shrink-0 text-locked-200 sm:hidden" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-divider pt-4">
        {/* « J+3, J+10… » retire : incomprehensible pour un eleve (audit UX). */}
        <p className="text-[12.5px] leading-snug text-ink-subtle">
          Ce que tu as appris revient de plus en plus espacé : c’est ce qui le fait tenir.
        </p>
        {first?.kind === 'carte' && first.mindmap && (
          <Link
            to={`/cartes/${first.mindmap.id}`}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-accent hover:text-accent-600"
          >
            Tout enchaîner
            <IconArrowRight size={14} />
          </Link>
        )}
      </div>
    </Card>
  )
}

function ProgressCard({ plan }: { plan: ReturnType<typeof useDailyPlan> }) {
  // Mesuree sur la classe de l'eleve : sur tout le programme, un eleve de 6e
  // voyait 300 competences « a venir » (decourageant).
  const overall = plan.overallClasse
  const niveau = plan.niveauProgression

  return (
    <Card>
      <CardTitle>{niveau ? <>Ma progression en <Level value={niveau} /></> : 'Ma progression'}</CardTitle>
      <div className="mb-4 flex items-center gap-5">
        <ProgressRing
          mastered={overall.mastered}
          inProgress={overall.inProgress}
          total={overall.total}
        />
        <ul className="flex flex-col gap-2.5 text-[12.5px] text-ink-muted">
          <LegendRow color="bg-mastered" value={overall.mastered} label="maîtrisées" />
          <LegendRow color="bg-progress" value={overall.inProgress} label="en cours" />
          <LegendRow color="bg-locked-200" value={overall.upcoming} label="à venir" />
        </ul>
      </div>
      <p className="border-t border-divider pt-3.5 text-xs leading-relaxed text-ink-subtle">
        {overall.weakestDomain ? (
          <>
            Domaine le plus faible :{' '}
            <span className="font-semibold text-ink">{overall.weakestDomain.name}</span>
          </>
        ) : (
          'Aucun domaine commencé pour l’instant : ton chemin te dit par où commencer.'
        )}
      </p>
      {/* Le graphe, identite de Racine, a un toucher de l'espace de travail (Gauthier, 3 novembre 2026). */}
      <Link
        to="/parcours?onglet=graphe"
        className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-semibold text-accent hover:text-accent-600"
      >
        Voir mon graphe
        <IconArrowRight size={14} />
      </Link>
    </Card>
  )
}

function LegendRow({ color, value, label }: { color: string; value: number; label: string }) {
  return (
    <li className="flex items-center gap-2">
      <span className={cn('h-2 w-2 rounded-sm', color)} aria-hidden />
      {value} {label}
    </li>
  )
}

function NextLessonCard({ booking }: { booking: ReturnType<typeof useBookings>['next'] }) {
  return (
    <Card>
      <CardTitle>Prochain cours</CardTitle>
      {booking ? (
        <>
          <p className="mb-4 text-[12.5px] leading-relaxed text-ink-subtle">
            Ton prof voit ton graphe et prépare la séance.
          </p>
          <div className="mb-3 flex items-center gap-3 rounded-xl border border-divider px-3.5 py-3">
            <Avatar
              initials={initials(booking.teacher.prenom, booking.teacher.nom_court.slice(-2))}
              tone="neutral"
              size="md"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-semibold leading-snug text-ink">
                {booking.teacher.nom_court} · {formatWeekday(booking.slot.start_at)}{' '}
                {formatHour(booking.slot.start_at)}
              </p>
              <p className="truncate text-[11.5px] leading-relaxed text-ink-faint">
                {booking.skill ? booking.skill.label : 'Séance générale'} ·{' '}
                {booking.slot.duree_min} min · {formatEuros(booking.slot.prix_eur)}
              </p>
            </div>
            <IconVideo size={18} className="shrink-0 text-ink-faint" />
          </div>
          {seanceOuverte(booking.slot.start_at, booking.slot.duree_min) && (
            <ButtonLink to={`/seance/${booking.slot.id}`} fullWidth className="mb-2">
              Séance en direct
            </ButtonLink>
          )}
          <ButtonLink to="/cours" variant="secondary" fullWidth>
            Voir le calendrier
          </ButtonLink>
        </>
      ) : (
        <>
          <p className="mb-4 text-[12.5px] leading-relaxed text-ink-subtle">
            Aucun cours réservé. Le professeur reçoit ton graphe et prépare la séance sur tes
            lacunes.
          </p>
          <ButtonLink to="/cours" variant="secondary" fullWidth>
            Réserver un cours
          </ButtonLink>
        </>
      )}
    </Card>
  )
}

/** Petit rappel visuel des cartes mentales, utilise par la liste des cartes. */
export function MindmapGlyph({ className }: { className?: string }) {
  return <IconMindmap size={18} className={cn('text-accent', className)} />
}

/** Badge de domaine, partage avec l'ecran parcours. */
export function DomainBadge({ name }: { name: string }) {
  return <Badge tone="neutral">{name}</Badge>
}
