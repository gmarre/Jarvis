import type { AvailabilitySlot } from '@/types/domain'

// « Mon activite » du professeur (R9, P6) : ce que Racine lui rapporterait,
// calcule sur ses creneaux deja passes. Rien n'est encaisse pendant la beta :
// l'ecran le dit, et le montant est dit « theorique ».
// Parts (Business_plan.md §4 et charte du mentor §9) : 80 % du prix d'un cours
// par eleve inscrit ; 18 € par eleve et par mois de mentorat.

export const PART_PROF_COURS = 0.8
export const PART_MENTOR_MOIS = 18

export interface Activite {
  cours: number
  minutes: number
  eleves: number
  montantCours: number
}

/** Les cours donnes (finis, au moins un inscrit) entre deux dates, fin exclue. */
export function activiteCours(slots: AvailabilitySlot[], profId: string, debut: Date, fin: Date, maintenant: Date): Activite {
  const donnes = slots.filter((s) => {
    if (s.prof_id !== profId || s.places_prises <= 0) return false
    const d = new Date(s.start_at).getTime()
    const finCours = d + s.duree_min * 60_000
    return d >= debut.getTime() && d < fin.getTime() && finCours <= maintenant.getTime()
  })
  return {
    cours: donnes.length,
    minutes: donnes.reduce((t, s) => t + s.duree_min, 0),
    eleves: donnes.reduce((t, s) => t + s.places_prises, 0),
    montantCours: arrondi(donnes.reduce((t, s) => t + s.prix_eur * s.places_prises * PART_PROF_COURS, 0)),
  }
}

export function debutDuMois(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function arrondi(x: number): number {
  return Math.round(x * 100) / 100
}
