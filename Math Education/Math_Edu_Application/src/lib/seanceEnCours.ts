// La seance Go en cours (sprint C19) : la liste de ses etapes (rappels, lecon,
// cartes defi, exercices, grand probleme) et combien sont faites. /go
// l'annonce et la lance ; chaque ecran d'etape propose ensuite « Continuer
// (2 sur 4) » vers la suivante. Sans elle, /go annoncait une lecon et des
// cartes defi que « C'est parti » ne faisait pas (texte mensonger).
//
// Gardee dans le stockage de session du navigateur, pour la journee : une
// seance ne survit pas au lendemain, et rien n'est ecrit au serveur (la
// progression, elle, l'est deja a chaque reponse).
//
// Les fonctions de calcul sont pures ; seules lire et ecrire touchent au stockage.

import { cleDuJour } from './planning'

export interface EtapeSeance {
  quoi: string
  adresse: string
}

export interface SeanceEnCours {
  /** « 2026-11-09 » : la seance ne vaut que ce jour-la. */
  jour: string
  etapes: EtapeSeance[]
  /** Etapes faites, dans l'ordre. */
  faites: number
}

const CLE = 'racine.seance.v1'

const chemin = (adresse: string) => adresse.split('?')[0]

export function nouvelleSeance(etapes: EtapeSeance[], maintenant: Date): SeanceEnCours {
  return { jour: cleDuJour(maintenant), etapes, faites: 0 }
}

/**
 * L'ecran `ici` vient d'etre fait : si c'est une etape pas encore faite de la
 * seance, elle et celles d'avant sont comptees. Un ecran hors seance (une
 * marche d'en dessous, par exemple) ne change rien.
 */
export function marquerFaite(s: SeanceEnCours, ici: string): SeanceEnCours {
  const i = s.etapes.findIndex((e, k) => k >= s.faites && chemin(e.adresse) === chemin(ici))
  return i < 0 ? s : { ...s, faites: i + 1 }
}

/** La suite : l'etape a faire et son rang, ou null quand la seance est finie. */
export function suiteDeSeance(s: SeanceEnCours): { etape: EtapeSeance; rang: number; total: number } | null {
  const etape = s.etapes[s.faites]
  return etape ? { etape, rang: s.faites + 1, total: s.etapes.length } : null
}

export function lireSeance(maintenant: Date): SeanceEnCours | null {
  try {
    const brut = window.sessionStorage.getItem(CLE)
    if (!brut) return null
    const s = JSON.parse(brut) as SeanceEnCours
    return s.jour === cleDuJour(maintenant) && Array.isArray(s.etapes) ? s : null
  } catch {
    return null
  }
}

export function ecrireSeance(s: SeanceEnCours | null): void {
  try {
    if (s) window.sessionStorage.setItem(CLE, JSON.stringify(s))
    else window.sessionStorage.removeItem(CLE)
  } catch {
    // Navigation privee : la seance ne s'enchaine pas, chaque ecran garde sa
    // suite habituelle (le prochain pas du moteur).
  }
}
