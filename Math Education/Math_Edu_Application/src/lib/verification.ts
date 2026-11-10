// Verification des competences supposees au test d'entree (audit R4, D4,
// decision de Gauthier du 10 novembre 2026).
//
// Le test suppose acquises des dizaines de competences sans les poser ; rien
// ne les verifiait. Avant d'attaquer la priorite du jour, Go glisse un
// exercice sur un prerequis direct seulement suppose : juste, il est verifie
// (controles a J+14, J+45) ; faux, il se rouvre et devient la marche a
// reprendre. Un seul par seance, et seulement sous le travail de l'eleve :
// celles qu'il ne croisera jamais restent supposees (arbitrage du 27 octobre,
// pas de centaines de controles le meme jour).
//
// Module pur : la date et les donnees arrivent en parametre.

import { startOfDay } from './format'
import { estSupposeeAVerifier } from './maitrise'
import type { SkillProgress } from '@/types/domain'

/**
 * Le prerequis suppose a verifier avant la priorite, ou null. Aucun si l'eleve
 * a deja repondu aujourd'hui sur un prerequis de la priorite : la verification
 * du jour est faite (verifiee ou rouverte, la ligne ne dit plus « supposee »).
 */
export function supposeeAVerifier(
  prerequis: string[],
  progress: Record<string, SkillProgress | undefined>,
  tentatives: { skill_id: string; created_at: string }[],
  aDesExercices: (skillId: string) => boolean,
  maintenant: Date,
): string | null {
  const aujourdhui = startOfDay(maintenant).getTime()
  const dejaFaite = tentatives.some(
    (t) => prerequis.includes(t.skill_id) && startOfDay(new Date(t.created_at)).getTime() === aujourdhui,
  )
  if (dejaFaite) return null
  return (
    prerequis.find((id) => {
      const ligne = progress[id]
      return ligne !== undefined && estSupposeeAVerifier(ligne) && aDesExercices(id)
    }) ?? null
  )
}
