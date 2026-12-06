// Point d'entree unique du contenu pedagogique.
//
// Depuis la phase 2 de la migration (octobre 2026), le contenu n'est plus
// importe dans le bundle : il est charge une fois, avant la premiere session,
// depuis la base Supabase (ou depuis les JSON locaux en mode demonstration),
// puis installe ici par `installerContenu`. Voir `chargement.ts`.
//
// L'interface exposee n'a pas change : le moteur, le positionnement et les
// ecrans lisent toujours `skills`, `getSkill`, `getExercisesForSkill`... Les
// tableaux exportes sont des conteneurs remplis sur place, pour que les
// modules qui les ont importes voient le contenu une fois installe.
//
// Depuis la phase 3, les exercices installes ici sont des `PublicExercise` :
// sans reponse ni corrige. La correction passe par `repository.corriger`.
//
// Regle qui en decoule : aucun module ne doit lire le contenu au chargement
// (au niveau du fichier). Seulement dans une fonction, appelee une fois la
// session ouverte. Le repository garantit que le contenu est installe avant de
// rendre une session.

import type { Flashcard, Mindmap, ParcoursContenu, PublicExercise, SchoolLevel, Skill, SuperExercise } from '@/types/content'
import { SCHOOL_LEVELS } from '@/types/content'
import { carteDuParcours } from '@/lib/carteParParcours'

export interface ContenuPedagogique {
  skills: Skill[]
  exercises: PublicExercise[]
  mindmaps: Mindmap[]
  /** Cartes defi (migration 0014). Absentes d'un ancien cache : liste vide. */
  flashcards: Flashcard[]
  /** Super exercices, partie lisible (migration 0016). Absents d'un ancien cache : liste vide. */
  superExercises: SuperExercise[]
}

export interface Domain {
  id: string
  name: string
  skills: Skill[]
}

/**
 * Les competences que voit l'eleve connecte : toutes, sauf celles de 1re et de
 * terminale qui ne sont pas de son parcours (appliquerParcours). `getSkill`
 * connait toujours toutes les competences.
 */
export const skills: Skill[] = []
/** Toutes les competences installees, avant le masque du parcours. */
const tousLesSkills: Skill[] = []
export const exercises: PublicExercise[] = []
/** Les cartes mentales que lit l'eleve : seulement les parties de son parcours (carteDuParcours). */
export const mindmaps: Mindmap[] = []
/** Toutes les cartes installees, avant le masque du parcours. */
const toutesLesCartes: Mindmap[] = []
/**
 * Cartes defi et super exercices des competences du parcours seulement : la
 * recherche et l'index du cartable lisent ces listes en entier, et un eleve de
 * la voie technologique ne doit pas y trouver une carte de specialite.
 * `getFlashcardsForSkill` et `getSuper` connaissent tout (on n'y arrive que
 * par une competence visible ou par un lien direct).
 */
export const flashcards: Flashcard[] = []
const tousLesDefis: Flashcard[] = []
export const superExercises: SuperExercise[] = []
const tousLesSuper: SuperExercise[] = []
/** Domaines reellement presents dans le contenu, dans l'ordre alphabetique. */
export const domains: Domain[] = []

const skillById = new Map<string, Skill>()
const exerciseById = new Map<string, PublicExercise>()
const mindmapById = new Map<string, Mindmap>()
const flashcardsBySkill = new Map<string, Flashcard[]>()
const superById = new Map<string, SuperExercise>()
const superBySkill = new Map<string, SuperExercise[]>()
/** Competences qui dependent d'une competence donnee (arcs sortants du DAG). */
const dependentsBySkill = new Map<string, string[]>()

let installe = false

// Une boucle plutot que splice(0, n, ...source) : l'etalement d'un tableau de
// plusieurs dizaines de milliers d'elements depasse la pile d'appels.
function remplacer<T>(cible: T[], source: T[]) {
  const copie = source.slice()
  cible.length = 0
  for (const element of copie) cible.push(element)
}

/**
 * Installe le contenu et recalcule les index. Rejouable : une nouvelle
 * publication remplace entierement la precedente.
 */
export function installerContenu(contenu: ContenuPedagogique) {
  // Copie avant tri : l'appelant peut passer les tableaux d'un JSON importe.
  remplacer(tousLesSkills, [...contenu.skills].sort((a, b) => a.id.localeCompare(b.id)))
  remplacer(exercises, contenu.exercises)
  remplacer(toutesLesCartes, contenu.mindmaps)
  remplacer(tousLesDefis, contenu.flashcards ?? [])
  remplacer(tousLesSuper, contenu.superExercises ?? [])

  skillById.clear()
  for (const skill of tousLesSkills) skillById.set(skill.id, skill)
  exerciseById.clear()
  for (const exercise of exercises) exerciseById.set(exercise.id, exercise)
  superById.clear()
  superBySkill.clear()
  for (const sx of [...tousLesSuper].sort((a, b) => a.id.localeCompare(b.id))) {
    superById.set(sx.id, sx)
    const liste = superBySkill.get(sx.skill_id)
    if (liste) liste.push(sx)
    else superBySkill.set(sx.skill_id, [sx])
  }
  flashcardsBySkill.clear()
  for (const carte of [...tousLesDefis].sort((a, b) => a.id.localeCompare(b.id))) {
    const liste = flashcardsBySkill.get(carte.skill_id)
    if (liste) liste.push(carte)
    else flashcardsBySkill.set(carte.skill_id, [carte])
  }

  indexerSkills()

  installe = true
}

/**
 * Parcours de l'eleve connecte en 1re et en terminale (decision de Gauthier du
 * 3 decembre 2026 : « l'affichage doit dependre de ce que l'eleve a choisi
 * comme specialite »). Null : tout est visible (college, professeur, parent).
 */
export interface ParcoursActif {
  parcours: ParcoursContenu
  /** STD2A : l'algorithmique du tronc commun techno ne la concerne pas (arbitrage 12 de l'etape 15). */
  std2a: boolean
}

/** Algorithmique de 1re du tronc commun techno, « sauf STD2A » (programme techno 2026). */
const SAUF_STD2A = new Set(['Q021', 'Q022', 'Q023', 'Q024'])
let parcoursActif: ParcoursActif | null = null

function estVisible(s: Skill): boolean {
  if (!parcoursActif || !s.parcours?.length) return true
  if (parcoursActif.std2a && SAUF_STD2A.has(s.id)) return false
  return s.parcours.includes(parcoursActif.parcours)
}

/**
 * La liste visible, les dependants et les domaines. Chaque parcours a sa chaine
 * de prerequis complete (validateur, controles_parcours) : une competence
 * visible ne depend jamais d'une competence masquee.
 */
function indexerSkills() {
  remplacer(skills, tousLesSkills.filter(estVisible))
  const visible = (id: string) => {
    const skill = skillById.get(id)
    return !skill || estVisible(skill)
  }
  remplacer(
    mindmaps,
    toutesLesCartes.map((m) => carteDuParcours(m, visible)).filter((m): m is Mindmap => m !== null),
  )
  mindmapById.clear()
  for (const mindmap of mindmaps) mindmapById.set(mindmap.id, mindmap)
  remplacer(flashcards, tousLesDefis.filter((f) => visible(f.skill_id)))
  remplacer(superExercises, tousLesSuper.filter((sx) => visible(sx.skill_id)))
  dependentsBySkill.clear()
  for (const skill of skills) {
    for (const prereq of skill.prerequisites) {
      const list = dependentsBySkill.get(prereq)
      if (list) list.push(skill.id)
      else dependentsBySkill.set(prereq, [skill.id])
    }
  }

  const parDomaine = new Map<string, Domain>()
  for (const skill of skills) {
    const domaine = parDomaine.get(skill.domain)
    if (domaine) domaine.skills.push(skill)
    else parDomaine.set(skill.domain, { id: skill.domain, name: skill.domain_name, skills: [skill] })
  }
  remplacer(
    domains,
    [...parDomaine.values()].sort((a, b) => a.id.localeCompare(b.id)),
  )
}

/** Pose le parcours de l'eleve connecte ; rejouable, sans effet si rien ne change. */
export function appliquerParcours(p: ParcoursActif | null) {
  if (p?.parcours === parcoursActif?.parcours && p?.std2a === parcoursActif?.std2a) return
  parcoursActif = p
  if (installe) indexerSkills()
}

/** Vrai une fois le contenu installe. */
export function contenuInstalle(): boolean {
  return installe
}

export function getSkill(id: string): Skill | undefined {
  return skillById.get(id)
}

/** Leve si la competence est absente : utile pour les ecrans qui en dependent. */
export function requireSkill(id: string): Skill {
  const skill = skillById.get(id)
  if (!skill) throw new Error(`Competence inconnue dans le DAG : ${id}`)
  return skill
}

export function getExercise(id: string): PublicExercise | undefined {
  return exerciseById.get(id)
}

export function getMindmap(id: string | null | undefined): Mindmap | undefined {
  return id ? mindmapById.get(id) : undefined
}

/** Cartes defi d'une competence, dans l'ordre de leur numero. */
export function getFlashcardsForSkill(skillId: string): Flashcard[] {
  return flashcardsBySkill.get(skillId) ?? []
}

/** Super exercices portes par une competence (son epreuve finale). */
export function getSuperForSkill(skillId: string): SuperExercise[] {
  return superBySkill.get(skillId) ?? []
}

export function getSuper(id: string): SuperExercise | undefined {
  return superById.get(id)
}

/** Exercices d'une competence, du plus simple au plus exigeant. */
export function getExercisesForSkill(skillId: string): PublicExercise[] {
  const order = { decouverte: 0, entrainement: 1, maitrise: 2 }
  const skill = skillById.get(skillId)
  const ids = skill?.exercise_ids ?? []
  const fromDag = ids.map((id) => exerciseById.get(id)).filter((e): e is PublicExercise => Boolean(e))
  // Filet de securite : si le DAG ne reference pas encore ses exercices, on
  // retombe sur le lien inverse porte par l'exercice lui-meme.
  const list = fromDag.length > 0 ? fromDag : exercises.filter((e) => e.skill_id === skillId)
  return [...list].sort((a, b) => order[a.level] - order[b.level])
}

/** Competences directement debloquees par celle-ci. */
export function getDependents(skillId: string): string[] {
  return dependentsBySkill.get(skillId) ?? []
}

/**
 * Nombre total de competences debloquees, en cascade, si celle-ci etait
 * maitrisee. C'est le chiffre affiche par "Debloque 7 competences".
 */
export function countUnlockedBy(skillId: string): number {
  const seen = new Set<string>()
  const queue = [...getDependents(skillId)]
  while (queue.length > 0) {
    const current = queue.shift() as string
    if (seen.has(current)) continue
    seen.add(current)
    queue.push(...getDependents(current))
  }
  return seen.size
}

export function getDomain(id: string): Domain | undefined {
  return domains.find((d) => d.id === id)
}

/** Position d'un niveau scolaire dans le cursus, pour trier et comparer. */
export function levelRank(level: SchoolLevel): number {
  const index = SCHOOL_LEVELS.indexOf(level)
  return index === -1 ? SCHOOL_LEVELS.length : index
}
