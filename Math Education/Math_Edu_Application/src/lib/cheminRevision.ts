// « Comprendre ma révision » (sprint C17, PLAN_ACCUEIL.md §3, maquettes
// Comprendre et Ord-Comprendre du 8 novembre 2026).
//
// Un chemin de marches, de la racine (en bas) jusqu'a la cible (en haut) :
// le controle prevu s'il y en a un, sinon l'objectif ou la priorite du plan.
// Chaque marche est un prerequis direct de la suivante, ce qui rend vraie la
// phrase « Pour X, il faut d'abord celle-ci », meme quand le chemin passe
// d'un domaine a l'autre (les carres en Calcul avant Pythagore).
//
// Les phrases « pourquoi » sont tirees du DAG, sans rien inventer : celles
// que Marius ecrira pour chaque competence (etape A6) les remplaceront.
//
// Module pur, teste dans cheminRevision.test.ts.

import { getExercisesForSkill, getFlashcardsForSkill, getMindmap, getSkill, skills } from '@/content'
import { byCursus, findPrimaryRootGap, findRootGaps, isCleared, statusOf, type ProgressMap } from './dag'
import { nomCourt } from './grapheDomaine'
import type { Skill } from '@/types/content'
import type { ControlePrevu } from '@/types/domain'

export type NatureCible = 'controle' | 'objectif' | 'priorite'

export interface CibleRevision {
  nature: NatureCible
  skill: Skill
  /** Le controle vise, quand la cible en vient. */
  controle: ControlePrevu | null
}

export interface EntreeCible {
  controle: ControlePrevu | null
  objectif: Skill | null
  priorite: Skill | null
}

/**
 * La cible du chemin. Pour un controle : la notion la plus avancee du
 * controle qui n'est pas encore franchie (c'est elle que le controle exige au
 * plus haut) ; s'il est tout pret, sa notion la plus avancee.
 */
export function cibleDeRevision(progress: ProgressMap, e: EntreeCible): CibleRevision | null {
  if (e.controle) {
    const notions = e.controle.competences
      .map((id) => getSkill(id))
      .filter((s): s is Skill => !!s)
      .sort((a, b) => byCursus(a.id, b.id))
    const aFaire = notions.filter((s) => !isCleared(progress, s.id))
    const parmi = aFaire.length > 0 ? aFaire : notions
    const skill = parmi[parmi.length - 1]
    if (skill) return { nature: 'controle', skill, controle: e.controle }
  }
  if (e.objectif) return { nature: 'objectif', skill: e.objectif, controle: null }
  if (e.priorite) return { nature: 'priorite', skill: e.priorite, controle: null }
  return null
}

/**
 * Les marches, de la racine a la cible. La racine est la premiere lacune
 * racine de la cible dans le cursus (celle que le plan fait travailler en
 * premier) ; entre elles, le chemin le plus court en prerequis directs, qui
 * prefere passer par ce qui manque encore.
 */
export function cheminVers(progress: ProgressMap, cibleId: string): string[] {
  if (!getSkill(cibleId)) return []
  if (isCleared(progress, cibleId)) return [cibleId]
  const racine = findPrimaryRootGap(progress, cibleId) ?? findRootGaps(progress, cibleId)[0]
  if (!racine || racine === cibleId) return [cibleId]

  // Parcours en largeur de la cible vers ses prerequis : le premier passage
  // par une competence est le plus court. `versLaCible` memorise d'ou l'on vient.
  const versLaCible = new Map<string, string>()
  const file = [cibleId]
  const vus = new Set(file)
  while (file.length > 0) {
    const id = file.shift() as string
    if (id === racine) break
    const prerequis = [...(getSkill(id)?.prerequisites ?? [])].sort((a, b) => {
      const manqueA = isCleared(progress, a) ? 1 : 0
      const manqueB = isCleared(progress, b) ? 1 : 0
      return manqueA - manqueB || byCursus(b, a)
    })
    for (const p of prerequis) {
      if (vus.has(p)) continue
      vus.add(p)
      versLaCible.set(p, id)
      file.push(p)
    }
  }

  const chemin = [racine]
  let courant = racine
  while (courant !== cibleId) {
    const suivant = versLaCible.get(courant)
    // Impossible si la racine est bien un ancetre ; on ne montre pas un chemin faux.
    if (!suivant) return [cibleId]
    chemin.push(suivant)
    courant = suivant
  }
  return chemin
}

// --- Depuis la racine (retours de Gauthier du 25 novembre 2026, H1 a H5) -----------------
//
// « Mon chemin » prenait cinq notions qui se suivaient dans la liste triee
// d'un domaine : ce n'etait pas une chaine de prerequis (« Pour double
// distributivite, il faut d'abord Mettre un probleme en equation » etait
// faux), et « Voir le chemin en grand » visait un autre but, que rien ne
// bloquait. Desormais, une seule chaine vraie : de la priorite du jour (la
// racine) jusqu'a un but qu'elle debloque, prerequis direct par prerequis direct.

/** Les competences qui ont `id` pour prerequis direct. */
function enfantsDe(id: string): string[] {
  return skills.filter((s) => s.prerequisites.includes(id)).map((s) => s.id)
}

/** Parcours en largeur vers le haut, depuis la racine ; rend d'ou l'on vient pour chaque competence. */
function monteeDepuis(progress: ProgressMap, racineId: string): Map<string, string> {
  const depuis = new Map<string, string>()
  const file = [racineId]
  const vus = new Set(file)
  while (file.length > 0) {
    const id = file.shift() as string
    // Ce qui manque encore d'abord : le chemin passe par le travail a faire.
    const enfants = enfantsDe(id).sort((a, b) => (isCleared(progress, a) ? 1 : 0) - (isCleared(progress, b) ? 1 : 0) || byCursus(a, b))
    for (const e of enfants) {
      if (vus.has(e)) continue
      vus.add(e)
      depuis.set(e, id)
      file.push(e)
    }
  }
  return depuis
}

/**
 * Le but du chemin : parmi les candidats encore a faire (les objectifs du
 * chemin choisi, ou les notions de sa classe), le plus proche que la racine
 * debloque. Null si aucun candidat ne depend de la racine.
 */
export function butDeLaRacine(progress: ProgressMap, racineId: string, candidats: string[]): string | null {
  const depuis = monteeDepuis(progress, racineId)
  const distance = (id: string) => {
    let n = 0
    for (let c = id; c !== racineId; c = depuis.get(c) as string) n++
    return n
  }
  const atteints = candidats.filter((id) => id !== racineId && depuis.has(id) && !isCleared(progress, id))
  if (atteints.length === 0) return null
  return atteints.sort((a, b) => distance(a) - distance(b) || byCursus(a, b))[0]
}

/** La chaine de la racine au but, prerequis direct par prerequis direct ; vide si le but ne depend pas de la racine. */
export function cheminDepuis(progress: ProgressMap, racineId: string, butId: string): string[] {
  if (racineId === butId) return [butId]
  const depuis = monteeDepuis(progress, racineId)
  if (!depuis.has(butId)) return []
  const chemin = [butId]
  for (let c = butId; c !== racineId; ) {
    c = depuis.get(c) as string
    chemin.unshift(c)
  }
  return chemin
}

export type EtatMarche = 'racine' | 'cours' | 'acquis' | 'faire'

export const LIBELLE_MARCHE: Record<EtatMarche, string> = {
  racine: 'ta racine',
  cours: 'en cours',
  acquis: 'acquis',
  faire: 'à faire',
}

export interface TravailMarche {
  mindmapId: string | null
  exercices: number
  defis: number
  /** Les exercices et les defis s'ouvrent (prerequis franchis). */
  ouverte: boolean
}

export interface Marche {
  skill: Skill
  nomCourt: string
  etat: EtatMarche
  estRacine: boolean
  estCible: boolean
  /** La marche est une notion du controle vise. */
  dansLeControle: boolean
  /** Phrase tiree du DAG : pourquoi cette marche est la. */
  pourquoi: string
  travail: TravailMarche
}

/** « vendredi 13 » : le jour d'un controle, lu en date locale (« 2026-11-13 »). */
export function jourDuControle(date: string): string {
  const [a, m, j] = date.split('-').map(Number)
  return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric' }).format(new Date(a, m - 1, j))
}

function pourquoiDeLaCible(cible: CibleRevision): string {
  if (cible.nature === 'controle' && cible.controle) {
    return `C'est une notion de ton contrôle du ${jourDuControle(cible.controle.date_controle)}.`
  }
  if (cible.nature === 'objectif') return "C'est le but : ta racine y mène, marche par marche."
  return "C'est ta priorité du jour."
}

function etatDe(progress: ProgressMap, id: string, estRacine: boolean): EtatMarche {
  if (statusOf(progress, id) === 'mastered') return 'acquis'
  if (estRacine && !isCleared(progress, id)) return 'racine'
  if ((progress[id]?.attempts ?? 0) > 0) return 'cours'
  return 'faire'
}

/**
 * Le chemin complet, pret a afficher : de la racine (index 0) a la cible.
 * Avec `racineId` (la priorite du jour), le chemin part d'elle ; sinon de la
 * premiere lacune racine de la cible.
 */
export function marchesDeRevision(progress: ProgressMap, cible: CibleRevision, racineId?: string | null): Marche[] {
  const depuisLaRacine = racineId ? cheminDepuis(progress, racineId, cible.skill.id) : []
  const ids = depuisLaRacine.length > 0 ? depuisLaRacine : cheminVers(progress, cible.skill.id)
  const duControle = new Set(cible.controle?.competences ?? [])
  return ids.map((id, i) => {
    const skill = getSkill(id) as Skill
    const estCible = i === ids.length - 1
    const estRacine = i === 0 && ids.length > 1
    const suivante = estCible ? null : (getSkill(ids[i + 1]) as Skill)
    let pourquoi = suivante
      ? `Pour « ${nomCourt(suivante.label)} », il faut d'abord celle-ci.`
      : pourquoiDeLaCible(cible)
    if (!estCible && duControle.has(id)) pourquoi += ' Elle fait aussi partie de ton contrôle.'
    return {
      skill,
      nomCourt: nomCourt(skill.label),
      etat: etatDe(progress, id, estRacine),
      estRacine,
      estCible,
      dansLeControle: duControle.has(id),
      pourquoi,
      travail: {
        mindmapId: getMindmap(skill.mindmap_id)?.id ?? null,
        exercices: getExercisesForSkill(id).length,
        defis: getFlashcardsForSkill(id).length,
        ouverte: statusOf(progress, id) !== 'locked',
      },
    }
  })
}

/** « la leçon, 6 exercices, 4 cartes défi » : ce qu'on fera sur la marche, compte dans le contenu. */
export function resumeDuTravail(t: TravailMarche): string | null {
  const morceaux: string[] = []
  if (t.mindmapId) morceaux.push('la leçon')
  if (t.ouverte && t.exercices > 0) morceaux.push(t.exercices > 1 ? `${t.exercices} exercices` : '1 exercice')
  if (t.ouverte && t.defis > 0) morceaux.push(t.defis > 1 ? `${t.defis} cartes défi` : '1 carte défi')
  return morceaux.length > 0 ? morceaux.join(', ') : null
}
