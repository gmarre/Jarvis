// La premiere page d'une seance Go (refonte du 8 novembre 2026, maquette
// Seance.dc.html, validee par Gauthier) : le theme du jour, une phrase
// « pourquoi » qui relie le travail au controle ou a ce qu'il ouvre, et le
// plan de la seance avec ses durees. L'eleve doit comprendre pourquoi on
// travaille cette competence (PLAN_ACCUEIL.md §3).
//
// Les durees sont des estimations honnetes, sur les memes reperes que le plan
// du jour : un rappel 1 min 30, une carte defi 20 s, une lecon 4 min, les
// exercices selon leur duree prevue. Le « Cherche d'abord » 2 min : un probleme
// court, cherche sans etre note.
//
// Module pur.

import { arrondiCinq } from './planning'

export interface EntreeSeanceGo {
  /** « Fractions » quand un controle est prevu, sinon null. */
  controle: { nom: string; jour: string; competence: string | null } | null
  /** Le devoir du professeur, « jeudi 12 », ou null. */
  devoir: string | null
  /** Competence a travailler, ou null. */
  competence: string | null
  /** Ce qu'elle ouvre, ou null. */
  besoinPour: string | null
  rappels: number
  /** La lecon est utile : la competence n'a encore jamais ete travaillee. */
  lecon: boolean
  /**
   * « Cherche d'abord » avant la lecon (decision 10) : la carte en a un et la
   * competence est de 6e ou au-dela (charte A7). Jamais sans la lecon.
   */
  chercheDAbord: boolean
  cartesDefi: number
  exercices: number
  /** Duree prevue des exercices de la seance, en secondes. */
  dureeExercices_s: number
  /** Le grand probleme fait partie de la seance (derniere marche, controle blanc). */
  grandProbleme: { duree_min: number } | null
}

export interface EtapeGo {
  quoi: string
  duree: string
}

export interface SeanceGo {
  titre: string
  pourquoi: string
  etapes: EtapeGo[]
  /** Duree totale, en minutes arrondies aux cinq. */
  minutes: number
}

const minuscule = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)
const minutes = (s: number) => `${Math.max(1, Math.round(s / 60))} min`

export function seanceGo(e: EntreeSeanceGo): SeanceGo {
  const etapes: EtapeGo[] = []
  let total = 0
  const ajouter = (quoi: string, secondes: number) => {
    etapes.push({ quoi, duree: minutes(secondes) })
    total += secondes
  }

  if (e.rappels > 0) ajouter(e.rappels > 1 ? `${e.rappels} rappels` : '1 rappel', e.rappels * 90)
  if (e.lecon && e.chercheDAbord && e.competence) ajouter('Cherche d’abord : un problème avant la leçon', 120)
  if (e.lecon && e.competence) ajouter(`La leçon : ${minuscule(e.competence)}`, 240)
  if (e.cartesDefi > 0) ajouter(e.cartesDefi > 1 ? `${e.cartesDefi} cartes défi` : '1 carte défi', e.cartesDefi * 20)
  if (e.exercices > 0) ajouter(e.exercices > 1 ? `${e.exercices} exercices` : '1 exercice', e.dureeExercices_s)
  if (e.grandProbleme) ajouter(e.controle ? 'Le contrôle blanc : un grand problème' : 'Le grand problème', e.grandProbleme.duree_min * 60)

  const titre = e.controle
    ? `Aujourd’hui : ton contrôle de ${e.controle.nom}`
    : e.competence
      ? `Aujourd’hui : ${minuscule(e.competence)}`
      : 'Aujourd’hui : tes rappels'

  const pourquoi = e.controle
    ? e.controle.competence
      ? `Ton contrôle de ${e.controle.jour} demande : ${minuscule(e.controle.competence)}. On le prépare ici, marche par marche.`
      : `On prépare ton contrôle de ${e.controle.jour}, marche par marche.`
    : e.devoir
      ? `Ton professeur t’a donné ce travail pour ${e.devoir}.`
      : e.besoinPour
        ? `Tu en as besoin pour : ${e.besoinPour}. C’est pour ça qu’on commence ici.`
        : e.competence
          ? 'C’est la prochaine marche de ton chemin.'
          : 'Revoir de temps en temps ce que tu sais, c’est ce qui le fait rester.'

  return { titre, pourquoi, etapes, minutes: arrondiCinq(total / 60) }
}
