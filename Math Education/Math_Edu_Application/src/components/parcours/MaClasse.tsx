import { useState } from 'react'
import { Link } from 'react-router-dom'

import { domains, levelRank } from '@/content'
import { cn } from '@/lib/cn'
import { domainProgress, estSupposee, isCleared, isExercisable, statusOf, type ProgressMap } from '@/lib/dag'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Level } from '@/components/ui/Misc'
import { ProgressBar } from '@/components/ui/Progress'
import type { SchoolLevel, Skill } from '@/types/content'

// « Ma classe » : par domaine, les competences de la classe de l'eleve,
// acquises ou a travailler (sprint C6, retour de Gauthier du 2 novembre 2026).
// Meme presentation a la fin du test d'entree : par domaine plutot qu'une
// seule lacune racine, qui ne disait rien du reste.

const VISIBLES = 4

interface MaClasseProps {
  progress: ProgressMap
  classe: SchoolLevel
  /** Ouvre le graphe du domaine ; sans lui, pas de bouton (fin du test d'entree). */
  onOuvrirGraphe?: (domainId: string) => void
  className?: string
}

export function MaClasse({ progress, classe, onOuvrirGraphe, className }: MaClasseProps) {
  const rang = levelRank(classe)
  const parDomaine = domains
    .map((domaine) => {
      const deLaClasse = domaine.skills.filter((s) => s.school_level === classe)
      const anterieures = domaine.skills.filter(
        (s) => levelRank(s.school_level) < rang && isExercisable(s.id) && !isCleared(progress, s.id),
      ).length
      return { domaine, deLaClasse, anterieures, stats: domainProgress(progress, domaine.id, classe) }
    })
    .filter((d) => d.deLaClasse.length > 0)
    // Le plus en retard d'abord : c'est la que le travail compte.
    .sort((a, b) => a.stats.ratio - b.stats.ratio)

  if (parDomaine.length === 0) {
    return (
      <Card tone="flat" className={className}>
        <p className="text-[13px] leading-relaxed text-ink-subtle">
          Le contenu de <Level value={classe} /> n'est pas encore écrit. Ton parcours s'appuie sur les classes
          précédentes.
        </p>
      </Card>
    )
  }

  return (
    <div className={cn('grid grid-cols-1 gap-4 md:grid-cols-2', className)}>
      {parDomaine.map(({ domaine, deLaClasse, anterieures, stats }) => {
        const acquises = deLaClasse.filter((s) => statusOf(progress, s.id) === 'mastered')
        const aTravailler = deLaClasse.filter((s) => statusOf(progress, s.id) !== 'mastered')
        return (
          <Card key={domaine.id}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <h3 className="font-display text-[17px] font-medium text-ink">{domaine.name}</h3>
              <span className="shrink-0 text-[12px] font-semibold text-ink-muted">
                {stats.mastered} / {stats.total}
              </span>
            </div>
            <ProgressBar
              value={stats.mastered}
              max={stats.total}
              className="mb-4"
              label={`${domaine.name} : ${stats.mastered} acquises sur ${stats.total}`}
            />
            {acquises.length > 0 && (
              <ListeCompetences titre="Acquises" competences={acquises} progress={progress} ton="acquise" />
            )}
            {aTravailler.length > 0 && (
              <ListeCompetences titre="À travailler" competences={aTravailler} progress={progress} ton="travail" />
            )}
            {anterieures > 0 && (
              <p className="mt-3 text-[11.5px] leading-relaxed text-ink-faint">
                Et {anterieures} compétence{anterieures > 1 ? 's' : ''} des classes précédentes à reprendre d'abord.
              </p>
            )}
            {onOuvrirGraphe && (
              <Button variant="secondary" size="sm" className="mt-4" onClick={() => onOuvrirGraphe(domaine.id)}>
                Voir le graphe
              </Button>
            )}
          </Card>
        )
      })}
    </div>
  )
}

function ListeCompetences({
  titre,
  competences,
  progress,
  ton,
}: {
  titre: string
  competences: Skill[]
  progress: ProgressMap
  ton: 'acquise' | 'travail'
}) {
  // Une classe compte jusqu'a 15 competences par domaine : les premieres
  // suffisent a se situer, le reste se deplie.
  const [deplie, setDeplie] = useState(false)
  const visibles = deplie ? competences : competences.slice(0, VISIBLES)
  return (
    <div className="mb-3">
      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">{titre}</p>
      <ul className="flex flex-col gap-1">
        {visibles.map((s) => {
          const statut = statusOf(progress, s.id)
          const ouvrable = ton === 'travail' && statut !== 'locked' && isExercisable(s.id)
          const pastille = (
            <span
              aria-hidden
              className={cn(
                'h-2 w-2 shrink-0 rounded-full',
                ton === 'acquise' ? 'bg-mastered' : statut === 'in_progress' ? 'bg-progress' : 'bg-locked-200',
              )}
            />
          )
          const texte = (
            <span className="min-w-0 flex-1 text-[12.5px] leading-snug text-ink-soft">
              {s.label}
              {ton === 'acquise' && estSupposee(progress[s.id]) && (
                <span className="text-ink-faint"> · supposée au test</span>
              )}
              {statut === 'locked' && <span className="text-ink-faint"> · après ses prérequis</span>}
            </span>
          )
          return (
            <li key={s.id}>
              {ouvrable ? (
                <Link
                  to={`/exercice/${s.id}`}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-2 transition hover:bg-canvas"
                >
                  {pastille}
                  {texte}
                </Link>
              ) : (
                <div className="flex min-h-[36px] items-center gap-2.5 px-2">
                  {pastille}
                  {texte}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {competences.length > VISIBLES && (
        <button
          type="button"
          aria-expanded={deplie}
          onClick={() => setDeplie(!deplie)}
          className="mt-1 min-h-[44px] px-2 text-[12px] font-semibold text-accent hover:text-accent-600"
        >
          {deplie ? 'Replier' : `Voir les ${competences.length - VISIBLES} autres`}
        </button>
      )}
    </div>
  )
}
