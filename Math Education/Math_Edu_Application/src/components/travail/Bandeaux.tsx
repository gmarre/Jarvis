import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { domains, getDependents, getSkill } from '@/content'
import { cn } from '@/lib/cn'
import { COULEURS_DOMAINES } from '@/lib/couleurs'
import { domainProgress, isCleared } from '@/lib/dag'
import { formatHour } from '@/lib/format'
import { compte, MOTS } from '@/lib/mots'
import { seanceOuverte } from '@/lib/seance'
import { prochainJourDeTravail, texteFlamme } from '@/lib/serie'
import { evenementsAVenir, semaineDeTravail, type TypeEvenement } from '@/lib/tableauDeBord'
import { adresseEtapeControle, adresseRappel, type ProchainPas, type RappelDuJour } from '@/lib/prochainPas'
import { echeance, titreDesChapitres } from '@/lib/revisionCiblee'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, CardTitle, SectionLabel } from '@/components/ui/Card'
import { Level } from '@/components/ui/Misc'
import { NiveauMaitrise } from '@/components/ui/NiveauMaitrise'
import { IconCheck, IconChevronRight, IconStreak } from '@/components/ui/icons'
import { useAuthenticatedSession } from '@/state/session'
import { useSeanceEnCours } from '@/state/useSeanceEnCours'
import { useBookings } from '@/state/useBookings'
import type { DailyPlan } from '@/state/usePlan'
import type { SchoolLevel } from '@/types/content'
import type { Niveau } from '@/lib/maitrise'

// Les quatre bandeaux de /travail (audit UX, AUDIT_UX.md §3 ; maquette et
// etats dans _travail/audit_ux/09_arbitrage.md §3.2 et §3.3) : flammes,
// controle, a debloquer, domaines. Un bandeau qui se touche mene quelque
// part ; celui des flammes ne se touche pas, il n'a donc pas de chevron.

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

/** 1. Les flammes, a la semaine : une par jour travaille, du lundi au dimanche. */
export function BandeauFlammes() {
  const { session } = useAuthenticatedSession()
  const dates = useMemo(() => session.attempts.map((a) => a.created_at), [session.attempts])
  const maintenant = new Date()
  const jours = semaineDeTravail(dates, maintenant)
  const { titre, message } = texteFlamme(dates, session.profile.rythme_jours, maintenant)
  const allumee = jours.some((j) => j.travaille)

  return (
    <Bandeau label="Mes flammes">
      <div className="flex items-center gap-3">
        <IconStreak size={20} className={cn('shrink-0', allumee ? 'text-flamme' : 'text-ink-faint')} />
        <p className="min-w-0 flex-1 text-[14px] font-semibold leading-snug text-ink">
          {titre}
          {/* Sur ordinateur, la place permet la phrase qui accompagne le compte. */}
          <span className="hidden text-[12.5px] font-normal text-ink-subtle lg:block">{message}</span>
        </p>
      </div>
      <ol className="mt-2 grid grid-cols-7 gap-1.5" aria-label="Cette semaine">
        {jours.map((j, i) => (
          <li key={i} className="flex flex-col items-center gap-1">
            <span
              aria-hidden
              className={cn(
                'grid h-5 w-full max-w-[30px] place-items-center rounded-md lg:h-8 lg:max-w-[48px]',
                j.travaille ? 'bg-flamme-50' : 'bg-muted',
                j.futur && 'opacity-50',
                j.aujourdhui && !j.travaille && 'ring-1 ring-inset ring-flamme',
              )}
            >
              {j.travaille && <IconStreak size={12} className="text-flamme" />}
            </span>
            <span className={cn('text-[10.5px] font-semibold leading-none', j.aujourdhui ? 'text-ink' : 'text-ink-subtle')}>
              {j.lettre}
              <span className="sr-only">{j.travaille ? ', travaillé' : j.futur ? ', à venir' : j.aujourdhui ? ", aujourd'hui" : ', repos'}</span>
            </span>
          </li>
        ))}
      </ol>
    </Bandeau>
  )
}

const JOUR_COURT = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric' })
const jourDe = (jour: string) => {
  const [y, m, j] = jour.split('-').map(Number)
  return JOUR_COURT.format(new Date(y, m - 1, j))
}

/**
 * 2. Le controle, en une ligne meme sans controle (« Un contrôle bientôt ? ») :
 * c'est la seule facon pour un enfant de decouvrir la fonction. Passent
 * devant : le cours qui commence (college), puis l'echeance la plus proche,
 * controle et devoir confondus.
 */
export function BandeauControle({
  plan,
  prochainCours,
  primaire,
}: {
  plan: DailyPlan
  prochainCours: ReturnType<typeof useBookings>['next']
  primaire: boolean
}) {
  const controle = plan.controle
  const devoir = plan.devoirs[0] ?? null

  if (!primaire && prochainCours && seanceOuverte(prochainCours.slot.start_at, prochainCours.slot.duree_min)) {
    const commence = new Date(prochainCours.slot.start_at).getTime() <= Date.now()
    return (
      <Bandeau vers={`/seance/${prochainCours.slot.id}`} className="border-accent-100 bg-accent-50">
        <p className="text-[14px] font-semibold leading-snug text-accent-700">
          {commence ? 'Ton cours a commencé' : `Ton cours commence à ${formatHour(prochainCours.slot.start_at)}`}
        </p>
        <p className="mt-0.5 truncate text-[12.5px] text-ink-subtle">{prochainCours.teacher.nom_court}</p>
      </Bandeau>
    )
  }

  const devoirAvant = devoir && (!controle || devoir.echeance < controle.controle.date_controle)
  if (devoir && devoirAvant && !(controle && controle.aujourdhui.length > 0)) {
    return (
      <Bandeau vers="/parcours" className="border-accent-100 bg-accent-50">
        <p className="truncate text-[14px] font-semibold leading-snug text-accent-700">
          Devoir pour {jourDe(devoir.echeance)} : {getSkill(devoir.skill_id)?.label ?? devoir.skill_id}
        </p>
        <p className="mt-0.5 text-[12.5px] text-ink-subtle">De la part de ton professeur</p>
      </Bandeau>
    )
  }

  if (controle) {
    const total = controle.competences.length
    const aFaire = controle.aujourdhui.length > 0
    return (
      <Bandeau vers="/parcours?onglet=controle" className={aFaire ? 'border-accent-100 bg-accent-50' : undefined}>
        <p className={cn('text-[14px] font-semibold leading-snug', aFaire ? 'text-accent-700' : 'text-ink')}>
          Contrôle {jourDe(controle.controle.date_controle)} · {echeance(controle.joursRestants)}
        </p>
        <p className="mt-0.5 truncate text-[12.5px] text-ink-subtle">
          {controle.pretes} sur {total} prête{controle.pretes > 1 ? 's' : ''} ·{' '}
          {aFaire ? titreDesChapitres(controle.controle.chapitres) : 'Prêt pour aujourd’hui'}
        </p>
      </Bandeau>
    )
  }

  return (
    <Bandeau vers="/parcours?onglet=controle&nouveau=1">
      <p className="flex items-baseline justify-between gap-3 text-[14px] font-semibold text-ink">
        Un contrôle bientôt ?
        <span className="shrink-0 text-[12.5px] font-semibold text-accent">Dis-le ici</span>
      </p>
    </Bandeau>
  )
}

const minusculeInitiale = (texte: string) => texte.charAt(0).toLowerCase() + texte.slice(1)

/** « 2 rappels puis 6 exercices » : ce que fera le bouton, sans minutes. */
function reste(pas: ProchainPas, exercices: number): string {
  const morceaux = [
    pas.rappels.length > 0 ? compte(pas.rappels.length, 'rappel') : null,
    pas.travailAFaire ? (pas.etat === 'super' ? 'le grand problème' : compte(exercices, 'exercice')) : null,
  ].filter(Boolean)
  return morceaux.join(' puis ')
}

/** 3. Une seule competence a debloquer, ou ce qui en tient lieu (controle, fin, contenu). */
export function BandeauADebloquer({ plan }: { plan: DailyPlan }) {
  const { session } = useAuthenticatedSession()
  const { pas } = plan
  const skill = plan.priority

  if (pas.journeeFinie) {
    return (
      <Bandeau label="Fin de la journée" className="border-mastered-200 bg-mastered-50">
        <p className="text-[15px] font-semibold leading-snug text-mastered-900">C’est fini pour aujourd’hui.</p>
        <p className="mt-0.5 text-[13px] text-mastered-900/80">
          La suite t’attend {prochainJourDeTravail(session.profile.jours_travail)}.
        </p>
        {skill && (
          <p className="mt-2.5 flex items-center gap-2 text-[12.5px] text-ink-subtle">
            <NiveauMaitrise niveau={(session.progress[skill.id]?.niveau ?? 0) as Niveau} />
            <span className="min-w-0 truncate">{skill.label}</span>
          </p>
        )}
      </Bandeau>
    )
  }

  if (pas.etat === 'contenu') {
    const prochaine = plan.rootGaps[0]
    return (
      <Bandeau label="Les exercices arrivent">
        <SectionLabel className="mb-1">Les exercices arrivent bientôt</SectionLabel>
        <p className="text-[13px] leading-relaxed text-ink-subtle">
          {prochaine ? `« ${prochaine.label} » est en cours d’écriture. ` : ''}En attendant, revois ta leçon.
        </p>
      </Bandeau>
    )
  }

  if (!skill) {
    // Tout est acquis jusqu'ici : il ne reste que des rappels.
    return (
      <Bandeau label="Aujourd'hui">
        <SectionLabel className="mb-1">Aujourd’hui</SectionLabel>
        <p className="text-[14px] font-semibold text-ink">{reste(pas, 0) || 'Rien de prévu'}</p>
      </Bandeau>
    )
  }

  // Le controle passe avant : la competence attend, rien a toucher.
  if (pas.etat === 'controle') {
    return (
      <Bandeau label="Ensuite">
        <p className="text-[13px] leading-snug text-ink-subtle">
          Ensuite : <span className="font-semibold text-ink">{skill.label}</span>
        </p>
      </Bandeau>
    )
  }

  // Ce dont elle est le prerequis direct, un seul, sans classe ni « Débloque
  // 254 » (audit UX) : une ligne, pour que tout tienne a 360 x 640.
  const pour = getDependents(skill.id)
    .map((id) => getSkill(id)?.label)
    .filter((l): l is string => Boolean(l))
    .slice(0, 3)
    .map(minusculeInitiale)
  const autres = Math.max(0, plan.rootGaps.filter((s) => s.id !== skill.id).length)
  const ligne = reste(pas, plan.priorityExerciseCount)

  return (
    <div className="flex flex-col gap-1.5">
      <Bandeau vers={`/parcours?onglet=graphe&competence=${skill.id}`} label={`${MOTS.aDebloquer} : ${skill.label}`}>
        <SectionLabel className="mb-1">
          {pas.etat === 'super' ? 'Dernière marche : le grand problème' : pas.etat === 'devoir' ? 'Pour ton devoir' : MOTS.aDebloquer}
        </SectionLabel>
        <p className="font-display text-[18px] font-medium leading-tight text-ink">{skill.label}</p>
        {pour.length > 0 && (
          <p className="mt-0.5 truncate text-[12.5px] leading-snug text-ink-subtle lg:whitespace-normal">
            {MOTS.tuEnAsBesoinPour} : <span className="lg:hidden">{pour[0]}</span>
            <span className="hidden lg:inline">{pour.join(', ')}</span>
          </p>
        )}
        <div className="mt-1 flex items-center gap-3">
          {ligne && <p className="text-[12.5px] font-semibold text-ink-muted">{ligne}</p>}
          <NiveauMaitrise
            niveau={(session.progress[skill.id]?.niveau ?? 0) as Niveau}
            className="ml-auto hidden lg:inline-flex"
          />
        </div>
      </Bandeau>
      {autres > 0 && (
        <Link
          to="/parcours"
          className="flex min-h-[44px] items-center justify-between rounded-xl px-4 text-[12.5px] font-semibold text-ink-muted hover:bg-muted lg:hidden"
        >
          Puis {compte(autres, 'autre')} à débloquer
          <IconChevronRight size={16} className="text-ink-faint" />
        </Link>
      )}
    </div>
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
 * La barre d'action : un seul bouton plein, toujours au meme endroit (fixee
 * au-dessus des onglets au telephone, sous le bandeau 3 sur ordinateur), et
 * « Ma leçon » en contour quand l'etape a une carte mentale. La journee
 * finie, le bouton passe en contour : « Continuer quand même », jamais plein.
 */
export function BarreAction({ pas, lecon }: { pas: ProchainPas; lecon: string | null }) {
  return (
    <div className="fixed inset-x-0 bottom-[calc(63px+max(12px,env(safe-area-inset-bottom)))] z-10 flex gap-2.5 border-t border-divider bg-canvas/95 px-5 py-2.5 backdrop-blur md:static md:z-auto md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
      {lecon && pas.etat !== 'contenu' && (
        <ButtonLink to={`/cartes/${lecon}`} variant="secondary" size="lg" className="min-h-[56px] shrink-0 px-4">
          Ma leçon
        </ButtonLink>
      )}
      <ButtonLink
        to={pas.adresse}
        data-prochain-pas=""
        variant={pas.journeeFinie ? 'secondary' : 'primary'}
        size="lg"
        className="min-h-[56px] flex-1 whitespace-nowrap px-3"
      >
        {pas.libelle}
      </ButtonLink>
    </div>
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

// --- Ordinateur seulement : ce que la largeur permet de montrer en plus ---------------
//
// Gauthier, 7 novembre 2026 : sur ordinateur, la colonne du telephone laissait
// l'ecran vide. Rien de neuf a decider : le detail des bandeaux (la seance du
// bouton, les competences suivantes, les sept jours), sans second bouton plein.

const LIGNE = 'flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 text-[13px] transition hover:bg-muted'

function Puce({ faite }: { faite: boolean }) {
  return faite ? (
    <span aria-hidden className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-mastered text-on-accent">
      <IconCheck size={12} />
    </span>
  ) : (
    <span aria-hidden className="h-5 w-5 shrink-0 rounded-full border-2 border-locked-200" />
  )
}

const LIBELLE_RAPPEL: Record<RappelDuJour['kind'], string> = {
  controle: 'Rappel',
  defi: 'Cartes défi',
  carte: 'Leçon à relire',
}

/** Ce que fera le bouton, dans l'ordre : la seance du jour. */
export function SeanceDuJour({ plan, className }: { plan: DailyPlan; className?: string }) {
  const { pas } = plan
  const skill = plan.priority
  if (plan.needsPlacement) return null

  return (
    <Card className={className}>
      <CardTitle>Ta séance d’aujourd’hui</CardTitle>
      <ol className="flex flex-col gap-0.5">
        {pas.etat === 'controle' &&
          (plan.controle?.aujourdhui ?? []).map((e, i) => (
            <li key={i}>
              <Link to={adresseEtapeControle(e)} className={LIGNE}>
                <Puce faite={false} />
                <span className="min-w-0 flex-1 truncate">
                  <span className="font-semibold text-ink">
                    {e.kind === 'defis' ? 'Cartes défi' : e.kind === 'super' ? MOTS.GrandProbleme : 'Exercices'}
                  </span>
                  <span className="text-ink-subtle"> · {e.kind === 'super' ? e.superExercise.title : e.skill.label}</span>
                </span>
              </Link>
            </li>
          ))}
        {pas.etat !== 'controle' && pas.rappelsFaits > 0 && (
          <li className={cn(LIGNE, 'hover:bg-transparent')}>
            <Puce faite />
            <span className="text-ink-subtle">
              {pas.rappelsFaits === 1 ? '1 rappel fait' : `${pas.rappelsFaits} rappels faits`}
            </span>
          </li>
        )}
        {pas.etat !== 'controle' &&
          pas.rappels.map((r) => (
            <li key={`${r.kind}-${r.skill.id}`}>
              <Link to={adresseRappel(r)} className={LIGNE}>
                <Puce faite={false} />
                <span className="min-w-0 flex-1 truncate">
                  <span className="font-semibold text-ink">{r.verification ? 'Vérification' : LIBELLE_RAPPEL[r.kind]}</span>
                  <span className="text-ink-subtle"> · {r.skill.label}</span>
                </span>
              </Link>
            </li>
          ))}
        {pas.etat !== 'controle' && skill && pas.etat !== 'contenu' && (
          <li>
            <Link to={pas.continuer} className={LIGNE}>
              <Puce faite={!pas.travailAFaire} />
              <span className="min-w-0 flex-1 truncate">
                <span className={cn('font-semibold', pas.travailAFaire ? 'text-ink' : 'text-ink-subtle')}>
                  {pas.etat === 'super' ? MOTS.GrandProbleme : compte(plan.priorityExerciseCount, 'exercice')}
                </span>
                <span className="text-ink-subtle"> · {skill.label}</span>
              </span>
            </Link>
          </li>
        )}
      </ol>
      <p className="mt-3 border-t border-divider pt-3 text-[12px] leading-relaxed text-ink-subtle">
        {pas.journeeFinie
          ? 'Tout est fait pour aujourd’hui. Ce que tu as appris revient de plus en plus espacé : c’est ce qui le fait tenir.'
          : 'Trois rappels au plus par séance : les autres attendent les jours suivants, sans rien perdre.'}
      </p>
    </Card>
  )
}

/** Les competences a debloquer apres celle du jour, dans l'ordre. */
export function EnsuiteCard({ plan, className }: { plan: DailyPlan; className?: string }) {
  const suivantes = plan.rootGaps.filter((s) => s.id !== plan.priority?.id)
  if (plan.needsPlacement || suivantes.length === 0) return null
  return (
    <Card className={className}>
      <CardTitle
        action={
          <Link to="/parcours" className="text-xs font-semibold text-accent hover:text-accent-600">
            Mon chemin
          </Link>
        }
      >
        À débloquer ensuite
      </CardTitle>
      <ol className="flex flex-col gap-0.5">
        {suivantes.slice(0, 5).map((s, i) => (
          <li key={s.id}>
            <Link to={`/parcours?onglet=graphe&competence=${s.id}`} className={LIGNE}>
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold text-ink-muted">
                {i + 1}
              </span>
              <span className="min-w-0 flex-1 truncate font-medium text-ink">{s.label}</span>
            </Link>
          </li>
        ))}
      </ol>
      {suivantes.length > 5 && (
        <p className="mt-2 px-3 text-[12px] text-ink-subtle">Et {compte(suivantes.length - 5, 'autre')} après.</p>
      )}
    </Card>
  )
}

const PASTILLE: Record<TypeEvenement, string> = { controle: 'bg-progress', devoir: 'bg-accent', cours: 'bg-ink-subtle' }
const NATURE: Record<TypeEvenement, string> = { controle: 'Contrôle', devoir: 'Devoir', cours: 'Cours' }
const JOUR_LONG = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric' })

/** Contrôles, devoirs et cours (college) des sept jours a venir. */
export function SeptJoursCard({ primaire, className }: { primaire: boolean; className?: string }) {
  const { session } = useAuthenticatedSession()
  const { upcoming } = useBookings()
  const evenements = evenementsAVenir({
    maintenant: new Date(),
    controles: (session.controles ?? []).map((c) => ({ date_controle: c.date_controle, titre: titreDesChapitres(c.chapitres) })),
    devoirs: (session.devoirs ?? []).map((d) => ({
      echeance: d.echeance,
      titre: getSkill(d.skill_id)?.label ?? d.skill_id,
      skillId: d.skill_id,
      fait: isCleared(session.progress, d.skill_id),
    })),
    cours: primaire
      ? []
      : upcoming.map((b) => ({ debut: b.slot.start_at, titre: `${b.teacher.nom_court}${b.skill ? ` · ${b.skill.label}` : ''}` })),
  })

  return (
    <Card className={className}>
      <CardTitle>Dans les 7 jours</CardTitle>
      {evenements.length === 0 ? (
        <p className="text-[13px] leading-relaxed text-ink-subtle">
          Rien de prévu{primaire ? '' : ' : ni contrôle, ni devoir, ni cours'}.
        </p>
      ) : (
        <ul className="flex flex-col gap-0.5">
          {evenements.map((e, i) => (
            <li key={i}>
              <Link to={e.lien} className={LIGNE}>
                <span aria-hidden className={cn('h-2.5 w-2.5 shrink-0 rounded-full', PASTILLE[e.type])} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[11.5px] font-semibold capitalize text-ink-subtle">
                    {JOUR_LONG.format(e.jour)}
                    {e.heure && `, ${formatHour(e.heure.toISOString())}`}
                  </span>
                  <span className="block truncate font-semibold text-ink">
                    {NATURE[e.type]} : {e.titre}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
