import type { Mentorat } from '@/types/domain'

// Le mentorat, formule A (M1, decisions de Gauthier du 23 novembre 2026) :
// 9 semaines, bilans a 3, 6 et 9 semaines. Meme calcul que
// `semaine_du_mentorat` (migration 0050), pour que l'ecran dise ce que la base
// acceptera.

export const SEMAINES_MENTORAT = 9
export const SEMAINES_BILAN = [3, 6, 9] as const
export const MENTORES_PAR_MENTOR = 2

const JOUR_MS = 86_400_000

/** La semaine en cours (1 a 9) d'un mentorat commence le jour `debut`, ou null hors des 9 semaines. */
export function semaineEnCours(debut: string | null, aujourdhui: string): number | null {
  if (!debut) return null
  const jours = Math.round((Date.parse(`${aujourdhui}T00:00:00Z`) - Date.parse(`${debut}T00:00:00Z`)) / JOUR_MS)
  const semaine = Math.floor(jours / 7) + 1
  return semaine >= 1 && semaine <= SEMAINES_MENTORAT ? semaine : null
}

/** Le premier bilan que le mentor doit encore ecrire (semaine atteinte, pas de texte), ou null. */
export function bilanAttendu(m: Pick<Mentorat, 'etat' | 'debut' | 'bilans'>, aujourdhui: string): 3 | 6 | 9 | null {
  if (m.etat !== 'actif') return null
  const en = semaineEnCours(m.debut, aujourdhui)
  if (en === null) return null
  return SEMAINES_BILAN.find((s) => s <= en && !m.bilans.some((b) => b.semaine === s)) ?? null
}

/** Le point de l'eleve pour la semaine en cours, ou null. */
export function pointDeLaSemaine(m: Pick<Mentorat, 'debut' | 'semaines'>, aujourdhui: string) {
  const en = semaineEnCours(m.debut, aujourdhui)
  return en === null ? null : (m.semaines.find((s) => s.semaine === en) ?? null)
}

/** Les points de l'eleve qui attendent la reponse du mentor. */
export function pointsSansReponse(m: Pick<Mentorat, 'semaines'>): number[] {
  return m.semaines.filter((s) => s.point && !s.reponse).map((s) => s.semaine)
}

/** Le mentorat en cours ou propose d'un eleve (au plus un), s'il existe. */
export function mentoratOuvert<M extends Pick<Mentorat, 'etat'>>(liste: M[]): M | null {
  return liste.find((m) => m.etat === 'actif') ?? liste.find((m) => m.etat === 'propose') ?? null
}
