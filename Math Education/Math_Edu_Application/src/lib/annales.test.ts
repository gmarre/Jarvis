import { describe, expect, it } from 'vitest'

import {
  devoirsParClasse,
  estDeLaBanque,
  origineDuProbleme,
  problemesParTheme,
  resumerExercices,
  sujetsEnCartes,
  themeDuProbleme,
  titreDuProbleme,
  type ExerciceResume,
  type SujetAClasser,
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

// --- Problemes du brevet par theme (etape T0) ------------------------------------

function probleme(key: string, etapes: [string | null, number][], partie: string | null = 'problemes'): ExerciceResume {
  return {
    key,
    titre: `Exercice ${key.slice(2)} : le probleme ${key}`,
    points: etapes.reduce((n, [, p]) => n + p, 0),
    partie,
    questions: [{ points: etapes.reduce((n, [, p]) => n + p, 0), skill_ids: [], etapes: etapes.map(([skill_id, points]) => ({ skill_id, points })) }],
  }
}

function aClasser(id: string, inspire_de: string | null, exercices: ExerciceResume[], serie = 'generale', examen: SujetResume['examen'] = 'dnb'): SujetAClasser {
  return { id, examen, nature: 'type', inspire_de, titre: `Titre de ${id}`, serie, exercices }
}

describe('problemes du brevet par theme (T0)', () => {
  it('le theme est le domaine qui porte le plus de points d etapes', () => {
    expect(themeDuProbleme(probleme('ex1', [['G063', 3], ['F012', 2], ['G064', 1]]))).toBe('G')
    expect(themeDuProbleme(probleme('ex1', [['G063', 1], ['K010', 4], [null, 9]]))).toBe('K')
  })

  it('a egalite, l ordre des listes (lib/domaines.ts) : F avant G, A avant K', () => {
    expect(themeDuProbleme(probleme('ex1', [['G063', 3], ['F012', 3]]))).toBe('F')
    expect(themeDuProbleme(probleme('ex1', [['K010', 2], ['A001', 2]]))).toBe('A')
  })

  it('sans etape du DAG, les competences des questions ; sans rien, aucun theme', () => {
    const ex = probleme('ex1', [[null, 4]])
    expect(themeDuProbleme(ex)).toBeNull()
    ex.questions[0].skill_ids = ['P029']
    expect(themeDuProbleme(ex)).toBe('P')
  })

  it('range tous les problemes : une entree par probleme de base d un modele, la banque comprise, sans automatismes', () => {
    const exo = (n: number) => [
      probleme('auto', [['B001', 30]], 'automatismes'),
      probleme('ex1', [['G063', 4]]),
      probleme('ex2', [['F012', 4]]),
    ][n]
    const freres = ['TB-DNB-2027-03-2', 'TB-DNB-2027-03', 'TB-DNB-2027-03-3'].map((id) =>
      aClasser(id, 'DNB-2019-MET-06', [exo(0), exo(1), exo(2)]),
    )
    const banque = aClasser('BQ-DNB-2019-AN-06', 'DNB-2019-AN-06', [probleme('ex1', [['K010', 3]]), probleme('ex2', [['G064', 5]])], 'banque')
    const devoir = aClasser('DB-3E-G-01', null, [probleme('ex1', [['G063', 4]])], 'G', 'devoir')
    const themes = problemesParTheme([...freres, banque, devoir])
    expect(themes.map((t) => t.nom)).toEqual(['Algèbre', 'Géométrie', 'Statistiques'])
    const geo = themes[1].problemes
    // La base du modele (premier frere par identifiant), puis la banque.
    expect(geo.map((p) => `${p.sujetId} ${p.exercice}`)).toEqual(['TB-DNB-2027-03 ex1', 'BQ-DNB-2019-AN-06 ex2'])
    expect(geo[0]).toEqual({
      sujetId: 'TB-DNB-2027-03',
      exercice: 'ex1',
      titre: 'Le probleme ex1',
      points: 4,
      origine: 'D’après le brevet de juin 2019, Métropole',
      lien: '/sujet/TB-DNB-2027-03?exercice=ex1',
    })
    expect(geo[1].origine).toBe('D’après le brevet de juin 2019, Amérique du Nord')
    expect(themes.flatMap((t) => t.problemes)).toHaveLength(4)
  })

  it('accepte les sujets complets de la demonstration (meme forme, reponses comprises)', () => {
    const complet = {
      ...aClasser('TB-DNB-2027-01', null, []),
      exercices: [
        {
          key: 'ex1',
          titre: 'Exercice 1 : les livres',
          points: 3,
          partie: 'problemes',
          contexte: 'c',
          images: [],
          questions: [{ key: '1', enonce: 'e', points: 3, skill_ids: ['K010'], etapes: [{ key: 'e1', skill_id: 'K010', points: 3, answer: { value: 4 } }] }],
        },
      ],
    }
    const themes = problemesParTheme([complet])
    expect(themes[0].problemes[0]).toMatchObject({ titre: 'Les livres', origine: 'Titre de TB-DNB-2027-01' })
    // La coupe garde seulement ce qui se range : aucune reponse.
    expect(JSON.stringify(resumerExercices(complet.exercices))).not.toMatch(/answer|enonce|contexte/)
  })

  it('titre et origine d un probleme', () => {
    expect(titreDuProbleme('Exercice 3 : le décor de théâtre')).toBe('Le décor de théâtre')
    expect(titreDuProbleme('La boule à neige de Rio')).toBe('La boule à neige de Rio')
    expect(origineDuProbleme({ titre: 'T', inspire_de: 'DNB-2018-MET-06' })).toBe('D’après le brevet de juin 2018, Métropole')
    // Un centre ou un mois qu'on ne sait pas lire ne s'invente pas.
    expect(origineDuProbleme({ titre: 'T', inspire_de: 'DNB-2018-XYZ-06' })).toBe('T')
    expect(origineDuProbleme({ titre: 'T', inspire_de: 'DNB-2025-MET-09' })).toBe('D’après le brevet de septembre 2025, Métropole')
    expect(origineDuProbleme({ titre: 'T', inspire_de: 'DNB-2026-CE-06' })).toBe('D’après le brevet de juin 2026, centres étrangers')
    expect(origineDuProbleme({ titre: 'T', inspire_de: 'DNB-2025-POL-06' })).toBe('D’après le brevet de juin 2025, Polynésie')
    expect(origineDuProbleme({ titre: 'T', inspire_de: 'DNB-2025-ASI-06' })).toBe('D’après le brevet de juin 2025, Asie')
    expect(origineDuProbleme({ titre: 'T', inspire_de: 'DNB-2025-AS-11' })).toBe('D’après le brevet de novembre 2025, Amérique du Sud')
    expect(origineDuProbleme({ titre: 'T', inspire_de: 'DNB-2018-MET-13' })).toBe('T')
    expect(origineDuProbleme({ titre: 'T', inspire_de: null })).toBe('T')
  })

  it('la banque n a pas de carte de sujet', () => {
    const liste = [sujet('TB-DNB-2027-01', 'dnb', '3e', 'generale'), sujet('BQ-DNB-2019-AN-06', 'dnb', '3e', 'banque'), sujet('DB-5E-A-01', 'devoir', '5e', 'A')]
    expect(estDeLaBanque(liste[1])).toBe(true)
    expect(sujetsEnCartes(liste).map((s) => s.id)).toEqual(['TB-DNB-2027-01'])
  })
})
