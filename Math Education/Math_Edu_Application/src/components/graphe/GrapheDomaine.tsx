import { Link, useNavigate } from 'react-router-dom'

import { getExercisesForSkill, getFlashcardsForSkill, getMindmap, levelRank, skills } from '@/content'
import { cn } from '@/lib/cn'
import { statusOf, type ProgressMap } from '@/lib/dag'
import { classeEnClair } from '@/lib/format'
import {
  LIBELLE_ETAT,
  nomCourt,
  nomCourtDomaine,
  nomDeClasse,
  SENS_DU_NIVEAU,
  typeDeLien,
  type EtatPoint,
  type FichePoint,
  type GraphePlace,
  type Grille,
  type Surbrillance,
} from '@/lib/grapheDomaine'
import { IconCheck, IconClose } from '@/components/ui/icons'

// Dessin du graphe d'un domaine et fiche du point touche (maquettes Graphe et
// Ord-Graphe, 8 novembre 2026). Le placement vient de lib/grapheDomaine.ts ;
// ici, seulement le dessin et les gestes.

/** Le rond de chaque etat, celui de la legende (couleurs de maitrise de themes.css). */
const ROND: Record<EtatPoint, string> = {
  acquis: 'border-2 border-mastered bg-mastered',
  // U8 (2 decembre 2026) : la forme separe les etats sans la couleur, pour un
  // eleve daltonien (acquis et en cours se confondaient) : plein, anneau, pointille.
  cours: 'border-4 border-progress bg-surface',
  // Retours du 25 novembre 2026 (G1) : ce qui bloque, d'une classe passee, doit
  // sauter aux yeux. Rond plein de la couleur racine et un halo, plus un anneau pale.
  debloquer: 'border-[3px] border-racine bg-racine ring-4 ring-racine/30',
  faire: 'border-2 border-dashed border-locked bg-surface',
}

/** Pastille d'etat ecrite (fiche, listes) : texte a l'encre fonce de chaque etat. */
const PASTILLE: Record<EtatPoint, string> = {
  acquis: 'bg-mastered-50 text-mastered-700',
  cours: 'bg-progress-50 text-progress-900',
  // L'orange sur orange pale ne tient pas 4,5 de contraste en Vif : encre et bord orange.
  debloquer: 'bg-racine-50 text-ink ring-1 ring-racine',
  faire: 'bg-muted text-ink-soft',
}

/** Le chiffre du niveau dans le rond : blanc sur les ronds pleins, encre sur les clairs. */
const CHIFFRE: Record<EtatPoint, string> = {
  acquis: 'text-surface',
  // Sur l'anneau, le chiffre est a l'encre foncee de l'etat (le blanc sur l'orange plein ne tenait pas 4,5).
  cours: 'text-progress-900',
  // Blanc sur l'orange fonce (ambiances claires), encre sombre sur l'orange clair (sombre) : surface fait les deux.
  debloquer: 'text-surface',
  faire: 'text-ink-muted',
}

/**
 * La pastille des prerequis pris dans d'autres domaines : « 1/2 » dit combien
 * sont acquis. Tous acquis : vert ; en partie : orange clair ; aucun : bleu
 * du lien, ou orange vif si l'un d'eux est a debloquer.
 */
function stylePastille(acquis: number, total: number, aDebloquer: boolean): string {
  if (acquis === total) return 'bg-mastered-50 text-mastered-700 ring-1 ring-mastered-200'
  if (aDebloquer) return 'bg-racine-50 text-ink ring-1 ring-racine'
  if (acquis > 0) return 'bg-progress-50 text-progress-900 ring-1 ring-progress-200'
  return 'bg-lien-50 text-lien'
}

export function Rond({ etat, className }: { etat: EtatPoint; className?: string }) {
  return <span aria-hidden className={cn('block shrink-0 rounded-full', ROND[etat], className)} />
}

/** La legende sous l'en-tete : quatre etats, et la pastille des autres domaines. */
export function LegendeDomaine({ className, longue = false }: { className?: string; longue?: boolean }) {
  const etats: EtatPoint[] = ['acquis', 'cours', 'debloquer', 'faire']
  return (
    <div className={cn('flex flex-wrap gap-x-3 gap-y-1 text-petit text-ink-soft', className)}>
      {etats.map((e) => (
        <span key={e} className="inline-flex items-center gap-1">
          <Rond etat={e} className="h-2.5 w-2.5 border-2" />
          {LIBELLE_ETAT[e].toLowerCase()}
        </span>
      ))}
      <span className="inline-flex items-center gap-1">
        {/* Copie de la pastille des points : meme taille qu'eux (etiquette de graphique, decision 22). */}
        <span className="rounded-lg bg-progress-50 px-1 text-[12px] font-bold text-progress-900 ring-1 ring-progress-200">1/2</span>
        {longue ? 'prérequis acquis dans d’autres domaines' : 'autres domaines'}
      </span>
      <span className="inline-flex items-center gap-1">
        <span className="font-bold text-ink">3</span>
        {longue ? 'niveau de maîtrise sur 5' : 'niveau sur 5'}
      </span>
    </div>
  )
}

interface DessinProps {
  graphe: GraphePlace
  grille: Grille
  /** Diametre du point visible : 36 px au telephone, 40 a l'ordinateur. */
  taillePoint: number
  choix: string | null
  surbrillance: Surbrillance | null
  onChoisir: (skillId: string) => void
  /** Marge sous le dessin (la feuille du telephone couvre le bas). */
  margeBas?: number
}

const TRAIT: Record<'chemin' | 'ouvre' | 'neutre', string> = {
  chemin: 'stroke-racine',
  ouvre: 'stroke-accent',
  neutre: 'stroke-locked-200',
}

/**
 * Le graphe d'un domaine. Toute la cellule est la zone a toucher (82 px au
 * telephone, bien au-dela des 44 px) ; le rond visible reste petit pour que
 * le nom tienne dessous (retour de Gauthier du 8 novembre).
 */
export function DessinDomaine({ graphe, grille, taillePoint, choix, surbrillance, onChoisir, margeBas = 0 }: DessinProps) {
  const actif = choix !== null && surbrillance !== null
  const hauteurBouton = grille.hauteurLigne - 8
  return (
    <div className="relative mx-auto" style={{ width: graphe.largeur, height: graphe.hauteur + margeBas }}>
      {graphe.titres.map((t) => (
        <div key={t.rang} className="absolute inset-x-0 flex h-[26px] items-center gap-2" style={{ top: t.y }}>
          <span className={cn('text-petit font-bold', t.saClasse ? 'text-accent' : 'text-ink-muted')}>{t.texte}</span>
          <span aria-hidden className="h-px flex-1 bg-line" />
        </div>
      ))}

      <svg aria-hidden className="pointer-events-none absolute inset-0" width={graphe.largeur} height={graphe.hauteur}>
        {graphe.liens.map((l) => {
          const type = actif ? typeDeLien(l, choix, surbrillance) : 'neutre'
          const fort = type !== 'neutre'
          return (
            <line
              key={`${l.de}-${l.vers}`}
              x1={l.x1}
              y1={l.y1}
              x2={l.x2}
              y2={l.y2}
              className={TRAIT[type]}
              strokeWidth={fort ? 3 : 1.5}
              strokeLinecap="round"
              opacity={actif && !fort ? 0.2 : 1}
            />
          )
        })}
      </svg>

      {graphe.points.map((p) => {
        const id = p.skill.id
        const estChoisi = id === choix
        const allume = !actif || estChoisi || surbrillance.chemin.has(id) || surbrillance.ouvre.has(id)
        const nAutres = p.autres.length
        const aria = [
          p.skill.label,
          LIBELLE_ETAT[p.etat].toLowerCase(),
          p.niveau > 0 ? `niveau ${p.niveau} sur 5` : null,
          nAutres > 0 ? `${p.autresAcquis} sur ${nAutres} prérequis acquis dans d'autres domaines` : null,
        ]
          .filter(Boolean)
          .join(', ')
        return (
          <button
            key={id}
            type="button"
            data-point={id}
            aria-label={aria}
            aria-pressed={estChoisi}
            title={p.skill.label}
            onClick={() => onChoisir(id)}
            className={cn(
              'absolute flex flex-col items-center gap-[3px] rounded-xl transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
              // Un point a debloquer reste lisible quand un autre est choisi (G1).
              allume ? 'opacity-100' : p.etat === 'debloquer' ? 'opacity-70' : 'opacity-30',
            )}
            style={{ left: p.x - grille.cellule / 2, top: p.y - 22, width: grille.cellule, height: hauteurBouton }}
          >
            <span
              className={cn(
                'relative mt-1 flex shrink-0 items-center justify-center rounded-full',
                ROND[p.etat],
                estChoisi && 'ring-[5px] ring-accent-200',
              )}
              style={{ width: taillePoint, height: taillePoint, marginTop: 22 - taillePoint / 2 }}
            >
              {/* Le niveau sur 5 (retours du 9 novembre 2026) ; un acquis sans niveau garde sa coche. */}
              {p.niveau > 0 ? (
                <span className={cn('text-petit font-bold leading-none', CHIFFRE[p.etat])}>{p.niveau}</span>
              ) : (
                p.etat === 'acquis' && <IconCheck size={15} strokeWidth={3} className="text-surface" />
              )}
              {/* Pastille et nom du point restent a 12 px : etiquettes du graphique,
                  exception de la decision 22 ; a 14 px, le nom ne tient plus dans la
                  cellule de 82 px et les noms voisins se chevauchent. */}
              {nAutres > 0 && (
                <span
                  className={cn(
                    'absolute -right-5 -top-[7px] h-4 min-w-5 whitespace-nowrap rounded-lg px-1 text-center text-[12px] font-bold leading-4',
                    stylePastille(p.autresAcquis, nAutres, p.autreADebloquer),
                  )}
                >
                  {p.autresAcquis}/{nAutres}
                </span>
              )}
            </span>
            <span
              className={cn(
                'line-clamp-3 shrink-0 rounded bg-canvas px-0.5 text-center text-[12px] leading-[12.5px] text-ink lg:bg-surface lg:leading-[13.5px]',
                p.etat === 'debloquer' || estChoisi ? 'font-bold' : 'font-medium',
              )}
              style={{ maxWidth: grille.cellule - 2 }}
            >
              {p.nomCourt}
            </span>
          </button>
        )
      })}
    </div>
  )
}

interface FicheProps {
  fiche: FichePoint
  progress: ProgressMap
  /** Rang de la classe de l'eleve : « (3e) » apres ce qui est au-dessus. */
  rangClasse: number
  onChoisir: (skillId: string) => void
  onFermer?: () => void
  large: boolean
  /**
   * Graphe d'un eleve vu par son professeur ou son parent (retours du
   * 25 novembre 2026, G2 et D2) : pas de Leçon ni d'Exercices (ils ouvriraient
   * le travail de celui qui regarde), et un autre domaine s'ouvre sur place.
   */
  lectureSeule?: { onAllerA: (domaine: string, skillId: string) => void }
}

/** Les actions reelles du point : seulement ce qui existe et s'ouvre (jamais de bouton inerte). */
function actionsDe(skillId: string, mindmapId: string | null, progress: ProgressMap) {
  const ouverte = statusOf(progress, skillId) !== 'locked'
  const actions: { libelle: string; adresse: string }[] = []
  const lecon = getMindmap(mindmapId)
  if (lecon) actions.push({ libelle: 'Leçon', adresse: `/cartes/${lecon.id}` })
  const exercices = getExercisesForSkill(skillId).length
  if (ouverte && exercices > 0) actions.push({ libelle: 'Exercices', adresse: `/exercice/${skillId}` })
  if (ouverte && getFlashcardsForSkill(skillId).length > 0) actions.push({ libelle: 'Défis', adresse: `/defi/${skillId}` })
  return actions
}

const plusHauteClasse = () => Math.max(...skills.map((s) => levelRank(s.school_level)))

/** La fiche du point touche : feuille en bas au telephone, colonne de gauche a l'ordinateur. */
export function FicheDuPoint({ fiche, progress, rangClasse, onChoisir, onFermer, large, lectureSeule }: FicheProps) {
  const navigate = useNavigate()
  const { skill, racine } = fiche
  const actions = lectureSeule ? [] : actionsDe(skill.id, skill.mindmap_id, progress)
  const racineAilleurs = racine !== null && racine.domain !== skill.domain
  const allerA = (domaine: string, id: string) =>
    lectureSeule ? lectureSeule.onAllerA(domaine, id) : navigate(`/graphe/${domaine}?point=${id}`)
  const allerALaRacine = () => {
    if (!racine) return
    if (racineAilleurs) allerA(racine.domain, racine.id)
    else onChoisir(racine.id)
  }
  const ouvre = fiche.ouvre.map((d) => {
    const precisions = [
      d.domain !== skill.domain ? nomCourtDomaine(d.domain) : null,
      levelRank(d.school_level) > rangClasse ? nomDeClasse(levelRank(d.school_level)) : null,
    ].filter(Boolean)
    return nomCourt(d.label) + (precisions.length > 0 ? ` (${precisions.join(', ')})` : '')
  })
  const derniereClasse = levelRank(skill.school_level) >= plusHauteClasse()

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-2">
        <div className="flex flex-1 flex-col gap-1">
          <span className={cn('self-start rounded-full px-2 py-0.5 text-petit font-bold', PASTILLE[fiche.etat])}>
            {LIBELLE_ETAT[fiche.etat]}
          </span>
          <h2 className={cn('font-semibold text-ink', large ? 'font-display text-titre leading-[26px]' : 'text-corps leading-[21px]')}>
            {skill.label}
          </h2>
        </div>
        {onFermer && (
          <button
            type="button"
            onClick={onFermer}
            aria-label="Fermer la fiche"
            className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-ink-muted hover:bg-muted"
          >
            <IconClose size={20} />
          </button>
        )}
      </div>

      <NiveauDeMaitrise niveau={fiche.niveau} supposee={fiche.supposee} />

      {racine && large && (
        <div className="flex flex-col gap-2 rounded-xl bg-racine-50 px-3 py-2.5">
          <p className="text-petit leading-[18px] text-ink">
            Pour l’atteindre, commence par <strong>{nomCourt(racine.label)}</strong>
            {racineAilleurs && ` (${nomCourtDomaine(racine.domain)})`} : c’est la racine qui bloque.
          </p>
          <button
            type="button"
            onClick={allerALaRacine}
            className="min-h-[44px] rounded-[10px] bg-accent px-3 text-petit font-bold text-on-accent hover:bg-accent-600"
          >
            {racineAilleurs ? `Aller en ${nomCourtDomaine(racine.domain)}` : 'Aller à la racine'}
          </button>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <span className="text-petit font-bold text-racine">Il faut d’abord{large ? ', dans ce domaine' : ''}</span>
        {fiche.avant.length === 0 ? (
          <span className="text-petit text-ink-muted">Rien : c’est un point de départ du domaine.</span>
        ) : (
          <div className={cn('flex gap-1.5', large ? 'flex-col' : 'flex-wrap')}>
            {fiche.avant.map((p) => (
              <button
                key={p.skill.id}
                type="button"
                onClick={() => onChoisir(p.skill.id)}
                className="flex min-h-[44px] items-center gap-2 rounded-[10px] border border-line bg-surface px-2.5 py-1.5 text-left hover:bg-muted"
              >
                <Rond etat={p.etat} className="h-3 w-3" />
                <span className="flex-1 text-petit text-ink">{nomCourt(p.skill.label)}</span>
                <span className="text-petit text-ink-muted">{LIBELLE_ETAT[p.etat].toLowerCase()}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {fiche.autres.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-petit font-bold text-lien">
            Il faut aussi, dans d’autres domaines ({fiche.autres.filter((o) => o.etat === 'acquis').length} sur{' '}
            {fiche.autres.length} acquis)
          </span>
          {fiche.autres.map((o) => (
            <div key={o.skill.id} className="flex min-h-[48px] items-center gap-2 rounded-xl border border-lien/30 py-0.5 pl-2.5 pr-0.5">
              <Rond etat={o.etat} className="h-2.5 w-2.5" />
              <span className="flex min-w-0 flex-1 flex-col text-petit leading-[18px]">
                <span className="font-semibold text-ink">{nomCourt(o.skill.label)}</span>
                <span className="text-petit text-ink-muted">
                  {o.skill.domain_name} ({classeEnClair(o.skill.school_level)}), {LIBELLE_ETAT[o.etat].toLowerCase()}
                </span>
              </span>
              {lectureSeule ? (
                <button
                  type="button"
                  onClick={() => allerA(o.skill.domain, o.skill.id)}
                  className="flex h-11 shrink-0 items-center rounded-[10px] bg-lien-50 px-2.5 text-petit font-bold text-lien"
                >
                  Voir en {nomCourtDomaine(o.skill.domain)}
                </button>
              ) : (
                <Link
                  to={`/graphe/${o.skill.domain}?point=${o.skill.id}`}
                  className="flex h-11 shrink-0 items-center rounded-[10px] bg-lien-50 px-2.5 text-petit font-bold text-lien"
                >
                  Voir en {nomCourtDomaine(o.skill.domain)}
                </Link>
              )}
            </div>
          ))}
        </div>
      )}

      {(ouvre.length > 0 || derniereClasse) && (
        <div className="flex flex-col gap-1">
          <span className="text-petit font-bold text-accent-700">Ça ouvre</span>
          <span className="text-petit leading-[19px] text-ink">{ouvre.length > 0 ? ouvre.join(', ') : 'la suite au lycée.'}</span>
        </div>
      )}

      {racine && !large && (
        <button
          type="button"
          onClick={allerALaRacine}
          className="min-h-[48px] rounded-xl bg-accent px-3 text-petit font-bold text-on-accent hover:bg-accent-600"
        >
          Commencer par : {nomCourt(racine.label)}
          {racineAilleurs && ` (${nomCourtDomaine(racine.domain)})`}
        </button>
      )}

      {actions.length > 0 && (
        <div className={cn('gap-1.5', large ? 'grid grid-cols-2' : 'flex')}>
          {actions.map((a) => (
            <Link
              key={a.libelle}
              to={a.adresse}
              className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-accent-200 bg-surface text-petit font-semibold text-accent-700 hover:bg-accent-50"
            >
              {a.libelle}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * Le niveau de maitrise sur 5, dans la fiche (retours de Gauthier du
 * 9 novembre 2026 : une competence ne se maitrise pas sur un seul exercice,
 * l'eleve doit voir ou il en est entre « commence » et « acquis »).
 */
function NiveauDeMaitrise({ niveau, supposee }: { niveau: number; supposee: boolean }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-divider px-3 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-petit font-bold text-ink-muted">Maîtrise</span>
        <span className="text-petit font-semibold text-ink">Niveau {niveau} sur 5</span>
      </div>
      <span aria-hidden className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={cn('h-1.5 flex-1 rounded', n <= niveau ? (niveau >= 4 ? 'bg-mastered' : 'bg-progress') : 'bg-divider')} />
        ))}
      </span>
      <span className="text-petit leading-[19px] text-ink-muted">
        {supposee ? 'Supposée acquise par le test de départ : pas encore vérifiée par un exercice.' : SENS_DU_NIVEAU[niveau]}
      </span>
    </div>
  )
}
