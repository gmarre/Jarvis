import { useMemo, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'

import { AppShell, PageBody } from '@/components/layout/AppShell'
import { AnswerInput } from '@/components/exercise/AnswerInput'
import { ExerciseFigure } from '@/components/exercise/ExerciseFigure'
import { VerdictQuestion, type RetourQuestion } from '@/components/exercise/VerdictQuestion'
import { RichText } from '@/components/ui/RichText'
import { IconClose } from '@/components/ui/icons'
import { getDomain, getExercisesForSkill, getMindmap, getSkill } from '@/content'
import { titreSansClasse } from '@/lib/cartable'
import { cn } from '@/lib/cn'
import { jamaisVusDabord } from '@/lib/redescente'
import { jourDuControle } from '@/lib/revision'
import {
  chapitresApresTest,
  demarrerTest,
  prochaineQuestion,
  QUESTIONS_DU_TEST,
  repondre,
  resultatDuTest,
  type EtatTest,
} from '@/lib/testControle'
import { useAccueil } from '@/state/useAccueil'
import { useAuthenticatedSession } from '@/state/session'
import type { PublicExercise } from '@/types/content'
import type { ResultatTestControle } from '@/types/domain'

// Le test d'un controle (sprint C15, maquettes TestControle*.dc.html et
// Ord-TestControle*.dc.html validees par Gauthier) : 15 questions qui
// descendent jusqu'a la racine (lib/testControle.ts), puis le plan jusqu'a la
// date. Les reponses sont de vraies tentatives d'exercice, corrigees par le
// serveur comme les autres. Depuis le 9 novembre 2026, chaque question a son
// verdict avec la bonne reponse (Gauthier : « les reponses dans tous les
// cas ») ; « Je ne sais pas encore » est alors une tentative ratee, comme au
// test d'entree, sinon le serveur ne rendrait pas la reponse attendue.

/** Un exercice d'entrainement jamais vu si possible : on mesure, on n'apprend pas encore. */
function exercicePour(skillId: string, tentatives: { exercise_id: string; is_correct: boolean; skill_id: string }[]): PublicExercise | null {
  const ordre = jamaisVusDabord(getExercisesForSkill(skillId), tentatives.filter((t) => t.skill_id === skillId))
  return ordre.find((e) => e.level === 'entrainement') ?? ordre[0] ?? null
}

export default function TestControlePage() {
  const { session, answerExercise, enregistrerTestControle } = useAuthenticatedSession()
  const { plan, planning } = useAccueil()
  const controle = plan.controle?.controle ?? null

  const [phase, setPhase] = useState<'intro' | 'question' | 'plan'>(() => (controle?.test_resultat ? 'plan' : 'intro'))
  const [etat, setEtat] = useState<EtatTest>(() =>
    demarrerTest(controle ?? { chapitres: [], competences: [] }),
  )
  const [resultat, setResultat] = useState<ResultatTestControle | null>(controle?.test_resultat ?? null)
  const [answer, setAnswer] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  /** Verdict de la question qui vient d'etre corrigee ; le test a deja avance. */
  const [retour, setRetour] = useState<RetourQuestion | null>(null)
  const debut = useRef(Date.now())

  const question = prochaineQuestion(etat)
  const exercice = useMemo(
    () => (question ? exercicePour(question.skillId, session.attempts) : null),
    // Fige a l'arrivee de la question : la tentative enregistree ne doit pas la changer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [question?.skillId],
  )

  if (!controle) return <Navigate to="/travail" replace />

  const nom = (() => {
    const m = getMindmap(controle.chapitres[0])
    return (m && getDomain(m.domain)?.name) ?? 'ton contrôle'
  })()

  const finir = async (e: EtatTest) => {
    const r = resultatDuTest(e)
    setResultat(r)
    setPhase('plan')
    try {
      await enregistrerTestControle(controle.id, r)
    } catch (cause) {
      // Jamais d'echec silencieux : le plan s'affiche, mais l'eleve sait qu'il n'est pas garde.
      setErreur(cause instanceof Error ? cause.message : 'Ton résultat n’a pas pu être gardé.')
    }
  }

  /** Envoie la reponse (vide pour « Je ne sais pas encore »), avance le test, montre le verdict. */
  const envoyer = async (brute: string) => {
    if (!exercice || !question || envoi) return
    setEnvoi(true)
    setErreur(null)
    try {
      const r = await answerExercise(exercice, brute, Math.round((Date.now() - debut.current) / 1000))
      const passee = brute === ''
      setEtat(repondre(etat, question.skillId, !passee && r.isCorrect, session.progress))
      setAnswer('')
      setRetour({ exercise: exercice, juste: !passee && r.isCorrect, passee, attendu: r.expected, erreur: passee ? null : r.misconception })
    } catch (cause) {
      setErreur(cause instanceof Error ? cause.message : 'La réponse n’a pas pu être envoyée. Réessaie.')
    } finally {
      setEnvoi(false)
    }
  }

  const valider = () => {
    if (answer !== '') void envoyer(answer)
  }

  const questionSuivante = () => {
    setRetour(null)
    debut.current = Date.now()
    if (!prochaineQuestion(etat)) void finir(etat)
  }

  const commencer = () => {
    setPhase('question')
    debut.current = Date.now()
    if (!prochaineQuestion(etat)) void finir(etat)
  }

  const haut =
    phase === 'intro'
      ? 'Test du contrôle'
      : phase === 'question' && retour
        ? `Question ${etat.posees.length} sur ${QUESTIONS_DU_TEST}`
        : phase === 'question' && question
          ? `Question ${question.numero} sur ${QUESTIONS_DU_TEST}`
          : 'Résultat du test'
  const seances = planning.seances.filter((s) => s.type === 'avenir' || s.type === 'aujourdhui' || s.type === 'controle')

  return (
    <AppShell>
      <PageBody className="max-w-[760px] pt-3 lg:pt-8">
        <div className="mb-2 flex items-center gap-1">
          <Link to="/travail" aria-label="Quitter" className="-ml-2 flex h-11 w-11 items-center justify-center rounded-btn text-ink-muted hover:bg-muted">
            <IconClose size={20} />
          </Link>
          <span className="flex-1 text-[15px] font-semibold text-ink">{haut}</span>
        </div>
        {phase === 'question' && (
          <div className="mb-3 flex gap-0.5" aria-hidden>
            {Array.from({ length: QUESTIONS_DU_TEST }, (_, i) => (
              <span
                key={i}
                className={cn('h-1.5 flex-1 rounded-full', i < etat.posees.length ? 'bg-accent' : i === etat.posees.length ? 'bg-accent-300' : 'bg-line')}
              />
            ))}
          </div>
        )}

        {phase === 'intro' && (
          <div className="flex flex-col gap-3">
            <span className="self-start rounded-full bg-accent px-2.5 py-0.5 text-[12px] font-semibold text-on-accent">
              {nom}, {jourDuControle(controle.date_controle)}
            </span>
            <h1 className="font-display text-[24px] font-semibold leading-[30px] text-ink">Avant de réviser, on fait le point sur ton contrôle</h1>
            <ul className="flex flex-col gap-2.5">
              {[
                `${QUESTIONS_DU_TEST} questions sur les chapitres de ton contrôle.`,
                'On commence par ce que ta classe demande, puis on remonte aux bases s’il le faut.',
                'Après chaque question, tu sais si c’est juste, avec la bonne réponse.',
                'Rien n’est noté. « Je ne sais pas encore » est une vraie réponse : elle nous dit où commencer.',
                'À la fin, ton plan de révision jusqu’à ton contrôle.',
              ].map((r) => (
                <li key={r} className="flex gap-2.5 text-[15px] leading-[21px] text-ink">
                  <span className="mt-[7px] h-2 w-2 shrink-0 rounded-full bg-accent" />
                  {r}
                </li>
              ))}
            </ul>
            <button type="button" onClick={commencer} className="mt-3 h-[52px] rounded-btn bg-accent text-[17px] font-bold text-on-accent lg:max-w-[340px]">
              Commencer, 15 min environ
            </button>
          </div>
        )}

        {phase === 'question' && retour && (
          <VerdictQuestion
            retour={retour}
            dernier={!prochaineQuestion(etat)}
            onSuivant={questionSuivante}
            apresUneErreur="C’est normal : le test remonte aux bases, et ton plan de révision en tiendra compte."
            className="max-w-none"
          />
        )}

        {phase === 'question' && !retour && question && exercice && (
          <div className="flex flex-col gap-3">
            <div className="rounded-panel border border-line bg-surface p-5">
              <RichText className="mb-5 font-display text-[19px] font-medium leading-snug text-ink">{exercice.statement}</RichText>
              <ExerciseFigure image={exercice.image} className="mb-4" />
              <AnswerInput exercise={exercice} value={answer} onChange={setAnswer} onSubmit={valider} disabled={envoi} />
            </div>
            {erreur && (
              <p role="alert" className="text-[14px] font-medium text-wrong">
                {erreur}
              </p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={valider}
                disabled={answer === '' || envoi}
                className="h-[52px] flex-1 rounded-btn bg-accent text-[17px] font-bold text-on-accent disabled:opacity-50"
              >
                {envoi ? 'Envoi…' : 'Valider'}
              </button>
              <button
                type="button"
                onClick={() => void envoyer('')}
                disabled={envoi}
                className="h-12 flex-1 rounded-btn border-2 border-locked-200 bg-surface text-[15px] font-semibold text-ink-soft"
              >
                Je ne sais pas encore
              </button>
            </div>
          </div>
        )}

        {phase === 'plan' && resultat && (
          <div className="flex flex-col gap-3">
            <h1 className="font-display text-[24px] font-semibold leading-[30px] text-ink">Ton plan pour {jourDuControle(controle.date_controle)}</h1>
            {erreur && (
              <p role="alert" className="rounded-card bg-wrong-50 p-3 text-[14px] font-medium text-wrong">
                {erreur}
              </p>
            )}
            <div className="flex flex-col gap-2.5 rounded-panel border border-line bg-surface px-3.5 py-3">
              {chapitresApresTest(controle, resultat).map((c) => (
                <div key={c.chapitre} className="flex gap-2.5">
                  <span
                    className={cn(
                      'mt-1 h-3 w-3 shrink-0 rounded-full',
                      c.etat === 'pret' ? 'bg-mastered' : c.etat === 'debloquer' ? 'bg-progress' : 'border-2 border-locked bg-surface',
                    )}
                  />
                  <div className="flex flex-col">
                    <span className="text-[14px] font-semibold text-ink">{titreSansClasse(getMindmap(c.chapitre)?.title ?? c.chapitre)}</span>
                    <span className="text-[14px] leading-[18px] text-ink-muted">
                      {c.etat === 'pret'
                        ? 'Prêt.'
                        : c.etat === 'debloquer'
                          ? `${c.aDebloquer} notion${c.aDebloquer > 1 ? 's' : ''} à débloquer avant.`
                          : 'À travailler.'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            {resultat.racines[0] && (
              <div className="flex flex-col gap-0.5 rounded-[14px] bg-progress-50 px-3.5 py-2.5">
                <span className="text-[12px] font-bold text-progress-900">On commence par</span>
                <span className="text-[14px] leading-5 text-ink">
                  {getSkill(resultat.racines[0])?.label} : c’est ce qui manque pour la suite.
                </span>
              </div>
            )}
            {seances.length > 0 && (
              <div className="flex flex-col gap-1.5">
                {seances.map((s) => (
                  <div key={s.cle} className="flex justify-between gap-2 rounded-[10px] border border-line bg-surface px-3 py-2 text-[14px]">
                    <span className="font-semibold text-ink">{s.detail.split(' : ')[0]}</span>
                    <span className="text-right text-ink-muted">{s.type === 'controle' ? 'Ton contrôle' : s.minutes ? `environ ${s.minutes} min` : 'ta séance'}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-1 flex gap-2">
              <Link to="/comprendre" className="flex h-[52px] flex-1 items-center justify-center rounded-btn bg-accent-50 text-[14px] font-semibold text-accent-700">
                Comprendre ma révision
              </Link>
              <Link to="/go" className="flex h-[52px] flex-1 items-center justify-center rounded-btn bg-accent text-[17px] font-bold text-on-accent">
                Go
              </Link>
            </div>
          </div>
        )}
      </PageBody>
    </AppShell>
  )
}
