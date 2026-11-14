import { describe, expect, it } from 'vitest'

import { seanceGo, type EntreeSeanceGo } from './seanceGo'

const base: EntreeSeanceGo = {
  controle: null,
  devoir: null,
  competence: 'Fractions égales',
  besoinPour: 'additionner des fractions',
  rappels: 2,
  lecon: true,
  chercheDAbord: false,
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

  it('« Cherche d’abord » (décision 10) : 2 min juste avant la leçon, comptées dans la durée', () => {
    const sans = seanceGo({ ...base, dureeExercices_s: 840 })
    const avec = seanceGo({ ...base, dureeExercices_s: 840, chercheDAbord: true })
    expect(avec.etapes.map((e) => e.quoi)).toEqual([
      '2 rappels',
      'Cherche d’abord : un problème avant la leçon',
      'La leçon : fractions égales',
      '3 cartes défi',
      '6 exercices',
    ])
    expect(avec.etapes[1].duree).toBe('2 min')
    // 22 min sans, 24 avec : l'arrondi aux cinq passe de 20 a 25.
    expect(sans.minutes).toBe(20)
    expect(avec.minutes).toBe(25)
  })

  it('jamais de « Cherche d’abord » sans la leçon', () => {
    const s = seanceGo({ ...base, lecon: false, chercheDAbord: true })
    expect(s.etapes.some((e) => e.quoi.startsWith('Cherche'))).toBe(false)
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
