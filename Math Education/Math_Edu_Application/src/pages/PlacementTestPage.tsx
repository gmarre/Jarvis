import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { domains, getExercise, getSkill, levelRank, skills as allSkills } from '@/content'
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
import { AnswerInput } from '@/components/exercise/AnswerInput'
import { RevueTest } from '@/components/exercise/RevueTest'
import type { QuestionRevue } from '@/lib/revue'
import { ecrireSauvegarde, lireSauvegarde } from '@/lib/sauvegardeTest'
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
import { useDailyPlan } from '@/state/usePlan'
import type { PublicExercise } from '@/types/content'
import type { PlacementResult, Profile } from '@/types/domain'

// Ecran 2 des maquettes : 1d (test en cours) et 1e (resultat).
//
// Le test ne cherche pas a noter l'eleve : il le situe domaine par domaine, en
// supposant qu'il sait (sprint C4, lib/placement.ts). Rien n'est affiche comme
// un echec. Il se met en pause : l'etat reste sur l'appareil, les reponses
// sont deja au serveur.

type Phase = 'accueil' | 'test' | 'enregistrement' | 'resultat'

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
  /**
   * Verdict de la question qui vient d'etre corrigee, montre avant la suivante
   * (retours de Gauthier du 9 novembre 2026 : ne pas savoir si l'on a reussi
   * etait frustrant). Le moteur a deja avance et la sauvegarde est faite : une
   * pause sur cet ecran ne perd rien.
   */
  const [retour, setRetour] = useState<RetourQuestion | null>(null)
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
        const rejoue = rejouerPositionnement(ouvert.niveau, ouvert.vus, ouvert.reponses, ouvert.debut)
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

  const exercise = state.current ? placementExercise(state.current, state.vus, state.graine) : null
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
      setState(startPlacement(ouverture.niveau, ouverture.vus, ouverture.debut))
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
        // Gardee en base (colonne de 0033), plus jamais affichee : comptee sur
        // tout le programme jusqu'a la 3e, elle annoncait ~80 semaines a un CM2
        // (audit UX, texte faux).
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
  // C'est aussi lui qui clot le test apres la derniere question, une fois son
  // verdict lu.
  useEffect(() => {
    if (phase !== 'test' || exercise || retour) return
    void finish(state)
  }, [phase, exercise, state, finish, retour])

  /** Applique une reponse corrigee par le serveur, puis passe a la suite. */
  function avancer(isCorrect: boolean, exerciceId: string) {
    setTrace((current) => [...current, { skillId: state.current as string, correct: isCorrect }])
    const next = answerPlacement(state, isCorrect, exerciceId)
    setAnswer('')
    setState(next)
  }

  const validate = async () => {
    if (!exercise || !state.current || answer === '' || correcting) return
    setCorrecting(true)
    setCorrectionError(null)
    try {
      const correction = await corriger(exercise.id, answer, 'positionnement')
      setRevue((current) => [...current, { exercise, reponse: answer, correction }])
      setRetour({ exercise, juste: correction.isCorrect, passee: false, attendu: correction.expected, erreur: correction.misconception })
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
      setRetour({ exercise, juste: false, passee: true, attendu: correction.expected, erreur: null })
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

  if (phase === 'test' && retour) {
    return <VerdictQuestion retour={retour} dernier={state.done} onSuivant={() => setRetour(null)} />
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
          Étape {state.domaineIndex + 1} sur {state.domaines.length}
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
            {/* Ni classe ni niveau : un CM2 a qui l'on annonce « Niveau CE1 »
                comprend qu'il est en retard (audit UX, AUDIT_UX.md §2.3). */}
            <div className="mb-5 flex flex-wrap gap-2">
              <Badge tone="accent">{currentSkill.domain_name}</Badge>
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
          {/* Le verdict de chaque question s'affiche apres elle (VerdictQuestion) ;
              la correction detaillee se lit a la fin, repliee. */}
          <SectionLabel className="mb-4">Ce que le test cherche</SectionLabel>
          <p className="text-[13px] leading-relaxed text-ink-muted">
            Une ou deux questions par domaine des maths. Si une question est difficile, la suivante
            est plus simple. Tu ne sais pas ? Touche « Je ne sais pas encore » : c’est normal, et ça
            aide à trouver par où commencer.
          </p>

          <p className="mt-7 rounded-card border border-divider bg-canvas p-4 text-xs leading-relaxed text-ink-subtle">
            Environ 10 à 15 minutes, avec une pause si tu veux : en revenant dans les 7 jours, tu
            reprends où tu en étais. Rien n'est noté : le test sert à construire ton parcours.
          </p>
        </aside>
      </div>
    </div>
  )
}

interface RetourQuestion {
  exercise: PublicExercise
  juste: boolean
  /** « Je ne sais pas encore » : pas de reponse a juger. */
  passee: boolean
  attendu: string
  /** Erreur de raisonnement revelee par le distracteur choisi (QCM). */
  erreur: string | null
}

/**
 * Verdict d'une question du test, avant la suivante. Les mots restent doux
 * (« Pas encore ») : le test situe, il ne note pas, et une question ratee
 * fait descendre a une plus simple. La bonne reponse est donnee tout de suite.
 */
function VerdictQuestion({ retour, dernier, onSuivant }: { retour: RetourQuestion; dernier: boolean; onSuivant: () => void }) {
  const { exercise, juste, passee, attendu, erreur } = retour
  return (
    <div className="flex min-h-full items-center justify-center bg-canvas px-5 py-10">
      <Card className="w-full max-w-[560px] p-7" aria-live="polite">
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
        <p className="mt-4 text-[12.5px] leading-relaxed text-ink-faint">
          {juste
            ? 'Bien vu, on continue.'
            : 'C’est normal : la suite s’adapte, et la correction complète t’attend à la fin du test.'}
        </p>
        <Button size="lg" className="mt-6" onClick={onSuivant} autoFocus>
          {dernier ? 'Voir mon résultat' : 'Question suivante'}
        </Button>
      </Card>
    </div>
  )
}

/** Avant la premiere question : la classe, d'ou part tout le test, et la duree. */
function AccueilTest({
  prenom,
  classe,
  domaines,
  reprise,
  enCours,
  erreur,
  onCommencer,
}: {
  prenom: string
  classe: Profile['niveau_scolaire']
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
            <dt className="text-[11.5px] text-ink-subtle">Durée</dt>
            <dd className="text-[15px] font-semibold text-ink">10 à 15 minutes</dd>
          </div>
        </dl>
        {classe ? (
          <>
            <p className="mt-4 text-[13.5px] leading-relaxed text-ink-subtle">
              {lycee && 'Le contenu va pour l’instant jusqu’à la 3e : le test porte sur le programme de 3e. '}
              {domaines} étapes, une par domaine des maths, avec une ou deux questions chacune. Rien
              n’est noté, et tu peux faire une pause.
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

/**
 * Fin du test : un seul ecran, sans defilement au telephone (audit UX,
 * AUDIT_UX.md §2.3, idee « trois cases » de l'imaginatif). L'eleve lit par
 * quoi il commence et pourquoi, puis un seul bouton ouvre son premier
 * exercice. Le detail par domaine et la correction du test passent dans
 * « Pour ton parent », replie : ils faisaient 6 a 8 ecrans avant le bouton.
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
  const plan = useDailyPlan()
  const classe = session.profile.niveau_scolaire ?? getSkill(result.objectif_skill_id)?.school_level ?? null
  const surLaClasse = classe ? overallProgress(session.progress, domains.map((d) => d.id), classe) : null

  const objectif = plan.objectif
  const depart = plan.priority
  // L'etape d'entre deux : ce que la competence de depart ouvre sur le chemin
  // de l'objectif. Absente quand le depart ouvre directement l'objectif.
  const indexDepart = depart ? plan.path.findIndex((e) => e.skill.id === depart.id) : -1
  const entreDeux =
    indexDepart >= 0
      ? plan.path.slice(indexDepart + 1).find((e) => !e.isTarget && e.status !== 'mastered')?.skill
      : undefined
  const marche = depart !== null && objectif !== null && depart.id !== objectif.id

  return (
    <div className="flex min-h-full items-center justify-center bg-canvas px-5 py-8 sm:py-12">
      <div className="w-full max-w-[560px] animate-fade-up">
        <h1 className="font-display text-[26px] font-medium leading-tight tracking-[-0.015em] text-ink sm:text-[30px]">
          {prenom}, on sait par où commencer
        </h1>

        {depart && objectif && (
          <ol className="mt-6 flex flex-col gap-2.5">
            <EtapeResultat titre={classe ? <>En <Level value={classe} /></> : 'Ton objectif'} nom={objectif.label} />
            {entreDeux && <EtapeResultat titre="Il faut" nom={entreDeux.label} />}
            {marche && <EtapeResultat titre="Et d’abord" nom={depart.label} active />}
          </ol>
        )}

        <p className="mt-5 text-[14px] leading-relaxed text-ink-subtle">
          {!depart
            ? 'Le test est fini. Ton travail du jour t’attend.'
            : marche
              ? 'Il te manque une marche : on va la construire, puis tu avanceras.'
              : 'Tu commences directement par là.'}
        </p>

        <ButtonLink to={depart ? `/exercice/${depart.id}` : '/travail'} size="lg" fullWidth className="mt-6">
          Commencer
        </ButtonLink>
        {/* Retours du 9 novembre 2026 : on doit pouvoir rentrer sans commencer. */}
        {depart && (
          <ButtonLink to="/travail" variant="secondary" size="lg" fullWidth className="mt-2.5">
            Retour à l’accueil
          </ButtonLink>
        )}

        <details className="group mt-8 rounded-card border border-divider bg-surface">
          <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between px-4 text-[13.5px] font-semibold text-ink-muted">
            Pour ton parent : le détail du test
            <span aria-hidden className="text-ink-faint transition group-open:rotate-90">
              ›
            </span>
          </summary>
          <div className="border-t border-divider p-4">
            <p className="mb-4 text-[12.5px] leading-relaxed text-ink-subtle">
              {result.questions_posees} questions, une ou deux par domaine, jusqu’à deux classes sous la sienne. Ce
              qui est en dessous est supposé acquis, puis vérifié par des rappels.
              {classe && surLaClasse && surLaClasse.total > 0 && (
                <>
                  {' '}
                  En <Level value={classe} /> : {surLaClasse.mastered} compétences acquises ou supposées sur{' '}
                  {surLaClasse.total}.
                </>
              )}
            </p>
            {classe && <MaClasse progress={session.progress} classe={classe} className="mb-5" />}
            <RevueTest questions={revue} />
          </div>
        </details>
      </div>
    </div>
  )
}

/** Une case de la chaine du resultat : un titre court, le nom de la competence. */
function EtapeResultat({ titre, nom, active = false }: { titre: ReactNode; nom: string; active?: boolean }) {
  return (
    <li
      className={cn('rounded-card border px-4 py-3', active ? 'border-accent bg-accent-50' : 'border-divider bg-surface')}
    >
      <p className={cn('text-[12px] font-semibold', active ? 'text-accent-700' : 'text-ink-subtle')}>{titre}</p>
      <p className="mt-0.5 text-[15px] font-semibold leading-snug text-ink">{nom}</p>
    </li>
  )
}
