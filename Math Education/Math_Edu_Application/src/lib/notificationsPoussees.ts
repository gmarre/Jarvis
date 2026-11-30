import { Capacitor } from '@capacitor/core'
import { PushNotifications } from '@capacitor/push-notifications'

import { routeSure } from '../../supabase/functions/_shared/notifications'

// Notifications poussees (R14, case E4 des retours du 25 novembre 2026) :
// le telephone sonne pour un message du mentor (ou de l'eleve) et pour un
// devoir, meme application fermee. Firebase porte l'envoi (fonction
// « notifier »), Supabase garde le jeton du telephone (appareils_notifications).
//
// Dans un navigateur, rien de ceci ne s'execute : la banniere (E3) suffit.

/** Jeton du telephone, garde pour l'oublier a la deconnexion (telephone partage). */
export const CLE_JETON_APPAREIL = 'racine.jetonAppareil'

export function jetonAppareilMemorise(): string | null {
  try {
    return window.localStorage.getItem(CLE_JETON_APPAREIL)
  } catch {
    return null
  }
}

/**
 * Inscrit le telephone si l'autorisation est la. `demander` : poser la
 * question du systeme (une fois, Android 13 et plus) ; on ne la pose que la ou
 * elle a un sens, aux ecrans Messages et Mentorat.
 */
export async function activerNotificationsPoussees(demander: boolean): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false
  let etat = await PushNotifications.checkPermissions()
  if (etat.receive === 'prompt' || etat.receive === 'prompt-with-rationale') {
    if (!demander) return false
    etat = await PushNotifications.requestPermissions()
  }
  if (etat.receive !== 'granted') return false
  await PushNotifications.register()
  return true
}

/**
 * Ecoute le jeton (a enregistrer cote serveur) et le toucher d'une
 * notification (ouvre l'ecran prevu, jamais une adresse venue d'ailleurs).
 */
export function ecouterNotificationsPoussees(
  surJeton: (jeton: string) => void,
  surToucher: (route: string) => void,
): () => void {
  if (!Capacitor.isNativePlatform()) return () => {}
  const ecoutes = [
    PushNotifications.addListener('registration', ({ value }) => {
      try {
        window.localStorage.setItem(CLE_JETON_APPAREIL, value)
      } catch {
        // Sans stockage, le jeton sera simplement relie au prochain compte connecte.
      }
      surJeton(value)
    }),
    PushNotifications.addListener('registrationError', (e) => {
      console.warn('Notifications du téléphone indisponibles', e.error)
    }),
    PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
      const route = routeSure((notification.data as { route?: unknown } | undefined)?.route)
      if (route) surToucher(route)
    }),
  ]
  return () => {
    for (const e of ecoutes) void e.then((x) => x.remove())
  }
}
