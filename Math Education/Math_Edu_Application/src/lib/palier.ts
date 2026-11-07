// Deux paliers d'interface, choisis par la classe et jamais par les resultats
// (audit UX du 7 novembre 2026, AUDIT_UX.md §5) : une 4e en difficulte garde
// l'ecran d'une 4e. Aucun reglage : le palier suit la classe du profil.
//
// Au primaire, l'eleve ne voit ni les professeurs, ni l'abonnement, ni
// « visible des professeurs » : c'est l'affaire du parent.

import type { Profile } from '@/types/domain'

export type Palier = 'primaire' | 'college'

const PRIMAIRE = new Set(['CP', 'CE1', 'CE2', 'CM1', 'CM2'])

export function estPrimaire(niveau: string | null | undefined): boolean {
  return !!niveau && PRIMAIRE.has(niveau)
}

/** Palier d'un eleve ; tout autre compte (parent, professeur) voit le palier collège. */
export function palierDe(profile: Pick<Profile, 'role' | 'niveau_scolaire'> | null | undefined): Palier {
  return profile?.role === 'eleve' && estPrimaire(profile.niveau_scolaire) ? 'primaire' : 'college'
}
