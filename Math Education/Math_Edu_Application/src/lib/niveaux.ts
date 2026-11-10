// Le niveau sur 5 dit en mots, partout ou il aide (audit R4, P6 ; mots
// valides par Gauthier le 10 novembre 2026, D5).
//
// Une seule source pour l'accueil, Go, le Cartable, le Profil et Comprendre :
// le mot court (libelleNiveau, partage avec le serveur) et une phrase qui dit
// ce qui reste a faire. Chaque phrase suit la regle de lib/maitrise.ts, pour
// ne rien promettre que le serveur ne fasse :
// - niveau 1 : un premier exercice reussi, l'entrainement est la marche
//   suivante (P5, 10 novembre 2026) ;
// - niveau 2 : un entrainement reussi ; il manque un exercice de maitrise, ou
//   un second exercice si la maitrise est deja reussie (deux exercices dont
//   un de maitrise menent au niveau 3 ou a l'acquisition) ;
// - niveau 3 « presque » : les exercices sont faits, reste le grand probleme ;
// - niveau 3 « a revoir » : la competence a ete rouverte (sa liste d'exercices
//   est remise a zero, aucun de maitrise dedans) ;
// - niveau 4 : les rappels restants avant le 5 (D2), ou la verification de
//   Go pour une supposee du test (D4).
//
// Module pur.

import { CONTROLES_JOURS, CONTROLES_JOURS_TEST, estDeMaitrise, estSupposeeAVerifier, libelleNiveau, type Niveau } from './maitrise'
import type { SkillProgress } from '@/types/domain'

type Ligne = Pick<SkillProgress, 'niveau' | 'exercices_reussis' | 'controles_reussis' | 'prochain_controle' | 'valide_par_test' | 'suppose'>

export interface NiveauEnMots {
  niveau: Niveau
  /** « En route », « À revoir » pour une competence rouverte. */
  mot: string
  /** Ce que veut dire le niveau, et ce qui reste a faire. */
  phrase: string
  rouverte: boolean
  supposee: boolean
}

/** Rouverte : niveau 3 sans exercice de maitrise reussi depuis l'ouverture. */
export function estRouverte(ligne: Pick<SkillProgress, 'niveau' | 'exercices_reussis'>): boolean {
  return ligne.niveau === 3 && !ligne.exercices_reussis.some(estDeMaitrise)
}

/** Rappels reussis qu'il faut encore pour le niveau 5, 0 hors du niveau 4. */
export function rappelsAvantSolide(ligne: Pick<SkillProgress, 'niveau' | 'controles_reussis' | 'valide_par_test'>): number {
  if (ligne.niveau !== 4) return 0
  const total = (ligne.valide_par_test ? CONTROLES_JOURS_TEST : CONTROLES_JOURS).length
  return Math.max(1, total - ligne.controles_reussis)
}

export function niveauEnMots(ligne: Ligne | undefined): NiveauEnMots {
  const niveau = (ligne?.niveau ?? 0) as Niveau
  const rouverte = ligne !== undefined && estRouverte(ligne)
  const supposee =
    ligne !== undefined &&
    estSupposeeAVerifier({ niveau: ligne.niveau, suppose: ligne.suppose, prochain_controle: ligne.prochain_controle })
  const mot = rouverte ? 'À revoir' : libelleNiveau(niveau)

  let phrase: string
  if (niveau === 0) phrase = 'Tu ne l’as pas encore travaillée.'
  else if (niveau === 1) phrase = 'Un premier exercice réussi. Prochaine marche : un exercice d’entraînement.'
  else if (niveau === 2)
    phrase = ligne!.exercices_reussis.some(estDeMaitrise) ? 'Encore un exercice réussi.' : 'Encore un exercice de maîtrise à réussir.'
  else if (niveau === 3) phrase = rouverte ? 'Recommence par un exercice de maîtrise.' : 'Il te reste le grand problème.'
  else if (niveau === 4) {
    if (supposee) phrase = 'Acquise d’après ton test de départ. Go la vérifie quand tu en as besoin.'
    else {
      const n = rappelsAvantSolide(ligne!)
      phrase = `Elle ouvre la suite. ${n > 1 ? `Encore ${n} rappels réussis` : 'Encore un rappel réussi'} pour qu’elle soit solide.`
    }
  } else phrase = 'Acquise pour de bon.'

  return { niveau, mot, phrase, rouverte, supposee }
}

/** « Niveau 2 sur 5, en route » : la ligne courte sous un nom de competence. */
export function ligneNiveau(n: NiveauEnMots): string {
  return `Niveau ${n.niveau} sur 5, ${n.mot.charAt(0).toLowerCase()}${n.mot.slice(1)}`
}

export interface RepartitionNiveaux {
  /** Competences par niveau (0 a 5), sur les competences donnees. */
  parNiveau: [number, number, number, number, number, number]
  /** Dont rouvertes, comptees au niveau 3. */
  aRevoir: number
  total: number
}

/** Combien de competences a chaque niveau, pour « Mes niveaux » (Profil). */
export function repartitionNiveaux(progress: Record<string, Ligne | undefined>, skillIds: string[]): RepartitionNiveaux {
  const parNiveau: RepartitionNiveaux['parNiveau'] = [0, 0, 0, 0, 0, 0]
  let aRevoir = 0
  for (const id of skillIds) {
    const l = progress[id]
    const n = (l?.niveau ?? 0) as Niveau
    parNiveau[n] += 1
    if (l && estRouverte(l)) aRevoir += 1
  }
  return { parNiveau, aRevoir, total: skillIds.length }
}
