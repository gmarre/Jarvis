// Notifications poussees sur le telephone (R14, case E4 des retours du 25/11).
//
// Regles pures, sans Deno ni reseau : la fonction `notifier` les applique, les
// tests de l'application les verifient (meme fichier).
//
// Le texte reste neutre (« Ton mentor t'a écrit. ») : il passe par les serveurs
// de Google (Firebase), et les eleves sont mineurs. Le message lui-meme se lit
// dans Racine, jamais dans la notification.

export type TypeNotification = 'message' | 'devoir'

export interface ContenuNotification {
  titre: string
  corps: string
  /** Ecran que l'application ouvre quand on touche la notification. */
  route: string
}

/**
 * Une ecriture se notifie seulement dans les deux minutes qui la suivent : un
 * appel rejoue plus tard (ou un devoir redonne, qui garde sa date de creation)
 * ne fait pas sonner le telephone une seconde fois.
 */
export const DELAI_NOTIFICATION_MS = 2 * 60 * 1000

export function encoreRecent(creeLe: string, maintenant: number = Date.now()): boolean {
  const t = Date.parse(creeLe)
  if (Number.isNaN(t)) return false
  // Une horloge un peu en avance cote base ne doit pas tout bloquer.
  return maintenant - t <= DELAI_NOTIFICATION_MS && t - maintenant <= 30_000
}

/** Dans un suivi, l'auteur ecrit a l'autre : le professeur a l'eleve, ou l'inverse. */
export function destinataireDuMessage(
  auteurId: string,
  suivi: { prof_id: string; eleve_id: string },
): string | null {
  if (auteurId === suivi.prof_id) return suivi.eleve_id
  if (auteurId === suivi.eleve_id) return suivi.prof_id
  return null
}

export function contenuMessage(auteurEstLeProf: boolean): ContenuNotification {
  return auteurEstLeProf
    ? { titre: 'Nouveau message', corps: 'Ton mentor t’a écrit.', route: '/messages' }
    : { titre: 'Nouveau message', corps: 'Ton élève t’a écrit.', route: '/messages' }
}

/** Devoir sur une competence (`/travail`) ou devoir d'entrainement sur un sujet. */
export function contenuDevoir(surUnSujet: boolean): ContenuNotification {
  return {
    titre: 'Nouveau devoir',
    corps: 'Ton mentor t’a donné un devoir.',
    route: surUnSujet ? '/devoirs-blancs' : '/travail',
  }
}

/** Seules ces routes peuvent etre ouvertes depuis une notification. */
export const ROUTES_NOTIFICATION = ['/messages', '/travail', '/devoirs-blancs'] as const

export function routeSure(route: unknown): string | null {
  return typeof route === 'string' && (ROUTES_NOTIFICATION as readonly string[]).includes(route) ? route : null
}
