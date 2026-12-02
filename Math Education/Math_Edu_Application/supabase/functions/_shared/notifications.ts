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

// Espace Mentorat de l'eleve (option M2, 2 decembre 2026) : un message du
// mentor ouvre l'onglet Messages, un devoir l'onglet « Cette semaine », ou les
// devoirs donnes sont listes avec leur echeance. Le professeur garde sa liste
// de fils (plusieurs eleves).
export const ROUTE_MESSAGES_ELEVE = '/mentorat?onglet=messages'
export const ROUTE_SEMAINE_ELEVE = '/mentorat?onglet=semaine'

export function contenuMessage(auteurEstLeProf: boolean): ContenuNotification {
  return auteurEstLeProf
    ? { titre: 'Nouveau message', corps: 'Ton mentor t’a écrit.', route: ROUTE_MESSAGES_ELEVE }
    : { titre: 'Nouveau message', corps: 'Ton élève t’a écrit.', route: '/messages' }
}

/** Devoir sur une competence ou devoir d'entrainement sur un sujet : les deux sont dans « Cette semaine ». */
export function contenuDevoir(): ContenuNotification {
  return {
    titre: 'Nouveau devoir',
    corps: 'Ton mentor t’a donné un devoir.',
    route: ROUTE_SEMAINE_ELEVE,
  }
}

/**
 * Seules ces routes peuvent etre ouvertes depuis une notification. Les trois
 * premieres restent pour une application installee avant le 2 decembre 2026.
 */
export const ROUTES_NOTIFICATION = ['/messages', '/travail', '/devoirs-blancs', ROUTE_MESSAGES_ELEVE, ROUTE_SEMAINE_ELEVE] as const

export function routeSure(route: unknown): string | null {
  return typeof route === 'string' && (ROUTES_NOTIFICATION as readonly string[]).includes(route) ? route : null
}
