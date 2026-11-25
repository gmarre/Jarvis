import { PastilleClasse } from '@/components/cartable/PastilleClasse'
import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { getFlashcardsForSkill, getSkill, getSuperForSkill } from '@/content'
import {
  LIBELLE_ETAT,
  LIBELLE_GRAND,
  ONGLETS,
  etatDeLaNotion,
  etatDesDefis,
  etatDuGrand,
  exercicesDeLaNotion,
  grandsDuChapitre,
  libelleOnglet,
  lienDesDefis,
  notionsDuChapitre,
  type CaseExercice,
  type EtatGrand,
  type EtatNotion,
  type OngletChapitre,
  prerequisManquants,
  texteIlFautDabord,
} from '@/lib/cartable'
import { cn } from '@/lib/cn'
import { palierDe } from '@/lib/palier'
import { CarteMentaleEnGrand, CartesDeLaLecon } from '@/components/lecon/FicheLecon'
import { leconEnCartes } from '@/lib/leconEnCartes'
import { Button, ButtonLink } from '@/components/ui/Button'
import { IconChevronRight } from '@/components/ui/icons'
import { NiveauMaitrise } from '@/components/ui/NiveauMaitrise'
import type { Niveau } from '@/lib/maitrise'
import { useAuthenticatedSession } from '@/state/session'
import type { Mindmap, Skill } from '@/types/content'

// Un chapitre du Cartable en quatre onglets (maquettes Cartable-3 a -6 et
// Ord-Cartable) : sa lecon, ses exercices par notion, ses cartes defi, ses
// grands problemes. Les chiffres viennent de lib/cartable.ts.

// --- Pastilles et cases --------------------------------------------------

const TON_ETAT: Record<EtatNotion, string> = {
  acquis: 'bg-mastered-50 text-mastered-700',
  en_cours: 'bg-progress-50 text-progress-700',
  a_faire: 'bg-muted text-ink-soft',
  il_faut_dabord: 'bg-flamme-50 text-ink',
}

const TON_GRAND: Record<EtatGrand, string> = {
  reussi: 'bg-mastered-50 text-mastered-700',
  a_tenter: 'bg-progress-50 text-progress-700',
  pas_encore: 'bg-muted text-ink-soft',
}

function Pastille({ className, children }: { className: string; children: string }) {
  return (
    <span className={cn('inline-flex shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[14px] font-bold leading-4', className)}>
      {children}
    </span>
  )
}

const TON_CASE: Record<CaseExercice, string> = {
  juste: 'bg-mastered border-mastered',
  tente: 'bg-progress-50 border-progress',
  pas_fait: 'bg-surface border-locked-200',
}

/** Les cases d'une notion : une par exercice. Le texte a cote dit la meme chose en mots. */
function Cases({ cases, aide }: { cases: CaseExercice[]; aide: string }) {
  return (
    <span className="flex shrink-0 gap-[3px]" role="img" aria-label={aide} title={aide}>
      {cases.map((c, i) => (
        <span key={i} className={cn('h-3.5 w-3.5 rounded-[4px] border', TON_CASE[c])} />
      ))}
    </span>
  )
}

// --- Onglets ---------------------------------------------------------------

export function OngletsDuChapitre({
  onglet,
  onChoisir,
  ordinateur,
}: {
  onglet: OngletChapitre
  onChoisir: (o: OngletChapitre) => void
  ordinateur: boolean
}) {
  return (
    <div
      role="tablist"
      aria-label="Contenu du chapitre"
      className={cn(
        'gap-1 rounded-card bg-muted p-1',
        // Au telephone, chaque onglet prend la largeur de son mot : a 14 px, quatre
        // colonnes egales coupaient « Problemes » a 360 px (decision 22).
        ordinateur ? 'flex flex-wrap self-start' : 'flex',
      )}
    >
      {ONGLETS.map((o) => {
        const choisi = o === onglet
        return (
          <button
            key={o}
            type="button"
            role="tab"
            aria-selected={choisi}
            onClick={() => onChoisir(o)}
            className={cn(
              'min-h-[44px] rounded-[9px] text-[14px] font-semibold transition-colors',
              ordinateur ? 'px-[18px]' : 'flex-auto px-2',
              choisi ? 'bg-surface text-accent-700 shadow-card' : 'text-ink-subtle hover:text-ink',
            )}
          >
            {libelleOnglet(o, ordinateur)}
          </button>
        )
      })}
    </div>
  )
}

/** Le contenu de l'onglet choisi. */
export function ContenuDuChapitre({
  mindmap,
  onglet,
  ordinateur,
}: {
  mindmap: Mindmap
  onglet: OngletChapitre
  ordinateur: boolean
}) {
  if (onglet === 'lecon') return <Lecon mindmap={mindmap} ordinateur={ordinateur} />
  if (onglet === 'defis') return <Defis mindmap={mindmap} ordinateur={ordinateur} />
  if (onglet === 'problemes') return <Problemes mindmap={mindmap} ordinateur={ordinateur} />
  return ordinateur ? <TableauDesNotions mindmap={mindmap} /> : <Exercices mindmap={mindmap} />
}

// --- Lecon -----------------------------------------------------------------

/**
 * La lecon du chapitre en cartes, comme sur /cartes/:id (R2) ; la carte
 * mentale reste a un bouton. La partie « Voir autrement » des maquettes n'est
 * pas encore ecrite dans le contenu : elle n'est pas affichee (regle : jamais
 * de texte mensonger).
 */
function Lecon({ mindmap, ordinateur }: { mindmap: Mindmap; ordinateur: boolean }) {
  const [carteMentale, setCarteMentale] = useState(false)
  const fermer = useCallback(() => setCarteMentale(false), [])
  const lecon = useMemo(() => leconEnCartes(mindmap.markdown, mindmap.title, mindmap.autrement), [mindmap])
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[14px] text-ink-subtle">{lecon.nbIdees} idées</span>
        <span className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setCarteMentale(true)}>
            Voir la carte mentale
          </Button>
          <ButtonLink to={`/cartes/${mindmap.id}`} variant="secondary" size="sm">
            Ouvrir en grand
          </ButtonLink>
        </span>
      </div>
      <CartesDeLaLecon lecon={lecon} grand={ordinateur} />
      {!ordinateur && (
        <ButtonLink to={`/cartes/${mindmap.id}/fiche`} variant="secondary" fullWidth>
          Fiche à imprimer
        </ButtonLink>
      )}
      {carteMentale && <CarteMentaleEnGrand markdown={mindmap.markdown} titre={mindmap.title} onFermer={fermer} />}
    </div>
  )
}

// --- Exercices -------------------------------------------------------------

interface LigneNotion {
  skill: Skill
  etat: EtatNotion
  cases: CaseExercice[]
  faits: number
  justes: number
  total: number
  /** Prerequis directs pas encore acquis : « Il faut d'abord … ». */
  manquants: Skill[]
}

function useNotions(mindmap: Mindmap): LigneNotion[] {
  const { session } = useAuthenticatedSession()
  return useMemo(
    () =>
      notionsDuChapitre(mindmap).map((skill) => ({
        skill,
        etat: etatDeLaNotion(session.progress, skill.id),
        manquants: prerequisManquants(session.progress, skill.id),
        ...exercicesDeLaNotion(skill.id, session.attempts),
      })),
    [mindmap, session.progress, session.attempts],
  )
}

/** Tout s'ouvre des qu'il y a des exercices (Gauthier, 9 novembre) : pas de verrou dans le Cartable. */
function ouvrable(n: LigneNotion): boolean {
  return n.total > 0
}

function texteDesExercices(n: LigneNotion): string {
  if (n.total === 0) return 'Pas encore d’exercices'
  return `${n.faits} sur ${n.total} faits`
}

function aideDesCases(n: LigneNotion): string {
  return `${n.faits} sur ${n.total} faits, ${n.justes} justes du premier coup`
}

function phraseDesNotions(notions: LigneNotion[]): string {
  const totaux = new Set(notions.map((n) => n.total))
  const nb = `${notions.length} notion${notions.length > 1 ? 's' : ''}`
  if (totaux.size === 1 && notions[0]?.total > 0) return `${nb}, ${notions[0].total} exercices chacune.`
  const total = notions.reduce((s, n) => s + n.total, 0)
  return `${nb}, ${total} exercice${total > 1 ? 's' : ''}.`
}

function Exercices({ mindmap }: { mindmap: Mindmap }) {
  const { session } = useAuthenticatedSession()
  const notions = useNotions(mindmap)
  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-[14px] text-ink-subtle">{phraseDesNotions(notions)}</p>
      <ul className="flex flex-col gap-2.5">
        {notions.map((n) => {
          const contenu = (
            <>
              <span className="flex w-full items-start justify-between gap-2">
                <span className="text-[14px] font-semibold leading-[18px] text-ink">{n.skill.label}</span>
                {/* La classe de la notion (K2), puis son niveau sur 5 (P6) en ronds ; le texte accessible le dit en mots. */}
                <span className="flex shrink-0 items-center gap-2">
                  <PastilleClasse niveaux={[n.skill.school_level]} classe={session.profile.niveau_scolaire} />
                  <NiveauMaitrise niveau={(session.progress[n.skill.id]?.niveau ?? 0) as Niveau} className="mt-1 shrink-0" />
                </span>
              </span>
              {n.manquants.length > 0 && (
                <span className="text-[14px] leading-[18px] text-ink-muted">{texteIlFautDabord(n.manquants)}</span>
              )}
              {/* Sur deux lignes au telephone : a 14 px (decision 22), les douze cases, le
                  compte et la pastille ne tiennent plus cote a cote a 360 px. */}
              <span className="flex w-full flex-wrap items-center gap-x-2 gap-y-1">
                {n.total > 0 && <Cases cases={n.cases} aide={aideDesCases(n)} />}
                <span className="whitespace-nowrap text-[14px] text-ink-subtle">{texteDesExercices(n)}</span>
                <Pastille className={cn('ml-auto', TON_ETAT[n.etat])}>{LIBELLE_ETAT[n.etat]}</Pastille>
              </span>
            </>
          )
          const classe = 'flex flex-col gap-1.5 rounded-card border border-line bg-surface px-3 py-2.5'
          return (
            <li key={n.skill.id}>
              {ouvrable(n) ? (
                <Link to={`/exercice/${n.skill.id}`} className={cn(classe, 'min-h-[44px] transition hover:border-accent-200')}>
                  {contenu}
                </Link>
              ) : (
                <div className={classe}>{contenu}</div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Sur ordinateur, l'onglet Exercices devient un tableau : notion, exercices, défis, grand problème, état. */
function TableauDesNotions({ mindmap }: { mindmap: Mindmap }) {
  const { session } = useAuthenticatedSession()
  const notions = useNotions(mindmap)
  const maintenant = new Date()
  // Colonne de l'etat a 120 px : la pastille « Il faut d'abord » tient sur une ligne a 14 px.
  const colonnes = 'grid grid-cols-[minmax(0,2.4fr)_120px_110px_minmax(0,1.6fr)_120px] items-center gap-2.5'
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-[14px]">
        <thead>
          <tr className={cn(colonnes, 'border-b border-divider pb-2 text-left text-[14px] font-bold text-ink-subtle')}>
            <th scope="col">Notion</th>
            <th scope="col">Exercices</th>
            <th scope="col">Défis</th>
            <th scope="col">Grand problème</th>
            <th scope="col">État</th>
          </tr>
        </thead>
        <tbody>
          {notions.map((n) => {
            const defis = etatDesDefis([n.skill.id], session.defis, maintenant)
            const grand = getSuperForSkill(n.skill.id)[0]
            return (
              <tr key={n.skill.id} className={cn(colonnes, 'min-h-[48px] border-b border-divider py-1.5')}>
                <td className="min-w-0">
                  {ouvrable(n) ? (
                    <Link to={`/exercice/${n.skill.id}`} className="inline-flex min-h-[44px] flex-col justify-center font-semibold text-ink hover:text-accent">
                      {n.skill.label}
                      {n.manquants.length > 0 && (
                        <span className="block text-[14px] font-normal text-ink-muted">{texteIlFautDabord(n.manquants)}</span>
                      )}
                    </Link>
                  ) : (
                    <span className="font-semibold text-ink">
                      {n.skill.label}
                      <span className="block text-[14px] font-normal text-ink-faint">{texteDesExercices(n)}</span>
                    </span>
                  )}
                </td>
                <td>{n.total > 0 ? <Cases cases={n.cases} aide={aideDesCases(n)} /> : <span className="text-ink-faint">Aucun</span>}</td>
                <td className="text-ink-soft">
                  {defis.total > 0 ? (
                    <Link to={lienDesDefis(n.skill.id, defis)} className="inline-flex min-h-[44px] items-center hover:text-accent">
                      {defis.sues} sues sur {defis.total}
                    </Link>
                  ) : (
                    <span className="text-ink-faint">Aucune</span>
                  )}
                </td>
                <td className="min-w-0">
                  {grand ? (
                    <Link to={`/super/${grand.id}`} className="inline-flex min-h-[44px] items-center text-accent-700 underline-offset-2 hover:underline">
                      {grand.title}
                    </Link>
                  ) : (
                    <span className="text-ink-faint">Aucun</span>
                  )}
                </td>
                <td className="flex flex-col items-start gap-1">
                  <Pastille className={TON_ETAT[n.etat]}>{LIBELLE_ETAT[n.etat]}</Pastille>
                  <NiveauMaitrise niveau={(session.progress[n.skill.id]?.niveau ?? 0) as Niveau} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// --- Cartes defi -------------------------------------------------------------

function Defis({ mindmap, ordinateur }: { mindmap: Mindmap; ordinateur: boolean }) {
  const { session } = useAuthenticatedSession()
  const maintenant = new Date()
  const notions = notionsDuChapitre(mindmap)
    .filter((s) => getFlashcardsForSkill(s.id).length > 0)
    .map((skill) => ({ skill, etat: etatDesDefis([skill.id], session.defis, maintenant) }))
  const chapitre = etatDesDefis(mindmap.skill_ids, session.defis, maintenant)

  if (chapitre.total === 0) {
    return <p className="rounded-card border border-dashed border-locked-200 bg-surface p-4 text-[14px] text-ink-subtle">Pas encore de cartes défi dans ce chapitre.</p>
  }

  // Le bouton du haut ouvre la notion la plus pressee : des cartes dues, sinon
  // des cartes jamais vues, sinon des cartes ratees la derniere fois.
  const cible =
    notions.find((n) => n.etat.dues > 0) ?? notions.find((n) => n.etat.nouvelles > 0) ?? notions.find((n) => n.etat.aRevoir > 0)
  const resume = [
    `${chapitre.aRevoir} à revoir`,
    `${chapitre.sues} sue${chapitre.sues > 1 ? 's' : ''}`,
    ...(chapitre.nouvelles > 0 ? [`${chapitre.nouvelles} jamais vue${chapitre.nouvelles > 1 ? 's' : ''}`] : []),
  ].join(', ')

  return (
    <div className={cn('flex gap-3', ordinateur ? 'flex-wrap items-start' : 'flex-col')}>
      <div className={cn('flex flex-col gap-2 rounded-panel bg-hero p-4 text-on-hero', ordinateur && 'flex-[1_1_260px]')}>
        <span className="text-[14px] text-on-hero-soft">
          {chapitre.total} carte{chapitre.total > 1 ? 's' : ''} défi dans ce chapitre
        </span>
        <span className="font-display text-[20px] font-semibold leading-snug">{resume}</span>
        {cible ? (
          <ButtonLink to={lienDesDefis(cible.skill.id, cible.etat)} variant="hero" fullWidth>
            Réviser « {cible.skill.label} »
          </ButtonLink>
        ) : (
          <span className="text-[14px] text-on-hero-soft">Toutes tes cartes tiennent. Tu peux les repasser notion par notion.</span>
        )}
      </div>
      <ul className={cn('gap-2', ordinateur ? 'grid flex-[2_1_320px] grid-cols-2' : 'flex flex-col')}>
        {notions.map(({ skill, etat }) => (
          <li key={skill.id}>
            <Link
              to={lienDesDefis(skill.id, etat)}
              aria-label={`Réviser les cartes défi de « ${skill.label} »`}
              className="flex min-h-[44px] items-center justify-between gap-2 rounded-card border border-line bg-surface px-3 py-1.5 text-[14px] transition hover:border-accent-200"
            >
              <span className="min-w-0 font-medium text-ink">{skill.label}</span>
              <span className="flex shrink-0 items-center gap-1 text-ink-subtle">
                {etat.sues} sue{etat.sues > 1 ? 's' : ''} sur {etat.total}
                <IconChevronRight size={15} className="text-locked-200" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

// --- Grands problemes --------------------------------------------------------

function Problemes({ mindmap, ordinateur }: { mindmap: Mindmap; ordinateur: boolean }) {
  const { session } = useAuthenticatedSession()
  // Au primaire, pas de points (audit UX) : le meilleur passage n'est pas chiffre.
  const primaire = palierDe(session.profile) === 'primaire'
  const grands = grandsDuChapitre(mindmap).map((sx) => etatDuGrand(sx, session.superAttempts))

  if (grands.length === 0) {
    return <p className="rounded-card border border-dashed border-locked-200 bg-surface p-4 text-[14px] text-ink-subtle">Pas encore de grand problème dans ce chapitre.</p>
  }

  return (
    <div className="flex flex-col gap-2.5">
      {!ordinateur && <p className="text-[14px] text-ink-subtle">Un grand problème mélange plusieurs notions, comme au contrôle.</p>}
      <ul className={cn('gap-2.5', ordinateur ? 'grid grid-cols-2' : 'flex flex-col')}>
        {grands.map(({ sx, etat, meilleur }) => {
          const notion = getSkill(sx.skill_id)?.label ?? sx.skill_id
          const detail = [
            notion,
            `${sx.duree_estimee_min} min environ`,
            ...(meilleur && !primaire && etat !== 'reussi' ? [`meilleur : ${meilleur.score} sur ${meilleur.total}`] : []),
          ].join(' · ')
          return (
            <li key={sx.id}>
              <Link
                to={`/super/${sx.id}`}
                className="flex min-h-[44px] items-center gap-2.5 rounded-card border border-line bg-surface px-3 py-2.5 transition hover:border-accent-200"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-[14px] font-semibold text-ink">{sx.title}</span>
                  <span className="text-[14px] text-ink-subtle">{detail}</span>
                </span>
                <Pastille className={TON_GRAND[etat]}>{LIBELLE_GRAND[etat]}</Pastille>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
