import type { Profile } from '@/types/domain'

// Refus du consentement parental (migration 0026, decision du 25 octobre 2026) :
// le travail est bloque des le refus, et le compte est supprime au bout de
// 30 jours sauf si le parent donne son accord d'ici la. Le serveur applique la
// meme regle (corriger, rendre-super, supprimer_comptes_refuses).

export const JOURS_AVANT_SUPPRESSION = 30

/** Le parent a refuse, et aucun accord n'est venu depuis. */
export function travailBloque(profile: Pick<Profile, 'role' | 'consentement_refuse_le' | 'consentement_parental_at'>): boolean {
  return profile.role === 'eleve' && Boolean(profile.consentement_refuse_le) && !profile.consentement_parental_at
}

/** Date a laquelle le compte sera supprime, ou null s'il n'est pas bloque. */
export function dateSuppression(profile: Pick<Profile, 'role' | 'consentement_refuse_le' | 'consentement_parental_at'>): Date | null {
  if (!travailBloque(profile)) return null
  const date = new Date(profile.consentement_refuse_le as string)
  date.setDate(date.getDate() + JOURS_AVANT_SUPPRESSION)
  return date
}
