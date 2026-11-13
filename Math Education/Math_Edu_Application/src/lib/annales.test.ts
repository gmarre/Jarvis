import { describe, expect, it } from 'vitest'

import {
  devoirsParClasse,
  libellesDesModes,
  lireVersion,
  modeles,
  nomDuChapitre,
  origineDuSujet,
  retourDe,
  sujetsDesAnnales,
  tirerVersion,
  titreDeLaVersion,
} from '@/lib/annales'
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

describe('modeles et versions (D5)', () => {
  const frere = (n: number, inspire_de: string | null = 'DNB-2018-MET-06') => ({
    ...sujet(`TB-DNB-2018-MET-06-${n}`, 'dnb', '3e', 'generale'),
    inspire_de,
  })

  it('regroupe les freres, tries par identifiant ; seuls, devoirs et sujets sans modele', () => {
    const liste = [
      frere(3),
      sujet('TB-DNB-2027-01', 'dnb', '3e', 'generale'),
      frere(1),
      { ...sujet('TB-DNB-2027-03', 'dnb', '3e', 'generale'), inspire_de: 'DNB-2019-MET-06' },
      frere(2),
      { ...sujet('DB-5E-G-01', 'devoir', '5e', 'G'), inspire_de: 'DNB-2018-MET-06' },
    ]
    const m = modeles(liste)
    expect(m.map((x) => x.versions.map((s) => s.id))).toEqual([
      ['TB-DNB-2018-MET-06-1', 'TB-DNB-2018-MET-06-2', 'TB-DNB-2018-MET-06-3'],
      ['TB-DNB-2027-01'],
      ['TB-DNB-2027-03'],
      ['DB-5E-G-01'],
    ])
    expect(m[0].base.id).toBe('TB-DNB-2018-MET-06-1')
  })

  it('lit une version : un chiffre de 1 a n par exercice, sinon rien', () => {
    expect(lireVersion('3142231', 7, 4)).toEqual([2, 0, 3, 1, 1, 2, 0])
    expect(lireVersion('3142', 7, 4)).toBeNull()
    expect(lireVersion('3152231', 7, 4)).toBeNull()
    expect(lireVersion('3102231', 7, 4)).toBeNull()
    expect(lireVersion('31a2231', 7, 4)).toBeNull()
    expect(lireVersion(null, 7, 4)).toBeNull()
    // Un sujet sans frere n'a pas de version.
    expect(lireVersion('1111111', 7, 1)).toBeNull()
  })

  it('tire une version valide, jamais celle qu on quitte', () => {
    const v = tirerVersion(7, 4, null, () => 0.5)
    expect(v).toBe('3333333')
    expect(lireVersion(v, 7, 4)).not.toBeNull()
    // Le hasard retombe sur la version quittee : elle change quand meme.
    expect(tirerVersion(7, 4, '1111111', () => 0)).toBe('2111111')
    expect(tirerVersion(7, 4, '4444444', () => 0.999)).toBe('1444444')
    let graine = 1
    const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < 200; i++) {
      const w = tirerVersion(5, 3, '11111', alea)
      expect(w).not.toBe('11111')
      expect(lireVersion(w, 5, 3)).not.toBeNull()
    }
  })

  it('nomme une version d apres l annee du sujet', () => {
    expect(titreDeLaVersion(frere(1), '3142231')).toBe('Sujet comme celui de 2018, version 3142231')
  })
})
