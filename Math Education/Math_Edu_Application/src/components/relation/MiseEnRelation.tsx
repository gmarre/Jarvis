import { useState } from 'react'

import { RepositoryError } from '@/data'
import { MINIMUM_AGE_WITHOUT_CONSENT, ageFrom } from '@/lib/age'
import { nomDuDomaine } from '@/lib/annuaire'
import { cn } from '@/lib/cn'
import { COULEURS_DOMAINES } from '@/lib/couleurs'
import { Toggle } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Misc'
import { useAuthenticatedSession } from '@/state/session'

// Briques communes de la mise en relation (sprint C10) : l'annuaire des
// professeurs pour l'eleve, celui des eleves pour le professeur, et le reglage
// « visible des professeurs » du profil.

/** Decision de Gauthier du 2 novembre 2026 : l'ecran dit que c'est ouvert a tous pendant la beta. */
export function BetaOuverte({ className }: { className?: string }) {
  return (
    <Notice tone="accent" className={className}>
      Pendant la bêta, la mise en relation est ouverte à tous, sans abonnement. La formule sera fixée avec
      les premiers élèves et professeurs, avant tout paiement.
    </Notice>
  )
}

/** Domaines en pastilles, a la couleur du graphe. `forts` : mis en avant (domaines couverts). */
export function PastillesDomaines({ ids, forts = [], className }: { ids: string[]; forts?: string[]; className?: string }) {
  if (ids.length === 0) return null
  return (
    <ul className={cn('flex flex-wrap gap-1.5', className)}>
      {ids.map((id) => (
        <li
          key={id}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-semibold',
            forts.includes(id) ? 'border-accent-200 bg-accent-50 text-accent-700' : 'border-divider bg-canvas text-ink-muted',
          )}
        >
          <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: COULEURS_DOMAINES[id] }} />
          {nomDuDomaine(id)}
        </li>
      ))}
    </ul>
  )
}

/**
 * « Visible des professeurs » (0038) : coche seul a 15 ans et plus ; avant,
 * la demande part chez le parent, comme un changement de classe. Se retirer
 * est toujours libre.
 */
export function VisibiliteProfs({ onDemandeEnvoyee }: { onDemandeEnvoyee: () => void }) {
  const { session, updateProfile, demanderModification } = useAuthenticatedSession()
  const { profile } = session
  const [retour, setRetour] = useState<{ ton: 'mastered' | 'progress'; texte: string } | null>(null)
  const age = profile.date_naissance ? ageFrom(profile.date_naissance) : null
  const seul = age !== null && age >= MINIMUM_AGE_WITHOUT_CONSENT

  async function changer(visible: boolean) {
    setRetour(null)
    if (!visible || seul) {
      updateProfile({ visible_profs: visible })
      return
    }
    try {
      const { envoye_a } = await demanderModification('visible_profs', 'true')
      setRetour({ ton: 'mastered', texte: `Demande envoyée à ${envoye_a} : tu seras visible dès son accord.` })
      onDemandeEnvoyee()
    } catch (cause) {
      setRetour({ ton: 'progress', texte: cause instanceof RepositoryError ? cause.message : 'La demande n’a pas pu partir.' })
    }
  }

  return (
    <div className="py-1">
      <Toggle label="Visible des professeurs" checked={profile.visible_profs} onChange={(v) => void changer(v)} />
      <p className="mt-1 text-[11.5px] leading-relaxed text-ink-subtle">
        Les professeurs vérifiés voient ton prénom, ta classe et tes domaines à travailler, jamais ton nom ni ta
        photo, et peuvent te proposer un suivi que tu restes libre d’accepter.
        {!seul && !profile.visible_profs && ' Avant 15 ans, ton parent donne son accord.'}
      </p>
      {retour && (
        <Notice tone={retour.ton} className="mt-2">
          {retour.texte}
        </Notice>
      )}
    </div>
  )
}
