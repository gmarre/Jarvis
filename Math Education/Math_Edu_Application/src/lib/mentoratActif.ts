// Messages, devoirs, objectifs et note privee n'existent que dans un mentorat
// actif (retours du 25 novembre 2026, decision de Gauthier ; migration 0053).
// Hors mentorat, un professeur et un ancien eleve n'ont que le compte rendu de
// cours et la note du cours ; les anciens fils restent lisibles.

import type { Mentorat } from '@/types/domain'

/** Un mentorat actif porte ce suivi. */
export function mentoratActifDuSuivi(mentorats: Mentorat[], suiviId: string): boolean {
  return mentorats.some((m) => m.suivi_id === suiviId && m.etat === 'actif')
}

/** Un mentorat actif entre ce professeur et cet eleve. */
export function mentoratActifEntre(mentorats: Mentorat[], profId: string, eleveId: string): boolean {
  return mentorats.some((m) => m.prof_id === profId && m.eleve_id === eleveId && m.etat === 'actif')
}

export const PHRASE_SANS_MENTORAT = 'Les messages s’ouvrent avec un mentorat. Ce fil reste lisible.'
