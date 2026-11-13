import { describe, expect, it } from 'vitest'

import { devoirsParClasse, libellesDesModes, nomDuChapitre, origineDuSujet, retourDe, sujetsDesAnnales } from '@/lib/annales'
import type { SujetResume } from '@/lib/sujet'

function sujet(id: string, examen: SujetResume['examen'], school_level: string, serie: string | null): SujetResume {
  return {
    id,
    examen,
    serie,
    nature: 'type',
    school_level,
    titre: id,
    duree_min: 50,
    calculatrice: true,
    parties: null,
    total_points: 20,
    inspire_de: null,
  }
}

const SUJETS = [
  sujet('TB-DNB-2027-01', 'dnb', '3e', 'generale'),
  sujet('DB-5E-G-01', 'devoir', '5e', 'G'),
  sujet('DB-5E-A-01', 'devoir', '5e', 'A'),
  sujet('DB-6E-BC-01', 'devoir', '6e', 'BC'),
  sujet('DB-4E-FJ-01', 'devoir', '4e', 'FJ'),
]

describe('devoirs blancs (A11)', () => {
  it('les annales ne montrent pas les devoirs', () => {
    expect(sujetsDesAnnales(SUJETS).map((s) => s.id)).toEqual(['TB-DNB-2027-01'])
  })

  it('un eleve de 5e voit sa classe puis la 6e, chapitres dans l ordre des listes, jamais la 4e', () => {
    const groupes = devoirsParClasse(SUJETS, '5e')
    expect(groupes.map((g) => g.classe)).toEqual(['5e', '6e'])
    expect(groupes[0].devoirs.map((s) => s.id)).toEqual(['DB-5E-A-01', 'DB-5E-G-01'])
  })

  it('avant la 6e rien, au lycee tout le college de la 3e a la 6e', () => {
    expect(devoirsParClasse(SUJETS, 'CM2')).toEqual([])
    expect(devoirsParClasse(SUJETS, null)).toEqual([])
    expect(devoirsParClasse(SUJETS, '2nde').map((g) => g.classe)).toEqual(['4e', '5e', '6e'])
  })

  it('nomme un chapitre regroupe', () => {
    expect(nomDuChapitre('G')).toBe('Géométrie')
    expect(nomDuChapitre('BC')).toBe('Calcul et fractions')
    expect(nomDuChapitre('ABC')).toBe('Numération, calcul et fractions')
  })

  it('un devoir dit son chapitre et ramene a sa liste, un sujet d examen aux annales', () => {
    expect(origineDuSujet(SUJETS[3])).toBe('Chapitre calcul et fractions, écrit par Racine')
    expect(retourDe(SUJETS[1]).to).toBe('/devoirs-blancs')
    expect(retourDe(SUJETS[0]).to).toBe('/annales')
    expect(libellesDesModes(SUJETS[1]).epreuve).toBe('Comme en classe')
    expect(libellesDesModes(SUJETS[0]).epreuve).toBe('Comme le jour de l’examen')
  })
})
