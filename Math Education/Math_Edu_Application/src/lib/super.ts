// Super exercices (sprint 2, point 7) : bareme et verdict d'un passage.
//
// Le bareme vit dans supabase/functions/_shared/maitrise.ts : la fonction
// serveur `rendre-super` compte les points (sprint 6), l'application reprend
// le meme calcul en demonstration et pour l'affichage. Module pur.

import type { Correction } from '@/lib/exercise'
import type { SuperExercise } from '@/types/content'
import type { SuperAttempt } from '@/types/domain'
import { bilanSuper, type BilanSuper } from './maitrise'

export { SEUIL_REUSSITE, seuilDeReussite, epreuveDe, prochainPassage, sansFauteDuPassage, type BilanSuper } from './maitrise'

export interface ResultatQuestion {
  key: string
  /** Reponse brute de l'eleve (cle de proposition pour un QCM). */
  reponse: string
  /** Reponse telle qu'affichee a l'eleve (texte de la proposition). */
  affichee: string
  correction: Correction
}

export function resultatSuper(
  sx: Pick<SuperExercise, 'questions'>,
  resultats: Pick<ResultatQuestion, 'key' | 'correction'>[],
): BilanSuper {
  const parCle = new Map(resultats.map((r) => [r.key, r.correction.isCorrect]))
  return bilanSuper(sx.questions, (key) => parCle.get(key) === true)
}

/** Le super exercice a-t-il deja ete reussi par l'eleve ? */
export function superReussi(superId: string, passages: SuperAttempt[]): boolean {
  return passages.some((p) => p.super_id === superId && p.reussi)
}

/**
 * Le grand probleme que Go propose (audit R4 du 9 novembre 2026, T2) : il
 * reproposait toujours le premier, meme rate, alors qu'un deuxieme attendait.
 * D'abord un probleme jamais tente (c'est un vrai premier passage, ou le
 * sans-faute compte encore), sinon celui dont le dernier passage est le plus
 * ancien. N'importe lequel reussi acquiert la competence (epreuveDe).
 */
export function superAProposer(superIds: string[], passages: { super_id: string; created_at: string }[]): string | null {
  if (superIds.length === 0) return null
  const dernier = (id: string) =>
    Math.max(-Infinity, ...passages.filter((p) => p.super_id === id).map((p) => new Date(p.created_at).getTime()))
  return [...superIds].sort((a, b) => dernier(a) - dernier(b))[0]
}
