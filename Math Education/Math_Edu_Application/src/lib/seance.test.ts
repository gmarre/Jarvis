import { describe, expect, it } from 'vitest'

import { seanceOuverte, tableauDuTour } from './seance'

describe('seanceOuverte', () => {
  const debut = '2026-10-27T17:00:00Z'

  it('ouvre 30 min avant le cours', () => {
    expect(seanceOuverte(debut, 90, new Date('2026-10-27T16:29:00Z'))).toBe(false)
    expect(seanceOuverte(debut, 90, new Date('2026-10-27T16:30:00Z'))).toBe(true)
  })

  it('ferme 1 h apres la fin', () => {
    expect(seanceOuverte(debut, 90, new Date('2026-10-27T19:30:00Z'))).toBe(true)
    expect(seanceOuverte(debut, 90, new Date('2026-10-27T19:31:00Z'))).toBe(false)
  })
})

describe('tableauDuTour', () => {
  it('une ligne par inscrit, seule la reponse du tour en cours compte', () => {
    const lignes = tableauDuTour(
      [
        { eleve_id: 'a', prenom: 'Léa' },
        { eleve_id: 'b', prenom: '' },
      ],
      [
        { eleve_id: 'a', tour: 1, reponse: '3', juste: false },
        { eleve_id: 'a', tour: 2, reponse: '4', juste: true },
      ],
      2,
    )
    expect(lignes).toEqual([
      { eleve_id: 'a', prenom: 'Léa', reponse: { texte: '4', juste: true } },
      { eleve_id: 'b', prenom: 'Élève', reponse: null },
    ])
  })
})
