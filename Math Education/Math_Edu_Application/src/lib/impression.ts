import { Capacitor, registerPlugin } from '@capacitor/core'

// Impression d'une fiche (sprint C8). Dans un navigateur, l'impression du
// navigateur fait tout, « Enregistrer en PDF » compris. Dans l'application
// Android, la vue web ignore window.print() : un petit module natif
// (ImpressionPlugin.java) confie la page a l'impression d'Android. Ailleurs
// (iOS, pas encore construit), le bouton ne s'affiche pas.

interface Impression {
  imprimer(options: { titre: string }): Promise<void>
}

const Impression = registerPlugin<Impression>('Impression')

export function impressionPossible(): boolean {
  if (!Capacitor.isNativePlatform()) return typeof window !== 'undefined' && typeof window.print === 'function'
  return Capacitor.getPlatform() === 'android'
}

export async function imprimer(titre: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Impression.imprimer({ titre })
    return
  }
  window.print()
}
