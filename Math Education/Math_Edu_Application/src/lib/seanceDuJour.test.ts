import { describe, expect, it } from 'vitest'

import { maSeance, motCourt } from './seanceDuJour'
import type { SeanceEnCours } from './seanceEnCours'

const prevues = [
  { quoi: 'Un rappel', adresse: '/exercice/A001?rappel=1' },
  { quoi: 'La leçon', adresse: '/cartes/MM-C-05' },
  { quoi: 'Les cartes défi', adresse: '/defi/C013' },
  { quoi: 'Les exercices', adresse: '/exercice/C013' },
]

describe('ma seance d aujourd hui (R6)', () => {
  it('le mot court sous chaque rond', () => {
    expect(prevues.map((e) => motCourt(e.quoi))).toEqual(['Rappel', 'Leçon', 'Défis', 'Exercices'])
    expect(motCourt('Cartes défi : Fractions égales')).toBe('Défis')
    expect(motCourt('Exercices : Fractions égales')).toBe('Exercices')
    expect(motCourt('Le grand problème')).toBe('Problème')
  })

  it('sans seance lancee : la liste que Go lancerait, rien de coche', () => {
    const s = maSeance(prevues, null, false)
    expect(s.lancee).toBe(false)
    expect(s.etapes.map((e) => e.etat)).toEqual(['prochaine', 'a_faire', 'a_faire', 'a_faire'])
  })

  it('seance lancee : sa liste fait foi, cochee au fil des etapes', () => {
    const lancee: SeanceEnCours = { jour: '2026-11-10', etapes: prevues, faites: 2 }
    // Les rappels faits disparaissent de la liste prevue : la seance lancee garde la sienne.
    const s = maSeance(prevues.slice(1), lancee, false)
    expect(s.lancee).toBe(true)
    expect(s.etapes.map((e) => e.etat)).toEqual(['faite', 'faite', 'prochaine', 'a_faire'])
    expect(s.faite).toBe(false)
  })

  it('toutes les etapes faites, ou la journee finie : seance faite', () => {
    const lancee: SeanceEnCours = { jour: '2026-11-10', etapes: prevues, faites: 4 }
    expect(maSeance([], lancee, false).faite).toBe(true)
    const finie = maSeance([], null, true)
    expect(finie.faite).toBe(true)
    expect(finie.etapes).toEqual([])
  })

  it('une seance lancee mais pas commencee ne masque pas une autre liste', () => {
    const autre: SeanceEnCours = { jour: '2026-11-10', etapes: [{ quoi: 'Les exercices', adresse: '/exercice/B002' }], faites: 0 }
    expect(maSeance(prevues, autre, false).lancee).toBe(false)
  })
})
