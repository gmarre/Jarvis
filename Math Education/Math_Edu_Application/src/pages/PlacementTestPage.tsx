import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { domains, getDomain, getExercise, getSkill, levelRank, skills as allSkills } from '@/content'
import { libererCacheContenu } from '@/content/chargement'
import { repository } from '@/data'
import { emptyProgress, findRootGaps, overallProgress, type ProgressMap } from '@/lib/dag'
import {
  answerPlacement,
  estimateWeeks,
  pickObjectif,
  placementExercise,
  rejouerPositionnement,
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
import { MaClasse } from '@/components/parcours/MaClasse'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, SectionLabel } from '@/components/ui/Card'
import { Level, LoadingScreen } from '@/components/ui/Misc'
import { StepProgress } from '@/components/ui/Progress'
import { RichText } from '@/components/ui/RichText'
import { useAuthenticatedSession } from '@/state/session'
import type { SchoolLevel, Skill } from '@/types/content'
import type { PlacementResult, Profile } from '@/types/domain'
import { COULEURS } from '@/lib/couleurs'

// Ecran 2 des maquettes : 1d (test en cours) et 1e (resultat).
//
// Le test ne cherche pas a noter l'eleve : il le situe domaine par domaine, en
// supposant qu'il sait (sprint C4, lib/placement.ts). Rien n'est affiche comme
// un echec. Il se met en pause : l'etat reste sur l'appareil, les reponses
// sont deja au serveur.

type Phase = 'accueil' | 'test' | 'enregistrement' | 'resultat'

/** Une session de test se termine dans les 7 jours (terminer_positionnement, 0033). */
const DUREE_SESSION_MS = 7 * 24 * 3600 * 1000

/** Ce qui est garde sur l'appareil pour reprendre le test plus tard. */
interface Sauvegarde {
  /** Classe du profil au debut : changee depuis, le test recommence. */
  classe: SchoolLevel | null
  /** Debut de la session au serveur : au-dela de 7 jours, le test recommence. */
  debut: string
  state: PlacementState
  trace: { skillId: string; correct: boolean }[]
  revue: { exerciseId: string; reponse: string | null; correction: QuestionRevue['correction'] }[]
}

const cleSauvegarde = (userId: string) => `racine.positionnement.${userId}`

function lireSauvegarde(userId: string, classe: SchoolLevel | null): Sauvegarde | null {
  try {
    const brut = window.localStorage.getItem(cleSauvegarde(userId))
    const s = brut ? (JSON.parse(brut) as Sauvegarde) : null
    // Une sauvegarde de l'ancien test, d'une autre classe ou trop ancienne ne se reprend pas.
    if (!s || !s.debut || !Array.isArray(s.state?.domaines) || !Array.isArray(s.state?.vus) || s.state.done) return null
    if (s.classe !== classe) return null
    if (Date.now() - new Date(s.debut).getTime() > DUREE_SESSION_MS - 3600 * 1000) return null
    return s
  } catch {
    return null
  }
}

function ecrireSauvegarde(userId: string, s: Sauvegarde | null) {
  try {
    if (s) window.localStorage.setItem(cleSauvegarde(userId), JSON.stringify(s))
    else window.localStorage.removeItem(cleSauvegarde(userId))
  } catch {
    // Stockage plein : le cache du contenu (plusieurs Mo) en prend presque
    // tout. On le sacrifie, il se relit du serveur ; le test, lui, se perdait
    // a la remise en route de l'application (Gauthier, 2 novembre 2026).
    libererCacheContenu()
    try {
      if (s) window.localStorage.setItem(cleSauvegarde(userId), JSON.stringify(s))
    } catch {
      // Navigation privee : le test continue, sans reprise possible.
    }
  }
}

const message = (cause: unknown) => (cause instanceof Error ? cause.message : String(cause))

export default function PlacementTestPage() {
  const { session, terminerPositionnement, corriger } = useAuthenticatedSession()

  const userId = session.profile.id
  const classe = session.profile.niveau_scolaire
  const [reprise, setReprise] = useState(() => lireSauvegarde(userId, classe))
  const [debut, setDebut] = useState<string | null>(reprise?.debut ?? null)
  const [state, setState] = useState<PlacementState>(() => reprise?.state ?? startPlacement(classe))
  const [answer, setAnswer] = useState('')
  const [phase, setPhase] = useState<Phase>('accueil')
  const [result, setResult] = useState<PlacementResult | null>(null)
  /** Historique affiche dans le panneau lateral "ce que le test cherche". */
  const [trace, setTrace] = useState<{ skillId: string; correct: boolean }[]>(reprise?.trace ?? [])
  /** Correction ou enregistrement en cours : le serveur n'a pas encore repondu. */
  const [correcting, setCorrecting] = useState(false)
  const [correctionError, setCorrectionError] = useState<string | null>(null)
  // Sans sauvegarde sur l'appareil, on demande d'abord au serveur s'il y a un
  // test en cours : le bouton attend sa reponse.
  const [demarrage, setDemarrage] = useState<{ enCours: boolean; erreur: string | null }>(() => ({
    enCours: reprise === null,
    erreur: null,
  }))
  const [enregistrement, setEnregistrement] = useState<{ erreur: string | null; recommencer: boolean }>({
    erreur: null,
    recommencer: false,
  })
  /** Questions posees, pour la correction montree a la fin du test. */
  const [revue, setRevue] = useState<QuestionRevue[]>(() =>
    (reprise?.revue ?? []).flatMap((q) => {
      const exercise = getExercise(q.exerciseId)
      return exercise ? [{ exercise, reponse: q.reponse, correction: q.correction }] : []
    }),
  )

  // Chaque reponse est gardee sur l'appareil : « Pause » reprend a la question en cours.
  useEffect(() => {
    if (phase !== 'test' || !debut) return
    ecrireSauvegarde(userId, {
      classe,
      debut,
      state,
      trace,
      revue: revue.map((q) => ({ exerciseId: q.exercise.id, reponse: q.reponse, correction: q.correction })),
    })
  }, [phase, userId, classe, debut, state, trace, revue])

  // Reprise depuis le serveur (sprint C6) : la sauvegarde locale se perdait
  // quand le telephone vidait le stockage ou fermait l'application.
  useEffect(() => {
    if (reprise !== null) return
    let actif = true
    repository
      .reprendrePositionnement()
      .then((ouvert) => {
        if (!actif || !ouvert || ouvert.reponses.length === 0) return
        // Une classe changee depuis fait recommencer, comme pour la sauvegarde
        // locale ; un eleve de lycee passe le test de la plus haute classe.
        const classeDuContenu = allSkills.some((s) => s.school_level === classe)
        if (classeDuContenu && ouvert.niveau !== classe) return
        const rejoue = rejouerPositionnement(ouvert.niveau, ouvert.vus, ouvert.reponses)
        if (!rejoue || rejoue.state.done) return
        setState(rejoue.state)
        setTrace(rejoue.trace)
        setDebut(ouvert.debut)
        // La correction detaillee des questions deja passees n'est pas gardee
        // au serveur : la revue de fin ne montrera que les suivantes.
        setReprise({ classe, debut: ouvert.debut, state: rejoue.state, trace: rejoue.trace, revue: [] })
      })
      .catch(() => {
        // Serveur injoignable : le test commence normalement, rien n'est perdu.
      })
      .finally(() => actif && setDemarrage((d) => ({ ...d, enCours: false })))
    return () => {
      actif = false
    }
    // Une seule fois, a l'ouverture de l'ecran.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const exercise = state.current ? placementExercise(state.current, state.vus) : null
  const currentSkill = state.current ? getSkill(state.current) : null

  /** Commence une session au serveur (classe figee, exercices deja vus), ou reprend la sauvegarde. */
  async function commencer() {
    if (reprise) {
      setPhase('test')
      return
    }
    setDemarrage({ enCours: true, erreur: null })
    try {
      const ouverture = await repository.commencerPositionnement()
      setState(startPlacement(ouverture.niveau, ouverture.vus))
      setDebut(ouverture.debut)
      setTrace([])
      setRevue([])
      setPhase('test')
    } catch (cause) {
      setDemarrage({ enCours: false, erreur: message(cause) })
    }
  }

  /** Recommence de zero : nouvelle session, sauvegarde effacee. */
  function recommencer() {
    ecrireSauvegarde(userId, null)
    window.location.reload()
  }

  // L'ecran du resultat n'apparait qu'une fois le serveur d'accord : c'est lui
  // qui dit ce qui est acquis (terminer_positionnement, migration 0033).
  const finish = useCallback(
    async (finalState: PlacementState) => {
      setPhase('enregistrement')
      setEnregistrement({ erreur: null, recommencer: false })
      const progress: ProgressMap = {}
      for (const skill of allSkills) {
        progress[skill.id] = finalState.mastered.includes(skill.id)
          ? { ...emptyProgress(skill.id), status: 'mastered', niveau: 4 }
          : emptyProgress(skill.id)
      }
      const objectif = pickObjectif(finalState.mastered, classe)
      const placement: PlacementResult = {
        questions_posees: finalState.asked.length,
        competences_maitrisees: finalState.mastered.length,
        competences_totales: allSkills.length,
        lacunes_racines: objectif ? findRootGaps(progress, objectif) : [],
        objectif_skill_id: objectif ?? allSkills[allSkills.length - 1].id,
        estimation_semaines: estimateWeeks(allSkills.length - finalState.mastered.length),
      }
      try {
        const acquises = await terminerPositionnement(placement, {
          asked: finalState.asked,
          correct: finalState.correct,
          failed: finalState.failed,
        })
        setResult({ ...placement, competences_maitrisees: acquises.length })
        ecrireSauvegarde(userId, null)
        setPhase('resultat')
      } catch (cause) {
        const texte = message(cause)
        setEnregistrement({ erreur: texte, recommencer: /recommence/i.test(texte) })
      }
    },
    [classe, terminerPositionnement, userId],
  )

  // Filet de securite : si la competence courante n'a aucune question a poser
  // (contenu incomplet), on cloture avec ce qui a deja ete mesure. L'eleve ne
  // doit jamais se retrouver sur un ecran sans issue.
  useEffect(() => {
    if (phase !== 'test' || exercise) return
    void finish(state)
  }, [phase, exercise, state, finish])

  /** Applique une reponse corrigee par le serveur, puis passe a la suite. */
  function avancer(isCorrect: boolean, exerciceId: string) {
    setTrace((current) => [...current, { skillId: state.current as string, correct: isCorrect }])
    const next = answerPlacement(state, isCorrect, exerciceId)
    setAnswer('')
    setState(next)
    if (next.done) void finish(next)
  }

  const validate = async () => {
    if (!exercise || !state.current || answer === '' || correcting) return
    setCorrecting(true)
    setCorrectionError(null)
    try {
      const correction = await corriger(exercise.id, answer, 'positionnement')
      setRevue((current) => [...current, { exercise, reponse: answer, correction }])
      avancer(correction.isCorrect, exercise.id)
    } catch (cause) {
      // La reponse reste saisie : l'eleve n'a qu'a valider a nouveau.
      setCorrectionError(message(cause))
    } finally {
      setCorrecting(false)
    }
  }

  /**
   * « Je ne sais pas encore » compte comme un echec, sans le dire ainsi. On
   * attend que le serveur l'ait garde avant d'avancer : sinon la fin du test
   * pouvait partir avant lui et etre refusee (revue C4, P1).
   */
  const skip = async () => {
    if (!exercise || !state.current || correcting) return
    setCorrecting(true)
    setCorrectionError(null)
    try {
      const correction = await corriger(exercise.id, '', 'positionnement')
      setRevue((current) => [...current, { exercise, reponse: null, correction }])
      avancer(false, exercise.id)
    } catch (cause) {
      setCorrectionError(message(cause))
    } finally {
      setCorrecting(false)
    }
  }

  if (phase === 'resultat' && result) {
    return <PlacementResultView result={result} prenom={session.profile.prenom} revue={revue} />
  }

  if (phase === 'accueil') {
    return (
      <AccueilTest
        prenom={session.profile.prenom}
        classe={classe}
        naissance={session.profile.date_naissance}
        domaines={state.domaines.length}
        reprise={reprise !== null}
        enCours={demarrage.enCours}
        erreur={demarrage.erreur}
        onCommencer={() => void commencer()}
      />
    )
  }

  if (phase === 'enregistrement') {
    if (!enregistrement.erreur) return <LoadingScreen label="Analyse de tes réponses…" />
    return (
      <div className="flex min-h-full items-center justify-center bg-canvas px-5 py-10">
        <Card className="w-full max-w-[520px] p-7">
          <h1 className="font-display text-[22px] font-medium leading-snug text-ink">Ton test n’est pas enregistré</h1>
          <p className="mt-3 text-[13.5px] leading-relaxed text-ink-subtle">{enregistrement.erreur}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {enregistrement.recommencer ? (
              <Button onClick={recommencer}>Recommencer le test</Button>
            ) : (
              <Button onClick={() => void finish(state)}>Réessayer</Button>
            )}
          </div>
        </Card>
      </div>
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
        {/* Pendant la correction, la reponse part au serveur : pas de pause avant qu'elle soit gardee. */}
        {!correcting && (
          <Link
            to="/travail"
            className="flex min-h-[44px] shrink-0 items-center rounded-[10px] border border-line px-3.5 text-[12.5px] font-semibold text-ink-muted hover:bg-muted"
          >
            <span className="sm:hidden">Pause</span>
            <span className="hidden sm:inline">Reprendre plus tard</span>
          </Link>
        )}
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
                onClick={() => void skip()}
                disabled={correcting}
                className="min-h-[44px] text-[13px] font-medium text-ink-subtle underline underline-offset-4 hover:text-ink disabled:no-underline disabled:opacity-50"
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
            Une ou deux questions par domaine, autour de ta classe. Après une réponse fausse, la
            suivante est plus simple. Ce qui est en dessous, on suppose que tu le sais : si tu te
            trompes ensuite dans un exercice, on y revient.
          </p>

          <TestTrace trace={trace} currentSkill={currentSkill} />

          <p className="mt-7 rounded-card border border-divider bg-canvas p-4 text-xs leading-relaxed text-ink-subtle">
            Environ 10 à 15 minutes, avec une pause si tu veux : en revenant dans les 7 jours, tu
            reprends où tu en étais. Rien n'est noté : le test sert à construire ton parcours.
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
  enCours,
  erreur,
  onCommencer,
}: {
  prenom: string
  classe: Profile['niveau_scolaire']
  naissance: string | null
  domaines: number
  reprise: boolean
  enCours: boolean
  erreur: string | null
  onCommencer: () => void
}) {
  const lycee = classe !== null && levelRank(classe) > levelRank('3e')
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
        {classe ? (
          <>
            <p className="mt-4 text-[13.5px] leading-relaxed text-ink-subtle">
              {lycee
                ? 'Le contenu va pour l’instant jusqu’à la 3e : le test porte sur le programme de 3e.'
                : 'Le test part de ta classe.'}{' '}
              {domaines} domaines des maths, une ou deux questions chacun. On suppose que tu sais ce qui
              vient avant ; s'il te manque quelque chose, tes exercices iront le chercher. Rien n'est noté.
            </p>
            <p className="mt-2 text-[12.5px] text-ink-faint">
              Ce n'est pas ta classe ?{' '}
              <Link to="/profil" className="font-semibold text-accent hover:text-accent-600">
                Corrige-la dans ton profil
              </Link>{' '}
              avant de commencer.
            </p>
          </>
        ) : (
          <p className="mt-4 text-[13.5px] leading-relaxed text-ink-subtle">
            Le test part de ta classe :{' '}
            <Link to="/profil" className="font-semibold text-accent hover:text-accent-600">
              indique-la dans ton profil
            </Link>
            , puis reviens ici.
          </p>
        )}
        {erreur && (
          <p role="alert" className="mt-4 text-[13px] font-medium text-wrong">
            {erreur}
          </p>
        )}
        {classe && (
          <Button size="lg" className="mt-6" onClick={onCommencer} disabled={enCours}>
            {enCours ? 'Un instant…' : reprise ? 'Reprendre le test' : 'Commencer'}
          </Button>
        )}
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
      className="absolute left-[-22px] top-1 h-3 w-3 rounded-full border-2 border-surface"
      style={{ background: color, boxShadow: `0 0 0 2px ${color}` }}
    />
  )
}

/**
 * Fin du test d'entree : par domaine, ce qui est acquis dans la classe et ce
 * qui reste (retour de Gauthier du 2 novembre 2026). Avant, l'ecran montrait
 * seulement la premiere lacune racine, souvent la premiere question ratee, et
 * rien du reste.
 */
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
  const classe = session.profile.niveau_scolaire ?? getSkill(result.objectif_skill_id)?.school_level ?? null
  const surLaClasse = classe ? overallProgress(session.progress, domains.map((d) => d.id), classe) : null

  return (
    <div className="flex min-h-full items-center justify-center bg-canvas px-5 py-12">
      <div className="w-full max-w-[840px] animate-fade-up">
        <div className="mb-8 text-center">
          <Badge tone="accent" className="mb-4">
            Diagnostic terminé · {result.questions_posees} questions
          </Badge>
          <h1 className="font-display text-[28px] font-medium leading-tight tracking-[-0.015em] text-ink sm:text-[34px]">
            {prenom}, voici où tu en es
          </h1>
          <p className="mx-auto mt-3 max-w-[520px] text-sm leading-relaxed text-ink-subtle">
            {classe && surLaClasse && surLaClasse.total > 0 ? (
              <>
                Domaine par domaine, ce que tu sais déjà en <Level value={classe} /> et ce qui reste à travailler.
                Ton parcours commence par ce qui bloque le plus.
              </>
            ) : (
              'Ton parcours commence par ce qui bloque le plus.'
            )}
          </p>
        </div>

        {classe && surLaClasse && surLaClasse.total > 0 && (
          <div className="mb-7 grid gap-4 sm:grid-cols-3">
            <StatCard
              value={String(surLaClasse.mastered)}
              tone="text-mastered"
              label={`compétences de ta classe acquises ou supposées, sur ${surLaClasse.total}`}
            />
            <StatCard
              value={String(surLaClasse.total - surLaClasse.mastered)}
              tone="text-progress"
              label="compétences de ta classe à travailler"
            />
            <StatCard
              value={`~${result.estimation_semaines} sem.`}
              tone="text-ink"
              label="estimation à 15 min / jour"
            />
          </div>
        )}

        {classe && <MaClasse progress={session.progress} classe={classe} className="mb-7" />}

        <RevueTest questions={revue} />

        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink to="/travail" size="lg">
            Commencer mon parcours
          </ButtonLink>
          <ButtonLink to="/parcours" size="lg" variant="secondary">
            Choisir mon chemin
          </ButtonLink>
        </div>
      </div>
    </div>
  )
}

function StatCard({ value, label, tone }: { value: string; label: string; tone: string }) {
  return (
    <Card tone="flat" className="p-5">
      <p className={cn('font-display text-[26px] leading-none', tone)}>{value}</p>
      <p className="mt-2 text-[12.5px] leading-relaxed text-ink-subtle">{label}</p>
    </Card>
  )
}
