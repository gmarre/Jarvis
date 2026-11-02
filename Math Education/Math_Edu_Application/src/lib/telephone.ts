import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'

import type { NotificationPrevue } from './notificationsTelephone'

// Couture avec le telephone (Capacitor, sprint B1). Dans un navigateur, rien
// de ceci n'est appele : l'ecran n'affiche le reglage que dans l'application.
//
// Le choix « notifications sur ce telephone » est garde sur l'appareil, pas
// dans le profil : chaque telephone a ses propres notifications programmees.

const CLE_ACTIVEES = 'racine.notifications'
const CLE_HEURE = 'racine.notifications.heure'

export const estApplication = (): boolean => Capacitor.isNativePlatform()

export function reglageNotifications(): { activees: boolean; heure: string } {
  try {
    return {
      activees: window.localStorage.getItem(CLE_ACTIVEES) === '1',
      heure: window.localStorage.getItem(CLE_HEURE) ?? '17:00',
    }
  } catch {
    return { activees: false, heure: '17:00' }
  }
}

export function memoriserNotifications(activees: boolean, heure: string): void {
  window.localStorage.setItem(CLE_ACTIVEES, activees ? '1' : '0')
  window.localStorage.setItem(CLE_HEURE, heure)
}

/** Demande l'autorisation au systeme (Android 13 et plus) ; vrai si accordee. */
export async function autoriserNotifications(): Promise<boolean> {
  const deja = await LocalNotifications.checkPermissions()
  if (deja.display === 'granted') return true
  const reponse = await LocalNotifications.requestPermissions()
  return reponse.display === 'granted'
}

/** Remplace tout ce qui etait programme par cette liste. */
export async function programmerNotifications(prevues: NotificationPrevue[]): Promise<void> {
  await annulerNotifications()
  if (prevues.length === 0) return
  await LocalNotifications.schedule({
    notifications: prevues.map((p) => ({
      id: p.id,
      title: p.titre,
      body: p.corps,
      schedule: { at: p.quand, allowWhileIdle: true },
      // Logo Racine en couleur dans la notification (res/drawable-nodpi).
      largeIcon: 'ic_notif_racine',
      smallIcon: 'ic_stat_racine',
      iconColor: '#0265C8',
    })),
  })
}

export async function annulerNotifications(): Promise<void> {
  const { notifications } = await LocalNotifications.getPending()
  if (notifications.length > 0) await LocalNotifications.cancel({ notifications })
}
