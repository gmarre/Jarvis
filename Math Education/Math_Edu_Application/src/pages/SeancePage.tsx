import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'

import { getExercise, getExercisesForSkill, getMindmap, getSkill, skills } from '@/content'
import { repository, RepositoryError } from '@/data'
import { formatHour, formatWeekday } from '@/lib/format'
import { tableauDuTour } from '@/lib/seance'
import { lirePreparation, planDeCours } from '@/lib/planDeCours'
import { AppShell, BoutonRetour, PageBody, PageHeader } from '@/components/layout/AppShell'
import { LienVisio } from '@/components/cours/LienVisio'
import { AnswerInput } from '@/components/exercise/AnswerInput'
import { ExerciseFigure } from '@/components/exercise/ExerciseFigure'
import { MindmapView } from '@/components/mindmap/MindmapView'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardTitle } from '@/components/ui/Card'
import { Field } from '@/components/ui/Field'
import { LoadingScreen, Notice } from '@/components/ui/Misc'
import { RichText } from '@/components/ui/RichText'
import type { Correction } from '@/lib/exercise'
import { useAuthenticatedSession } from '@/state/session'
import type { Inscrit, ReponseSeance, SeanceDirect } from '@/types/domain'

// Seance en temps reel (sprint C3, migration 0029, decision du 26 octobre
// 2026). Le professeur montre une carte mentale ou envoie un exercice ; chez
// les eleves inscrits, il s'affiche aussitot ; chacun repond, et le professeur
// voit qui a juste ou faux. Le direct passe par Supabase Realtime : a chaque
// changement, l'ecran relit l'etat (simple, et rien ne se perd si un message
// arrive pendant une lecture).

const NIVEAUX = { decouverte: 'Découverte', entrainement: 'Entraînement', maitrise: 'Maîtrise' } as const

function messageDe(cause: unknown, repli: string): string {
  return cause instanceof RepositoryError ? cause.message : repli
}

/** Etat de la seance, relu a chaque changement signale par le direct. */
function useSeance(slotId: string) {
  const [seance, setSeance] = useState<SeanceDirect | null | undefined>(undefined)
  const [reponses, setReponses] = useState<ReponseSeance[]>([])
  const [erreur, setErreur] = useState<string | null>(null)

  const relire = useCallback(() => {
    Promise.all([repository.getSeance(slotId), repository.getReponsesSeance(slotId)])
      .then(([s, r]) => {
        setSeance(s)
        setReponses(r)
        setErreur(null)
      })
      .catch((cause) => {
        setSeance((s) => (s === undefined ? null : s))
        setErreur(messageDe(cause, 'La séance n’a pas pu être lue. Vérifie ta connexion.'))
      })
  }, [slotId])

  useEffect(() => {
    relire()
    return repository.ecouterSeance(slotId, relire)
  }, [slotId, relire])

  return { seance, reponses, erreur, relire }
}

export default function SeancePage() {
  const { slotId = '' } = useParams()
  const { session, catalog } = useAuthenticatedSession()
  const etat = useSeance(slotId)
  const slot = catalog.slots.find((s) => s.id === slotId)
  const prof = session.profile.role === 'prof'

  if (etat.seance === undefined) return <LoadingScreen label="Ouverture de la séance…" />

  return (
    <AppShell>
      <PageBody>
        <BoutonRetour secours={prof ? '/prof/agenda' : '/cours'} />
        <PageHeader
          title="Séance en direct"
          subtitle={
            slot
              ? `${formatWeekday(slot.start_at)} ${formatHour(slot.start_at)} · ${slot.duree_min} min`
              : prof
                ? 'Ce que tu montres s’affiche aussitôt chez tes élèves.'
                : 'Ce que ton professeur montre s’affiche ici.'
          }
        />
        <div className="flex max-w-[860px] flex-col gap-5">
          <div className="max-w-[320px]">
            <LienVisio slotId={slotId} />
          </div>
          {etat.erreur && <Notice tone="progress">{etat.erreur}</Notice>}
          {prof ? (
            <VueProf slotId={slotId} seance={etat.seance} reponses={etat.reponses} relire={etat.relire} />
          ) : (
            <VueEleve slotId={slotId} seance={etat.seance} reponses={etat.reponses} />
          )}
        </div>
      </PageBody>
    </AppShell>
  )
}

// --- Professeur ---------------------------------------------------------------------

function VueProf({
  slotId,
  seance,
  reponses,
  relire,
}: {
  slotId: string
  seance: SeanceDirect | null
  reponses: ReponseSeance[]
  relire: () => void
}) {
  const { catalog } = useAuthenticatedSession()
  const [inscrits, setInscrits] = useState<Inscrit[]>([])
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const slot = catalog.slots.find((s) => s.id === slotId)
  const offre = catalog.offers.find((o) => o.id === slot?.offer_id)

  useEffect(() => {
    let annule = false
    repository
      .getInscrits(slotId)
      .then((i) => !annule && setInscrits(i))
      .catch((cause) => !annule && setErreur(messageDe(cause, 'Les inscrits n’ont pas pu être lus.')))
    return () => {
      annule = true
    }
  }, [slotId])

  // Les competences du cours et celles que les eleves ont choisies d'abord.
  const cibles = useMemo(
    () => [...new Set([...(offre?.skill_ids ?? []), ...inscrits.map((i) => i.skill_id).filter((x): x is string => !!x)])],
    [offre, inscrits],
  )
  // Cours prepare dans l'agenda (R9, P5) : la competence arrive par l'adresse,
  // ou par l'appareil si le professeur ouvre la seance autrement.
  const [params] = useSearchParams()
  const prepare = params.get('competence') || lirePreparation(slotId)
  const [choix, setChoix] = useState<string>(prepare && getSkill(prepare) ? prepare : '')
  // Carte ouverte en apercu chez le professeur seul, avant de la montrer
  // (retour n° 3 bis de Gauthier, sprint C10).
  const [apercu, setApercu] = useState<string | null>(null)
  const competence = choix || cibles[0] || ''
  const skill = getSkill(competence)
  const carte = getMindmap(skill?.mindmap_id)
  const tous = competence ? getExercisesForSkill(competence) : []
  // Les exercices du cours prepare passent en tete, marques « Prévu ».
  const prevus = new Set(competence && competence === prepare ? planDeCours(tous).map((e) => e.id) : [])
  const exercices = [...tous.filter((e) => prevus.has(e.id)), ...tous.filter((e) => !prevus.has(e.id))]

  async function pousser(type: 'carte' | 'exercice' | null, id: string | null) {
    setEnvoi(true)
    setErreur(null)
    try {
      await repository.pousserEnSeance(slotId, type, id)
      relire()
    } catch (cause) {
      setErreur(messageDe(cause, 'L’envoi n’a pas pu se faire. Réessaie.'))
    } finally {
      setEnvoi(false)
    }
  }

  const tableau = seance ? tableauDuTour(inscrits, reponses, seance.tour) : []
  const justes = tableau.filter((l) => l.reponse?.juste).length
  const repondu = tableau.filter((l) => l.reponse).length

  return (
    <>
      <Card>
        <CardTitle>En ce moment chez les élèves</CardTitle>
        <Affiche seance={seance} />
        {seance?.element_type && (
          <Button size="sm" variant="secondary" className="mt-3" disabled={envoi} onClick={() => void pousser(null, null)}>
            Tout retirer
          </Button>
        )}
      </Card>

      {seance?.element_type === 'exercice' && (
        <Card>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="mb-0">Réponses</CardTitle>
            <span className="text-[14px] text-ink-subtle">
              {repondu} / {tableau.length} ont répondu · {justes} juste{justes > 1 ? 's' : ''}
            </span>
          </div>
          {tableau.length === 0 ? (
            <p className="text-[14px] text-ink-subtle">Aucun élève inscrit à ce cours.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {tableau.map((l) => (
                <li key={l.eleve_id} className="flex flex-wrap items-center gap-2 rounded-xl border border-divider px-3 py-2.5">
                  <span className="min-w-[90px] text-[14px] font-semibold text-ink">{l.prenom}</span>
                  {l.reponse ? (
                    <>
                      {/* Tapee par l'eleve : du texte, jamais rendu en HTML. */}
                      <span className="flex-1 break-words text-[14px] text-ink-soft">{l.reponse.texte}</span>
                      <Badge tone={l.reponse.juste ? 'mastered' : 'wrong'}>{l.reponse.juste ? 'Juste' : 'Faux'}</Badge>
                    </>
                  ) : (
                    <span className="flex-1 text-[14px] text-ink-faint">en train de répondre…</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <Card>
        <CardTitle>Montrer aux élèves</CardTitle>
        {erreur && (
          <Notice tone="progress" className="mb-3">
            {erreur}
          </Notice>
        )}
        <Field label="Compétence" htmlFor="seance-competence">
          <select
            id="seance-competence"
            value={competence}
            onChange={(e) => setChoix(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-line bg-surface px-3 text-[14px] text-ink"
          >
            <option value="" disabled>
              Choisis une compétence
            </option>
            {cibles.length > 0 && (
              <optgroup label="Ce cours">
                {cibles.map((id) => (
                  <option key={id} value={id}>
                    {id} · {getSkill(id)?.label ?? id}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label="Toutes les compétences">
              {skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} · {s.label}
                </option>
              ))}
            </optgroup>
          </select>
        </Field>

        {skill && (
          <div className="mt-4 flex flex-col gap-2">
            {carte && (
              <div className="rounded-xl border border-divider px-3 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[14px] text-ink">Carte mentale · {carte.title}</span>
                  <span className="flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      aria-expanded={apercu === carte.id}
                      onClick={() => setApercu(apercu === carte.id ? null : carte.id)}
                    >
                      {apercu === carte.id ? 'Fermer l’aperçu' : 'Aperçu'}
                    </Button>
                    <Button size="sm" disabled={envoi} onClick={() => void pousser('carte', carte.id)}>
                      Montrer
                    </Button>
                  </span>
                </div>
                {apercu === carte.id && (
                  <div className="mt-3">
                    <p className="mb-2 text-[14px] font-semibold text-ink-subtle">
                      Aperçu pour toi seul : les élèves ne la voient pas encore.
                    </p>
                    <MindmapView markdown={carte.markdown} title={carte.title} className="h-[360px]" />
                    <Button
                      size="sm"
                      className="mt-3"
                      disabled={envoi}
                      onClick={() => {
                        setApercu(null)
                        void pousser('carte', carte.id)
                      }}
                    >
                      Montrer aux élèves
                    </Button>
                  </div>
                )}
              </div>
            )}
            {exercices.map((ex) => (
              <div key={ex.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-divider px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-ink-faint">
                    {NIVEAUX[ex.level]}
                    {prevus.has(ex.id) && <Badge tone="mastered" className="ml-2">Prévu</Badge>}
                  </p>
                  <RichText className="line-clamp-2 text-[14px] text-ink">{ex.statement}</RichText>
                </div>
                <Button size="sm" disabled={envoi} onClick={() => void pousser('exercice', ex.id)}>
                  Envoyer
                </Button>
              </div>
            ))}
            {!carte && exercices.length === 0 && (
              <p className="text-[14px] text-ink-subtle">Rien à montrer pour cette compétence.</p>
            )}
          </div>
        )}
      </Card>
    </>
  )
}

/** Ce que voient les eleves, en apercu chez le professeur. */
function Affiche({ seance }: { seance: SeanceDirect | null }) {
  if (!seance?.element_type || !seance.element_id) {
    return <p className="text-[14px] text-ink-subtle">Rien pour l’instant. Choisis une carte ou un exercice ci-dessous.</p>
  }
  if (seance.element_type === 'carte') {
    // Le professeur voit la carte comme ses eleves : il la commente en direct
    // (Gauthier, 2 novembre 2026 ; avant, seul son titre s'affichait).
    const carte = getMindmap(seance.element_id)
    if (!carte) return <p className="text-[14px] text-ink">Carte mentale · {seance.element_id}</p>
    return (
      <div>
        <p className="mb-2 text-[14px] font-semibold text-ink">Carte mentale · {carte.title}</p>
        <MindmapView markdown={carte.markdown} title={carte.title} className="h-[420px]" />
      </div>
    )
  }
  const ex = getExercise(seance.element_id)
  return (
    <div>
      <p className="mb-1 text-[14px] font-semibold text-ink-faint">Exercice · {getSkill(ex?.skill_id ?? '')?.label}</p>
      <RichText className="text-[14px] text-ink">{ex?.statement ?? seance.element_id}</RichText>
    </div>
  )
}

// --- Eleve ----------------------------------------------------------------------------

function VueEleve({ slotId, seance, reponses }: { slotId: string; seance: SeanceDirect | null; reponses: ReponseSeance[] }) {
  if (!seance?.element_type || !seance.element_id) {
    return (
      <Card>
        <p className="text-[14px] leading-relaxed text-ink-subtle">
          Ton professeur n’a encore rien montré. Garde cette page ouverte : ce qu’il montre s’affichera ici tout seul.
        </p>
      </Card>
    )
  }
  if (seance.element_type === 'carte') {
    const carte = getMindmap(seance.element_id)
    if (!carte) return <Notice tone="progress">Cette carte n’est pas encore dans ton application. Recharge la page.</Notice>
    return (
      <Card>
        <CardTitle>{carte.title}</CardTitle>
        <MindmapView markdown={carte.markdown} title={carte.title} className="h-[420px]" />
      </Card>
    )
  }
  const deja = reponses.find((r) => r.tour === seance.tour)
  // La cle change a chaque tour : la saisie repart de zero pour un nouvel envoi.
  return <ExerciceEnSeance key={seance.tour} slotId={slotId} exerciseId={seance.element_id} deja={deja ?? null} />
}

function ExerciceEnSeance({ slotId, exerciseId, deja }: { slotId: string; exerciseId: string; deja: ReponseSeance | null }) {
  const exercice = getExercise(exerciseId)
  const [valeur, setValeur] = useState('')
  const [resultat, setResultat] = useState<Correction | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  if (!exercice) return <Notice tone="progress">Cet exercice n’est pas encore dans ton application. Recharge la page.</Notice>

  async function valider() {
    if (!valeur.trim() || envoi) return
    setEnvoi(true)
    setErreur(null)
    try {
      setResultat(await repository.repondreEnSeance(slotId, exerciseId, valeur))
    } catch (cause) {
      setErreur(messageDe(cause, 'Ta réponse n’est pas partie. Valide à nouveau.'))
    } finally {
      setEnvoi(false)
    }
  }

  // Deja repondu (page rechargee) : le verdict est connu, pas le corrige.
  const verdict = resultat ? resultat.isCorrect : deja?.juste
  const fini = resultat !== null || deja !== null

  return (
    <Card>
      <RichText className="mb-5 font-display text-[19px] font-medium leading-snug text-ink">{exercice.statement}</RichText>
      <ExerciseFigure image={exercice.image} className="-mt-2 mb-5" />
      <AnswerInput
        exercise={exercice}
        value={resultat || !deja ? valeur : deja.reponse}
        onChange={setValeur}
        disabled={fini || envoi}
        feedback={verdict === undefined ? 'none' : verdict ? 'correct' : 'wrong'}
        expectedKey={resultat?.expectedKey ?? null}
        onSubmit={() => void valider()}
      />
      {erreur && (
        <Notice tone="progress" className="mt-4">
          {erreur}
        </Notice>
      )}
      {!fini && (
        <Button className="mt-5" disabled={!valeur.trim() || envoi} onClick={() => void valider()}>
          {envoi ? 'Envoi…' : 'Valider'}
        </Button>
      )}
      {fini && (
        <div className="mt-5">
          <Notice tone={verdict ? 'mastered' : 'progress'}>
            {verdict ? 'Juste ! ' : 'Pas encore. '}
            {resultat && !resultat.isCorrect && (
              <>
                La réponse était : <RichText as="inline">{resultat.expected}</RichText>.{' '}
              </>
            )}
            Ton professeur voit ta réponse.
          </Notice>
          {resultat && resultat.solutionSteps.length > 0 && (
            <ol className="mt-3 flex list-decimal flex-col gap-1.5 pl-5">
              {resultat.solutionSteps.map((etape, i) => (
                <li key={i}>
                  <RichText className="text-[14px] leading-relaxed text-ink-muted">{etape}</RichText>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </Card>
  )
}
