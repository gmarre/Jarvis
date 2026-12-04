import { getSkill, levelRank } from '@/content'
import { ButtonLink } from '@/components/ui/Button'
import { IconCheck } from '@/components/ui/icons'
import { NiveauMaitrise } from '@/components/ui/NiveauMaitrise'
import { cn } from '@/lib/cn'
import { classeEnClair } from '@/lib/format'
import type { Niveau } from '@/lib/maitrise'
import {
  avancementObjectif,
  NIVEAU_REUSSI,
  notionsDe,
  notionsReussies,
  objectifAtteint,
  prochainBilan,
  reussiteRecente,
  SEMAINES_MENTORAT,
} from '@/lib/mentorat'
import type { SchoolLevel } from '@/types/content'
import type { ExerciseAttempt, Mentorat, ObjectifMentorat } from '@/types/domain'

// Espace Mentorat v2, onglet Objectif (option A des maquettes du 3 decembre
// 2026, `_travail/design/U3_mentorat_v2/`) : l'objectif concret en grand, un
// anneau qui dit ou l'eleve en est, ses notions avec leur classe, un seul
// bouton « S'entraîner », puis la frise des 9 semaines. Pense pour un
// collegien : une idee par bloc, des chiffres qu'il comprend.

type Niveaux = Record<string, { niveau?: number } | undefined>

/** L'anneau d'avancement : un arc sur un cercle, la couleur de la maitrise a 100 %. */
export function Anneau({ pct, taille = 112, epaisseur = 12 }: { pct: number; taille?: number; epaisseur?: number }) {
  const r = (taille - epaisseur) / 2
  const c = 2 * Math.PI * r
  const centre = taille / 2
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: taille, height: taille }}>
      <svg width={taille} height={taille} viewBox={`0 0 ${taille} ${taille}`} aria-hidden>
        <circle cx={centre} cy={centre} r={r} fill="none" strokeWidth={epaisseur} className="stroke-divider" />
        <circle
          cx={centre}
          cy={centre}
          r={r}
          fill="none"
          strokeWidth={epaisseur}
          strokeLinecap="round"
          strokeDasharray={`${(c * pct) / 100} ${c}`}
          transform={`rotate(-90 ${centre} ${centre})`}
          className={pct >= 100 ? 'stroke-mastered' : 'stroke-accent'}
        />
      </svg>
      <span className="absolute flex flex-col items-center">
        <span className="text-titre font-bold leading-none text-ink">{pct} %</span>
        <span className="text-petit text-ink-muted">avancé</span>
      </span>
    </span>
  )
}

const ETAT: Record<NonNullable<ObjectifMentorat['etat']>, { texte: string; style: string }> = {
  en_cours: { texte: 'En cours', style: 'bg-accent-50 text-accent-700' },
  atteint: { texte: 'Atteint', style: 'bg-mastered-50 text-mastered-700' },
  en_partie: { texte: 'En partie', style: 'bg-progress-50 text-progress-900' },
  pas_atteint: { texte: 'Pas atteint', style: 'bg-wrong-50 text-wrong-600' },
  abandonne: { texte: 'Laissé de côté', style: 'bg-muted text-ink-muted' },
}

/** La classe d'une notion : celle de l'eleve, ou une classe d'avant (en orange : c'est elle qui bloque). */
function PuceClasse({ niveau, classe }: { niveau: SchoolLevel; classe: string | null }) {
  const avant = classe ? levelRank(niveau) < levelRank(classe as SchoolLevel) : false
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center rounded-full px-2 text-petit font-semibold',
        avant ? 'bg-racine-50 text-ink' : 'bg-accent-50 text-accent-700',
      )}
    >
      {classeEnClair(niveau)}
      {!avant && classe ? ' · ta classe' : ''}
    </span>
  )
}

function LigneNotion({ id, niveau, cible, classe }: { id: string; niveau: number; cible: boolean; classe: string | null }) {
  const skill = getSkill(id)
  if (!skill) return null
  const reussie = niveau >= NIVEAU_REUSSI
  return (
    <li className="flex min-h-16 items-center gap-3 border-t border-divider py-2.5 first:border-t-0">
      <span
        aria-hidden
        className={cn(
          'grid h-9 w-9 shrink-0 place-items-center rounded-full text-petit font-bold',
          reussie ? 'bg-mastered text-on-accent' : cible ? 'bg-hero text-on-hero' : 'bg-muted text-ink-subtle',
        )}
      >
        {reussie ? <IconCheck size={18} strokeWidth={3} /> : niveau}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="line-clamp-2 text-petit font-semibold text-ink">
          {skill.label}
          {cible && <span className="font-normal text-ink-muted"> · le but</span>}
        </span>
        <span className="flex flex-wrap items-center gap-2">
          <PuceClasse niveau={skill.school_level} classe={classe} />
          <NiveauMaitrise niveau={Math.min(5, Math.max(0, niveau)) as Niveau} />
        </span>
      </span>
    </li>
  )
}

/**
 * Un objectif du mentorat. Concret (0056) : l'anneau, la reussite, les notions,
 * le bouton pour s'entrainer (eleve seulement). D'avant 0056 : sa phrase.
 */
export function CarteObjectif({
  objectif,
  progres,
  tentatives,
  classe,
  nomMentor,
  eleve = true,
  grand,
}: {
  objectif: ObjectifMentorat
  progres: Niveaux
  tentatives: Pick<ExerciseAttempt, 'skill_id' | 'is_correct' | 'created_at'>[]
  /** La classe de l'eleve, pour distinguer « ta classe » des classes d'avant. */
  classe: string | null
  nomMentor: string
  /** Faux pour le mentor et le parent : pas de bouton de travail. */
  eleve?: boolean
  grand?: boolean
}) {
  const notions = notionsDe(objectif)
  const etat = ETAT[objectif.etat ?? 'en_cours']
  if (notions.length === 0) {
    return (
      <section className="rounded-panel border border-line bg-surface px-4 py-3.5">
        <span className="text-petit font-semibold text-ink-muted">Objectif {objectif.rang}</span>
        <p className="mt-1 text-corps text-ink">{objectif.texte}</p>
      </section>
    )
  }
  const pct = avancementObjectif(notions, progres)
  const reussies = notionsReussies(notions, progres)
  const atteint = objectifAtteint(notions, progres)
  const reussite = reussiteRecente(notions, tentatives, new Date())
  const prochaine = notions.find((id) => (progres[id]?.niveau ?? 0) < NIVEAU_REUSSI)
  const skillProchaine = prochaine ? getSkill(prochaine) : undefined
  const titre = objectif.titre ?? getSkill(objectif.skill_id ?? '')?.label ?? objectif.texte

  return (
    <section aria-label={`Objectif ${objectif.rang} : ${titre}`} className="rounded-panel border border-line bg-surface px-4 py-4">
      <div className="flex h-7 items-center justify-between gap-2">
        <span className="text-petit font-semibold text-ink-muted">Objectif {objectif.rang}</span>
        <span className={cn('inline-flex h-7 items-center rounded-full px-2.5 text-petit font-semibold', etat.style)}>{etat.texte}</span>
      </div>
      <h2 className={cn('mt-1 font-display font-semibold text-ink', grand ? 'text-grand' : 'text-titre')}>{titre}</h2>
      {objectif.texte && objectif.texte !== titre && <p className="mt-1 text-petit text-ink-muted">{objectif.texte}</p>}

      <div className="mt-3 flex items-center gap-4">
        <Anneau pct={pct} taille={grand ? 136 : 112} epaisseur={grand ? 14 : 12} />
        <div className="flex min-w-0 flex-col gap-3">
          <p className="flex flex-col">
            <span className="text-titre font-bold text-ink">
              {reussies} sur {notions.length}
            </span>
            <span className="text-petit text-ink-muted">notions réussies (niveau 4 sur 5)</span>
          </p>
          <p className="flex flex-col">
            {reussite.taux !== null ? (
              <>
                <span className="text-titre font-bold text-ink">{reussite.taux} %</span>
                <span className="text-petit text-ink-muted">de réussite aux exercices, 14 jours</span>
              </>
            ) : (
              <span className="text-petit text-ink-muted">Pas encore assez d’exercices pour un taux de réussite.</span>
            )}
          </p>
        </div>
      </div>

      {atteint ? (
        <p className="mt-4 rounded-xl bg-mastered-50 px-3 py-2.5 text-petit font-semibold text-mastered-700">
          Objectif atteint ! {nomMentor} le confirmera au prochain bilan.
        </p>
      ) : (
        skillProchaine && (
          <>
            <p className="mt-4 text-petit text-ink-soft">
              <strong>À faire maintenant :</strong> {skillProchaine.label} ({classeEnClair(skillProchaine.school_level)})
            </p>
            {eleve && (
              <ButtonLink to={`/exercice/${skillProchaine.id}`} size="lg" fullWidth className="mt-2">
                S’entraîner
              </ButtonLink>
            )}
          </>
        )
      )}

      <h3 className="mt-5 text-corps font-semibold text-ink">
        {notions.length > 1 ? `Les ${notions.length} notions de l’objectif` : 'La notion de l’objectif'}
      </h3>
      <ul className="mt-1">
        {notions.map((id) => (
          <LigneNotion key={id} id={id} niveau={progres[id]?.niveau ?? 0} cible={id === objectif.skill_id} classe={classe} />
        ))}
      </ul>
    </section>
  )
}

/** La frise des 9 semaines : trois periodes de 3 semaines, chacune finie par un bilan. */
export function FriseMentorat({ m, semaine }: { m: Pick<Mentorat, 'bilans'>; semaine: number | null }) {
  const bilan = prochainBilan(semaine)
  return (
    <section aria-label="Mon mentorat, 9 semaines" className="rounded-panel border border-line bg-surface px-4 py-4">
      <div className="flex h-7 items-center justify-between">
        <h3 className="text-corps font-semibold text-ink">Mon mentorat</h3>
        <span className="text-petit text-ink-muted">{SEMAINES_MENTORAT} semaines</span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[3, 6, 9].map((fin) => {
          const ecrit = m.bilans.some((b) => b.semaine === fin)
          const enCours = semaine !== null && semaine > fin - 3 && semaine <= fin
          const etat = ecrit ? 'Bilan écrit' : enCours ? 'En cours' : semaine !== null && semaine > fin ? 'Bilan à venir' : 'À venir'
          return (
            <div key={fin} className={cn('flex flex-col gap-2 rounded-xl p-2', enCours ? 'bg-accent-50 ring-2 ring-accent-200' : 'bg-canvas')}>
              <div className="grid grid-cols-3 gap-1">
                {[fin - 2, fin - 1, fin].map((s) => {
                  const faite = semaine !== null && s < semaine
                  const ici = s === semaine
                  return (
                    <span
                      key={s}
                      aria-label={`Semaine ${s}${ici ? ', en cours' : faite ? ', passée' : ''}`}
                      className={cn(
                        'grid h-7 place-items-center rounded-full text-petit font-bold',
                        faite ? 'bg-mastered text-on-accent' : ici ? 'bg-surface text-accent-700 ring-2 ring-accent' : 'bg-surface text-ink-subtle ring-1 ring-line',
                      )}
                    >
                      {s}
                    </span>
                  )
                })}
              </div>
              <span
                className={cn(
                  'inline-flex h-6 items-center justify-center truncate rounded-full px-1.5 text-petit font-semibold',
                  ecrit ? 'bg-mastered-50 text-mastered-700' : enCours ? 'bg-accent text-on-accent' : 'bg-muted text-ink-muted',
                )}
              >
                {etat}
              </span>
            </div>
          )
        })}
      </div>
      <p className="mt-3 text-petit text-ink-soft">
        {bilan ? (
          <>
            <strong>Prochain bilan : semaine {bilan}</strong>
            {semaine !== null && bilan === semaine ? ', cette semaine.' : '.'}
          </>
        ) : (
          'Les 9 semaines sont passées.'
        )}
      </p>
    </section>
  )
}
