import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'

import { getDependents, getExercisesForSkill, getSkill, getSuperForSkill, mindmaps } from '@/content'
import { cn } from '@/lib/cn'
import { autrementApresErreurs } from '@/lib/leconEnCartes'
import { BlocAutrement } from '@/components/lecon/FicheLecon'
import { isCleared, type ProgressMap } from '@/lib/dag'
import { formatDateLong } from '@/lib/format'
import { controleDu, estSupposeeAVerifier, exerciceDeControle, type Niveau } from '@/lib/maitrise'
import { etatRedescente, jamaisVusDabord, marcheEnDessous, type EtatRedescente } from '@/lib/redescente'
import { AnswerInput } from '@/components/exercise/AnswerInput'
import { ExerciseFigure } from '@/components/exercise/ExerciseFigure'
import { RecettePanel } from '@/components/recette/RecettePanel'
import { FocusFrame } from '@/components/layout/FocusFrame'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/Misc'
import { NiveauMaitrise } from '@/components/ui/NiveauMaitrise'
import { RichText } from '@/components/ui/RichText'
import { IconCheck, IconClose, IconHint } from '@/components/ui/icons'
import { useAuthenticatedSession, type AnswerResult } from '@/state/session'
import { useDailyPlan } from '@/state/usePlan'
import { SuiteDeSeance } from '@/components/travail/Bandeaux'
import type { Skill } from '@/types/content'

/**
 * Ce qu'une competence acquise vient d'ouvrir : les suivantes dont tous les
 * prerequis sont maintenant franchis. Un nom parle a l'eleve, « 254
 * competences » l'ecrase (audit UX, texte « Débloque N » cache a l'eleve).
 */
function ouvertesPar(skillId: string, progress: ProgressMap): Skill[] {
  return getDependents(skillId)
    .map((id) => getSkill(id))
    .filter((s): s is Skill => !!s && !isCleared(progress, s.id) && s.prerequisites.every((p) => isCleared(progress, p)))
    .slice(0, 3)
}

// Ecran 5 : lecteur d'exercice. Absent des maquettes Claude Design, dessine
// ici dans le meme systeme (memes couleurs, meme typo, memes cartes).
//
// Deux partis pris pedagogiques :
//  - la correction n'est jamais une sanction : on montre le corrige etape par
//    etape, et la mauvaise reponse d'un QCM explique l'erreur de raisonnement ;
//  - on ne s'acharne pas : deux erreurs de suite font regarder le corrige
//    comme un exemple resolu, trois proposent une marche avant, un prerequis
//    suspect (lib/redescente.ts, refonte du 8 novembre 2026) ; la regle 3 du
//    DAG (lib/dag.ts, descenteVers) reste pour la fenetre pleine sans reussite.
//  - les exercices jamais tentes passent devant (lib/redescente.ts).
//
// Ni etiquette Decouverte, Entrainement ou Maitrise, ni classe, ni duree
// estimee sur l'exercice (audit UX, AUDIT_UX.md §6) : de la pression et de la
// honte, sans rien qui aide a repondre.

type Phase = 'question' | 'correction' | 'bilan'

/**
 * La seance est rejouee par une cle : « Consolider maintenant » apres un
 * controle rate repart d'une seance neuve (toute la banque), sur la meme
 * adresse, que React Router ne remonterait pas de lui-meme.
 */
export default function ExercisePage() {
  const { skillId = '' } = useParams()
  const [seance, setSeance] = useState(0)
  return (
    <ExerciseSession
      key={`${skillId}-${seance}`}
      skillId={skillId}
      onReprendre={() => setSeance((n) => n + 1)}
    />
  )
}

function ExerciseSession({ skillId, onReprendre }: { skillId: string; onReprendre: () => void }) {
  const navigate = useNavigate()
  const { answerExercise, session } = useAuthenticatedSession()

  const skill = getSkill(skillId)
  // Controle d'une competence acquise (niveau 4, echeance passee) : deux
  // exercices au plus, le second seulement si le premier est rate (seconde
  // chance, audit R4, D3). Verification d'une supposee du test (D4) : un seul.
  // Figes a l'ouverture de l'ecran. Sinon, toute la banque.
  const [verification] = useState(() => {
    const entree = session.progress[skillId]
    return entree !== undefined && estSupposeeAVerifier(entree)
  })
  const [modeControle] = useState(() => {
    const entree = session.progress[skillId]
    return entree !== undefined && (controleDu(entree, new Date()) || estSupposeeAVerifier(entree))
  })
  /** Niveau a l'ouverture, pour montrer au bilan ce que la seance a change. */
  const [niveauAvant] = useState<Niveau>(() => (session.progress[skillId]?.niveau ?? 0) as Niveau)
  const exercises = useMemo(() => {
    const tous = getExercisesForSkill(skillId)
    if (!modeControle) return jamaisVusDabord(tous, session.attempts.filter((a) => a.skill_id === skillId))
    const siennes = session.attempts.filter((a) => a.skill_id === skillId)
    const choisi = exerciceDeControle(tous, siennes)
    if (!choisi) return tous
    if (verification) return [choisi]
    const second = exerciceDeControle(
      tous.filter((e) => e.id !== choisi.id),
      siennes,
    )
    return second ? [choisi, second] : [choisi]
    // Les tentatives changent a chaque reponse : la liste, elle, reste celle de
    // l'ouverture de l'ecran.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skillId, modeControle, verification])

  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState('')
  const [phase, setPhase] = useState<Phase>('question')
  const [result, setResult] = useState<AnswerResult | null>(null)
  const [showHint, setShowHint] = useState(false)
  /** Correction en cours : le serveur n'a pas encore repondu. */
  const [correcting, setCorrecting] = useState(false)
  const [correctionError, setCorrectionError] = useState<string | null>(null)
  const [score, setScore] = useState({ correct: 0, total: 0 })
  const [masteredDuringSession, setMasteredDuringSession] = useState(false)
  const [descendTo, setDescendTo] = useState<string[]>([])
  /** Erreurs de suite dans cette seance : deux font montrer un exemple, trois une marche avant. */
  const [erreursDeSuite, setErreursDeSuite] = useState(0)
  const [marche, setMarche] = useState<Skill | null>(null)
  /** Dernier resultat utile au bilan : controle et niveau atteint. */
  const [dernier, setDernier] = useState<AnswerResult | null>(null)
  const startedAt = useRef(Date.now())

  const exercise = exercises[index]

  useEffect(() => {
    startedAt.current = Date.now()
  }, [index])

  if (!skill) return <Navigate to="/parcours" replace />

  if (exercises.length === 0) {
    return (
      <FocusFrame title={skill.label} onQuit={() => navigate('/parcours', { replace: true })}>
        <Card tone="dashed" className="py-12">
          <EmptyState
            title="Pas encore d'exercices"
            description="Les exercices de cette compétence sont en cours d'écriture."
            action={
              <ButtonLink to="/parcours" variant="secondary" size="lg">
                Retour au parcours
              </ButtonLink>
            }
          />
        </Card>
      </FocusFrame>
    )
  }

  const validate = async () => {
    if (!exercise || answer === '' || correcting) return
    const durationS = Math.round((Date.now() - startedAt.current) / 1000)

    setCorrecting(true)
    setCorrectionError(null)
    let outcome: AnswerResult
    try {
      outcome = await answerExercise(exercise, answer, durationS)
    } catch (cause) {
      // La reponse reste saisie : l'eleve n'a qu'a valider a nouveau.
      setCorrectionError(cause instanceof Error ? cause.message : String(cause))
      return
    } finally {
      setCorrecting(false)
    }

    setResult(outcome)
    setScore((current) => ({
      correct: current.correct + (outcome.isCorrect ? 1 : 0),
      total: current.total + 1,
    }))
    if (outcome.justMastered) setMasteredDuringSession(true)
    setDernier(outcome)
    if (outcome.shouldDescend) setDescendTo(outcome.descendTo)
    const erreurs = outcome.isCorrect ? 0 : erreursDeSuite + 1
    setErreursDeSuite(erreurs)
    if (etatRedescente(erreurs) === 'marche') {
      const id = outcome.shouldDescend ? outcome.descendTo[0] : marcheEnDessous(session.progress, skillId)
      setMarche(id ? (getSkill(id) ?? null) : null)
    } else {
      setMarche(null)
    }
    setPhase('correction')
  }

  /** Exercices faits, le super exercice reste a passer : la seance s'arrete la. */
  const versEpreuve = Boolean(result?.isCorrect && result.attendEpreuve)

  const next = () => {
    // Une competence qui vient d'etre acquise termine la seance : une erreur
    // juste apres la rouvrirait avant meme son premier controle (J+3). De
    // meme quand il ne reste que le super exercice : la suite est la-bas. Un
    // controle s'arrete des qu'il est tranche : le second exercice n'est que
    // la seconde chance.
    const controleTranche = result?.controle === 'reussi' || result?.controle === 'rate' || result?.controle === 'verifiee'
    if (index + 1 >= exercises.length || result?.justMastered || versEpreuve || controleTranche) {
      setPhase('bilan')
      return
    }
    setIndex((current) => current + 1)
    setAnswer('')
    setResult(null)
    setShowHint(false)
    setPhase('question')
  }

  // Au controle, le second exercice n'existe qu'apres une premiere erreur :
  // annoncer « 1 / 2 » d'entree laisserait croire qu'il y en a toujours deux.
  const totalAffiche = modeControle && index === 0 ? 1 : exercises.length

  if (phase === 'bilan') {
    return (
      <SessionSummary
        skillLabel={skill.label}
        score={score}
        mastered={masteredDuringSession}
        descendTo={descendTo}
        skillId={skill.id}
        superId={getSuperForSkill(skill.id)[0]?.id ?? null}
        niveauAvant={niveauAvant}
        niveauApres={(session.progress[skillId]?.niveau ?? niveauAvant) as Niveau}
        ouvertes={ouvertesPar(skill.id, session.progress)}
        dernier={dernier}
        onReprendre={onReprendre}
      />
    )
  }

  return (
    <FocusFrame
      title={skill.label}
      onQuit={() => navigate('/travail', { replace: true })}
      progress={{ current: index + (phase === 'correction' ? 1 : 0), total: totalAffiche }}
      counter={`Exercice ${index + 1} / ${totalAffiche}`}
    >
      <Card className="animate-fade-in p-6 sm:p-8">
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <Badge tone="accent">{skill.domain_name}</Badge>
        </div>

        <RichText className="mb-7 font-display text-[20px] font-medium leading-snug text-ink sm:text-[24px]">
          {exercise.statement}
        </RichText>

        <ExerciseFigure image={exercise.image} className="-mt-3 mb-6" />

        <AnswerInput
          exercise={exercise}
          value={answer}
          onChange={setAnswer}
          onSubmit={() => void validate()}
          disabled={phase === 'correction' || correcting}
          feedback={
            phase === 'correction' ? (result?.isCorrect ? 'correct' : 'wrong') : 'none'
          }
          expectedKey={result?.expectedKey ?? null}
        />

        {phase === 'question' && (
          <>
            {exercise.hint && (
              <div className="mt-5">
                {showHint ? (
                  <div className="flex items-start gap-3 rounded-card border border-progress-200 bg-progress-50 p-4">
                    <IconHint size={18} className="mt-px shrink-0 text-progress-700" />
                    <RichText className="text-[14px] leading-relaxed text-progress-900">
                      {exercise.hint}
                    </RichText>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowHint(true)}
                    className="inline-flex min-h-[44px] items-center gap-2 text-[14px] font-semibold text-ink-subtle underline underline-offset-4 hover:text-ink"
                  >
                    <IconHint size={16} />
                    Un coup de pouce
                  </button>
                )}
              </div>
            )}

            {correctionError && (
              <p role="alert" className="mt-5 text-[14px] font-medium text-wrong">
                {correctionError}
              </p>
            )}

            {/* Collee en bas au telephone : le clavier ouvert ne cache pas Valider. */}
            <div className="sticky bottom-0 -mx-6 mt-7 flex justify-end border-t border-divider bg-surface px-6 py-3 sm:static sm:mx-0 sm:border-0 sm:p-0">
              <Button
                size="lg"
                onClick={() => void validate()}
                disabled={answer === '' || correcting}
              >
                {correcting ? 'Correction…' : 'Valider'}
              </Button>
            </div>
          </>
        )}

        {phase === 'correction' && result && (
          <CorrectionPanel
            result={result}
            solutionSteps={result.solutionSteps}
            redescente={result.isCorrect ? 'aucune' : etatRedescente(erreursDeSuite)}
            marche={marche}
            autrement={result.isCorrect ? null : autrementApresErreurs(mindmaps, skillId, exercise.methode)}
            skillLabel={skill.label}
            onNext={next}
            isLast={index + 1 >= exercises.length || result.justMastered || versEpreuve}
          />
        )}
      </Card>

      {/* Ecrit en clair, et pas seulement dans l'infobulle de la croix (audit UX). */}
      <p className="mt-3 text-center text-[14px] text-ink-faint">
        Tu peux quitter quand tu veux : tes réponses sont déjà enregistrées.
      </p>

      {/* Relecteurs seulement : ne rend rien pour un eleve. */}
      <RecettePanel itemType="exercise" itemId={exercise.id} className="mt-4" />
    </FocusFrame>
  )
}

/** Correction : verdict, erreur de raisonnement, puis corrige detaille. */
function CorrectionPanel({
  result,
  solutionSteps,
  redescente,
  marche,
  autrement,
  skillLabel,
  onNext,
  isLast,
}: {
  result: AnswerResult
  solutionSteps: string[]
  redescente: EtatRedescente
  marche: Skill | null
  /** L'explication « Voir autrement » de la lecon, proposee des deux erreurs de suite (R8). */
  autrement: ReturnType<typeof autrementApresErreurs>
  skillLabel: string
  onNext: () => void
  isLast: boolean
}) {
  const exemple = redescente === 'exemple' || (redescente === 'marche' && !marche)
  return (
    <div className="mt-6 animate-fade-up">
      <div
        className={cn(
          'flex items-start gap-3 rounded-card border p-4',
          result.isCorrect
            ? 'border-mastered-200 bg-mastered-50'
            : 'border-progress-200 bg-progress-50',
        )}
      >
        <span
          aria-hidden
          className={cn(
            'grid h-7 w-7 shrink-0 place-items-center rounded-full text-on-accent',
            result.isCorrect ? 'bg-mastered' : 'bg-progress',
          )}
        >
          {result.isCorrect ? <IconCheck size={15} /> : <IconClose size={15} />}
        </span>
        <div className="min-w-0">
          <p
            className={cn(
              'text-sm font-semibold leading-snug',
              result.isCorrect ? 'text-mastered-900' : 'text-progress-900',
            )}
          >
            {result.isCorrect ? (
              "C'est juste."
            ) : (
              <>
                Pas encore. La réponse était : <RichText as="inline">{result.expected}</RichText>
              </>
            )}
          </p>
          {result.misconception && (
            <RichText className="mt-1.5 text-[14px] leading-relaxed text-progress-900/80">{result.misconception}</RichText>
          )}
          {result.justMastered && (
            <p className="mt-1.5 text-[14px] font-medium leading-relaxed text-mastered-700">
              Compétence acquise : niveau 4 sur 5. Un premier rappel dans 3 jours vérifiera
              qu'elle tient.
            </p>
          )}
          {result.isCorrect && result.attendEpreuve && (
            <p className="mt-1.5 text-[14px] font-medium leading-relaxed text-mastered-700">
              Exercices réussis. Dernière marche pour acquérir la compétence : son grand problème.
            </p>
          )}
          {result.controle === 'seconde_chance' && (
            <p className="mt-1.5 text-[14px] font-medium leading-relaxed text-progress-700">
              Pas tout à fait. Un autre exercice pour vérifier : c’est lui qui compte.
            </p>
          )}
          {result.controle === 'verifiee' && (
            <p className="mt-1.5 text-[14px] font-medium leading-relaxed text-mastered-700">
              Vérifiée : ton test de départ avait raison. Un rappel dans 14 jours vérifiera qu’elle tient.
            </p>
          )}
          {result.rappelAvance && (
            <p className="mt-1.5 text-[14px] font-medium leading-relaxed text-progress-700">
              Pas grave : la compétence reste acquise. On la revérifie dès demain.
            </p>
          )}
          {result.isCorrect && result.nonComptee && (
            <p className="mt-1.5 text-[14px] font-medium leading-relaxed text-progress-700">
              Tu l’avais raté il y a peu. Pour que ça compte pour la compétence, réussis un autre
              exercice, ou refais celui-ci demain.
            </p>
          )}
        </div>
      </div>

      {exemple && (
        <p className="mt-4 rounded-card bg-accent-50 p-4 text-[14px] leading-relaxed text-ink">
          Deux erreurs de suite : ce n’est pas grave. Regarde le corrigé ci-dessous comme un exemple résolu, étape par
          étape, puis on réessaie sur un autre exercice.
        </p>
      )}
      {redescente !== 'aucune' && autrement && (
        // R8 : apres deux erreurs de suite, l'autre explication vient d'elle-meme.
        <section aria-label="Et si tu le voyais autrement ?" className="mt-4 flex flex-col gap-2">
          <p className="text-[16px] font-bold text-ink">Et si tu le voyais autrement ?</p>
          <BlocAutrement a={autrement.autrement} />
          <ButtonLink variant="secondary" size="sm" className="self-start" to={`/cartes/${autrement.mindmapId}`}>
            Toute la leçon « {autrement.lecon} »
          </ButtonLink>
        </section>
      )}
      {redescente === 'marche' && marche && (
        <div className="mt-4 flex flex-col gap-2 rounded-card border border-progress-200 bg-surface p-4">
          <p className="text-[14px] font-semibold text-ink">On consolide une marche avant</p>
          <p className="text-[14px] leading-relaxed text-ink-muted">
            Il manque sûrement une marche juste avant : « {marche.label} ». Pour « {skillLabel} », il faut d’abord
            celle-ci. On la prend, puis on revient ici.
          </p>
        </div>
      )}

      <details className="mt-4 rounded-card border border-divider bg-canvas p-4" open={!result.isCorrect}>
        <summary className="cursor-pointer text-[14px] font-semibold text-ink marker:text-ink-faint">
          {exemple ? 'Exemple résolu : regarde comment on fait' : 'Le corrigé, étape par étape'}
        </summary>
        <ol className="mt-3 flex flex-col gap-2.5">
          {solutionSteps.map((step, stepIndex) => (
            <li key={stepIndex} className="flex gap-3">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-muted text-[14px] font-semibold text-ink-muted">
                {stepIndex + 1}
              </span>
              <RichText className="text-[14px] leading-relaxed text-ink-muted">{step}</RichText>
            </li>
          ))}
        </ol>
      </details>

      <div className="mt-6 flex flex-wrap justify-end gap-2">
        {redescente === 'marche' && marche ? (
          <>
            <Button size="lg" variant="secondary" onClick={onNext}>
              Continuer ici
            </Button>
            <ButtonLink size="lg" to={`/exercice/${marche.id}`}>
              On y va
            </ButtonLink>
          </>
        ) : (
          <Button size="lg" onClick={onNext}>
            {isLast ? 'Voir le bilan' : 'Exercice suivant'}
          </Button>
        )}
      </div>
    </div>
  )
}

/** Bilan de seance : ce qui a bouge, et la suite proposee. */
function SessionSummary({
  skillLabel,
  score,
  mastered,
  descendTo,
  skillId,
  superId,
  niveauAvant,
  niveauApres,
  ouvertes,
  dernier,
  onReprendre,
}: {
  skillLabel: string
  score: { correct: number; total: number }
  mastered: boolean
  descendTo: string[]
  skillId: string
  /** Super exercice de la competence : il la fait acquerir. */
  superId: string | null
  niveauAvant: Niveau
  niveauApres: Niveau
  /** Competences que celle-ci, acquise, vient d'ouvrir (tous leurs prerequis franchis). */
  ouvertes: Skill[]
  dernier: AnswerResult | null
  onReprendre: () => void
}) {
  const navigate = useNavigate()
  const plan = useDailyPlan()
  const prerequisite = descendTo[0] ? getSkill(descendTo[0]) : null
  // Exercices faits, super exercice a passer (decision de Gauthier du
  // 20 octobre 2026 : c'est lui qui fait passer au niveau 4).
  const attendEpreuve = Boolean(superId && dernier?.attendEpreuve)

  return (
    <FocusFrame title={skillLabel} onQuit={() => navigate('/travail', { replace: true })}>
      <Card className="animate-fade-up p-7 text-center sm:p-9">
        <Badge
          tone={mastered || dernier?.controle === 'reussi' || dernier?.controle === 'verifiee' ? 'mastered' : 'accent'}
          className="mb-4"
        >
          {dernier?.controle === 'reussi'
            ? 'Rappel réussi'
            : dernier?.controle === 'verifiee'
              ? 'Vérifiée'
              : dernier?.controle === 'rate'
              ? 'À revoir'
              : mastered
                ? 'Compétence acquise'
                : attendEpreuve
                  ? 'Exercices réussis'
                  : 'Séance terminée'}
        </Badge>

        <h1 className="font-display text-[24px] font-medium leading-snug text-ink sm:text-[28px]">
          {skillLabel}
        </h1>

        {/* Ce qui compte d'abord : la competence, pas le score (etude
            engagement, sprint 2 point 8). */}
        <div className="mx-auto mt-4 flex flex-wrap items-center justify-center gap-2.5 text-[14px] font-semibold text-ink">
          <NiveauMaitrise niveau={niveauApres} />
          <span>
            {niveauApres === niveauAvant
              ? `Niveau ${niveauApres} sur 5`
              : `Niveau ${niveauAvant} → ${niveauApres} sur 5`}
          </span>
        </div>
        {mastered && ouvertes.length > 0 && (
          <p className="mt-1.5 text-[14px] font-medium text-mastered-700">
            Tu viens d’ouvrir : {ouvertes.map((s) => s.label).join(', ')}.
          </p>
        )}

        <p className="mx-auto mt-3 max-w-[420px] text-[14px] leading-relaxed text-ink-subtle">
          {/* L'effort d'abord, pas « 0 bonne réponse sur 6 » (audit UX, C12). */}
          {score.total === 1 ? '1 exercice fait.' : `${score.total} exercices faits.`}{' '}
          {dernier?.controle === 'reussi'
            ? dernier.niveau === 5
              ? 'Solide : niveau 5 sur 5, plus besoin de rappel.'
              : dernier.prochainControle
                ? `C'est toujours acquis. Prochain rappel le ${formatDateLong(dernier.prochainControle)}.`
                : "C'est toujours acquis."
            : dernier?.controle === 'verifiee'
              ? dernier.prochainControle
                ? `Ton test de départ avait raison : elle est acquise. Prochain rappel le ${formatDateLong(dernier.prochainControle)}.`
                : 'Ton test de départ avait raison : elle est acquise.'
            : dernier?.rappelAvance
              ? 'La compétence reste acquise : on la revérifie dès demain.'
            : dernier?.controle === 'rate'
              ? 'Cette compétence a besoin d’être consolidée : elle revient dans ton travail.'
              : mastered
                ? 'La compétence passe au vert. Un premier rappel dans 3 jours vérifiera qu’elle tient : la retrouver après quelques jours, c’est ce qui la fixe.'
                : attendEpreuve
                  ? 'Les exercices sont réussis. Pour acquérir la compétence et ouvrir les suivantes, il reste son grand problème.'
                  : "Ce n'est pas encore solide, on y revient bientôt."}
        </p>

        {prerequisite && (
          <div className="mt-6 rounded-card border border-accent-100 bg-accent-50 p-4 text-left">
            <p className="text-[14px] font-semibold text-accent-700">
              On remonte d'un cran plutôt que d'insister
            </p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-accent-700/80">
              Les erreurs viennent probablement de « {prerequisite.label} ». C'est là qu'il faut
              travailler d'abord.
            </p>
            <Button
              size="lg"
              className="mt-3"
              onClick={() => navigate(`/exercice/${prerequisite.id}`, { replace: true })}
            >
              Travailler ce prérequis
            </Button>
          </div>
        )}

        {/* Une seule suite (audit UX, C12) : le prochain pas de /travail, qui
            porte aussi le grand probleme quand il est la derniere marche, et
            les cartes defi dans la file des rappels. Plus de defi propose
            apres un echec. Si l'on redescend vers un prerequis, c'est lui la
            suite : il ne reste alors que « Terminer ». */}
        <SuiteDeSeance
          plan={plan}
          ici={`/exercice/${skillId}`}
          onMemeEcran={onReprendre}
          sansSuite={Boolean(prerequisite)}
        />
        {/* « Voir l'effet sur mon graphe » est retire : le graphe ne change
            que quand une competence est acquise, le lien promettait autre chose. */}
      </Card>
    </FocusFrame>
  )
}
