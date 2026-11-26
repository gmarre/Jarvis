import { SyntheseDuSujet } from '@/components/annales/SyntheseDuSujet'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { repository, RepositoryError } from '@/data'
import { getSkill } from '@/content'
import {
  chrono,
  duree,
  libellePartie,
  libellesDesModes,
  lireVersion,
  modeles,
  origineDuSujet,
  retourDe,
  tirerVersion,
  titreDeLaVersion,
  versionDeBase,
} from '@/lib/annales'
import { cn } from '@/lib/cn'
import type { Correction } from '@/lib/exercise'
import { etapesDansLOrdre } from '@/lib/revue'
import {
  assemblerSujet,
  cleCritere,
  cleDuModele,
  ErreurAssemblage,
  phraseDeLaNote,
  sourceDeLExercice,
  type CleQuestion,
  type Composition,
  type EtapePublique,
  type ExercicePublic,
  type SujetAttempt,
  type SujetPublic,
  type SujetRendu,
  type SujetResume,
} from '@/lib/sujet'
import type { PublicExercise } from '@/types/content'
import { AnswerInput } from '@/components/exercise/AnswerInput'
import { ExerciseFigure } from '@/components/exercise/ExerciseFigure'
import { FocusFrame } from '@/components/layout/FocusFrame'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { LoadingScreen, Notice } from '@/components/ui/Misc'
import { RichText } from '@/components/ui/RichText'
import { IconCheck, IconClose } from '@/components/ui/icons'

// Un sujet d'examen (A12, decisions 13 a 19 du 10 novembre 2026,
// `pilotage/PLAN_CONTENU.md`) :
//   - mode epreuve : l'enonce complet et un chronometre ; l'eleve compose sur
//     papier, puis saisit ses resultats dans les etapes et rend sa copie ;
//   - mode guide : un exercice a la fois, corrige aussitot (plus facile que
//     l'epreuve, et l'ecran le dit) ;
//   - apres la correction : le corrige de chaque question, la grille a cocher
//     face au corrige pour ce que Racine ne corrige pas seul, puis le bilan.
// La note dit toujours a part ce qui est corrige et ce qui est auto-evalue, et
// que la redaction n'est pas notee. Un sujet ne change aucun niveau.
//
// Sujets assembles (decision D5) : `?v=3142231` prend chaque exercice dans un
// sujet frere (un chiffre par exercice, rang du frere trie par identifiant).
// La version tient dans l'adresse, pour qu'un rechargement rouvre le meme
// sujet. Sans `v`, ou avec un `v` qui ne convient pas, le sujet est servi tel
// quel. En epreuve, la copie part avec sa composition ; en mode guide, chaque
// exercice est rendu au frere d'ou il vient.
//
// `?exercice=ex2` (problemes par theme, etape T0) ouvre directement le mode
// guide sur ce probleme ; une cle inconnue est ignoree (accueil du sujet).

type Etat =
  | { phase: 'accueil' }
  | { phase: 'enonce'; partie: number }
  | { phase: 'saisie'; exercice: string | null }
  | { phase: 'corrige'; rendu: SujetRendu; exercice: string | null }

/** Une etape vue comme un exercice, pour reutiliser le champ de saisie. */
function etapeCommeExercice(sujet: SujetPublic, e: EtapePublique, repli: string): PublicExercise {
  return {
    id: `${sujet.id}#${e.key}`,
    skill_id: e.skill_id ?? repli,
    level: 'maitrise',
    type: e.type as PublicExercise['type'],
    statement: e.statement,
    image: null,
    ...(e.choices ? { choices: e.choices } : {}),
    hint: null,
    answer_unit: e.answer_unit ?? null,
    estimated_duration_s: 0,
    review_status: 'relu_agent',
    programme_ref: null,
  }
}

function reponseLisible(e: EtapePublique, reponse: string): string {
  if (!reponse) return 'Pas de réponse'
  if (e.type === 'vrai_faux') return reponse === 'true' ? 'Vrai' : 'Faux'
  if (e.type === 'qcm') return e.choices?.find((c) => c.key === reponse)?.text ?? reponse
  if (e.type === 'ordre') return etapesDansLOrdre(e.choices, reponse)
  return reponse
}

interface SujetCharge {
  /** Le sujet servi : la base, ou le sujet assemble (exercices des sources). */
  sujet: SujetPublic
  /** Les freres du modele, tries par identifiant (la base seule sans modele). */
  versions: SujetResume[]
  /** La version lue dans l'adresse, si elle convient. */
  version: string | null
  composition: Composition | null
}

/** La base, ses freres et, si `v` convient, le sujet assemble. */
async function chargerSujet(sujetId: string, v: string | null): Promise<SujetCharge | null> {
  const [base, tous] = await Promise.all([
    repository.getSujet(sujetId),
    // Sans la liste, pas de version : on ne la reclame que si l'adresse en donne une.
    repository.getSujets().catch((cause: unknown) => {
      if (v) throw cause
      return [] as SujetResume[]
    }),
  ])
  if (!base) return null
  const freres = tous.filter((s) => s.id !== base.id && cleDuModele(s) === cleDuModele(base))
  const versions = modeles<SujetResume>([base, ...freres])[0].versions
  const rangs = lireVersion(v, base.exercices.length, versions.length)
  if (!v || !rangs) return { sujet: base, versions, version: null, composition: null }

  const composition: Composition = Object.fromEntries(base.exercices.map((ex, i) => [ex.key, versions[rangs[i]].id]))
  const ids = [...new Set(Object.values(composition))].filter((id) => id !== base.id)
  const sources = await Promise.all(ids.map((id) => repository.getSujet(id)))
  if (sources.some((s) => !s)) throw new RepositoryError('Une version de ce sujet n’existe plus.', undefined, true)
  try {
    const assemble = assemblerSujet(base, sources as SujetPublic[], composition)
    return { sujet: { ...assemble, titre: titreDeLaVersion(base, v) }, versions, version: v, composition }
  } catch (cause) {
    if (cause instanceof ErreurAssemblage) throw new RepositoryError('Cette version du sujet ne peut pas être assemblée.', undefined, true)
    throw cause
  }
}

export default function SujetPage() {
  const { sujetId = '' } = useParams()
  const [params] = useSearchParams()
  const v = params.get('v')
  const exercice = params.get('exercice')
  const [charge, setCharge] = useState<SujetCharge | null | undefined>(undefined)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    // Une autre version du meme sujet change seulement `v` : on recharge, et
    // on ignore une reponse arrivee apres le changement.
    let actif = true
    setCharge(undefined)
    setErreur(null)
    chargerSujet(sujetId, v)
      .then((r) => {
        if (actif) setCharge(r)
      })
      .catch((cause) => {
        if (!actif) return
        setCharge(null)
        setErreur(cause instanceof RepositoryError ? cause.message : 'Le sujet n’a pas pu être lu.')
      })
    return () => {
      actif = false
    }
  }, [sujetId, v])

  if (charge === undefined) return <LoadingScreen label="Lecture du sujet…" />
  if (!charge) {
    return (
      <FocusFrame title="Annales" onQuit={() => history.back()}>
        <Notice tone="progress">{erreur ?? 'Ce sujet n’existe pas, ou plus.'}</Notice>
        <ButtonLink to="/annales" className="mt-4">
          Retour aux annales
        </ButtonLink>
      </FocusFrame>
    )
  }
  const ouvert = exercice && charge.sujet.exercices.some((ex) => ex.key === exercice) ? exercice : null
  // L'exercice ouvert fait partie de la cle : changer d'exercice par l'adresse repart de zero.
  return <Sujet key={`${charge.sujet.id}?${charge.version ?? ''}#${ouvert ?? ''}`} {...charge} exerciceOuvert={ouvert} />
}

function Sujet({ sujet, versions, version, composition, exerciceOuvert }: SujetCharge & { exerciceOuvert: string | null }) {
  const navigate = useNavigate()
  const [etat, setEtat] = useState<Etat>(exerciceOuvert ? { phase: 'saisie', exercice: exerciceOuvert } : { phase: 'accueil' })
  const [reponses, setReponses] = useState<Record<string, string>>({})
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [faits, setFaits] = useState<Set<string>>(new Set())
  const debut = useRef(Date.now())
  /** Debut de la partie en cours (format 2027 : automatismes, puis problemes). */
  const debutPartie = useRef(Date.now())
  const [maintenant, setMaintenant] = useState(Date.now())
  const retour = retourDe(sujet)
  const modes = libellesDesModes(sujet)
  const quitter = () => navigate(retour.to, { replace: true })
  const nbEx = sujet.exercices.length
  // Jamais de bouton inerte : un autre sujet du modele demande au moins deux freres.
  const autreSujet =
    versions.length >= 2 ? (
      <Button
        size="lg"
        variant="secondary"
        onClick={() => navigate(`/sujet/${sujet.id}?v=${tirerVersion(nbEx, versions.length, version ?? versionDeBase(nbEx))}`)}
      >
        Un autre sujet du même modèle
      </Button>
    ) : null
  // Rien n'est enregistre avant la copie rendue : le bouton ne dit pas le contraire.
  const libelleQuitter = etat.phase === 'corrige' ? 'Quitter : ta copie est enregistrée' : 'Quitter : ta copie n’est pas encore rendue'
  const repli = sujet.exercices.flatMap((ex) => ex.questions.flatMap((q) => q.skill_ids))[0] ?? ''

  const chronometre = etat.phase === 'enonce' || (etat.phase === 'saisie' && etat.exercice === null)
  useEffect(() => {
    if (!chronometre) return
    const t = window.setInterval(() => setMaintenant(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [chronometre])
  const ecoule = (maintenant - debut.current) / 1000
  const parties = sujet.parties ?? []
  const partieEnCours = etat.phase === 'enonce' && parties.length > 0 ? parties[etat.partie] : null
  // Avec des parties, chacune a son chronometre (20 min d'automatismes, puis
  // 1 h 40 de problemes) ; sinon, un seul pour tout le sujet.
  const reste = partieEnCours
    ? partieEnCours.duree_min * 60 - (maintenant - debutPartie.current) / 1000
    : sujet.duree_min * 60 - ecoule

  async function rendre(exercice: string | null) {
    setEnvoi(true)
    setErreur(null)
    try {
      const etapes = sujet.exercices
        .filter((ex) => !exercice || ex.key === exercice)
        .flatMap((ex) => ex.questions.flatMap((q) => q.etapes))
      // En epreuve, la base et sa composition ; en mode guide, le frere d'ou
      // vient l'exercice (ses cles corrigent ses etapes).
      const rendu = await repository.rendreSujet(
        exercice ? sourceDeLExercice(sujet.id, composition, exercice) : sujet.id,
        exercice ? 'guide' : 'epreuve',
        exercice,
        Object.fromEntries(etapes.map((e) => [e.key, reponses[e.key] ?? ''])),
        Math.round((Date.now() - debut.current) / 1000),
        exercice ? null : composition,
      )
      if (exercice) setFaits((f) => new Set(f).add(exercice))
      setEtat({ phase: 'corrige', rendu, exercice })
      window.scrollTo({ top: 0 })
    } catch (cause) {
      setErreur(
        cause instanceof RepositoryError && cause.refus
          ? cause.message
          : 'La correction n’a pas pu se faire. Vérifie ta connexion, puis rends ta copie de nouveau : tes réponses sont gardées.',
      )
    } finally {
      setEnvoi(false)
    }
  }

  // --- Accueil : choisir son mode ----------------------------------------------
  if (etat.phase === 'accueil') {
    return (
      <FocusFrame title={sujet.titre} onQuit={quitter} libelleQuitter={libelleQuitter}>
        <Card className="animate-fade-up p-7 sm:p-9">
          <p className="text-[14px] text-ink-subtle">{origineDuSujet(sujet)}</p>
          <h1 className="mt-2 font-display text-[24px] font-medium leading-snug text-ink sm:text-[28px]">{sujet.titre}</h1>
          <p className="mt-3 flex flex-wrap gap-2">
            <Badge>{duree(sujet.duree_min)}</Badge>
            {parties.length > 0 ? (
              parties.map((p) => (
                <Badge key={p.key}>
                  {libellePartie(p.key)} : {duree(p.duree_min)}, {p.calculatrice ? 'avec' : 'sans'} calculatrice
                </Badge>
              ))
            ) : (
              <Badge>{sujet.calculatrice ? 'Calculatrice permise' : 'Sans calculatrice'}</Badge>
            )}
            <Badge>
              {sujet.exercices.length} exercices, {sujet.total_points} points
            </Badge>
          </p>
          {sujet.consignes && <RichText className="mt-5 text-[15px] leading-relaxed text-ink-muted">{sujet.consignes}</RichText>}
          <p className="mt-4 text-[14px] leading-relaxed text-ink-subtle">
            Racine corrige tes résultats ; ce qu’il ne peut pas corriger seul (une figure, une phrase), tu le notes toi-même
            face au corrigé, et ces points sont comptés à part. La rédaction n’est pas notée. Un sujet ne change pas tes
            niveaux : il te dit ce qui est à revoir.
          </p>
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                debut.current = Date.now()
                setMaintenant(Date.now())
                debutPartie.current = Date.now()
                setEtat({ phase: 'enonce', partie: 0 })
              }}
              className="flex flex-col gap-1.5 rounded-card border border-accent-200 bg-accent-50 p-5 text-left hover:border-accent"
            >
              <span className="text-[16px] font-semibold text-accent-700">{modes.epreuve}</span>
              <span className="text-[14px] leading-relaxed text-ink-muted">
                Tout le sujet et un chronomètre de {duree(sujet.duree_min)}. Tu composes sur papier, puis tu saisis tes
                résultats.
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                debut.current = Date.now()
                setEtat({ phase: 'saisie', exercice: sujet.exercices[0].key })
              }}
              className="flex flex-col gap-1.5 rounded-card border border-line bg-surface p-5 text-left hover:border-accent"
            >
              <span className="text-[16px] font-semibold text-ink">Exercice par exercice</span>
              <span className="text-[14px] leading-relaxed text-ink-muted">
                {modes.guide}
              </span>
            </button>
          </div>
        </Card>
      </FocusFrame>
    )
  }

  // --- Epreuve : l'enonce complet ----------------------------------------------
  if (etat.phase === 'enonce') {
    const exercices = partieEnCours ? sujet.exercices.filter((ex) => ex.partie === partieEnCours.key) : sujet.exercices
    const derniere = parties.length === 0 || etat.partie === parties.length - 1
    return (
      <FocusFrame
        title={sujet.titre}
        onQuit={quitter}
        libelleQuitter={libelleQuitter}
        progress={parties.length > 1 ? { current: etat.partie + 1, total: parties.length } : undefined}
        counter={reste >= 0 ? `Reste ${chrono(reste)}` : `Temps dépassé de ${chrono(-reste)}`}
      >
        <Notice tone="accent" className="mb-5">
          {partieEnCours && (
            <>
              <strong>
                Partie {etat.partie + 1} sur {parties.length} : {libellePartie(partieEnCours.key)}
              </strong>
              , {duree(partieEnCours.duree_min)}, {partieEnCours.calculatrice ? 'calculatrice permise' : 'sans calculatrice'}.{' '}
            </>
          )}
          Compose sur papier. Quand tu as fini, ou quand le temps est écoulé, {derniere ? 'saisis tes résultats : Racine te guide question par question.' : 'passe à la partie suivante.'}
        </Notice>
        {exercices.map((ex) => (
          <EnonceExercice key={ex.key} ex={ex} />
        ))}
        <div className="mt-6 flex justify-end">
          {derniere ? (
            <Button size="lg" onClick={() => setEtat({ phase: 'saisie', exercice: null })}>
              J’ai fini, je saisis mes résultats
            </Button>
          ) : (
            <Button
              size="lg"
              onClick={() => {
                debutPartie.current = Date.now()
                setMaintenant(Date.now())
                setEtat({ phase: 'enonce', partie: etat.partie + 1 })
                window.scrollTo({ top: 0 })
              }}
            >
              Partie suivante : {libellePartie(parties[etat.partie + 1].key)}
            </Button>
          )}
        </div>
      </FocusFrame>
    )
  }

  // --- Saisie des resultats (tout le sujet, ou un exercice en mode guide) -------
  if (etat.phase === 'saisie') {
    const exercices = sujet.exercices.filter((ex) => !etat.exercice || ex.key === etat.exercice)
    const guide = etat.exercice !== null
    const rang = guide ? sujet.exercices.findIndex((ex) => ex.key === etat.exercice) : -1
    return (
      <FocusFrame
        title={sujet.titre}
        onQuit={quitter}
        libelleQuitter={libelleQuitter}
        progress={guide ? { current: rang + 1, total: sujet.exercices.length } : undefined}
        counter={guide ? `Exercice ${rang + 1} sur ${sujet.exercices.length}` : `Temps : ${chrono(ecoule)}`}
      >
        {!guide && (
          <Notice tone="accent" className="mb-5">
            Recopie tes résultats. Une case laissée vide compte faux ; tu peux revenir en arrière avant de rendre.
          </Notice>
        )}
        {exercices.map((ex) => (
          <div key={ex.key} className="mb-6 flex flex-col gap-4">
            {guide ? (
              <EnonceExercice ex={ex} />
            ) : (
              <h2 className="font-display text-[20px] font-medium text-ink">
                {ex.titre} <span className="text-[14px] font-normal text-ink-subtle">({ex.points} points)</span>
              </h2>
            )}
            {ex.questions.map((q) =>
              q.etapes.length === 0 ? null : (
                <Card key={q.key} className="flex flex-col gap-4 p-5 sm:p-6">
                  <p className="text-[14px] font-semibold text-ink-subtle">
                    Question {q.key} · {q.points} point{q.points > 1 ? 's' : ''}
                  </p>
                  {guide && <RichText className="text-[16px] leading-relaxed text-ink">{q.enonce}</RichText>}
                  {q.etapes.map((e) => (
                    <div key={e.key} className="flex flex-col gap-3 border-t border-divider pt-4 first:border-t-0 first:pt-0">
                      <RichText className="text-[15px] font-medium leading-relaxed text-ink">{e.statement}</RichText>
                      <AnswerInput
                        exercise={etapeCommeExercice(sujet, e, repli)}
                        value={reponses[e.key] ?? ''}
                        onChange={(v) => setReponses((r) => ({ ...r, [e.key]: v }))}
                        disabled={envoi}
                      />
                    </div>
                  ))}
                </Card>
              ),
            )}
          </div>
        ))}
        {erreur && (
          <p role="alert" className="mt-4 rounded-card border border-progress-200 bg-progress-50 p-3 text-[14px] text-progress-900">
            {erreur}
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          {!guide ? (
            <Button variant="ghost" size="lg" disabled={envoi} onClick={() => setEtat({ phase: 'enonce', partie: Math.max(parties.length - 1, 0) })}>
              Revoir l’énoncé
            </Button>
          ) : (
            <span />
          )}
          <Button size="lg" disabled={envoi} onClick={() => void rendre(etat.exercice)}>
            {envoi ? 'Correction…' : guide ? 'Corriger cet exercice' : 'Rendre ma copie'}
          </Button>
        </div>
      </FocusFrame>
    )
  }

  // --- Corrige, auto-evaluation, bilan -----------------------------------------
  const { rendu, exercice } = etat
  const suivant = exercice ? sujet.exercices.find((ex) => !faits.has(ex.key) && ex.key !== exercice) : undefined
  return (
    <FocusFrame title={sujet.titre} onQuit={quitter} libelleQuitter={libelleQuitter}>
      <Corrige
        sujet={sujet}
        rendu={rendu}
        reponses={reponses}
        exercice={exercice}
        suite={
          exercice ? (
            suivant ? (
              <Button size="lg" onClick={() => setEtat({ phase: 'saisie', exercice: suivant.key })}>
                Exercice suivant : {suivant.titre}
              </Button>
            ) : (
              <>
                {autreSujet}
                <ButtonLink to={retour.to} size="lg">
                  Tous les exercices sont faits
                </ButtonLink>
              </>
            )
          ) : (
            <>
              {autreSujet}
              <ButtonLink to={retour.to} size="lg">
                {retour.libelle}
              </ButtonLink>
            </>
          )
        }
      />
    </FocusFrame>
  )
}

/** Le contexte d'un exercice, ses figures et ses questions, comme sur la copie d'examen. */
function EnonceExercice({ ex }: { ex: ExercicePublic }) {
  return (
    <Card className="mb-5 flex flex-col gap-3 p-5 sm:p-6">
      <h2 className="font-display text-[20px] font-medium text-ink">
        {ex.titre} <span className="text-[14px] font-normal text-ink-subtle">({ex.points} points)</span>
      </h2>
      <RichText className="text-[16px] leading-relaxed text-ink">{ex.contexte}</RichText>
      {ex.images.map((svg, i) => (
        <ExerciseFigure key={i} image={svg} className="my-2" />
      ))}
      <ol className="flex flex-col gap-2.5">
        {ex.questions.map((q) => (
          <li key={q.key} className="flex gap-2 text-[16px] leading-relaxed text-ink">
            <span className="shrink-0 font-semibold">{q.key}.</span>
            <RichText as="inline">{q.enonce}</RichText>
          </li>
        ))}
      </ol>
    </Card>
  )
}

function Corrige({
  sujet,
  rendu,
  reponses,
  exercice,
  suite,
}: {
  sujet: SujetPublic
  rendu: SujetRendu
  reponses: Record<string, string>
  exercice: string | null
  suite: ReactNode
}) {
  const [coches, setCoches] = useState<Record<string, boolean>>({})
  const [passage, setPassage] = useState<SujetAttempt>(rendu.passage)
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const exercices = sujet.exercices.filter((ex) => !exercice || ex.key === exercice)
  const cleDe = (ex: string, q: string): CleQuestion | undefined => rendu.questions.find((c) => c.exercice === ex && c.key === q)
  const aGrille = rendu.questions.some((q) => q.grille.length > 0)
  const autoFaite = passage.auto_le !== null

  async function enregistrer() {
    setEnvoi(true)
    setErreur(null)
    try {
      setPassage(await repository.autoEvaluerSujet(passage.id, coches))
    } catch (cause) {
      setErreur(cause instanceof RepositoryError && cause.refus ? cause.message : 'Ton auto-évaluation n’a pas pu être enregistrée. Réessaie.')
    } finally {
      setEnvoi(false)
    }
  }

  const note = phraseDeLaNote(
    { points: passage.points_corriges, total: passage.total_corriges },
    autoFaite ? { points: passage.points_auto, total: passage.total_auto } : null,
  )

  return (
    <div className="flex flex-col gap-5">
      <Card className="animate-fade-up p-6 sm:p-7">
        <p className="text-[14px] font-semibold text-ink-subtle">{exercice ? 'Exercice corrigé' : 'Ta copie est corrigée'}</p>
        <p className="mt-2 font-display text-[28px] font-medium text-ink">
          {passage.points_corriges} / {passage.total_corriges}
        </p>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{note}</p>
        {aGrille && !autoFaite && (
          <p className="mt-2 text-[14px] text-ink-subtle">
            Encore {passage.total_auto} point{passage.total_auto > 1 ? 's' : ''} à te donner face au corrigé, plus bas.
          </p>
        )}
        {rendu.bilan.aRevoir.length > 0 ? (
          <div className="mt-5 flex flex-col gap-2">
            <p className="text-[15px] font-semibold text-ink">À revoir</p>
            <ul className="flex flex-col gap-2">
              {rendu.bilan.aRevoir.map((id) => (
                <li key={id}>
                  <Link
                    to={`/exercice/${id}`}
                    className="flex min-h-[44px] items-center justify-between gap-3 rounded-btn border border-line px-3.5 text-[15px] text-ink hover:border-accent"
                  >
                    <span>{getSkill(id)?.label ?? id}</span>
                    <span className="shrink-0 text-[14px] font-semibold text-accent-700">S’entraîner</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-5 text-[15px] text-mastered-700">Toutes les compétences du programme sont justes ici.</p>
        )}
      </Card>

      {/* Retours du 25 novembre 2026 (B1 a B4) : synthese et plan, a accepter. */}
      <SyntheseDuSujet passage={passage} />

      {exercices.map((ex) => (
        <section key={ex.key} aria-label={ex.titre} className="flex flex-col gap-4">
          <h2 className="font-display text-[20px] font-medium text-ink">{ex.titre}</h2>
          {ex.questions.map((q) => {
            const cle = cleDe(ex.key, q.key)
            return (
              <Card key={q.key} className="flex flex-col gap-4 p-5 sm:p-6">
                <p className="text-[14px] font-semibold text-ink-subtle">
                  Question {q.key} · {q.points} point{q.points > 1 ? 's' : ''}
                </p>
                <RichText className="text-[16px] leading-relaxed text-ink">{q.enonce}</RichText>
                {q.etapes.map((e) => (
                  <EtapeCorrigee key={e.key} e={e} reponse={reponses[e.key] ?? ''} correction={rendu.corrections[e.key]} />
                ))}
                {cle && cle.corrige.length > 0 && (
                  <div className="rounded-[12px] bg-muted px-4 py-3">
                    <p className="text-[14px] font-bold text-ink-soft">Corrigé</p>
                    {cle.corrige.map((l, i) => (
                      <RichText key={i} className="mt-1.5 text-[15px] leading-relaxed text-ink">
                        {l}
                      </RichText>
                    ))}
                  </div>
                )}
                {cle && cle.grille.length > 0 && (
                  <fieldset className="flex flex-col gap-2 rounded-[12px] border border-accent-200 px-4 py-3">
                    <legend className="px-1 text-[14px] font-bold text-accent-700">Face au corrigé, coche ce que tu as fait</legend>
                    {cle.grille.map((c, rang) => {
                      const k = cleCritere(ex.key, q.key, rang)
                      const valeur = autoFaite ? passage.auto_evaluation?.[k] === true : coches[k] === true
                      return (
                        <label key={k} className="flex min-h-[44px] items-center gap-3 text-[15px] text-ink">
                          <input
                            type="checkbox"
                            className="h-5 w-5 shrink-0 accent-[var(--accent)]"
                            checked={valeur}
                            disabled={autoFaite || envoi}
                            onChange={(ev) => setCoches((x) => ({ ...x, [k]: ev.target.checked }))}
                          />
                          <span className="flex-1">{c.critere}</span>
                          <span className="shrink-0 text-[14px] text-ink-subtle">
                            {c.points} pt{c.points > 1 ? 's' : ''}
                          </span>
                        </label>
                      )
                    })}
                  </fieldset>
                )}
              </Card>
            )
          })}
        </section>
      ))}

      {aGrille && !autoFaite && (
        <Card className="flex flex-col gap-3 p-5">
          <p className="text-[15px] leading-relaxed text-ink">
            Tes cases cochées comptent à part, comme points que tu t’es donnés. Elles s’enregistrent une seule fois.
          </p>
          {erreur && (
            <p role="alert" className="text-[14px] text-progress-900">
              {erreur}
            </p>
          )}
          <Button className="self-end" disabled={envoi} onClick={() => void enregistrer()}>
            {envoi ? 'Enregistrement…' : 'Enregistrer mon auto-évaluation'}
          </Button>
        </Card>
      )}

      <div className="flex flex-wrap justify-end gap-3">{suite}</div>
    </div>
  )
}

function EtapeCorrigee({ e, reponse, correction }: { e: EtapePublique; reponse: string; correction?: Correction }) {
  if (!correction) return null
  const juste = correction.isCorrect
  return (
    <div className={cn('flex flex-col gap-1.5 rounded-[12px] border px-4 py-3', juste ? 'border-mastered-200 bg-mastered-50' : 'border-wrong-200 bg-wrong-50')}>
      <RichText className="text-[15px] font-medium leading-relaxed text-ink">{e.statement}</RichText>
      <p className="flex items-center gap-2 text-[15px] text-ink">
        {juste ? <IconCheck size={16} className="shrink-0 text-mastered-700" /> : <IconClose size={16} className="shrink-0 text-wrong-600" />}
        <span>
          Ta réponse : <strong>{reponseLisible(e, reponse)}</strong>
          {!juste && (
            <>
              {' '}
              · attendu : <strong>{correction.expected}</strong>
            </>
          )}
        </span>
      </p>
      {!juste && correction.misconception && <p className="text-[14px] leading-relaxed text-ink-muted">{correction.misconception}</p>}
      {!juste &&
        correction.solutionSteps.map((s, i) => (
          <RichText key={i} className="text-[14px] leading-relaxed text-ink-muted">
            {s}
          </RichText>
        ))}
    </div>
  )
}
