import { useMemo, useRef, useState } from 'react'

import { getSkill } from '@/content'
import { apercuUtile, inserer, touchesPour, versLatex } from '@/lib/clavierMaths'
import { cn } from '@/lib/cn'
import { melanger } from '@/lib/melange'
import { basculerSigne, proposeLeSigne } from '@/lib/saisie'
import { RichText } from '@/components/ui/RichText'
import type { PublicExercise } from '@/types/content'

// Saisie de la reponse, pour les 5 types du schema : QCM, vrai/faux, numerique,
// texte libre et etapes a remettre dans l'ordre. Le meme composant sert au test de positionnement et au
// lecteur d'exercice, pour que l'eleve retrouve exactement les memes gestes.

export type AnswerFeedback = 'none' | 'correct' | 'wrong'

interface AnswerInputProps {
  exercise: PublicExercise
  value: string
  onChange: (value: string) => void
  /** Verrouille la saisie une fois la reponse validee. */
  disabled?: boolean
  /** Apres validation : met en evidence la bonne et la mauvaise reponse. */
  feedback?: AnswerFeedback
  /**
   * Bonne proposition (QCM, vrai/faux), connue seulement apres correction :
   * l'exercice recu ne porte pas sa reponse.
   */
  expectedKey?: string | null
  /** Soumission au clavier depuis un champ de saisie. */
  onSubmit?: () => void
}

export function AnswerInput({
  exercise,
  value,
  onChange,
  disabled = false,
  feedback = 'none',
  expectedKey = null,
  onSubmit,
}: AnswerInputProps) {
  const revealed = feedback !== 'none'
  const champ = useRef<HTMLInputElement>(null)
  const touches = touchesPour(exercise.type, getSkill(exercise.skill_id)?.school_level)
  // Tire une fois par exercice : l'ordre ne doit pas bouger quand l'eleve
  // clique ou quand la correction s'affiche.
  const choices = useMemo(() => melanger(exercise.choices ?? []), [exercise.choices])

  if (exercise.type === 'qcm') {
    return (
      <div role="radiogroup" aria-label="Réponses possibles" className="grid gap-3 sm:grid-cols-2">
        {choices.map((choice) => {
          const selected = value === choice.key
          const isExpected = choice.key === expectedKey
          return (
            <button
              key={choice.key}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onChange(choice.key)}
              className={cn(
                'flex min-h-[64px] items-center gap-3 rounded-[14px] border p-4 text-left transition',
                choiceTone(selected, isExpected, revealed),
                disabled && 'cursor-default',
              )}
            >
              <span
                className={cn(
                  'grid h-7 w-7 shrink-0 place-items-center rounded-full border text-[14px] font-semibold uppercase leading-none',
                  selected ? 'border-transparent bg-accent text-on-accent' : 'border-line text-ink-faint',
                  revealed && isExpected && 'border-transparent bg-mastered text-on-accent',
                )}
              >
                {choice.key}
              </span>
              <RichText as="inline" className="text-[15px] font-medium text-ink">
                {choice.text}
              </RichText>
            </button>
          )
        })}
      </div>
    )
  }

  if (exercise.type === 'ordre') {
    return (
      <EtapesDansLOrdre
        key={exercise.id}
        etapes={choices}
        value={value}
        onChange={onChange}
        disabled={disabled}
        feedback={feedback}
        expectedKey={expectedKey}
      />
    )
  }

  if (exercise.type === 'vrai_faux') {
    return (
      <div role="radiogroup" aria-label="Vrai ou faux" className="grid grid-cols-2 gap-3">
        {[
          { key: 'true', label: 'Vrai' },
          { key: 'false', label: 'Faux' },
        ].map((option) => {
          const selected = value === option.key
          const isExpected = option.key === expectedKey
          return (
            <button
              key={option.key}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onChange(option.key)}
              className={cn(
                'min-h-[68px] rounded-[14px] border text-[17px] font-semibold transition',
                choiceTone(selected, isExpected, revealed),
                disabled && 'cursor-default',
              )}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    )
  }

  // numerique et texte : un seul champ, volontairement large.
  return (
    <div>
      <label htmlFor="reponse" className="sr-only">
        Ta réponse
      </label>
      <div className="flex items-center gap-3">
        <input
          id="reponse"
          ref={champ}
          value={value}
          disabled={disabled}
          autoComplete="off"
          // La touche Entree du clavier du telephone valide la reponse.
          enterKeyHint="done"
          inputMode={exercise.type === 'numerique' ? 'decimal' : 'text'}
          placeholder={exercise.type === 'numerique' ? 'Ta réponse en chiffres' : 'Ta réponse'}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && onSubmit) {
              event.preventDefault()
              onSubmit()
            }
          }}
          className={cn(
            'min-h-[64px] w-full rounded-[14px] border bg-surface px-5 font-mono text-[20px] text-ink transition placeholder:font-sans placeholder:text-[15px] placeholder:text-ink-faint focus:outline-none',
            revealed
              ? feedback === 'correct'
                ? 'border-mastered bg-mastered-50'
                : 'border-progress bg-progress-50'
              : 'border-line focus:border-accent focus:shadow-focus',
          )}
        />
        {exercise.answer_unit && (
          <span className="shrink-0 text-[15px] font-medium text-ink-subtle">
            {exercise.answer_unit}
          </span>
        )}
      </div>
      {touches.length > 0 && !disabled && (
        // Les touches gardent le focus du champ : sur un telephone, le clavier
        // ne se ferme pas a chaque touche (onPointerDown sans effet par defaut).
        <div role="group" aria-label="Clavier de maths" className="mt-2.5 flex flex-wrap gap-1.5">
          {touches.map((t) => (
            <button
              key={t.libelle}
              type="button"
              aria-label={t.nom}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => {
                const el = champ.current
                const actif = el !== null && document.activeElement === el
                const debut = actif ? (el.selectionStart ?? value.length) : value.length
                const fin = actif ? (el.selectionEnd ?? debut) : debut
                const { valeur, curseur } = inserer(value, debut, fin, t.texte)
                onChange(valeur)
                requestAnimationFrame(() => {
                  champ.current?.focus()
                  champ.current?.setSelectionRange(curseur, curseur)
                })
              }}
              className="inline-flex h-11 min-w-[44px] items-center justify-center rounded-[10px] border border-line bg-surface px-3 font-mono text-[17px] text-ink transition hover:bg-muted"
            >
              {t.libelle}
            </button>
          ))}
        </div>
      )}
      {touches.length > 0 && apercuUtile(value) && (
        <p className="mt-2.5 text-[14px] text-ink-muted" aria-live="polite">
          Tu as écrit :{' '}
          <RichText as="inline" className="text-[17px] text-ink">
            {'$' + versLatex(value) + '$'}
          </RichText>
        </p>
      )}
      {exercise.type === 'numerique' && proposeLeSigne(exercise.skill_id) && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(basculerSigne(value))}
          aria-label="Ajouter ou retirer le signe moins"
          className="mt-2.5 inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-line bg-surface px-4 text-[15px] font-semibold text-ink-muted transition hover:bg-muted"
        >
          <span aria-hidden className="font-mono text-[18px]">±</span>
          Signe moins
        </button>
      )}
    </div>
  )
}

/**
 * Remettre les etapes d'une demonstration dans l'ordre (lycee). L'eleve touche
 * les etapes une a une : pas de glisser-deposer, peu fiable au doigt sur un
 * petit ecran. Toucher une etape deja placee la remet en bas. La reponse n'est
 * transmise qu'une fois toutes les etapes placees : « Valider » reste grise
 * avant, une suite incomplete n'est jamais corrigee.
 */
function EtapesDansLOrdre({
  etapes,
  value,
  onChange,
  disabled,
  feedback,
  expectedKey,
}: {
  etapes: { key: string; text: string }[]
  value: string
  onChange: (value: string) => void
  disabled: boolean
  feedback: AnswerFeedback
  expectedKey: string | null
}) {
  // Repart de la reponse deja donnee (super exercice : on revient en arriere).
  const [placees, setPlacees] = useState<string[]>(() =>
    value ? value.split(',').filter((cle) => etapes.some((e) => e.key === cle)) : [],
  )
  const revealed = feedback !== 'none'
  const attendue = expectedKey ? expectedKey.split(',') : []
  const texte = (cle: string) => etapes.find((e) => e.key === cle)?.text ?? cle
  const restantes = etapes.filter((e) => !placees.includes(e.key))

  function changer(suite: string[]) {
    setPlacees(suite)
    onChange(suite.length === etapes.length ? suite.join(',') : '')
  }

  return (
    <div className="grid gap-4">
      <div>
        {/* « Ton ordre » et non « Ta démonstration » : le type sert aussi au CE1 et
            aux blocs Scratch, pas seulement aux preuves du lycée (texte honnête). */}
        <p className="mb-2 text-[14px] font-semibold text-ink-muted">Ton ordre</p>
        {placees.length === 0 ? (
          <p className="rounded-[14px] border border-dashed border-line p-4 text-[14px] text-ink-faint">
            Touche les étapes ci-dessous dans l’ordre.
          </p>
        ) : (
          <ol aria-label="Ton ordre" className="grid gap-2">
            {placees.map((cle, i) => {
              const bienPlacee = feedback === 'correct' || attendue[i] === cle
              return (
                <li key={cle}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => changer(placees.filter((c) => c !== cle))}
                    aria-label={`Étape ${i + 1}, toucher pour la retirer`}
                    className={cn(
                      'flex min-h-[56px] w-full items-center gap-3 rounded-[14px] border p-3 text-left transition',
                      !revealed && 'border-[1.5px] border-accent bg-surface',
                      revealed && bienPlacee && 'border-[1.5px] border-mastered bg-mastered-50',
                      revealed && !bienPlacee && 'border-[1.5px] border-progress bg-progress-50',
                      disabled && 'cursor-default',
                    )}
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent text-[14px] font-bold text-on-accent">
                      {i + 1}
                    </span>
                    <RichText as="inline" className="text-[15px] text-ink">
                      {texte(cle)}
                    </RichText>
                  </button>
                </li>
              )
            })}
          </ol>
        )}
      </div>
      {restantes.length > 0 && (
        <div>
          <p className="mb-2 text-[14px] font-semibold text-ink-muted">Étapes à placer</p>
          <ul aria-label="Étapes à placer" className="grid gap-2">
            {restantes.map((etape) => (
              <li key={etape.key}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => changer([...placees, etape.key])}
                  className="flex min-h-[56px] w-full items-center rounded-[14px] border border-line bg-surface p-3 text-left transition hover:bg-muted"
                >
                  <RichText as="inline" className="text-[15px] text-ink">
                    {etape.text}
                  </RichText>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

/** Couleur d'une proposition selon la selection et l'etat de correction. */
function choiceTone(selected: boolean, isExpected: boolean, revealed: boolean): string {
  if (!revealed) {
    return selected
      ? 'border-[1.5px] border-accent bg-surface shadow-focus'
      : 'border-line bg-surface hover:bg-muted'
  }
  if (isExpected) return 'border-[1.5px] border-mastered bg-mastered-50'
  // Ambre et non rouge : une erreur est une etape, pas une faute (audit UX).
  if (selected) return 'border-[1.5px] border-progress bg-progress-50'
  return 'border-line bg-surface opacity-60'
}
