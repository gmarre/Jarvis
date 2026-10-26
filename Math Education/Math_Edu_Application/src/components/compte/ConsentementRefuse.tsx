import { useState } from 'react'

import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Notice } from '@/components/ui/Misc'
import { dateSuppression } from '@/lib/consentement'
import { formatDateLong } from '@/lib/format'
import { useAuthenticatedSession } from '@/state/session'

// Ecran d'un eleve dont le parent a refuse le consentement (migration 0026,
// decision du 25 octobre 2026). Il remplace tout l'espace de travail, sauf
// /profil : sans accord, le travail n'est plus enregistre (le serveur le
// refuse), et le compte sera supprime au bout de 30 jours. L'eleve peut
// renvoyer la demande, ou corriger l'adresse de son parent.

export function ConsentementRefuse() {
  const { session, demanderConsentement, signOut } = useAuthenticatedSession()
  const { profile } = session
  const suppression = dateSuppression(profile)
  const [envoi, setEnvoi] = useState<
    { etat: 'repos' } | { etat: 'envoi' } | { etat: 'envoye'; a: string } | { etat: 'erreur'; message: string }
  >({ etat: 'repos' })

  const renvoyer = () => {
    setEnvoi({ etat: 'envoi' })
    demanderConsentement()
      .then(({ envoye_a }) => setEnvoi({ etat: 'envoye', a: envoye_a }))
      .catch((cause: unknown) =>
        setEnvoi({ etat: 'erreur', message: cause instanceof Error ? cause.message : "L'email n'a pas pu partir." }),
      )
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-canvas px-4 py-10">
      <Card className="w-full max-w-[520px] p-7">
        <h1 className="font-display text-[22px] font-medium leading-snug text-ink">
          Ton parent n'a pas donné son accord
        </h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-ink-subtle">
          Avant 15 ans, l'accord d'un parent est obligatoire pour utiliser Racine. Tant qu'il ne l'a pas
          donné, ton travail ne peut pas être enregistré.
          {suppression && (
            <>
              {' '}
              Sans accord d'ici le <span className="font-semibold text-ink">{formatDateLong(suppression.toISOString())}</span>,
              ton compte sera supprimé avec toutes ses données.
            </>
          )}
        </p>
        <p className="mt-3 text-[13.5px] leading-relaxed text-ink-subtle">
          Parle-en avec ton parent : s'il change d'avis, renvoie-lui la demande, il pourra l'accepter
          depuis l'email.
        </p>

        {envoi.etat === 'envoye' && (
          <Notice tone="mastered" className="mt-4">
            Demande renvoyée à {envoi.a}.
          </Notice>
        )}
        {envoi.etat === 'erreur' && (
          <Notice tone="progress" className="mt-4">
            {envoi.message}
          </Notice>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          {profile.email_parent && envoi.etat !== 'envoye' && (
            <Button onClick={renvoyer} disabled={envoi.etat === 'envoi'}>
              {envoi.etat === 'envoi' ? 'Envoi…' : `Renvoyer la demande à ${profile.email_parent}`}
            </Button>
          )}
          <ButtonLink to="/profil" variant="secondary">
            Changer l'adresse de mon parent
          </ButtonLink>
          <Button variant="secondary" onClick={() => void signOut()}>
            Me déconnecter
          </Button>
        </div>
      </Card>
    </div>
  )
}
