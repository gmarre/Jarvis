// Test de depart mis en pause : son etat reste sur l'appareil (sprint C4).
// Partage entre l'ecran du test et /travail, qui propose alors « Reprendre le
// test » plutot que « Faire le test ».

import { libererCacheContenu } from '@/content/chargement'
import type { PlacementState } from './placement'
import type { QuestionRevue } from './revue'
import type { SchoolLevel } from '@/types/content'

/** Une session de test se termine dans les 7 jours (terminer_positionnement, 0033). */
const DUREE_SESSION_MS = 7 * 24 * 3600 * 1000

/** Ce qui est garde sur l'appareil pour reprendre le test plus tard. */
export interface Sauvegarde {
  /** Classe du profil au debut : changee depuis, le test recommence. */
  classe: SchoolLevel | null
  /** Debut de la session au serveur : au-dela de 7 jours, le test recommence. */
  debut: string
  state: PlacementState
  trace: { skillId: string; correct: boolean }[]
  revue: { exerciseId: string; reponse: string | null; correction: QuestionRevue['correction'] }[]
}

const cleSauvegarde = (userId: string) => `racine.positionnement.${userId}`

export function lireSauvegarde(userId: string, classe: SchoolLevel | null): Sauvegarde | null {
  try {
    const brut = window.localStorage.getItem(cleSauvegarde(userId))
    const s = brut ? (JSON.parse(brut) as Sauvegarde) : null
    // Une sauvegarde de l'ancien test, d'une autre classe ou trop ancienne ne se reprend pas.
    if (!s || !s.debut || !Array.isArray(s.state?.domaines) || !Array.isArray(s.state?.vus) || s.state.done) return null
    if (s.classe !== classe) return null
    if (Date.now() - new Date(s.debut).getTime() > DUREE_SESSION_MS - 3600 * 1000) return null
    return s
  } catch {
    return null
  }
}

export function ecrireSauvegarde(userId: string, s: Sauvegarde | null) {
  try {
    if (s) window.localStorage.setItem(cleSauvegarde(userId), JSON.stringify(s))
    else window.localStorage.removeItem(cleSauvegarde(userId))
  } catch {
    // Stockage plein : le cache du contenu (plusieurs Mo) en prend presque
    // tout. On le sacrifie, il se relit du serveur ; le test, lui, se perdait
    // a la remise en route de l'application (Gauthier, 2 novembre 2026).
    libererCacheContenu()
    try {
      if (s) window.localStorage.setItem(cleSauvegarde(userId), JSON.stringify(s))
    } catch {
      // Navigation privee : le test continue, sans reprise possible.
    }
  }
}
