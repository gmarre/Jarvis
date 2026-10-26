// Seance en temps reel (sprint C3, migration 0029). Meme fenetre que la
// fonction SQL seance_ouverte : de 30 min avant le cours a 1 h apres sa fin.
// L'ecran ne propose d'entrer dans la seance que dans cette fenetre : hors
// d'elle, le serveur refuserait tout (pas de bouton inerte).

export const AVANT_MIN = 30
export const APRES_MIN = 60

export function seanceOuverte(startAt: string, dureeMin: number, maintenant: Date = new Date()): boolean {
  const debut = new Date(startAt).getTime()
  const t = maintenant.getTime()
  return t >= debut - AVANT_MIN * 60_000 && t <= debut + (dureeMin + APRES_MIN) * 60_000
}

export interface LigneReponse {
  eleve_id: string
  prenom: string
  /** null : pas encore repondu a ce tour. */
  reponse: { texte: string; juste: boolean } | null
}

/** Une ligne par inscrit, dans l'ordre des inscriptions, avec sa reponse du tour. */
export function tableauDuTour(
  inscrits: { eleve_id: string; prenom: string }[],
  reponses: { eleve_id: string; tour: number; reponse: string; juste: boolean }[],
  tour: number,
): LigneReponse[] {
  return inscrits.map((i) => {
    const r = reponses.find((x) => x.eleve_id === i.eleve_id && x.tour === tour)
    return { eleve_id: i.eleve_id, prenom: i.prenom || 'Élève', reponse: r ? { texte: r.reponse, juste: r.juste } : null }
  })
}
