import { needsParentalConsent } from '@/lib/age'
import type { Profile } from '@/types/domain'

// Refus du consentement parental (migration 0026, decision du 25 octobre 2026) :
// le travail est bloque des le refus, et le compte est supprime au bout de
// 30 jours sauf si le parent donne son accord d'ici la. Le serveur applique la
// meme regle (corriger, rendre-super, supprimer_comptes_refuses).

export const JOURS_AVANT_SUPPRESSION = 30

type ProfilConsentement = Pick<Profile, 'role' | 'consentement_refuse_le' | 'consentement_parental_at' | 'date_naissance'>

/**
 * Le parent a refuse, aucun accord n'est venu depuis, et l'eleve a moins de
 * 15 ans : a 15 ans, le refus ne s'applique plus (decision du 26 octobre 2026).
 */
export function travailBloque(profile: ProfilConsentement): boolean {
  if (profile.role !== 'eleve' || !profile.consentement_refuse_le || profile.consentement_parental_at) return false
  return !profile.date_naissance || needsParentalConsent('eleve', profile.date_naissance)
}

/** Date a laquelle le compte sera supprime, ou null s'il n'est pas bloque. */
export function dateSuppression(profile: ProfilConsentement): Date | null {
  if (!travailBloque(profile)) return null
  const date = new Date(profile.consentement_refuse_le as string)
  date.setDate(date.getDate() + JOURS_AVANT_SUPPRESSION)
  return date
}

/**
 * Le parent a confirme l'adresse en cours (retours du 25 novembre 2026, A5) :
 * consentement_parental_at n'est pose que par sa confirmation, y compris
 * l'invitation a 15 ans et plus, et retombe quand l'adresse change.
 */
export function parentRattache(p: { consentement_parental_at?: string | null; email_parent?: string | null }): boolean {
  return Boolean(p.consentement_parental_at && p.email_parent)
}
