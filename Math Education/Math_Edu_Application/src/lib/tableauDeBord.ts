// Calculs des tableaux de bord « Semaine » et « Progrès » de /travail
// (sprint C9). Module pur : les dates et les donnees arrivent en arguments.

import { addDays, startOfDay, startOfWeek } from './format'

const LETTRES = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

export type TypeEvenement = 'controle' | 'devoir' | 'cours'

export interface Evenement {
  type: TypeEvenement
  /** Debut de journee de l'evenement. */
  jour: Date
  /** Heure precise, pour un cours. */
  heure?: Date
  titre: string
  /** Ou il mene dans l'application. */
  lien: string
}

export interface JourDeLaSemaine {
  jour: Date
  lettre: string
  numero: number
  aujourdhui: boolean
  passe: boolean
  /** Jour de travail choisi dans « Mon rythme ». */
  jourDeTravail: boolean
  evenements: Evenement[]
}

export interface EntreeSemaine {
  maintenant: Date
  /** 1 lundi a 7 dimanche (profil). */
  joursTravail: number[]
  controles: { date_controle: string; titre: string }[]
  devoirs: { echeance: string; titre: string; skillId: string; fait: boolean }[]
  cours: { debut: string; titre: string }[]
}

/** « 2026-11-05 » lu comme un jour local (et non a minuit UTC). */
const jourLocal = (iso: string) => {
  const [a, m, j] = iso.slice(0, 10).split('-').map(Number)
  return new Date(a, m - 1, j)
}

const ORDRE: Record<TypeEvenement, number> = { controle: 0, devoir: 1, cours: 2 }

/** Les evenements des sept jours a venir, aujourd'hui compris, dans l'ordre. */
export function evenementsAVenir(entree: EntreeSemaine): Evenement[] {
  const debut = startOfDay(entree.maintenant)
  const fin = addDays(debut, 7)
  const dans = (jour: Date) => jour >= debut && jour < fin
  const liste: Evenement[] = [
    ...entree.controles.map((c) => ({ type: 'controle' as const, jour: jourLocal(c.date_controle), titre: c.titre, lien: '/parcours?onglet=controle' })),
    ...entree.devoirs
      .filter((d) => !d.fait)
      .map((d) => ({ type: 'devoir' as const, jour: jourLocal(d.echeance), titre: d.titre, lien: `/exercice/${d.skillId}` })),
    ...entree.cours.map((c) => {
      const heure = new Date(c.debut)
      return { type: 'cours' as const, jour: startOfDay(heure), heure, titre: c.titre, lien: '/cours' }
    }),
  ].filter((e) => dans(e.jour))
  return liste.sort(
    (a, b) => a.jour.getTime() - b.jour.getTime() || ORDRE[a.type] - ORDRE[b.type] || (a.heure?.getTime() ?? 0) - (b.heure?.getTime() ?? 0),
  )
}

/** La semaine en cours, du lundi au dimanche, avec ce qui tombe chaque jour. */
export function semaineEnCours(entree: EntreeSemaine): JourDeLaSemaine[] {
  const aujourdhui = startOfDay(entree.maintenant)
  const lundi = startOfWeek(aujourdhui)
  const evenements = evenementsAVenir({ ...entree, maintenant: lundi })
  return LETTRES.map((lettre, i) => {
    const jour = addDays(lundi, i)
    return {
      jour,
      lettre,
      numero: jour.getDate(),
      aujourdhui: jour.getTime() === aujourdhui.getTime(),
      passe: jour < aujourdhui,
      jourDeTravail: entree.joursTravail.includes(i + 1),
      evenements: evenements.filter((e) => e.jour.getTime() === jour.getTime()),
    }
  })
}

export interface JourDeSerie {
  lettre: string
  travaille: boolean
  aujourdhui: boolean
}

/** Les sept derniers jours, aujourd'hui a droite : travaille ou non. */
export function septDerniersJours(dates: string[], maintenant: Date): JourDeSerie[] {
  const jours = new Set(dates.map((d) => startOfDay(new Date(d)).getTime()))
  const aujourdhui = startOfDay(maintenant)
  return Array.from({ length: 7 }, (_, k) => {
    const jour = addDays(aujourdhui, k - 6)
    return {
      lettre: LETTRES[(jour.getDay() + 6) % 7],
      travaille: jours.has(jour.getTime()),
      aujourdhui: k === 6,
    }
  })
}

export interface JourDeFlamme extends JourDeSerie {
  /** Jour encore a venir : ni flamme, ni manque. */
  futur: boolean
}

/**
 * La semaine en cours, du lundi au dimanche : la flamme se compte a la
 * semaine, sur le rythme choisi (audit UX, AUDIT_UX.md §2.8). Un jour de repos
 * choisi n'est pas un manque, contrairement a la serie calendaire.
 */
export function semaineDeTravail(dates: string[], maintenant: Date): JourDeFlamme[] {
  const jours = new Set(dates.map((d) => startOfDay(new Date(d)).getTime()))
  const aujourdhui = startOfDay(maintenant)
  const lundi = addDays(aujourdhui, -((aujourdhui.getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, k) => {
    const jour = addDays(lundi, k)
    return {
      lettre: LETTRES[k],
      travaille: jours.has(jour.getTime()),
      aujourdhui: jour.getTime() === aujourdhui.getTime(),
      futur: jour.getTime() > aujourdhui.getTime(),
    }
  })
}
