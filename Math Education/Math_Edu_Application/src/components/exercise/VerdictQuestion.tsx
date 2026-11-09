import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { RichText } from '@/components/ui/RichText'
import { cn } from '@/lib/cn'
import type { PublicExercise } from '@/types/content'

// Verdict d'une question de test, montre avant la suivante. Gauthier, le
// 9 novembre 2026 : ne pas savoir si l'on a reussi etait frustrant, et il veut
// la reponse « dans tous les cas » : test d'entree comme test du controle.

export interface RetourQuestion {
  exercise: PublicExercise
  juste: boolean
  /** « Je ne sais pas encore » : pas de reponse a juger. */
  passee: boolean
  attendu: string
  /** Erreur de raisonnement revelee par le distracteur choisi (QCM). */
  erreur: string | null
}

export function VerdictQuestion({
  retour,
  dernier,
  onSuivant,
  apresUneErreur,
  className,
}: {
  retour: RetourQuestion
  dernier: boolean
  onSuivant: () => void
  /** Ce qui rassure apres une erreur : chaque test dit ce qu'il en fait. */
  apresUneErreur: string
  className?: string
}) {
  const { exercise, juste, passee, attendu, erreur } = retour
  return (
    <Card className={cn('w-full max-w-[560px] p-7', className)} aria-live="polite">
      <p
        className={cn(
          'inline-flex rounded-full px-3 py-1 text-[13px] font-bold',
          juste ? 'bg-mastered-50 text-mastered-900' : 'bg-progress-50 text-progress-900',
        )}
      >
        {juste ? 'Juste !' : passee ? 'Pas grave, voici la réponse' : 'Pas encore'}
      </p>
      <RichText className="mt-4 text-[15px] leading-relaxed text-ink-muted">{exercise.statement}</RichText>
      {!juste && (
        <p className="mt-4 text-[15px] leading-relaxed text-ink">
          <span className="font-semibold">Bonne réponse : </span>
          <RichText as="inline">{attendu}</RichText>
        </p>
      )}
      {!juste && erreur && <RichText className="mt-2 text-[13px] leading-relaxed text-ink-subtle">{erreur}</RichText>}
      <p className="mt-4 text-[12.5px] leading-relaxed text-ink-faint">{juste ? 'Bien vu, on continue.' : apresUneErreur}</p>
      <Button size="lg" className="mt-6" onClick={onSuivant} autoFocus>
        {dernier ? 'Voir mon résultat' : 'Question suivante'}
      </Button>
    </Card>
  )
}
