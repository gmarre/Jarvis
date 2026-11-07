// La semaine de la flamme, du bandeau 1 de /travail (audit UX, C12). Les
// tableaux de bord « Semaine » et « Progrès » de C9 sont supprimes. Module
// pur : les dates arrivent en arguments.

import { addDays, startOfDay } from './format'

const LETTRES = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

export interface JourDeSerie {
  lettre: string
  travaille: boolean
  aujourdhui: boolean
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
