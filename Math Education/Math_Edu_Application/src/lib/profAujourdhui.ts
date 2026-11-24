import { isCleared, type ProgressMap } from '@/lib/dag'
import { etatDevoir } from '@/lib/devoirs'
import type { ControlePrevu, Devoir, ExerciseAttempt, MessageSuivi, SuiviProf } from '@/types/domain'

// « Aujourd'hui » du professeur (R9, P1 ; Gauthier le 23 novembre 2026 : l'espace
// du professeur est trop limite). Qui attend une reponse, qui decroche, quel
// controle approche : calcule ici, pur et teste, sur ce que la base laisse deja
// lire au professeur d'un suivi actif. Rien n'est stocke.

/** Ce que le professeur sait d'un eleve suivi. La progression est nulle si l'eleve ne la partage pas. */
export interface EleveSuivi {
  suivi: SuiviProf
  tentatives: ExerciseAttempt[]
  devoirs: Devoir[]
  controles: ControlePrevu[]
  messages: MessageSuivi[]
  progression: ProgressMap | null
}

export type Raison =
  | { type: 'message'; depuis: string }
  | { type: 'devoir_en_retard'; skillId: string; echeance: string }
  | { type: 'controle_proche'; date: string; dansJours: number }
  | { type: 'inactif'; jours: number | null }

export interface ARelancer {
  suivi: SuiviProf
  raisons: Raison[]
}

/** Au-dela, l'eleve « decroche » (une semaine sans exercice). */
export const JOURS_INACTIF = 7
/** Un controle a moins d'une semaine merite un mot du professeur. */
export const JOURS_CONTROLE = 7

const JOUR_MS = 86_400_000

/** Jours entiers entre deux dates « 2026-11-24 » (b - a). */
export function joursEntre(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / JOUR_MS)
}

/** Les raisons de relancer un eleve suivi, de la plus pressante a la moins pressante. */
export function raisonsDeRelancer(e: EleveSuivi, profId: string, aujourdhui: string, maintenant: Date = new Date()): Raison[] {
  const raisons: Raison[] = []

  // Le dernier message vient de l'eleve ou de son parent : il attend une reponse.
  const dernier = e.messages.reduce<MessageSuivi | null>((m, x) => (m === null || x.cree_le > m.cree_le ? x : m), null)
  if (dernier && dernier.auteur_id && dernier.auteur_id !== profId) raisons.push({ type: 'message', depuis: dernier.cree_le })

  // Un devoir en retard ne se juge que sur une progression partagee.
  if (e.progression) {
    for (const d of e.devoirs) {
      if (etatDevoir(d, isCleared(e.progression, d.skill_id), aujourdhui) === 'en_retard') {
        raisons.push({ type: 'devoir_en_retard', skillId: d.skill_id, echeance: d.echeance })
      }
    }
  }

  for (const c of e.controles) {
    const dans = joursEntre(aujourdhui, c.date_controle)
    if (dans >= 0 && dans <= JOURS_CONTROLE) raisons.push({ type: 'controle_proche', date: c.date_controle, dansJours: dans })
  }

  const derniere = e.tentatives.reduce<string | null>((m, t) => (m === null || t.created_at > m ? t.created_at : m), null)
  if (derniere === null) raisons.push({ type: 'inactif', jours: null })
  else {
    const jours = Math.floor((maintenant.getTime() - Date.parse(derniere)) / JOUR_MS)
    if (jours >= JOURS_INACTIF) raisons.push({ type: 'inactif', jours })
  }
  return raisons
}

/** Les eleves suivis a relancer, ceux qui ont le plus de raisons d'abord ; les suivis non actifs sont ignores. */
export function elevesARelancer(eleves: EleveSuivi[], profId: string, aujourdhui: string, maintenant: Date = new Date()): ARelancer[] {
  return eleves
    .filter((e) => e.suivi.etat === 'actif')
    .map((e) => ({ suivi: e.suivi, raisons: raisonsDeRelancer(e, profId, aujourdhui, maintenant) }))
    .filter((r) => r.raisons.length > 0)
    .sort((a, b) => b.raisons.length - a.raisons.length || a.suivi.prenom.localeCompare(b.suivi.prenom, 'fr'))
}

/** Les demandes de suivi envoyees par des eleves, que le professeur doit accepter ou refuser. */
export function demandesEnAttente(suivis: SuiviProf[]): SuiviProf[] {
  return suivis.filter((s) => s.etat === 'demande' && s.demande_par === 'eleve')
}

/** Une raison en clair, pour la carte de l'eleve. */
export function texteRaison(r: Raison, nomCompetence: (id: string) => string): string {
  switch (r.type) {
    case 'message':
      return 'attend ta réponse à un message'
    case 'devoir_en_retard':
      return `devoir en retard : ${nomCompetence(r.skillId)}`
    case 'controle_proche':
      return r.dansJours === 0 ? 'a un contrôle aujourd’hui' : r.dansJours === 1 ? 'a un contrôle demain' : `a un contrôle dans ${r.dansJours} jours`
    case 'inactif':
      return r.jours === null ? 'n’a encore fait aucun exercice' : `aucun exercice depuis ${r.jours} jours`
  }
}

/** Au-dela, un cours sans compte rendu ne se rappelle plus (deux semaines). */
export const JOURS_COMPTE_RENDU = 14

/**
 * Les cours du professeur qui attendent leur compte rendu (R9, P3) : commences,
 * avec au moins un inscrit, depuis moins de deux semaines, sans compte rendu.
 * Le plus recent d'abord.
 */
export function coursSansCompteRendu<S extends { id: string; prof_id: string; start_at: string; places_prises: number }>(
  slots: S[],
  profId: string,
  comptes: { slot_id: string }[],
  maintenant: Date = new Date(),
): S[] {
  const ecrits = new Set(comptes.map((c) => c.slot_id))
  const depuis = maintenant.getTime() - JOURS_COMPTE_RENDU * JOUR_MS
  return slots
    .filter((s) => s.prof_id === profId && s.places_prises > 0 && !ecrits.has(s.id))
    .filter((s) => {
      const debut = Date.parse(s.start_at)
      return debut <= maintenant.getTime() && debut >= depuis
    })
    .sort((a, b) => b.start_at.localeCompare(a.start_at))
}
