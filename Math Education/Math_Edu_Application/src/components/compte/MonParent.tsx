import { useState } from 'react'

import { ConsentementNotice } from '@/components/compte/ConsentementNotice'
import { Button } from '@/components/ui/Button'
import { Field, TextInput } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Misc'
import { needsParentalConsent } from '@/lib/age'
import { parentRattache, travailBloque } from '@/lib/consentement'
import { useAuthenticatedSession } from '@/state/session'

// « Mon parent » dans le profil de l'eleve (retours du 25 novembre 2026, A4
// et A5). Trois etats :
//   - parent rattache : son adresse, figee (migration 0051) ;
//   - adresse donnee, pas encore confirmee : on peut renvoyer le lien ou
//     corriger une faute de frappe ;
//   - aucune adresse : a 15 ans et plus, l'eleve invite un parent quand il veut.
// Le rattachement se lit dans consentement_parental_at, que seule la
// confirmation du parent pose (accord-parental) et que tout changement
// d'adresse remet a zero.

export function MonParent({ onCorriger }: { onCorriger: () => void }) {
  const { session, modifierProfil, demanderConsentement } = useAuthenticatedSession()
  const { profile } = session
  const [adresse, setAdresse] = useState('')
  const [etat, setEtat] = useState<{ ton: 'mastered' | 'progress'; texte: string } | null>(null)
  const [pending, setPending] = useState(false)
  const avantQuinze = needsParentalConsent('eleve', profile.date_naissance ?? '')

  if (parentRattache(profile)) {
    return (
      <div className="flex flex-col gap-2">
        <Notice tone="mastered">
          <span className="block break-all font-semibold">{profile.email_parent}</span>
          Ton parent a confirmé : il suit ta progression dans son espace parent.
        </Notice>
        <p className="text-[14px] leading-relaxed text-ink-subtle">
          Cette adresse ne se change pas depuis ton compte : ton parent garde ainsi l’accès à ton travail.
        </p>
      </div>
    )
  }

  const inviter = async (email: string) => {
    setPending(true)
    setEtat(null)
    try {
      if (email !== profile.email_parent) await modifierProfil({ email_parent: email })
      const { envoye_a } = await demanderConsentement()
      setEtat({ ton: 'mastered', texte: `Invitation envoyée à ${envoye_a}. Ton parent confirme, puis crée son espace.` })
      setAdresse('')
    } catch (cause: unknown) {
      setEtat({ ton: 'progress', texte: cause instanceof Error ? cause.message : 'L’invitation n’a pas pu partir.' })
    } finally {
      setPending(false)
    }
  }

  // Avant 15 ans, l'accord se demande et se renvoie par le meme encadre
  // qu'ailleurs (accueil, inscription).
  if (avantQuinze) {
    return (
      <div className="flex flex-col gap-2.5">
        <ConsentementNotice afficherConfirme />
        {profile.email_parent && !travailBloque(profile) && (
          <Button variant="secondary" size="sm" className="self-start" onClick={onCorriger}>
            Corriger son adresse
          </Button>
        )}
      </div>
    )
  }

  if (profile.email_parent) {
    return (
      <div className="flex flex-col gap-2.5">
        <p className="text-[14px] leading-relaxed text-ink-subtle">
          Invitation en attente pour <strong className="break-all text-ink">{profile.email_parent}</strong>. Ton parent
          confirme par le lien reçu, puis crée son espace.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={pending} onClick={() => void inviter(profile.email_parent ?? '')}>
            {pending ? 'Envoi…' : 'Renvoyer l’invitation'}
          </Button>
          <Button variant="secondary" size="sm" onClick={onCorriger}>
            Corriger son adresse
          </Button>
        </div>
        {etat && <Notice tone={etat.ton}>{etat.texte}</Notice>}
      </div>
    )
  }

  const valide = /^\S+@\S+\.\S+$/.test(adresse.trim())
  return (
    <form
      className="flex flex-col gap-2.5"
      onSubmit={(e) => {
        e.preventDefault()
        if (valide) void inviter(adresse.trim())
      }}
    >
      <p className="text-[14px] leading-relaxed text-ink-subtle">
        Invite un parent : il reçoit un lien, crée son espace et suit ta progression (graphe, exercices, ce qu’il te
        reste à travailler).
      </p>
      <Field label="Email de ton parent" htmlFor="inviter-parent">
        <TextInput
          id="inviter-parent"
          type="email"
          autoComplete="off"
          placeholder="parent@email.fr"
          value={adresse}
          onChange={(e) => setAdresse(e.target.value)}
        />
      </Field>
      <Button type="submit" size="sm" className="self-start" disabled={pending || !valide}>
        {pending ? 'Envoi…' : 'Inviter mon parent'}
      </Button>
      {etat && <Notice tone={etat.ton}>{etat.texte}</Notice>}
    </form>
  )
}
