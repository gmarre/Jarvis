// La redescente pendant une seance (refonte du 8 novembre 2026, PLAN_ACCUEIL.md
// §3 ; maquettes Seance-5 a Seance-7 validees par Gauthier) :
//   - les exercices jamais vus d'abord : un exercice refait juste « ne compte
//     pas encore » (audit UX, §2.1), autant commencer par les neufs ;
//   - deux erreurs de suite : on regarde un exemple resolu (le corrige de
//     l'exercice rate, presente comme un exemple a suivre) ;
//   - trois erreurs de suite : on consolide une marche avant, un prerequis.
//
// Pourquoi la marche peut etre un prerequis deja « franchi » : l'ancienne
// regle (lib/dag.ts, descenteVers) ne renvoyait que vers des prerequis non
// franchis, apres une fenetre pleine sans reussite. Or la priorite du jour est
// justement choisie parmi les competences dont les prerequis sont franchis :
// la redescente ne se declenchait presque jamais (audit UX, §2.1). Un
// prerequis suppose acquis au test de depart, ou pas encore au niveau 4, est
// le premier suspect. Les prerequis d'un autre domaine comptent comme les
// autres (ex. Pythagore demande les carres, en Calcul).
//
// Module pur.

import { getSkill } from '@/content'
import { estSupposee, isCleared, isExercisable, type ProgressMap } from './dag'

export type EtatRedescente = 'aucune' | 'exemple' | 'marche'

/** Erreurs de suite qui font montrer un exemple resolu. */
export const ERREURS_POUR_EXEMPLE = 2
/** Erreurs de suite qui font proposer la marche d'en dessous. */
export const ERREURS_POUR_MARCHE = 3

export function etatRedescente(erreursDeSuite: number): EtatRedescente {
  if (erreursDeSuite >= ERREURS_POUR_MARCHE) return 'marche'
  if (erreursDeSuite >= ERREURS_POUR_EXEMPLE) return 'exemple'
  return 'aucune'
}

/**
 * Les exercices jamais tentes d'abord, puis ceux tentes sans succes, puis
 * ceux deja reussis ; l'ordre de depart (du plus simple au plus exigeant) est
 * garde dans chaque groupe.
 */
export function jamaisVusDabord<E extends { id: string }>(
  exercices: E[],
  tentatives: { exercise_id: string; is_correct: boolean }[],
): E[] {
  const tentes = new Set(tentatives.map((t) => t.exercise_id))
  const reussis = new Set(tentatives.filter((t) => t.is_correct).map((t) => t.exercise_id))
  const groupe = (e: E) => (!tentes.has(e.id) ? 0 : reussis.has(e.id) ? 2 : 1)
  return exercices
    .map((e, i) => ({ e, i }))
    .sort((a, b) => groupe(a.e) - groupe(b.e) || a.i - b.i)
    .map((x) => x.e)
}

/**
 * La marche d'en dessous : un prerequis direct qui a des exercices, le plus
 * suspect d'abord (pas franchi, puis suppose acquis au test, puis le moins
 * avance). Null si tous les prerequis sont solidement acquis : le blocage est
 * alors dans la competence elle-meme, et l'exemple resolu reste la reponse.
 */
export function marcheEnDessous(progress: ProgressMap, skillId: string): string | null {
  const skill = getSkill(skillId)
  if (!skill) return null
  const suspects = skill.prerequisites
    .filter((id) => isExercisable(id))
    .map((id) => {
      const ligne = progress[id]
      return {
        id,
        franchi: isCleared(progress, id),
        supposee: estSupposee(ligne),
        niveau: ligne?.niveau ?? 0,
      }
    })
    .filter((s) => !s.franchi || s.supposee || s.niveau < 4)
    .sort(
      (a, b) =>
        Number(a.franchi) - Number(b.franchi) ||
        Number(b.supposee) - Number(a.supposee) ||
        a.niveau - b.niveau,
    )
  return suspects[0]?.id ?? null
}
