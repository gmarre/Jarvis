// La semaine de la flamme (bandeau 1 de /travail) et les sept jours a venir
// (colonne de droite de /travail sur ordinateur), sprint C12. Module pur : les
// dates et les donnees arrivent en arguments.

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

export interface EntreeAVenir {
  maintenant: Date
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
export function evenementsAVenir(entree: EntreeAVenir): Evenement[] {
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
