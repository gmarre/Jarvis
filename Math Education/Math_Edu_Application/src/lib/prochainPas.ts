// Le prochain pas : ce que fait le bouton « Commencer » de /travail, et la fin
// de la journee (audit UX, AUDIT_UX.md §3.3 ; _travail/audit_ux/09_arbitrage.md
// §3.4). Un seul bouton plein, une seule suite apres chaque exercice.
//
// Ordre, conforme aux decisions du 2 novembre 2026 (le controle de classe
// passe avant tout) et du 10 novembre (audit R4, D1 et D4 : dans les rappels,
// la verification d'une supposee puis les controles, avant les cartes defi) :
//   1. le test de depart, s'il n'est pas fait ;
//   2. le travail du controle prevu aujourd'hui ;
//   3. un devoir du professeur ;
//   4. les rappels dus, trois au plus par seance ; les autres s'etalent sans
//      bruit sur les jours suivants (19 rappels d'un coup, au retour de
//      vacances, faisaient fuir) ;
//   5. la competence a debloquer : ses exercices, ou son grand probleme s'il
//      est la derniere marche ;
//   6. sinon, la journee est finie.
//
// Fin de journee : rien pour le controle aujourd'hui, les rappels de la seance
// faits, et un jeu d'exercices fini aujourd'hui, reussi ou non. C'est l'effort
// qui clot la journee, pas le resultat : avant, tant qu'il restait une lacune
// (c'est-a-dire toujours, pour un eleve en difficulte), la journee ne finissait
// jamais.
//
// Module pur : la date et les donnees arrivent en parametre.

import { startOfDay } from './format'
import type { EtapeDuJour } from './revisionCiblee'
import type { Mindmap, Skill } from '@/types/content'

/** Au plus autant de rappels par seance. */
export const RAPPELS_PAR_SEANCE = 3
/** Un jeu d'exercices : six reponses sur la competence (point de depart, a ajuster au test des enfants). */
export const REPONSES_D_UN_JEU = 6

/** Un rappel du jour : la forme utile de `ReviewItem` (state/usePlan.ts). */
export interface RappelDuJour {
  kind: 'controle' | 'defi' | 'carte'
  skill: Skill
  mindmap?: Mindmap
  /** Controle d'une competence seulement supposee au test d'entree (D4). */
  verification?: boolean
}

export interface EntreePas {
  testAFaire: boolean
  /** Un test commence est garde sur l'appareil. */
  testEnPause: boolean
  /** Travail du controle de classe prevu aujourd'hui. */
  controle: EtapeDuJour[]
  /** Rappels dus, dans l'ordre de la file (verification, controles, defis, lecons). */
  rappels: RappelDuJour[]
  /** Rappels deja faits aujourd'hui (rappelsFaitsAujourdhui). */
  rappelsFaits: number
  /** Competence a debloquer, ou null. */
  priorite: Skill | null
  /** La priorite vient d'un devoir du professeur. */
  devoir: boolean
  exercices: number
  /** Le grand probleme a passer quand il est la derniere marche, sinon null. */
  superAPasser: string | null
  /** Ce grand probleme ne se repasse pas avant demain (24 h apres le dernier passage). */
  superBloque: boolean
  /** Un jeu d'exercices est fini aujourd'hui (jeuFiniAujourdhui). */
  jeuFini: boolean
  /** Il reste des lacunes, mais aucune n'a encore d'exercice dans le contenu. */
  contenuManquant: boolean
  /** Lecon a revoir en attendant ces exercices, ou null. */
  leconEnAttente: string | null
}

export type EtatPas = 'test' | 'controle' | 'devoir' | 'rappel' | 'exercices' | 'super' | 'contenu' | 'fini'

export interface ProchainPas {
  etat: EtatPas
  /** Libelle du bouton plein (« Continuer quand même » en contour quand la journee est finie). */
  libelle: string
  adresse: string
  /** Rappels qui restent dans la seance. */
  rappels: RappelDuJour[]
  /** Rappels deja faits aujourd'hui, comptes dans la seance (trois au plus). */
  rappelsFaits: number
  /** Le travail de la competence reste a faire aujourd'hui. */
  travailAFaire: boolean
  journeeFinie: boolean
  /** Pour « Continuer (2 sur 3) » ; null hors seance (test, controle, fin). */
  rang: { prochaine: number; total: number } | null
  /** Ou mene « Continuer quand même » une fois la journee finie. */
  continuer: string
}

export function adresseRappel(r: RappelDuJour): string {
  if (r.kind === 'controle') return `/exercice/${r.skill.id}`
  if (r.kind === 'defi') return `/defi/${r.skill.id}`
  return r.mindmap ? `/cartes/${r.mindmap.id}` : '/cartes'
}

export function adresseEtapeControle(e: EtapeDuJour): string {
  if (e.kind === 'defis') return `/defi/${e.skill.id}?controle=1`
  if (e.kind === 'super') return `/super/${e.superExercise.id}`
  return `/exercice/${e.skill.id}`
}

export function prochainPas(e: EntreePas): ProchainPas {
  const base = { rappels: [] as RappelDuJour[], rappelsFaits: 0, travailAFaire: false, journeeFinie: false, rang: null, continuer: '/parcours' }

  if (e.testAFaire) {
    return { ...base, etat: 'test', libelle: e.testEnPause ? 'Reprendre le test' : 'Faire le test', adresse: '/test' }
  }

  // Le travail de la competence : ses exercices, ou le grand probleme quand il
  // est la derniere marche (et qu'il peut se repasser aujourd'hui).
  const travail: { etat: 'exercices' | 'super'; adresse: string } | null =
    e.priorite && !e.contenuManquant
      ? e.superAPasser
        ? e.superBloque
          ? null
          : { etat: 'super', adresse: `/super/${e.superAPasser}` }
        : e.exercices > 0
          ? { etat: 'exercices', adresse: `/exercice/${e.priorite.id}` }
          : null
      : null
  const travailAFaire = travail !== null && !e.jeuFini
  const continuer = travail?.adresse ?? '/parcours'

  if (e.controle.length > 0) {
    return { ...base, etat: 'controle', libelle: 'Réviser mon contrôle', adresse: adresseEtapeControle(e.controle[0]), continuer }
  }

  const quota = Math.max(0, RAPPELS_PAR_SEANCE - e.rappelsFaits)
  const rappels = e.rappels.slice(0, quota)
  const faits = Math.min(RAPPELS_PAR_SEANCE, e.rappelsFaits)
  const total = Math.min(RAPPELS_PAR_SEANCE, e.rappelsFaits + e.rappels.length) + (travail ? 1 : 0)
  const rang = { prochaine: faits + (travail && e.jeuFini ? 1 : 0) + 1, total }
  const seance = { ...base, rappels, rappelsFaits: faits, travailAFaire, rang, continuer }

  // Un devoir passe avant les rappels : il a une echeance.
  if (e.devoir && travail && travailAFaire) {
    return { ...seance, etat: 'devoir', libelle: 'Faire mon devoir', adresse: travail.adresse }
  }
  if (rappels.length > 0) {
    return { ...seance, etat: 'rappel', libelle: 'Commencer', adresse: adresseRappel(rappels[0]) }
  }
  if (travail && travailAFaire) {
    return travail.etat === 'super'
      ? { ...seance, etat: 'super', libelle: 'Faire le grand problème', adresse: travail.adresse }
      : { ...seance, etat: 'exercices', libelle: 'Commencer', adresse: travail.adresse }
  }
  if (e.contenuManquant && !e.jeuFini) {
    return {
      ...seance,
      etat: 'contenu',
      libelle: 'Revoir ma leçon',
      adresse: e.leconEnAttente ? `/cartes/${e.leconEnAttente}` : '/cartes',
      rang: null,
    }
  }
  return { ...seance, etat: 'fini', libelle: 'Continuer quand même', adresse: continuer, journeeFinie: true, rang: null }
}

// --- Ce qui a ete fait aujourd'hui ----------------------------------------------------

const duJour = (iso: string | null | undefined, maintenant: Date) =>
  iso != null && startOfDay(new Date(iso)).getTime() === startOfDay(maintenant).getTime()

function reponsesDuJour(tentatives: { skill_id: string; created_at: string }[], maintenant: Date): Map<string, number> {
  const parCompetence = new Map<string, number>()
  for (const t of tentatives) {
    if (duJour(t.created_at, maintenant)) parCompetence.set(t.skill_id, (parCompetence.get(t.skill_id) ?? 0) + 1)
  }
  return parCompetence
}

type ProgressionDuJour = Record<string, { niveau: number; status: string; updated_at: string | null }>

/**
 * Un jeu d'exercices fini aujourd'hui : six reponses sur une competence (ou
 * toutes ses exercices s'il y en a moins), ou une competence montee au niveau
 * 3 ou plus dans la journee (la seance s'arrete alors d'elle-meme). Une seule
 * reponse, c'est un rappel, pas un jeu.
 */
export function jeuFiniAujourdhui(
  tentatives: { skill_id: string; created_at: string }[],
  progress: ProgressionDuJour,
  exercicesDe: (skillId: string) => number,
  maintenant: Date,
): boolean {
  for (const [skillId, n] of reponsesDuJour(tentatives, maintenant)) {
    if (n < 2) continue
    // Deux reponses sur une competence acquise : un controle et sa seconde
    // chance (D3), pas un jeu.
    if (n === 2 && (progress[skillId]?.niveau ?? 0) >= 4) continue
    if (n >= Math.min(REPONSES_D_UN_JEU, exercicesDe(skillId)) || (progress[skillId]?.niveau ?? 0) >= 3) return true
  }
  return false
}

/**
 * Rappels faits aujourd'hui, une fois par competence : des cartes defi
 * retournees, un exercice de rappel (une seule reponse sur une competence
 * acquise), une lecon relue (competence acquise touchee sans exercice).
 * Approximation sans migration : les tentatives et les progressions sont
 * datees, pas leur motif.
 */
export function rappelsFaitsAujourdhui(
  tentatives: { skill_id: string; created_at: string }[],
  defis: Record<string, { skill_id: string; updated_at: string }>,
  progress: ProgressionDuJour,
  maintenant: Date,
): number {
  const faits = new Set<string>()
  for (const d of Object.values(defis)) if (duJour(d.updated_at, maintenant)) faits.add(d.skill_id)
  const reponses = reponsesDuJour(tentatives, maintenant)
  for (const [skillId, n] of reponses) {
    // Une reponse, ou deux avec la seconde chance du controle (D3).
    if (n <= 2 && (progress[skillId]?.niveau ?? 0) >= 3) faits.add(skillId)
  }
  for (const [skillId, p] of Object.entries(progress)) {
    if (p.status === 'mastered' && duJour(p.updated_at, maintenant) && !reponses.has(skillId)) faits.add(skillId)
  }
  return faits.size
}
