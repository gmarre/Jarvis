import { useState } from 'react'

import { Button } from '@/components/ui/Button'
import { Field, TextInput } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Misc'
import { HEURE_MAX, HEURE_MIN, heureBornee } from '@/lib/notificationsTelephone'
import {
  annulerNotifications,
  autoriserNotifications,
  memoriserNotifications,
  programmerNotifications,
  reglageNotifications,
} from '@/lib/telephone'
import { prevuesPourSession } from '@/state/notifications'
import { useAuthenticatedSession } from '@/state/session'
import { useDailyPlan } from '@/state/usePlan'

// Reglage « Notifications sur ce telephone » de la carte Mon rythme (sprint B1).
// Affiche seulement dans l'application Capacitor : sur le site, le bouton
// n'aurait rien a declencher. Avant 15 ans, il attend que le parent ait
// accepte les rappels, comme l'email.

interface Props {
  /** Avant 15 ans : le parent decide. */
  pourParent: boolean
  /** Le parent a accepte les rappels (etat « actif »). */
  rappelAccepte: boolean
}

export function NotificationsTelephone({ pourParent, rappelAccepte }: Props) {
  const { session } = useAuthenticatedSession()
  const plan = useDailyPlan()
  const depart = reglageNotifications()
  const [activees, setActivees] = useState(depart.activees)
  const [heure, setHeure] = useState(depart.heure)
  const [enCours, setEnCours] = useState(false)
  const [retour, setRetour] = useState<{ ton: 'mastered' | 'progress'; texte: string } | null>(null)

  const bloque = pourParent && !rappelAccepte

  async function activer() {
    setEnCours(true)
    setRetour(null)
    try {
      if (!(await autoriserNotifications())) {
        setRetour({
          ton: 'progress',
          texte: 'Le téléphone a refusé les notifications. Autorise-les pour Racine dans les réglages du téléphone.',
        })
        return
      }
      const h = heureBornee(heure)
      const prevues = prevuesPourSession(session, plan.isDayDone, h)
      await programmerNotifications(prevues)
      memoriserNotifications(true, h)
      setHeure(h)
      setActivees(true)
      setRetour({
        ton: 'mastered',
        texte: prevues.length > 0 ? `Activées : prochaine le ${prevues[0].quand.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à ${h}.` : 'Activées. Choisis tes jours de travail pour en recevoir.',
      })
    } catch {
      setRetour({ ton: 'progress', texte: 'Les notifications n’ont pas pu être programmées. Réessaie.' })
    } finally {
      setEnCours(false)
    }
  }

  async function desactiver() {
    setEnCours(true)
    setRetour(null)
    try {
      await annulerNotifications()
      memoriserNotifications(false, heure)
      setActivees(false)
      setRetour({ ton: 'mastered', texte: 'Notifications arrêtées sur ce téléphone.' })
    } catch {
      setRetour({ ton: 'progress', texte: 'Les notifications n’ont pas pu être arrêtées. Réessaie.' })
    } finally {
      setEnCours(false)
    }
  }

  return (
    <div className="mt-4 border-t border-divider pt-4">
      <p className="mb-1 text-[12.5px] font-semibold text-ink-soft">Notifications sur ce téléphone</p>
      <p className="mb-3 text-[11.5px] leading-relaxed text-ink-subtle">
        Une notification tes jours de travail et les jours de contrôle, au plus une par jour, jamais la nuit.
      </p>

      {bloque ? (
        <p className="text-[11.5px] text-ink-faint">
          Ton parent doit d’abord accepter les rappels (ci-dessus) ; tu pourras ensuite les recevoir ici.
        </p>
      ) : (
        <>
          {!activees && (
            <Field label="Heure" htmlFor="heure-notif" hint="Entre 7 h 30 et 19 h.">
              <TextInput
                id="heure-notif"
                type="time"
                min={HEURE_MIN}
                max={HEURE_MAX}
                value={heure}
                onChange={(event) => setHeure(event.target.value)}
              />
            </Field>
          )}
          {activees && <p className="mb-3 text-[12.5px] font-medium text-mastered-700">Activées, à {heure}.</p>}
          <div className="mt-3">
            {activees ? (
              <Button size="sm" variant="secondary" disabled={enCours} onClick={() => void desactiver()}>
                Arrêter les notifications
              </Button>
            ) : (
              <Button size="sm" disabled={enCours} onClick={() => void activer()}>
                Activer les notifications
              </Button>
            )}
          </div>
        </>
      )}
      {retour && (
        <Notice tone={retour.ton} className="mt-3">
          {retour.texte}
        </Notice>
      )}
    </div>
  )
}
