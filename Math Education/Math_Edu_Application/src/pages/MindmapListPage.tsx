import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { mindmaps, getSkill, levelRank } from '@/content'
import { cn } from '@/lib/cn'
import { statusOf } from '@/lib/dag'
import { relativeDays } from '@/lib/format'
import { COULEURS_DOMAINES } from '@/lib/couleurs'
import { NOM_COURT } from '@/lib/grapheVues'
import { MOTS } from '@/lib/mots'
import { normaliser } from '@/lib/recherche'
import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { ARevoir } from '@/components/cartes/ARevoir'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, Level } from '@/components/ui/Misc'
import { ProgressBar } from '@/components/ui/Progress'
import { IconChevronRight, IconMindmap, IconSearch } from '@/components/ui/icons'
import { useAuthenticatedSession } from '@/state/session'
import { useDailyPlan } from '@/state/usePlan'

// Liste des cartes mentales. C'est l'onglet « Leçons » de la navigation
// (lib/mots.ts) : les lecons du jour d'abord, puis le reste de la bibliotheque.
// La recherche dans tout le contenu part d'ici, depuis que la loupe a quitte
// l'en-tete (audit UX, Q11).

export default function MindmapListPage() {
  const { session } = useAuthenticatedSession()
  const plan = useDailyPlan()

  const dueSkillIds = new Set(plan.reviews.map((review) => review.skill.id))

  // Dans l'ordre du programme, par la premiere classe que couvre la carte : le
  // contenu est range par identifiant, ce qui mettrait une carte de CM1 avant
  // une carte de CP.
  const ordered = [...mindmaps].sort(
    (a, b) =>
      Math.min(...a.school_levels.map(levelRank)) - Math.min(...b.school_levels.map(levelRank)) ||
      a.id.localeCompare(b.id),
  )

  const cards = ordered.map((mindmap) => {
    const skills = mindmap.skill_ids
      .map((id) => getSkill(id))
      .filter((skill): skill is NonNullable<typeof skill> => Boolean(skill))
    const mastered = skills.filter(
      (skill) => statusOf(session.progress, skill.id) === 'mastered',
    ).length
    const due = skills.filter((skill) => dueSkillIds.has(skill.id)).length
    const nextReview = skills
      .map((skill) => session.progress[skill.id]?.next_review_at)
      .filter((date): date is string => Boolean(date))
      .sort()[0]

    return { mindmap, skills, mastered, due, nextReview }
  })

  // Filtres (sprint C8) : un domaine, et des mots cherches dans le titre de la
  // carte et les competences qu'elle couvre.
  const [domaine, setDomaine] = useState<string | null>(null)
  const [texte, setTexte] = useState('')
  const domainesPresents = useMemo(() => [...new Set(mindmaps.map((m) => m.domain))].sort(), [])
  const termes = normaliser(texte).split(' ').filter(Boolean)
  const filtrees = cards.filter((card) => {
    if (domaine && card.mindmap.domain !== domaine) return false
    if (termes.length === 0) return true
    const contenu = normaliser([card.mindmap.title, ...card.skills.map((s) => s.label)].join(' '))
    return termes.every((t) => contenu.includes(t))
  })
  const filtre = domaine !== null || termes.length > 0

  const dueCards = filtrees.filter((card) => card.due > 0)
  const otherCards = filtrees.filter((card) => card.due === 0)

  return (
    <AppShell>
      <PageBody>
        <PageHeader
          title={MOTS.lecons}
          subtitle="Une leçon par groupe de compétences, en carte mentale. La revoir au bon moment, c'est ce qui l'ancre."
          actions={
            <ButtonLink to="/recherche" variant="secondary" size="sm">
              <IconSearch size={16} />
              Tout rechercher
            </ButtonLink>
          }
        />

        {plan.needsPlacement && (
          <Card tone="dashed" className="mb-6 py-10">
            <EmptyState
              title="Aucune leçon à revoir pour l'instant"
              description="Les leçons à revoir arrivent au fur et à mesure que tu réussis des compétences."
              action={
                <ButtonLink to="/test" size="lg">
                  Faire le test de départ
                </ButtonLink>
              }
            />
          </Card>
        )}

        {!plan.needsPlacement && <ARevoir rappels={plan.reviews} className="mb-6" />}

        <div className="mb-6 flex flex-col gap-3">
          <div className="relative">
            <label htmlFor="filtre-cartes" className="sr-only">
              Chercher une leçon
            </label>
            <IconSearch size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
            <input
              id="filtre-cartes"
              type="search"
              value={texte}
              onChange={(event) => setTexte(event.target.value)}
              placeholder="Chercher une leçon ou une compétence"
              className="min-h-[46px] w-full rounded-card border border-line bg-surface pl-10 pr-4 text-[14px] text-ink outline-none placeholder:text-ink-faint focus:border-accent focus:ring-2 focus:ring-accent-100"
            />
          </div>
          <ul className="flex flex-wrap gap-2" aria-label="Domaines">
            <li>
              <button
                type="button"
                aria-pressed={domaine === null}
                onClick={() => setDomaine(null)}
                className={cn(
                  'min-h-[40px] rounded-full border px-3.5 text-[12.5px] font-semibold transition',
                  domaine === null ? 'border-ink bg-ink text-on-ink' : 'border-line bg-surface text-ink-muted hover:bg-muted',
                )}
              >
                Tous
              </button>
            </li>
            {domainesPresents.map((d) => (
              <li key={d}>
                <button
                  type="button"
                  aria-pressed={domaine === d}
                  onClick={() => setDomaine(domaine === d ? null : d)}
                  className={cn(
                    'inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 text-[12.5px] font-semibold transition',
                    domaine === d ? 'border-ink bg-ink text-on-ink' : 'border-line bg-surface text-ink-muted hover:bg-muted',
                  )}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: COULEURS_DOMAINES[d] }} aria-hidden />
                  {NOM_COURT[d] ?? d}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {filtre && filtrees.length === 0 && (
          <Card tone="flat" className="mb-6">
            <p className="text-[13px] leading-relaxed text-ink-subtle">
              Aucune leçon ne correspond. Essaie un autre mot, ou{' '}
              <Link to={`/recherche?q=${encodeURIComponent(texte)}`} className="font-semibold text-accent">
                cherche dans tout le cours
              </Link>
              .
            </p>
          </Card>
        )}

        {dueCards.length > 0 && (
          <section className="mb-8">
            <h2 className="mb-3 font-display text-[17px] font-medium text-ink">
              À revoir aujourd'hui
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {dueCards.map((card) => (
                <MindmapCard key={card.mindmap.id} {...card} highlighted />
              ))}
            </div>
          </section>
        )}

        {otherCards.length > 0 && (
          <section>
            <h2 className="mb-3 font-display text-[17px] font-medium text-ink">
              {filtre ? `${filtrees.length} leçon${filtrees.length > 1 ? 's' : ''}` : 'Toutes les leçons'}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {otherCards.map((card) => (
                <MindmapCard key={card.mindmap.id} {...card} />
              ))}
            </div>
          </section>
        )}
      </PageBody>
    </AppShell>
  )
}

interface MindmapCardProps {
  mindmap: (typeof mindmaps)[number]
  skills: NonNullable<ReturnType<typeof getSkill>>[]
  mastered: number
  due: number
  nextReview?: string
  highlighted?: boolean
}

function MindmapCard({
  mindmap,
  skills,
  mastered,
  due,
  nextReview,
  highlighted,
}: MindmapCardProps) {
  const levels = mindmap.school_levels

  return (
    <Link
      to={`/cartes/${mindmap.id}`}
      className={cn(
        'group flex flex-col rounded-panel border bg-surface p-5 transition hover:shadow-card',
        highlighted ? 'border-accent shadow-accent' : 'border-line',
      )}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <span
          className={cn(
            'grid h-10 w-10 shrink-0 place-items-center rounded-xl',
            highlighted ? 'bg-accent-50 text-accent' : 'bg-muted text-ink-muted',
          )}
        >
          <IconMindmap size={20} />
        </span>
        {due > 0 ? (
          <Badge tone="accent">
            {due} à revoir
          </Badge>
        ) : (
          <Badge tone="neutral">{skills.length} compétences</Badge>
        )}
      </div>

      <h3 className="font-display text-[16px] font-medium leading-snug text-ink">
        {mindmap.title}
      </h3>
      <p className="mt-1 text-[11.5px] text-ink-faint">
        {levels.map((level, index) => (
          <span key={level}>
            {index > 0 && ' · '}
            <Level value={level} />
          </span>
        ))}
      </p>

      <div className="mt-4">
        <div className="mb-1.5 flex items-baseline justify-between text-[11.5px] text-ink-subtle">
          <span>Compétences acquises</span>
          <span className="font-semibold text-ink-faint">
            {mastered} / {skills.length}
          </span>
        </div>
        <ProgressBar
          value={mastered}
          max={skills.length}
          label={`${mindmap.title} : ${mastered} sur ${skills.length}`}
        />
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-divider pt-3.5">
        <span className="text-[11.5px] text-ink-faint">
          {due > 0
            ? 'Échéance atteinte'
            : nextReview
              ? `Prochaine révision ${relativeDays(nextReview)}`
              : 'Pas encore programmée'}
        </span>
        <IconChevronRight
          size={16}
          className="text-locked-200 transition group-hover:text-accent"
        />
      </div>
    </Link>
  )
}
