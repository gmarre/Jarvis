// Le test d'un controle (sprint C15, refonte du 8 novembre 2026,
// PLAN_ACCUEIL.md §3, maquettes TestControle*.dc.html) : au premier Go d'un
// controle, 15 questions, toujours 15 (decision de Gauthier), qui commencent
// par ce que la classe demande et descendent sur les prerequis tant que la
// reponse est fausse, jusqu'a la racine, sans limite de classe (le test de
// depart, lui, garde sa limite de deux classes).
//
// Les questions se repartissent entre les chapitres du controle, a tour de
// role. Une reponse juste rend sures la competence et tout ce qui est en
// dessous ; une reponse fausse (ou « je ne sais pas encore ») fait descendre
// sur ses prerequis pas encore surs. Si les 15 questions n'ont pas trouve la
// racine d'une branche, ce sont les exercices de Go qui continuent la descente
// (arbitrage du chef de projet, accepte par Gauthier le 8 novembre).
//
// Module pur : un etat qu'on fait avancer question par question.

import { getSkill, levelRank } from '@/content'
import { ancestorsOf, estSupposee, isExercisable, type ProgressMap } from './dag'
import type { ResultatTestControle } from '@/types/domain'

/** Toujours 15 questions (Gauthier, 8 novembre 2026). */
export const QUESTIONS_DU_TEST = 15

export interface EtatTest {
  /** File de chaque chapitre, la prochaine question en tete. */
  files: { chapitre: string; skills: string[] }[]
  /** Chapitre a qui revient la prochaine question. */
  tour: number
  posees: { skillId: string; chapitre: string; juste: boolean }[]
  /** Competences sures : reussies, ou en dessous d'une reussie. */
  sures: string[]
}

/** Du plus exigeant au plus simple : la classe la plus haute, puis la difficulte. */
function parExigence(a: string, b: string): number {
  const sa = getSkill(a)
  const sb = getSkill(b)
  if (!sa || !sb) return 0
  return levelRank(sb.school_level) - levelRank(sa.school_level) || sb.difficulty - sa.difficulty
}

/** Acquise pour de bon : niveau 4 ou plus, et pas seulement supposee au test de depart. */
function solide(progress: ProgressMap, id: string): boolean {
  const ligne = progress[id]
  return (ligne?.niveau ?? 0) >= 4 && !estSupposee(ligne)
}

export function demarrerTest(controle: { chapitres: string[]; competences: string[] }): EtatTest {
  const files = controle.chapitres
    .map((chapitre) => ({
      chapitre,
      skills: controle.competences
        .filter((id) => getSkill(id)?.mindmap_id === chapitre && isExercisable(id))
        .sort(parExigence),
    }))
    .filter((f) => f.skills.length > 0)
  return { files, tour: 0, posees: [], sures: [] }
}

const dejaVue = (e: EtatTest, id: string) => e.posees.some((p) => p.skillId === id) || e.sures.includes(id)

/** La prochaine question, ou null quand le test est fini (15 questions, ou plus rien a demander). */
export function prochaineQuestion(e: EtatTest): { skillId: string; chapitre: string; numero: number } | null {
  if (e.posees.length >= QUESTIONS_DU_TEST) return null
  for (let k = 0; k < e.files.length; k++) {
    const f = e.files[(e.tour + k) % e.files.length]
    const suivante = f.skills.find((id) => !dejaVue(e, id))
    if (suivante) return { skillId: suivante, chapitre: f.chapitre, numero: e.posees.length + 1 }
  }
  return null
}

/** Enregistre une reponse et fait avancer le test. */
export function repondre(e: EtatTest, skillId: string, juste: boolean, progress: ProgressMap): EtatTest {
  const iFile = e.files.findIndex((f) => f.skills.includes(skillId))
  const chapitre = iFile >= 0 ? e.files[iFile].chapitre : ''
  const posees = [...e.posees, { skillId, chapitre, juste }]
  let sures = e.sures
  let files = e.files
  if (juste) {
    // Ce qui est en dessous d'une reussite n'a plus besoin d'etre teste.
    sures = [...new Set([...sures, ...ancestorsOf(skillId)])]
  } else if (iFile >= 0) {
    // On descend : les prerequis pas encore surs passent en tete de la file du chapitre.
    const prerequis = (getSkill(skillId)?.prerequisites ?? [])
      .filter((id) => isExercisable(id) && !solide(progress, id) && !posees.some((p) => p.skillId === id) && !sures.includes(id))
      .sort(parExigence)
    files = e.files.map((f, i) => (i === iFile ? { ...f, skills: [...prerequis, ...f.skills.filter((id) => !prerequis.includes(id))] } : f))
  }
  return { files, tour: e.files.length > 0 ? (Math.max(0, iFile) + 1) % e.files.length : 0, posees, sures }
}

/**
 * Le resultat garde au serveur : les racines sont les competences ratees dont
 * aucun prerequis n'a ete rate pendant le test. Celles qui n'ont pas pu etre
 * creusees en 15 questions restent des racines : Go continuera la descente.
 */
export function resultatDuTest(e: EtatTest): ResultatTestControle {
  const reussies = e.posees.filter((p) => p.juste).map((p) => p.skillId)
  const ratees = e.posees.filter((p) => !p.juste).map((p) => p.skillId)
  const racines = ratees.filter((id) => !(getSkill(id)?.prerequisites ?? []).some((p) => ratees.includes(p)))
  return { reussies, ratees, racines }
}

export type EtatChapitre = 'pret' | 'debloquer' | 'travailler'

/** Ou en est chaque chapitre apres le test. */
export function chapitresApresTest(
  controle: { chapitres: string[]; competences: string[] },
  r: ResultatTestControle,
): { chapitre: string; etat: EtatChapitre; aDebloquer: number }[] {
  return controle.chapitres.map((chapitre) => {
    const siennes = controle.competences.filter((id) => getSkill(id)?.mindmap_id === chapitre)
    const rateesIci = siennes.filter((id) => r.ratees.includes(id))
    if (rateesIci.length === 0 && siennes.some((id) => r.reussies.includes(id))) return { chapitre, etat: 'pret', aDebloquer: 0 }
    // Les racines sous ce chapitre : les ratees qu'on trouve en descendant de ses competences.
    const sous = new Set(siennes.flatMap((id) => [id, ...ancestorsOf(id)]))
    const racines = r.racines.filter((id) => sous.has(id) && !siennes.includes(id)).length
    return { chapitre, etat: racines > 0 ? 'debloquer' : 'travailler', aDebloquer: racines }
  })
}
