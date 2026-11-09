// Revision ciblee : preparer un controle de classe (sprint C6, migration 0036).
//
// L'eleve annonce des chapitres (des cartes mentales de sa classe) et une date.
// Le plan etale le travail jusqu'a la veille : chaque jour quelques
// competences, cartes defi d'abord (decision de Gauthier du 2 novembre 2026 :
// on revise par les defis plutot que par le cours), puis exercices pour ce qui
// n'est pas acquis. La veille et le jour meme : un super exercice et toutes
// les cartes defi, en revision eclair.
//
// Rien n'est coche a la main : une competence est « prete » quand elle est
// acquise et qu'elle a ete revisee (une carte defi retournee ou un exercice
// reussi) depuis l'annonce du controle. Module pur : la date arrive en
// parametre, pour que les tests avancent l'horloge.

import {
  getExercisesForSkill,
  getFlashcardsForSkill,
  getMindmap,
  getSkill,
  getSuperForSkill,
  mindmaps,
} from '@/content'
import { byCursus, isCleared, type ProgressMap } from './dag'
import { defiDu, type DefiProgressMap } from './defis'
import { jourLocal } from './devoirs'
import type { Mindmap, SchoolLevel, Skill, SuperExercise } from '@/types/content'
import type { ControlePrevu, ExerciseAttempt, SuperAttempt } from '@/types/domain'

/** Au plus autant de competences en revision eclair la veille : environ 10 minutes de cartes. */
const ECLAIR_MAX = 8

export type EtatRevision = 'a_travailler' | 'a_revoir' | 'prete'

export interface CompetenceDuControle {
  skill: Skill
  etat: EtatRevision
}

export type EtapeDuJour =
  | { kind: 'defis'; skill: Skill; cartes: number }
  | { kind: 'exercices'; skill: Skill }
  | { kind: 'super'; skill: Skill; superExercise: SuperExercise }

export interface PlanControle {
  controle: ControlePrevu
  /** 0 le jour du controle, 1 la veille. */
  joursRestants: number
  competences: CompetenceDuControle[]
  pretes: number
  aujourdhui: EtapeDuJour[]
}

export interface Historique {
  progress: ProgressMap
  defis: DefiProgressMap
  attempts: ExerciseAttempt[]
  superAttempts: SuperAttempt[]
}

/** Jours entiers entre deux dates « 2026-11-12 », sans piege d'heure d'ete. */
function joursEntre(de: string, a: string): number {
  const [y1, m1, j1] = de.split('-').map(Number)
  const [y2, m2, j2] = a.split('-').map(Number)
  return Math.round((Date.UTC(y2, m2 - 1, j2) - Date.UTC(y1, m1 - 1, j1)) / 86_400_000)
}

/** Le controle a venir le plus proche (aujourd'hui compris), ou null. */
export function prochainControle(controles: ControlePrevu[], maintenant: Date): ControlePrevu | null {
  const aujourdhui = jourLocal(maintenant)
  return (
    [...controles]
      .filter((c) => c.date_controle >= aujourdhui)
      .sort((a, b) => a.date_controle.localeCompare(b.date_controle))[0] ?? null
  )
}

/**
 * Les dates viennent de la base (« +00:00 », microsecondes) et du navigateur
 * (« Z ») : on compare des instants, pas des textes.
 */
function apres(iso: string | undefined, depuis: string): boolean {
  return iso !== undefined && Date.parse(iso) >= Date.parse(depuis)
}

function etatDe(skill: Skill, depuis: string, h: Historique): EtatRevision {
  const aDesExercices = getExercisesForSkill(skill.id).length > 0
  const cartes = getFlashcardsForSkill(skill.id)
  // Rien a faire sur une competence sans exercice ni carte : elle ne bloque pas le plan.
  if (!aDesExercices && cartes.length === 0) return 'prete'
  if (aDesExercices && !isCleared(h.progress, skill.id)) return 'a_travailler'
  const defiRevu = cartes.some((c) => apres(h.defis[c.id]?.updated_at, depuis))
  const exerciceReussi = h.attempts.some((a) => a.skill_id === skill.id && a.is_correct && apres(a.created_at, depuis))
  return defiRevu || exerciceReussi ? 'prete' : 'a_revoir'
}

function etapesPour(c: CompetenceDuControle): EtapeDuJour[] {
  const cartes = getFlashcardsForSkill(c.skill.id).length
  const etapes: EtapeDuJour[] = []
  if (cartes > 0) etapes.push({ kind: 'defis', skill: c.skill, cartes })
  if (c.etat === 'a_travailler' || cartes === 0) etapes.push({ kind: 'exercices', skill: c.skill })
  return etapes
}

/** Ce qu'il y a a faire aujourd'hui pour ce controle, et ou en est chaque competence. */
export function planDuControle(controle: ControlePrevu, h: Historique, maintenant: Date): PlanControle {
  const aujourdhui = jourLocal(maintenant)
  const joursRestants = Math.max(0, joursEntre(aujourdhui, controle.date_controle))
  // Les racines trouvees par le test du controle (0039) passent devant : ce
  // sont elles qui manquent pour la suite (PLAN_ACCUEIL.md §3).
  const racines = (controle.test_resultat?.racines ?? []).filter((id) => !controle.competences.includes(id))
  const competences: CompetenceDuControle[] = [...racines, ...controle.competences]
    .map((id) => getSkill(id))
    .filter((s): s is Skill => Boolean(s))
    .sort((a, b) => byCursus(a.id, b.id))
    .map((skill) => ({ skill, etat: etatDe(skill, controle.cree_le, h) }))
  const pretes = competences.filter((c) => c.etat === 'prete').length

  let etapes: EtapeDuJour[]
  if (joursRestants <= 1) {
    // La veille et le jour J : ce qui reste a travailler d'abord, puis la
    // revision eclair des cartes, puis un super exercice pas encore tente.
    const ordre = [
      ...competences.filter((c) => c.etat === 'a_travailler'),
      ...competences.filter((c) => c.etat !== 'a_travailler'),
    ].slice(0, ECLAIR_MAX)
    etapes = ordre.flatMap((c) =>
      c.etat === 'a_travailler'
        ? etapesPour(c)
        : getFlashcardsForSkill(c.skill.id).length > 0
          ? [{ kind: 'defis' as const, skill: c.skill, cartes: getFlashcardsForSkill(c.skill.id).length }]
          : [],
    )
    const superExercice = superAFaire(competences, controle.cree_le, h.superAttempts)
    if (superExercice) etapes.push(superExercice)
  } else {
    // Les competences pas encore pretes, reparties sur les jours d'ici la
    // veille : les prerequis d'abord (ordre du cursus), le non acquis avant le
    // deja acquis.
    const restantes = [
      ...competences.filter((c) => c.etat === 'a_travailler'),
      ...competences.filter((c) => c.etat === 'a_revoir'),
    ]
    const joursDeTravail = joursRestants - 1
    const parJour = Math.ceil(restantes.length / joursDeTravail)
    etapes = restantes.slice(0, parJour).flatMap(etapesPour)
    if (etapes.length === 0) {
      // Tout est pret avant la veille : on entretient seulement les cartes dues.
      etapes = competences.flatMap((c) => {
        const dues = getFlashcardsForSkill(c.skill.id).filter((carte) => defiDu(h.defis[carte.id], maintenant)).length
        return dues > 0 ? [{ kind: 'defis' as const, skill: c.skill, cartes: dues }] : []
      })
    }
    // Un grand probleme par chapitre pret (decision de Gauthier du 8 novembre
    // 2026, sprint C19), en plus du controle blanc de la veille : un seul par
    // jour, pas encore tente depuis l'annonce du controle.
    const grand = grandDUnChapitrePret(controle.chapitres, competences, controle.cree_le, h.superAttempts)
    if (grand) etapes.push(grand)
  }

  return { controle, joursRestants, competences, pretes, aujourdhui: etapes }
}

/** Le grand probleme du premier chapitre dont toutes les competences sont pretes. */
function grandDUnChapitrePret(
  chapitres: string[],
  competences: CompetenceDuControle[],
  depuis: string,
  passages: SuperAttempt[],
): EtapeDuJour | null {
  for (const chapitre of chapitres) {
    const siennes = competences.filter((c) => c.skill.mindmap_id === chapitre)
    if (siennes.length === 0 || !siennes.every((c) => c.etat === 'prete')) continue
    const etape = superAFaire(siennes, depuis, passages)
    if (etape) return etape
  }
  return null
}

/** Un super exercice d'une competence du controle, pas encore tente depuis son annonce. */
function superAFaire(
  competences: CompetenceDuControle[],
  depuis: string,
  passages: SuperAttempt[],
): EtapeDuJour | null {
  for (const c of [...competences].reverse()) {
    // Les plus avancees d'abord : leur super exercice mobilise les autres.
    const sx = getSuperForSkill(c.skill.id).find(
      (s) => !passages.some((p) => p.super_id === s.id && apres(p.created_at, depuis)),
    )
    if (sx) return { kind: 'super', skill: c.skill, superExercise: sx }
  }
  return null
}

/** Duree honnete du travail du jour, en secondes (memes reperes que le plan du jour). */
export function dureeDesEtapes(etapes: EtapeDuJour[]): number {
  return etapes.reduce((total, e) => {
    if (e.kind === 'defis') return total + 20 * e.cartes
    if (e.kind === 'super') return total + 60 * e.superExercise.duree_estimee_min
    return total + getExercisesForSkill(e.skill.id).reduce((t, x) => t + x.estimated_duration_s, 0)
  }, 0)
}

// --- Choix des chapitres -------------------------------------------------------------

export interface Chapitre {
  mindmap: Mindmap
  /** Competences du chapitre proposees cochees : celles de la classe, sinon toutes. */
  competences: Skill[]
}

/** Les chapitres d'une classe : ses cartes mentales, domaine par domaine. */
export function chapitresDeLaClasse(classe: SchoolLevel): Chapitre[] {
  return mindmaps
    .filter((m) => m.school_levels.includes(classe))
    .map((mindmap) => {
      const toutes = mindmap.skill_ids
        .map((id) => getSkill(id))
        .filter((s): s is Skill => Boolean(s))
        .sort((a, b) => byCursus(a.id, b.id))
      const deLaClasse = toutes.filter((s) => s.school_level === classe)
      return { mindmap, competences: deLaClasse.length > 0 ? deLaClasse : toutes }
    })
    .filter((c) => c.competences.length > 0)
    .sort((a, b) => a.mindmap.id.localeCompare(b.mindmap.id))
}

// --- Textes du controle (carte du controle, bandeau de /travail) -------------------

const DATE_LONGUE = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

/** « 2026-11-12 » lu comme un jour local, pas comme minuit UTC. */
export function dateDuControle(jour: string): string {
  const [y, m, j] = jour.split('-').map(Number)
  return DATE_LONGUE.format(new Date(y, m - 1, j))
}

export function echeance(jours: number): string {
  if (jours === 0) return "aujourd'hui"
  if (jours === 1) return 'demain'
  return `dans ${jours} jours`
}

export function titreDesChapitres(chapitres: string[]): string {
  return chapitres.map((id) => getMindmap(id)?.title ?? id).join(', ')
}
