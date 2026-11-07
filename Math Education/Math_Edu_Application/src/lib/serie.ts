// Serie de jours de travail (les « flammes »), calculee depuis les tentatives.
//
// Avant le sprint 2, l'ecran affichait 6 en dur : un chiffre faux, donc un
// texte mensonger. La serie compte les jours avec au moins une reponse
// d'exercice.
//
// Une serie qui pardonne (etude engagement, sprint 2 point 8) : un jour manque
// ne la rompt pas, deux jours manques d'affilee la terminent. Depuis le sprint
// C9 (decision de Gauthier du 2 novembre 2026), une notification previent le
// jour ou elle est en jeu et propose de la relancer le lendemain
// (lib/notificationsTelephone.ts) ; l'ecran, lui, ne menace toujours pas.
// Une serie cassee fait decrocher a comportement egal (Silverman et Barasch,
// 2023), et une habitude survit a un oubli (Lally et al., 2010). Pas de
// mecanique punitive (recommandations CNIL pour les mineurs).
//
// La carte affiche aussi le nombre de jours travailles sur les 7 derniers :
// une mesure de regularite qui ne retombe pas a zero.

import { addDays, startOfDay } from './format'

export interface Serie {
  /** Jours travailles dans la serie en cours, 0 si elle est terminee. */
  jours: number
  /** L'eleve a deja travaille aujourd'hui. */
  aujourdhui: boolean
  /** Jours travailles sur les 7 derniers, aujourd'hui compris. */
  surSept: number
}

/** Jours manques d'affilee qui terminent une serie. */
const MANQUES_QUI_TERMINENT = 2

/** `dates` : horodatages ISO des tentatives, dans n'importe quel ordre. */
export function serieDeJours(dates: string[], maintenant: Date = new Date()): Serie {
  const jours = new Set(dates.map((d) => startOfDay(new Date(d)).getTime()))
  const auj = startOfDay(maintenant)
  const aujourdhui = jours.has(auj.getTime())

  let surSept = 0
  for (let i = 0; i < 7; i++) if (jours.has(addDays(auj, -i).getTime())) surSept += 1

  if (jours.size === 0) return { jours: 0, aujourdhui, surSept }
  const premier = Math.min(...jours)

  // Point de depart : aujourd'hui si l'eleve a travaille, sinon hier (la
  // journee en cours n'est pas encore manquee).
  let jour = aujourdhui ? auj : addDays(auj, -1)
  let n = 0
  let manques = 0
  while (startOfDay(jour).getTime() >= premier) {
    if (jours.has(startOfDay(jour).getTime())) {
      n += 1
      manques = 0
    } else {
      manques += 1
      if (manques >= MANQUES_QUI_TERMINENT) break
    }
    jour = addDays(jour, -1)
  }
  return { jours: n, aujourdhui, surSept }
}

/**
 * Seances de la semaine en cours (lundi a aujourd'hui), pour « 2 séances sur 3
 * cette semaine » (rythme choisi par l'eleve, etude engagement, point 2). Une
 * seance = un jour avec au moins une reponse.
 */
export function seancesCetteSemaine(dates: string[], maintenant: Date = new Date()): number {
  const auj = startOfDay(maintenant)
  // getDay : 0 dimanche ; on compte depuis le lundi.
  const lundi = addDays(auj, -((auj.getDay() + 6) % 7))
  const jours = new Set(dates.map((d) => startOfDay(new Date(d)).getTime()))
  let n = 0
  for (let j = lundi; j.getTime() <= auj.getTime(); j = addDays(j, 1)) if (jours.has(j.getTime())) n += 1
  return n
}

/**
 * Le chiffre principal de la flamme depuis l'audit UX (7 novembre 2026) : les
 * seances de la semaine sur le rythme choisi, pas la serie calendaire, qui
 * punissait l'eleve a trois seances par semaine respectant son rythme. Jamais
 * de menace, jamais de perte.
 */
export function texteSemaine(faites: number, visees: number, aujourdhui: boolean): { titre: string; message: string } {
  const seances = (n: number) => `${n} séance${n > 1 ? 's' : ''}`
  if (visees > 0 && faites >= visees) {
    return { titre: `Semaine tenue : ${seances(faites)}`, message: 'Bravo. Tout ce que tu fais en plus compte aussi.' }
  }
  return {
    titre: `${seances(faites)} sur ${visees} cette semaine`,
    message: aujourdhui
      ? 'Tu as travaillé aujourd’hui. À la prochaine séance !'
      : faites === 0
        ? 'Une séance aujourd’hui allume ta première flamme de la semaine.'
        : 'Une séance aujourd’hui te rapproche de ta semaine.',
  }
}

/** Absence au-dela de laquelle on accueille l'eleve plutot que de compter (09_arbitrage.md, E7). */
export const JOURS_D_ABSENCE = 5

/**
 * Le texte du bandeau des flammes de /travail. Deux cas s'ajoutent a la
 * semaine : aucune seance encore (« Ta première flamme t'attend », le
 * lendemain du test) et un retour apres cinq jours ou plus (« Content de te
 * revoir », sans compter ce qui a manque).
 */
export function texteFlamme(
  dates: string[],
  visees: number,
  maintenant: Date = new Date(),
): { titre: string; message: string } {
  const auj = startOfDay(maintenant)
  const derniere = dates.reduce<number | null>((d, x) => {
    const t = startOfDay(new Date(x)).getTime()
    return d === null || t > d ? t : d
  }, null)
  if (derniere === null) {
    return { titre: 'Ta première flamme t’attend', message: 'Une séance aujourd’hui l’allume.' }
  }
  const faites = seancesCetteSemaine(dates, maintenant)
  const aujourdhui = derniere === auj.getTime()
  if (!aujourdhui && faites === 0 && auj.getTime() - derniere >= JOURS_D_ABSENCE * 86_400_000) {
    return { titre: 'Content de te revoir', message: 'On reprend en douceur : trois rappels au plus aujourd’hui.' }
  }
  return texteSemaine(faites, visees, aujourdhui)
}

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']

/**
 * « demain » ou « lundi » : le prochain de ses jours de travail (1 lundi a 7
 * dimanche, « Mon rythme »), pour « La suite t'attend lundi ». Sans jours
 * choisis, demain.
 */
export function prochainJourDeTravail(joursTravail: number[], maintenant: Date = new Date()): string {
  for (let ecart = 1; ecart <= 7; ecart++) {
    const jour = addDays(startOfDay(maintenant), ecart)
    const numero = ((jour.getDay() + 6) % 7) + 1
    if (joursTravail.length === 0 || joursTravail.includes(numero)) return ecart === 1 ? 'demain' : JOURS[jour.getDay()]
  }
  return 'demain'
}
