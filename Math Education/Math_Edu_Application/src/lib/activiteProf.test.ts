import { describe, expect, it } from 'vitest'

import type { AvailabilitySlot } from '@/types/domain'
import { activiteCours, debutDuMois } from './activiteProf'

const slot = (id: string, start_at: string, places_prises: number, prof_id = 'p1'): AvailabilitySlot => ({
  id,
  prof_id,
  start_at,
  duree_min: 90,
  capacite: 3,
  places_prises,
  prix_eur: 20,
  domaines: [],
  offer_id: null,
  reserve_suivi: false,
})

describe('activité du professeur (R9, P6)', () => {
  const maintenant = new Date('2026-11-24T18:00:00')
  const slots = [
    slot('a', '2026-11-03T17:00:00', 3),
    slot('b', '2026-11-10T17:00:00', 1),
    slot('c', '2026-11-12T17:00:00', 0), // personne : pas un cours donné
    slot('d', '2026-11-24T17:00:00', 2), // pas fini à 18 h
    slot('e', '2026-10-28T17:00:00', 2), // mois dernier
    slot('f', '2026-11-05T17:00:00', 3, 'p2'), // un autre professeur
  ]

  it('compte les cours finis du mois avec au moins un inscrit, et 80 % par élève', () => {
    const a = activiteCours(slots, 'p1', debutDuMois(maintenant), new Date('2026-12-01T00:00:00'), maintenant)
    expect(a).toEqual({ cours: 2, minutes: 180, eleves: 4, montantCours: 64 })
  })

  it('depuis le début, le mois dernier compris', () => {
    const a = activiteCours(slots, 'p1', new Date(0), maintenant, maintenant)
    expect(a.cours).toBe(3)
    expect(a.montantCours).toBe(96)
  })
})
