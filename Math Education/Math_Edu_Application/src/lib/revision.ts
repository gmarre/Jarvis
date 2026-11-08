// Le bandeau revision de l'accueil (refonte du 8 novembre 2026, PLAN_ACCUEIL.md
// §2, maquette Main.dc.html). Un seul bandeau, qui bascule : le controle le
// plus proche s'il y en a un (il passe avant tout), sinon la competence a
// debloquer, et « C'est fait pour aujourd'hui » quand la seance est finie.
// Toujours deux boutons : Comprendre ma revision et Go.
//
// Module pur : il recoit des donnees deja calculees (plan du jour, controle),
// pour etre teste etat par etat.

import type { EtatPas } from './prochainPas'
import type { ControlePrevu } from '@/types/domain'

export type EtatEtape = 'pret' | 'cours' | 'faire'

export interface EntreeBandeau {
  /** Le controle le plus proche, ou null. */
  controle: {
    /** « Fractions » : le domaine du premier chapitre. */
    nom: string
    /** « vendredi 13 ». */
    jour: string
    joursRestants: number
    /** Competences du controle pas encore acquises. */
    aTravailler: number
    /** Etat de chaque chapitre, dans l'ordre du cursus. */
    chapitres: EtatEtape[]
    /** Le grand probleme fait partie du travail du jour (la veille ou le jour J). */
    controleBlanc: boolean
    /** Autres controles prevus apres celui-ci. */
    autres: number
    /** Le test de 15 questions est fait (0039) ; sinon Go commence par lui. */
    testFait: boolean
  } | null
  pas: { etat: EtatPas; journeeFinie: boolean }
  /** Competence a debloquer, ou null. */
  priorite: string | null
  /** Ce que la priorite ouvre sur le chemin (la marche suivante), ou null. */
  besoinPour: string | null
  /** Rang de la priorite sur le chemin vers la cible, et longueur du chemin. */
  chemin: { rang: number; total: number } | null
  /** Autres lacunes racines apres la priorite. */
  autresLacunes: number
  /** « mercredi 11, 20 min environ », ou null. */
  prochaineSeance: string | null
  /** Le devoir du professeur fait partie de la seance (« pour jeudi »), ou null. */
  devoir: string | null
}

export interface Bandeau {
  mode: 'controle' | 'debloquer' | 'fait'
  etiquette: string
  titre: string
  sous: string
  etapes: EtatEtape[] | null
  etapesTexte: string | null
  /** « + 1 autre contrôle », « Puis 2 autres ». */
  autre: string | null
  note: string | null
  go: string
  /** Faux quand la seance est finie : Go devient un bouton en contour. */
  goPlein: boolean
  /** La ligne « Un contrôle bientôt ? Ajoute-le » sous les boutons. */
  ajoutControle: boolean
}

const pluriel = (n: number, un: string, plusieurs: string) => (n > 1 ? plusieurs : un)

function quand(jours: number): string {
  if (jours <= 0) return 'Aujourd’hui.'
  if (jours === 1) return 'Demain.'
  return `Dans ${jours} jours.`
}

/** Le bandeau revision, ou null s'il n'y a rien a montrer (aucune lacune ni controle). */
export function bandeauRevision(e: EntreeBandeau): Bandeau | null {
  const fini = e.pas.journeeFinie
  const goDe = (etat: EtatPas): string => (etat === 'super' ? 'Go : grand problème' : 'Go')

  if (fini) {
    return {
      mode: 'fait',
      etiquette: 'Séance faite',
      titre: 'C’est fait pour aujourd’hui',
      sous: e.prochaineSeance ? `Prochaine séance ${e.prochaineSeance}.` : 'Bravo pour cette séance.',
      etapes: null,
      etapesTexte: null,
      autre: null,
      note: null,
      go: 'Continuer quand même',
      goPlein: false,
      ajoutControle: false,
    }
  }

  if (e.controle) {
    const c = e.controle
    const pretes = c.chapitres.filter((x) => x === 'pret').length
    const n = c.chapitres.length
    const veille = c.controleBlanc && c.joursRestants <= 1
    if (!c.testFait) {
      return {
        mode: 'controle',
        etiquette: 'Mon contrôle',
        titre: `${c.nom}, ${c.jour}`,
        sous: `${quand(c.joursRestants)} Go commence par un test de 15 questions pour savoir quoi réviser.`,
        etapes: null,
        etapesTexte: null,
        autre: c.autres > 0 ? `+ ${c.autres} ${pluriel(c.autres, 'autre contrôle', 'autres contrôles')}` : null,
        note: null,
        go: 'Go : le test',
        goPlein: true,
        ajoutControle: false,
      }
    }
    const sous = veille
      ? 'Dernière séance avant ton contrôle.'
      : c.aTravailler > 0
        ? `${quand(c.joursRestants)} ${c.aTravailler} ${pluriel(c.aTravailler, 'notion à débloquer avant', 'notions à débloquer avant')}.`
        : `${quand(c.joursRestants)} Tout est prêt : on entretient.`
    return {
      mode: 'controle',
      etiquette: 'Mon contrôle',
      titre: `${c.nom}, ${c.jour}`,
      sous,
      etapes: n > 0 ? c.chapitres : null,
      etapesTexte: n > 0 ? `${pretes} ${pluriel(pretes, 'chapitre prêt', 'chapitres prêts')} sur ${n}` : null,
      autre: c.autres > 0 ? `+ ${c.autres} ${pluriel(c.autres, 'autre contrôle', 'autres contrôles')}` : null,
      note: veille ? 'Le contrôle blanc : un grand problème, comme le jour J.' : null,
      go: veille ? 'Go : contrôle blanc' : 'Go',
      goPlein: true,
      ajoutControle: false,
    }
  }

  if (e.priorite) {
    // Au-dela de huit marches, les barres ne se lisent plus au telephone : le texte suffit.
    const etapes: EtatEtape[] | null = e.chemin && e.chemin.total <= 8
      ? Array.from({ length: e.chemin.total }, (_, i) => (i < e.chemin!.rang - 1 ? 'pret' : i === e.chemin!.rang - 1 ? 'cours' : 'faire'))
      : null
    return {
      mode: 'debloquer',
      etiquette: 'À débloquer',
      titre: e.priorite,
      sous: e.besoinPour ? `Tu en as besoin pour : ${e.besoinPour}.` : 'C’est la prochaine marche de ton chemin.',
      etapes: e.devoir ? null : etapes,
      etapesTexte: e.devoir || !e.chemin ? null : `Étape ${e.chemin.rang} sur ${e.chemin.total} avant ce que demande ta classe`,
      autre: e.autresLacunes > 0 ? `Puis ${e.autresLacunes} ${pluriel(e.autresLacunes, 'autre', 'autres')}` : null,
      note: e.devoir ? `Go fait aussi ton devoir ${e.devoir}.` : null,
      go: goDe(e.pas.etat),
      goPlein: true,
      ajoutControle: true,
    }
  }

  return null
}

/** Jours d'ecart entre aujourd'hui et un controle, pour « vendredi 13 ». */
export function jourDuControle(dateControle: string): string {
  const [a, m, j] = dateControle.split('-').map(Number)
  const d = new Date(a, m - 1, j)
  const noms = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
  return `${noms[d.getDay()]} ${d.getDate()}`
}

/** Le controle d'hier (ou des 7 derniers jours) qui attend son ressenti, le plus recent. */
export function controleSansRessenti(controles: ControlePrevu[], aujourdhui: string, ilYA7Jours: string): ControlePrevu | null {
  return (
    controles
      .filter((c) => c.date_controle < aujourdhui && c.date_controle >= ilYA7Jours && !c.ressenti)
      .sort((a, b) => b.date_controle.localeCompare(a.date_controle))[0] ?? null
  )
}
