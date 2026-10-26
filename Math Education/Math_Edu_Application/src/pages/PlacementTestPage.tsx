import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { getDomain, getExercise, getSkill, requireSkill, skills as allSkills } from '@/content'
import { buildPathToTarget, emptyProgress, fenetreDuChemin, findRootGaps, type ProgressMap } from '@/lib/dag'
import {
  answerPlacement,
  estimateWeeks,
  pickObjectif,
  placementExercise,
  startPlacement,
  type PlacementState,
} from '@/lib/placement'
import { cn } from '@/lib/cn'
import { formatDateLong } from '@/lib/format'
import { AnswerInput } from '@/components/exercise/AnswerInput'
import { RevueTest } from '@/components/exercise/RevueTest'
import type { QuestionRevue } from '@/lib/revue'
import { ExerciseFigure } from '@/components/exercise/ExerciseFigure'
import { Wordmark } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, SectionLabel } from '@/components/ui/Card'
import { Level, LoadingScreen } from '@/components/ui/Misc'
import { StepProgress } from '@/components/ui/Progress'
import { RichText } from '@/components/ui/RichText'
import { useAuthenticatedSession } from '@/state/session'
import type { Skill } from '@/types/content'
import type { PlacementResult, Profile } from '@/types/domain'
import { COULEURS } from '@/lib/couleurs'
import { valideeParLeTest } from '@/lib/maitrise'

// Ecran 2 des maquettes : 1d (test en cours) et 1e (resultat).
//
// Le test ne cherche pas a noter l'eleve : il le situe domaine par domaine, en
// supposant qu'il sait (sprint C4, lib/placement.ts). Rien n'est affiche comme
// un echec. Il se met en pause : l'etat reste sur l'appareil, les reponses
// sont deja au serveur.

type Phase = 'accueil' | 'test' | 'resultat'

/** Ce qui est garde sur l'appareil pour reprendre le test plus tard. */
interface Sauvegarde {
  state: PlacementState
  trace: { skillId: string; correct: boolean }[]
  revue: { exerciseId: string; reponse: string | null; correction: QuestionRevue['correction'] }[]
}

const cleSauvegarde = (userId: string) => `racine.positionnement.${userId}`

function lireSauvegarde(userId: string): Sauvegarde | null {
  try {
    const brut = window.localStorage.getItem(cleSauvegarde(userId))
    const s = brut ? (JSON.parse(brut) as Sauvegarde) : null
    // Une sauvegarde de l'ancien test (sans domaines) ne se reprend pas.
    return s && Array.isArray(s.state?.domaines) && !s.state.done ? s : null
  } catch {
    return null
  }
}

function ecrireSauvegarde(userId: string, s: Sauvegarde | null) {
  try {
    if (s) window.localStorage.setItem(cleSauvegarde(userId), JSON.stringify(s))
    else window.localStorage.removeItem(cleSauvegarde(userId))
  } catch {
    // Navigation privee : le test continue, sans reprise possible.
  }
}

export default function PlacementTestPage() {
  const { session, completePlacement, corriger } = useAuthenticatedSession()

  const userId = session.profile.id
  const [reprise] = useState(() => lireSauvegarde(userId))
  const [state, setState] = useState<PlacementState>(
    () => reprise?.state ?? startPlacement(session.profile.niveau_scolaire),
  )
  const [answer, setAnswer] = useState('')
  const [phase, setPhase] = useState<Phase>('accueil')
  const [result, setResult] = useState<PlacementResult | null>(null)
  /** Historique affiche dans le panneau lateral "ce que le test cherche". */
  const [trace, setTrace] = useState<{ skillId: string; correct: boolean }[]>(reprise?.trace ?? [])
  /** Correction en cours : le serveur n'a pas encore repondu. */
  const [correcting, setCorrecting] = useState(false)
  const [correctionError, setCorrectionError] = useState<string | null>(null)
  /** Questions posees, pour la correction montree a la fin du test. */
  const [revue, setRevue] = useState<QuestionRevue[]>(() =>
    (reprise?.revue ?? []).flatMap((q) => {
      const exercise = getExercise(q.exerciseId)
      return exercise ? [{ exercise, reponse: q.reponse, correction: q.correction }] : []
    }),
  )

  // Chaque reponse est gardee sur l'appareil : « Reprendre plus tard » reprend
  // a la question en cours.
  useEffect(() => {
    if (phase !== 'test') return
    ecrireSauvegarde(userId, {
      state,
      trace,
      revue: revue.map((q) => ({ exerciseId: q.exercise.id, reponse: q.reponse, correction: q.correction })),
    })
  }, [phase, userId, state, trace, revue])

  // Selection directe plutot que memoisee : une lecture de tableau indexe, la
  // memoisation couterait plus cher que le calcul.
  const exercise = state.current ? placementExercise(state.current) : null
  const currentSkill = state.current ? getSkill(state.current) : null

  const finish = useCallback((finalState: PlacementState) => {
    const progress: ProgressMap = {}
    const maintenant = new Date()
    for (const skill of allSkills) {
      const isMastered = finalState.mastered.includes(skill.id)
      progress[skill.id] = isMastered
        ? {
            ...emptyProgress(skill.id),
            status: 'mastered',
            score: skill.mastery_threshold.required,
            attempts: skill.mastery_threshold.out_of,
            review_box: 1,
            updated_at: maintenant.toISOString(),
            // Validee par le test : niveau 4, controles plus espaces (J+14, J+45).
            ...valideeParLeTest(maintenant),
          }
        : emptyProgress(skill.id)
    }

    const objectif = pickObjectif(finalState.mastered, session.profile.niveau_scolaire)
    const rootGaps = objectif ? findRootGaps(progress, objectif) : []
    const remaining = allSkills.length - finalState.mastered.length

    const placement: PlacementResult = {
      questions_posees: finalState.asked.length,
      competences_maitrisees: finalState.mastered.length,
      competences_totales: allSkills.length,
      lacunes_racines: rootGaps,
      objectif_skill_id: objectif ?? allSkills[allSkills.length - 1].id,
      estimation_semaines: estimateWeeks(remaining),
    }

    setResult(placement)
    completePlacement(placement, progress)
    ecrireSauvegarde(userId, null)
    setPhase('resultat')
  }, [session.profile.niveau_scolaire, completePlacement, userId])

  // Filet de securite : si la competence courante n'a aucune question a poser
  // (contenu incomplet, ou test deja termine), on cloture le positionnement avec
  // ce qui a deja ete mesure. L'eleve ne doit jamais se retrouver sur un ecran
  // sans issue : c'est le premier ecran apres son inscription.
  useEffect(() => {
    if (phase !== 'test' || exercise) return
    finish(state)
  }, [phase, exercise, state, finish])

  const validate = async () => {
    if (!exercise || !state.current || answer === '' || correcting) return

    setCorrecting(true)
    setCorrectionError(null)
    let isCorrect: boolean
    try {
      const correction = await corriger(exercise.id, answer, 'positionnement')
      isCorrect = correction.isCorrect
      setRevue((current) => [...current, { exercise, reponse: answer, correction }])
    } catch (cause) {
      // La reponse reste saisie : l'eleve n'a qu'a valider a nouveau.
      setCorrectionError(cause instanceof Error ? cause.message : String(cause))
      return
    } finally {
      setCorrecting(false)
    }

    setTrace((current) => [...current, { skillId: state.current as string, correct: isCorrect }])
    const next = answerPlacement(state, isCorrect)
    setAnswer('')
    setState(next)
    if (next.done) finish(next)
  }

  /** "Je ne sais pas encore" compte comme un echec, sans le dire ainsi. */
  const skip = () => {
    if (!state.current || !exercise || correcting) return
    setCorrectionError(null)
    // Le corrige d'une question passee est demande en fond, pour la revue de
    // fin de test : une reponse vide est comptee fausse. Le serveur la garde
    // (mode positionnement) : il ne corrige rien pour un eleve sans l'enregistrer.
    const passee = exercise
    const index = revue.length
    setRevue((current) => [...current, { exercise: passee, reponse: null, correction: null }])
    void corriger(passee.id, '', 'positionnement')
      .then((correction) =>
        setRevue((current) =>
          current.map((q, i) => (i === index ? { ...q, correction } : q)),
        ),
      )
      .catch(() => {
        // Sans corrige, la revue le dit pour cette question ; le test continue.
      })
    setTrace((current) => [...current, { skillId: state.current as string, correct: false }])
    const next = answerPlacement(state, false)
    setAnswer('')
    setState(next)
    if (next.done) finish(next)
  }

  if (phase === 'resultat' && result) {
    return <PlacementResultView result={result} prenom={session.profile.prenom} revue={revue} />
  }

  if (phase === 'accueil') {
    return (
      <AccueilTest
        prenom={session.profile.prenom}
        classe={session.profile.niveau_scolaire}
        naissance={session.profile.date_naissance}
        domaines={state.domaines.length}
        reprise={reprise !== null}
        onCommencer={() => setPhase('test')}
      />
    )
  }

  // L'effet ci-dessus cloture le test dans la foulee : on n'affiche jamais
  // d'impasse, seulement le temps d'un rendu.
  if (!exercise || !currentSkill) {
    return <LoadingScreen label="Analyse de tes réponses…" />
  }

  return (
    <div className="flex min-h-full flex-col bg-canvas">
      <header className="flex items-center gap-4 border-b border-divider bg-surface px-5 py-3.5 sm:gap-6 sm:px-8">
        <Wordmark className="hidden text-base sm:block" />
        <StepProgress current={state.domaineIndex} total={state.domaines.length} />
        <span className="shrink-0 text-[12.5px] font-semibold text-ink-subtle">
          Domaine {state.domaineIndex + 1} / {state.domaines.length}
        </span>
        <Link
          to="/travail"
          className="flex min-h-[44px] shrink-0 items-center rounded-[10px] border border-line px-3.5 text-[12.5px] font-semibold text-ink-muted hover:bg-muted"
        >
          <span className="sm:hidden">Pause</span>
          <span className="hidden sm:inline">Reprendre plus tard</span>
        </Link>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-10 sm:py-12">
          <div className="w-full max-w-[560px]">
            <div className="mb-5 flex flex-wrap gap-2">
              <Badge tone="accent">{currentSkill.domain_name}</Badge>
              <Badge tone="neutral">
                Niveau <Level value={currentSkill.school_level} />
              </Badge>
            </div>

            <RichText className="mb-7 font-display text-[22px] font-medium leading-snug text-ink sm:text-[27px]">
              {exercise.statement}
            </RichText>

            <ExerciseFigure image={exercise.image} className="-mt-3 mb-6" />

            <AnswerInput
              exercise={exercise}
              value={answer}
              onChange={setAnswer}
              onSubmit={() => void validate()}
              disabled={correcting}
            />

            {correctionError && (
              <p role="alert" className="mt-5 text-[13px] font-medium text-wrong">
                {correctionError}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={skip}
                className="text-[13px] font-medium text-ink-subtle underline underline-offset-4 hover:text-ink"
              >
                Je ne sais pas encore
              </button>
              <Button
                size="lg"
                onClick={() => void validate()}
                disabled={answer === '' || correcting}
              >
                {correcting ? 'Correction…' : 'Valider'}
              </Button>
            </div>
          </div>
        </div>

        <aside className="w-full shrink-0 border-t border-divider bg-surface px-6 py-8 lg:w-[360px] lg:border-l lg:border-t-0 lg:px-7">
          <SectionLabel className="mb-4">Ce que le test cherche</SectionLabel>
          <p className="mb-6 text-[13px] leading-relaxed text-ink-muted">
            Une ou deux questions par domaine : juste, la suivante est de ta classe ; fausse, elle
            est un peu plus simple. Ce qui est en dessous, on suppose que tu le sais.
          </p>

          <TestTrace trace={trace} currentSkill={currentSkill} />

          <p className="mt-7 rounded-card border border-divider bg-canvas p-4 text-xs leading-relaxed text-ink-subtle">
            Environ 10 à 15 minutes, avec une pause si tu veux : en revenant, tu reprends où tu en
            étais. Rien n'est noté, aucun résultat n'est partagé sans ton accord.
          </p>
        </aside>
      </div>
    </div>
  )
}

/** Avant la premiere question : la classe et l'age, d'ou part tout le test. */
function AccueilTest({
  prenom,
  classe,
  naissance,
  domaines,
  reprise,
  onCommencer,
}: {
  prenom: string
  classe: Profile['niveau_scolaire']
  naissance: string | null
  domaines: number
  reprise: boolean
  onCommencer: () => void
}) {
  return (
    <div className="flex min-h-full items-center justify-center bg-canvas px-5 py-10">
      <Card className="w-full max-w-[560px] p-7">
        <Wordmark className="mb-5 text-base" />
        <h1 className="font-display text-[24px] font-medium leading-snug text-ink">
          {reprise ? `On reprend, ${prenom} ?` : `On fait le point, ${prenom} ?`}
        </h1>
        <dl className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-canvas p-3">
            <dt className="text-[11.5px] text-ink-subtle">Ta classe</dt>
            <dd className="text-[15px] font-semibold text-ink">{classe ? <Level value={classe} /> : 'Pas indiquée'}</dd>
          </div>
          <div className="rounded-xl bg-canvas p-3">
            <dt className="text-[11.5px] text-ink-subtle">Ta date de naissance</dt>
            <dd className="text-[15px] font-semibold text-ink">{naissance ? formatDateLong(naissance) : 'Pas indiquée'}</dd>
          </div>
        </dl>
        <p className="mt-4 text-[13.5px] leading-relaxed text-ink-subtle">
          Le test part de ta classe : {domaines} domaines des maths, une ou deux questions chacun. On
          suppose que tu sais ce qui vient avant ; s'il te manque quelque chose, tes exercices iront le
          chercher. Rien n'est noté.
        </p>
        <p className="mt-2 text-[12.5px] text-ink-faint">
          Ce n'est pas ta classe ?{' '}
          <Link to="/profil" className="font-semibold text-accent hover:text-accent-600">
            Corrige-la dans ton profil
          </Link>{' '}
          avant de commencer.
        </p>
        <Button size="lg" className="mt-6" onClick={onCommencer}>
          {reprise ? 'Reprendre le test' : 'Commencer'}
        </Button>
      </Card>
    </div>
  )
}

/** Fil des competences deja evaluees, plus celle en cours. */
function TestTrace({
  trace,
  currentSkill,
}: {
  trace: { skillId: string; correct: boolean }[]
  currentSkill: Skill
}) {
  const recent = trace.slice(-3)

  return (
    <ol className="relative pl-[22px]">
      <span className="absolute bottom-2 left-[5px] top-2 w-0.5 bg-divider" aria-hidden />
      {recent.map((entry, index) => {
        const skill = getSkill(entry.skillId)
        if (!skill) return null
        return (
          <li key={`${entry.skillId}-${index}`} className="relative mb-5">
            <TraceDot color={entry.correct ? COULEURS.mastered : COULEURS.wrong} />
            <p className="text-[13px] font-semibold leading-snug text-ink">{skill.label}</p>
            <p
              className={cn(
                'text-[11.5px] leading-relaxed',
                entry.correct ? 'text-mastered' : 'text-wrong-600',
              )}
            >
              {entry.correct ? 'Juste' : 'Pas encore'} · {getDomain(skill.domain)?.name ?? skill.domain_name} ·{' '}
              <Level value={skill.school_level} />
            </p>
          </li>
        )
      })}

      <li className="relative mb-5">
        <TraceDot color={COULEURS.accent} />
        <p className="text-[13px] font-semibold leading-snug text-ink">{currentSkill.label}</p>
        <p className="text-[11.5px] leading-relaxed text-accent">
          En cours · <Level value={currentSkill.school_level} />
        </p>
      </li>

      <li className="relative opacity-50">
        <TraceDot color={COULEURS.locked200} />
        <p className="text-[13px] font-semibold leading-snug text-ink">Domaines suivants</p>
        <p className="text-[11.5px] leading-relaxed text-ink-faint">Une ou deux questions chacun</p>
      </li>
    </ol>
  )
}

function TraceDot({ color }: { color: string }) {
  return (
    <span
      aria-hidden
      className="absolute left-[-22px] top-1 h-3 w-3 rounded-full border-2 border-white"
      style={{ background: color, boxShadow: `0 0 0 2px ${color}` }}
    />
  )
}

/** Ecran 1e : la lacune racine est trouvee, on montre la chaine jusqu'a l'objectif. */
function PlacementResultView({
  result,
  prenom,
  revue,
}: {
  result: PlacementResult
  prenom: string
  revue: QuestionRevue[]
}) {
  const { session } = useAuthenticatedSession()
  const path = buildPathToTarget(session.progress, result.objectif_skill_id)
  const fenetre = fenetreDuChemin(path, 3)
  const resume = [...fenetre.tete, ...(fenetre.cachees.length > 0 ? [null] : []), ...fenetre.fin]
  const objectif = requireSkill(result.objectif_skill_id)
  const premiereLacune = result.lacunes_racines[0]
    ? requireSkill(result.lacunes_racines[0])
    : null

  return (
    <div className="flex min-h-full items-center justify-center bg-canvas px-5 py-12">
      <div className="w-full max-w-[840px] animate-fade-up">
        <div className="mb-8 text-center">
          <Badge tone="accent" className="mb-4">
            Diagnostic terminé · {result.questions_posees} questions
          </Badge>
          <h1 className="font-display text-[28px] font-medium leading-tight tracking-[-0.015em] text-ink sm:text-[34px]">
            {prenom}, on a trouvé le point de départ
          </h1>
          <p className="mx-auto mt-3 max-w-[520px] text-sm leading-relaxed text-ink-subtle">
            {premiereLacune ? (
              <>
                Le blocage sur « {objectif.label} » vient de « {premiereLacune.label} », une
                compétence de <Level value={premiereLacune.school_level} />. On la répare, le
                reste suivra.
              </>
            ) : (
              <>Tout est acquis jusqu'à « {objectif.label} ». On peut attaquer directement.</>
            )}
          </p>
        </div>

        <Card className="mb-6 overflow-x-auto scroll-slim">
          <ol className="flex min-w-[560px] items-start">
            {resume.map((element, index) => (
              <li key={element === null ? 'replie' : element.skill.id} className="flex flex-1 items-center">
                {element === null ? (
                  // Le milieu d'un long chemin, replie (sprint C2) : /parcours le montre en entier.
                  <div className="flex-1 text-center">
                    <span className="mx-auto mb-2 grid h-[52px] w-[52px] place-items-center rounded-full border border-dashed border-line text-[13px] font-semibold text-ink-muted">
                      +{fenetre.cachees.length}
                    </span>
                    <p className="text-[12px] leading-snug text-ink-subtle">étapes, à voir dans ton parcours</p>
                  </div>
                ) : (
                  <div className="flex-1 text-center">
                    <PathNodeCircle step={element} />
                    <p className="text-[13px] font-semibold leading-snug text-ink">
                      {element.skill.label}
                    </p>
                    <p className={cn('text-[11.5px] font-semibold leading-relaxed', nodeCaptionTone(element))}>
                      {nodeCaption(element)}
                    </p>
                  </div>
                )}
                {index < resume.length - 1 && (
                  <span className="relative mx-1 h-0.5 w-8 shrink-0 self-start bg-line" style={{ marginTop: 26 }}>
                    <span className="absolute -top-[3px] right-[-1px] h-0 w-0 border-y-4 border-l-[7px] border-y-transparent border-l-line" />
                  </span>
                )}
              </li>
            ))}
          </ol>
        </Card>

        <div className="mb-7 grid gap-4 sm:grid-cols-3">
          <StatCard
            value={String(result.competences_maitrisees)}
            tone="text-mastered"
            label={`compétences maîtrisées sur ${result.competences_totales}`}
          />
          <StatCard
            value={String(result.lacunes_racines.length)}
            tone="text-progress"
            label="lacune(s) racine à réparer d'abord"
          />
          <StatCard
            value={`~${result.estimation_semaines} sem.`}
            tone="text-ink"
            label="estimation à 15 min / jour"
          />
        </div>

        <RevueTest questions={revue} />

        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink to="/travail" size="lg">
            Commencer mon parcours
          </ButtonLink>
          <ButtonLink to="/parcours" size="lg" variant="secondary">
            Voir tout mon graphe
          </ButtonLink>
        </div>
      </div>
    </div>
  )
}

function PathNodeCircle({ step }: { step: ReturnType<typeof buildPathToTarget>[number] }) {
  const tone = step.isTarget
    ? 'border-dashed border-locked-200 bg-surface text-ink-subtle'
    : step.isRootGap
      ? 'border-accent bg-accent-50 text-accent-700'
      : step.status === 'mastered'
        ? 'border-mastered bg-mastered-50 text-mastered-700'
        : step.status === 'in_progress'
          ? 'border-progress bg-progress-50 text-progress-700'
          : 'border-locked-200 bg-muted text-ink-subtle'

  return (
    <span
      className={cn(
        'mx-auto mb-2.5 flex h-[52px] w-[52px] items-center justify-center rounded-full border-2 text-[13px] font-semibold',
        tone,
      )}
    >
      <Level value={step.skill.school_level} />
    </span>
  )
}

function nodeCaption(step: ReturnType<typeof buildPathToTarget>[number]): string {
  if (step.isTarget) return 'Objectif'
  if (step.isRootGap) return 'Lacune racine'
  if (step.status === 'mastered') return 'Acquis'
  if (step.status === 'in_progress') return 'Fragile'
  return 'Verrouillé'
}

function nodeCaptionTone(step: ReturnType<typeof buildPathToTarget>[number]): string {
  if (step.isTarget) return 'text-ink-faint'
  if (step.isRootGap) return 'text-accent'
  if (step.status === 'mastered') return 'text-mastered-700'
  if (step.status === 'in_progress') return 'text-progress-700'
  return 'text-ink-faint'
}

function StatCard({ value, label, tone }: { value: string; label: string; tone: string }) {
  return (
    <Card tone="flat" className="p-5">
      <p className={cn('font-display text-[26px] leading-none', tone)}>{value}</p>
      <p className="mt-2 text-[12.5px] leading-relaxed text-ink-subtle">{label}</p>
    </Card>
  )
}
