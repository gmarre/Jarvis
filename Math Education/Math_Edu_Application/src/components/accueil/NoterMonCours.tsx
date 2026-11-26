import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { repository, RepositoryError } from '@/data'
import { cn } from '@/lib/cn'
import { formatDateLong } from '@/lib/format'

// Retours du 25 novembre 2026 (C4) : juste apres un cours, l'eleve note le
// professeur sur 5 etoiles, en un geste, avec un commentaire facultatif. Une
// fois par cours, dans les 14 jours (0053). La moyenne est publique a partir
// de 3 avis ; le commentaire n'est lu que par le professeur.

interface ANoter {
  creneau_id: string
  prof_id: string
  nom_court: string
  start_at: string
}

export function NoterMonCours({ className }: { className?: string }) {
  const [cours, setCours] = useState<ANoter[]>([])
  const [note, setNote] = useState(0)
  const [commentaire, setCommentaire] = useState('')
  const [etat, setEtat] = useState<'repos' | 'envoi' | 'merci' | { erreur: string }>('repos')

  useEffect(() => {
    let actif = true
    repository
      .getCoursANoter()
      .then((l) => actif && setCours(l))
      .catch(() => undefined)
    return () => {
      actif = false
    }
  }, [])

  const premier = cours[0]
  if (etat === 'merci') {
    return (
      <section aria-label="Merci pour ta note" className={cn('rounded-panel border border-mastered/40 bg-mastered-50 px-4 py-3', className)}>
        <p className="text-[15px] font-semibold text-mastered-700">Merci ! Ta note aide les autres élèves à choisir.</p>
      </section>
    )
  }
  if (!premier) return null

  const envoyer = async () => {
    setEtat('envoi')
    try {
      await repository.noterCours(premier.creneau_id, note, commentaire.trim() || null)
      setCours((l) => l.slice(1))
      setNote(0)
      setCommentaire('')
      setEtat('merci')
    } catch (cause) {
      setEtat({ erreur: cause instanceof RepositoryError && cause.refus ? cause.message : 'Ta note n’a pas pu partir. Réessaie.' })
    }
  }

  return (
    <section aria-label="Note ton cours" className={cn('flex flex-col gap-2.5 rounded-panel border-2 border-accent-200 bg-surface px-4 py-3.5', className)}>
      <div className="flex flex-col gap-0.5">
        <h2 className="text-[16px] font-semibold text-ink">Comment s’est passé ton cours ?</h2>
        <p className="text-[14px] text-ink-subtle">
          Avec {premier.nom_court}, le {formatDateLong(premier.start_at)}.
        </p>
      </div>
      <div role="radiogroup" aria-label="Ta note sur 5" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={note === n}
            aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
            onClick={() => setNote(n)}
            className={cn(
              'grid h-11 w-11 place-items-center rounded-xl text-[28px] leading-none transition',
              n <= note ? 'text-progress' : 'text-line hover:text-progress-200',
            )}
          >
            ★
          </button>
        ))}
      </div>
      {note > 0 && (
        <>
          <label className="flex flex-col gap-1 text-[14px] text-ink-soft">
            Un mot pour ton professeur (facultatif, lui seul le lit)
            <textarea
              rows={2}
              maxLength={500}
              value={commentaire}
              onChange={(e) => setCommentaire(e.target.value)}
              className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-[14px] text-ink"
            />
          </label>
          <Button size="sm" className="self-start" disabled={etat === 'envoi'} onClick={() => void envoyer()}>
            {etat === 'envoi' ? 'Envoi…' : 'Envoyer ma note'}
          </Button>
        </>
      )}
      {typeof etat === 'object' && <p className="text-[14px] font-semibold text-wrong-600">{etat.erreur}</p>}
    </section>
  )
}
