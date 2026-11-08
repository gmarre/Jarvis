import { describe, expect, it } from 'vitest'

import { seanceGo, type EntreeSeanceGo } from './seanceGo'

const base: EntreeSeanceGo = {
  controle: null,
  devoir: null,
  competence: 'Fractions égales',
  besoinPour: 'additionner des fractions',
  rappels: 2,
  lecon: true,
  cartesDefi: 3,
  exercices: 6,
  dureeExercices_s: 600,
  grandProbleme: null,
}

describe('seanceGo', () => {
  it('donne le thème, le pourquoi et le plan avec ses durées', () => {
    const s = seanceGo(base)
    expect(s.titre).toBe('Aujourd’hui : fractions égales')
    expect(s.pourquoi).toBe('Tu en as besoin pour : additionner des fractions. C’est pour ça qu’on commence ici.')
    expect(s.etapes).toEqual([
      { quoi: '2 rappels', duree: '3 min' },
      { quoi: 'La leçon : fractions égales', duree: '4 min' },
      { quoi: '3 cartes défi', duree: '1 min' },
      { quoi: '6 exercices', duree: '10 min' },
    ])
    expect(s.minutes).toBe(20)
  })

  it('relie la séance au contrôle quand il y en a un', () => {
    const s = seanceGo({
      ...base,
      controle: { nom: 'Fractions', jour: 'vendredi 13', competence: 'Additionner des fractions' },
      grandProbleme: { duree_min: 18 },
    })
    expect(s.titre).toBe('Aujourd’hui : ton contrôle de Fractions')
    expect(s.pourquoi).toContain('Ton contrôle de vendredi 13 demande : additionner des fractions.')
    expect(s.etapes[s.etapes.length - 1]).toEqual({ quoi: 'Le contrôle blanc : un grand problème', duree: '18 min' })
  })

  it('cite le devoir du professeur', () => {
    expect(seanceGo({ ...base, devoir: 'jeudi 12' }).pourquoi).toBe('Ton professeur t’a donné ce travail pour jeudi 12.')
  })

  it('n’annonce pas de leçon ni d’exercice qui n’existe pas', () => {
    const s = seanceGo({ ...base, competence: null, lecon: false, cartesDefi: 0, exercices: 0, dureeExercices_s: 0 })
    expect(s.titre).toBe('Aujourd’hui : tes rappels')
    expect(s.etapes).toEqual([{ quoi: '2 rappels', duree: '3 min' }])
  })
})
