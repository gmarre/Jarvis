import { Link } from 'react-router-dom'

import { estSupposee } from '@/lib/placement'
import { getDependents, getExercisesForSkill, getFlashcardsForSkill, getMindmap, getSkill, getSuperForSkill } from '@/content'
import { cn } from '@/lib/cn'
import { statusOf, type ProgressMap } from '@/lib/dag'
import { MOTS } from '@/lib/mots'
import { attendEpreuve, libelleNiveau, type Niveau } from '@/lib/maitrise'
import { epreuveDe } from '@/lib/super'
import type { SuperAttempt } from '@/types/domain'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import type { Skill } from '@/types/content'
import { NiveauMaitrise } from '@/components/ui/NiveauMaitrise'

// Panneau de detail d'une competence (maquette 1i, colonne de droite).
// Il repond a la seule question qui compte pour l'eleve : pourquoi celle-la, et
// qu'est-ce que ca debloque.

interface SkillDetailPanelProps {
  skill: Skill
  progress: ProgressMap
  /** Passages des super exercices de l'eleve. */
  passagesSuper: SuperAttempt[]
  isRootGap: boolean
  onStart: (skillId: string) => void
  /** Nom du professeur qui verra ce meme graphe, si un cours est prevu. */
  teacherName?: string | null
  className?: string
}

export function SkillDetailPanel({
  skill,
  progress,
  passagesSuper,
  isRootGap,
  onStart,
  teacherName,
  className,
}: SkillDetailPanelProps) {
  const status = statusOf(progress, skill.id)
  const entry = progress[skill.id]
  const exercises = getExercisesForSkill(skill.id)
  const mindmap = getMindmap(skill.mindmap_id)
  const dependants = getDependents(skill.id)
  const ouvre = dependants
    .slice(0, 2)
    .map((id) => getSkill(id))
    .filter((s): s is Skill => !!s)
  const supers = getSuperForSkill(skill.id)
  const superEx = supers[0]
  const epreuve = epreuveDe(
    supers.map((sx) => sx.id),
    passagesSuper,
  )
  const pourAcquerir = entry ? attendEpreuve(entry, epreuve) : false

  const missingPrerequisites = skill.prerequisites.filter(
    (id) => statusOf(progress, id) !== 'mastered',
  )

  return (
    <aside className={cn('rounded-panel border border-line bg-surface p-5 sm:p-6', className)}>
      {isRootGap ? (
        <Badge tone="accent" className="mb-3">
          {MOTS.aDebloquer}
        </Badge>
      ) : (
        <StatusBadge status={status} className="mb-3" />
      )}

      <h2 className="font-display text-[19px] font-medium leading-snug text-ink">{skill.label}</h2>
      {/* Ni la classe ni « dont dépendent 254 compétences » chez l'eleve (audit
          UX) : le nom de ce qu'elle ouvre parle, le nombre ecrase. */}
      <p className="mt-2 text-[12.5px] leading-relaxed text-ink-subtle">{skill.description}.</p>
      {ouvre.length > 0 && (
        <p className="mb-5 mt-1.5 text-[12.5px] leading-relaxed text-ink-subtle">
          {MOTS.tuEnAsBesoinPour} : {ouvre.map((s) => s.label).join(', ')}
          {dependants.length > ouvre.length && '…'}
        </p>
      )}
      {ouvre.length === 0 && <div className="mb-5" />}

      <dl className="mb-5 flex flex-col gap-2.5">
        <DetailRow
          label="Maîtrise"
          value={
            <span className="inline-flex items-center gap-2">
              <NiveauMaitrise niveau={entry?.niveau ?? 0} />
              {entry?.niveau ?? 0} / 5, {libelleNiveau((entry?.niveau ?? 0) as Niveau).toLowerCase()}
              {/* D2 du 10 novembre 2026 : le sans-faute n'ouvre plus le 5, c'est une etoile. */}
              {epreuve.sansFaute && (
                <span className="text-[11.5px] font-normal text-ink-faint" title="Grand problème réussi sans faute du premier coup">
                  ★ sans-faute
                </span>
              )}
              {estSupposee(entry) && <span className="text-[11.5px] font-normal text-ink-faint">supposée au test de départ</span>}
            </span>
          }
          tone={status === 'mastered' ? 'text-mastered' : 'text-progress'}
        />
        <DetailRow
          label="Exercices"
          value={exercises.length > 0 ? `${exercises.length} disponibles` : 'à venir'}
          tone="text-ink"
        />
        <DetailRow
          label="Leçon"
          value={mindmap ? '1 liée' : 'aucune'}
          tone="text-ink"
        />
        <DetailRow
          label="Prérequis"
          value={
            missingPrerequisites.length === 0
              ? 'Tous acquis'
              : `${missingPrerequisites.length} manquant${missingPrerequisites.length > 1 ? 's' : ''}`
          }
          tone={missingPrerequisites.length === 0 ? 'text-mastered' : 'text-progress'}
          last
        />
      </dl>

      {missingPrerequisites.length > 0 && (
        <div className="mb-4 rounded-card border border-divider bg-canvas p-3.5">
          <p className="mb-2 text-[11.5px] font-semibold text-ink-muted">À travailler avant</p>
          <ul className="flex flex-col gap-1.5">
            {missingPrerequisites.map((id) => {
              const prerequisite = getSkill(id)
              if (!prerequisite) return null
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onStart(id)}
                    className="text-left text-[12.5px] font-medium text-accent hover:text-accent-600"
                  >
                    {prerequisite.label}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {exercises.length > 0 && status !== 'locked' ? (
        <Button fullWidth onClick={() => onStart(skill.id)} className="mb-2.5">
          Travailler cette compétence
        </Button>
      ) : (
        <Button variant="disabled" fullWidth disabled className="mb-2.5">
          {exercises.length === 0 ? 'Exercices bientôt disponibles' : 'Verrouillé'}
        </Button>
      )}

      {mindmap && (
        <ButtonLink to={`/cartes/${mindmap.id}`} variant="secondary" fullWidth>
          Revoir la leçon
        </ButtonLink>
      )}

      {/* Epreuve finale (decision de Gauthier du 20 octobre 2026) : au niveau 3,
          c'est elle qui fait acquerir la competence. */}
      {superEx && pourAcquerir && (
        <ButtonLink to={`/super/${superEx.id}`} fullWidth className="mt-2.5">
          {`${MOTS.GrandProbleme} : pour acquérir la compétence`}
        </ButtonLink>
      )}

      {getFlashcardsForSkill(skill.id).length > 0 && status !== 'locked' && (
        <ButtonLink to={`/defi/${skill.id}`} variant="secondary" fullWidth className="mt-2.5">
          Cartes défi ({getFlashcardsForSkill(skill.id).length})
        </ButtonLink>
      )}

      {teacherName && (
        <p className="mt-5 border-t border-divider pt-4 text-[11.5px] leading-relaxed text-ink-faint">
          Vue professeur : {teacherName} voit ce même graphe avant votre prochain cours.{' '}
          <Link to="/cours" className="font-semibold text-accent">
            Calendrier
          </Link>
        </p>
      )}
    </aside>
  )
}

function DetailRow({
  label,
  value,
  tone,
  last,
}: {
  label: string
  value: React.ReactNode
  tone: string
  last?: boolean
}) {
  return (
    <div
      className={cn(
        'flex items-baseline justify-between gap-3 text-[12.5px] font-medium text-ink-muted',
        !last && 'border-b border-divider pb-2.5',
      )}
    >
      <dt>{label}</dt>
      <dd className={cn('font-semibold', tone)}>{value}</dd>
    </div>
  )
}
