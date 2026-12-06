import { describe, expect, it } from 'vitest'

import { flashcards, getExercisesForSkill, getFlashcardsForSkill, getMindmap, getSkill, getSuper, mindmaps, skills, superExercises } from '@/content'
import {
  chapitreDeSaClasse,
  classesDuChapitre,
  placeDeLaClasse,
  chapitresDuControle,
  chapitresDuDomaine,
  domainesDuCartable,
  etatDeLaNotion,
  prerequisManquants,
  texteIlFautDabord,
  etatDesDefis,
  etatDuGrand,
  exercicesDeLaNotion,
  grandsDuChapitre,
  libelleOnglet,
  lienDesDefis,
  nomDuDomaine,
  notionsDuChapitre,
  ongletDe,
  pourTonControle,
  resumeDuChapitre,
  texteDuContenu,
  titreSansClasse,
} from './cartable'
import { emptyProgress, type ProgressMap } from './dag'
import { construireIndex, rechercher } from './recherche'
import type { ControlePrevu, ExerciseAttempt, FlashcardProgress, SuperAttempt } from '@/types/domain'

const MAINTENANT = new Date(2030, 10, 4, 17, 0) // lundi 4 novembre 2030
const RATIONNELS = getMindmap('MM-C-06')!

function tentative(exerciseId: string, skillId: string, juste: boolean, minutes: number): ExerciseAttempt {
  return {
    id: `${exerciseId}-${minutes}`,
    exercise_id: exerciseId,
    skill_id: skillId,
    answer: '1',
    is_correct: juste,
    duration_s: 30,
    created_at: new Date(MAINTENANT.getTime() + minutes * 60_000).toISOString(),
  }
}

function carte(cardId: string, skillId: string, p: Partial<FlashcardProgress>): FlashcardProgress {
  return {
    card_id: cardId,
    skill_id: skillId,
    box: 2,
    next_review_at: new Date(2030, 10, 10).toISOString(),
    reviews: 1,
    last_knew: true,
    updated_at: new Date(2030, 10, 1).toISOString(),
    ...p,
  }
}

describe('domaines et chapitres', () => {
  it('donne les domaines dans l ordre des maquettes (Q en dernier), avec leurs noms', () => {
    const d = domainesDuCartable('4e')
    // H (geometrie reperee) arrive avec les cartes de seconde de l'etape 13 :
    // une 4e le voit, ses chapitres « plus tard » seulement. M et N arrivent de
    // meme avec les cartes de 1re de l'etape 15 (lot C1), puis I (trigonometrie,
    // lot C4).
    expect(d.map((x) => x.id)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'J', 'M', 'N', 'I', 'G', 'H', 'P', 'K', 'L', 'Q'])
    expect(d.find((x) => x.id === 'M')).toMatchObject({ chapitres: 0 })
    expect(d.find((x) => x.id === 'I')).toMatchObject({ chapitres: 0 })
    expect(d.find((x) => x.id === 'H')).toMatchObject({ chapitres: 0 })
    expect(d.map((x) => x.nom).slice(0, 3)).toEqual(['Numération', 'Calcul', 'Fractions'])
    expect(nomDuDomaine('G')).toBe('Espace et géométrie')
    expect(nomDuDomaine('P')).toBe('Grandeurs et mesures')
    // Jusqu'a la 4e : les six chapitres de fractions, aucun de plus tard.
    expect(d.find((x) => x.id === 'C')).toMatchObject({ chapitres: 6, total: 6 })
  })

  it('garde les chapitres jusqu a sa classe, les plus proches de sa classe en tete', () => {
    const { deSaClasse, plusTard } = chapitresDuDomaine('C', '4e')
    expect(deSaClasse[0].id).toBe('MM-C-06')
    expect(deSaClasse[deSaClasse.length - 1].id).toBe('MM-C-01')
    expect(plusTard).toHaveLength(0)

    // En CE1, seul « Découvrir les fractions » ; le reste attend, pas cache pour autant.
    const ce1 = chapitresDuDomaine('C', 'CE1')
    expect(ce1.deSaClasse.map((m) => m.id)).toEqual(['MM-C-01'])
    expect(ce1.plusTard.map((m) => m.id)).toContain('MM-C-06')
    expect(chapitreDeSaClasse(RATIONNELS, null)).toBe(true)
  })

  it('compte les chapitres de sa classe par domaine, et zero quand le domaine commence plus tard', () => {
    const cp = domainesDuCartable('CP')
    expect(cp.find((d) => d.id === 'J')).toMatchObject({ chapitres: 0 })
    expect(cp.find((d) => d.id === 'J')!.total).toBeGreaterThan(0)
  })

  it('retire la classe entre parentheses du titre', () => {
    expect(titreSansClasse('Opérer sur les fractions (5e-3e)')).toBe('Opérer sur les fractions')
    expect(titreSansClasse(RATIONNELS.title)).toBe('Nombres rationnels : produit, inverse, quotient, problèmes')
    expect(titreSansClasse('Sans classe')).toBe('Sans classe')
    for (const m of mindmaps) expect(titreSansClasse(m.title)).not.toMatch(/\)$/)
  })

  it('resume le contenu d un chapitre et les notions acquises', () => {
    const progress: ProgressMap = { C034: { ...emptyProgress('C034'), status: 'mastered', niveau: 4 } }
    const r = resumeDuChapitre(RATIONNELS, progress)
    expect(r).toMatchObject({ notions: 7, acquises: 1, exercices: 84, defis: 40, grands: 7 })
    expect(texteDuContenu(r)).toBe('7 notions · 84 exercices · 40 défis · 7 grands problèmes')
    expect(texteDuContenu(r, ['carte défi', 'cartes défi'])).toContain('40 cartes défi')
    // Une partie vide n'est pas ecrite.
    expect(texteDuContenu({ notions: 1, acquises: 0, exercices: 0, defis: 0, grands: 0 })).toBe('1 notion')
  })

  it('range les notions et les grands problemes dans l ordre de la carte', () => {
    expect(notionsDuChapitre(RATIONNELS).map((s) => s.id)).toEqual(RATIONNELS.skill_ids)
    expect(grandsDuChapitre(RATIONNELS)[0].skill_id).toBe('C034')
  })
})

describe('onglets', () => {
  it('ouvre sur Exercices par defaut et refuse une valeur inconnue', () => {
    expect(ongletDe(null)).toBe('exercices')
    expect(ongletDe('nimporte')).toBe('exercices')
    expect(ongletDe('lecon')).toBe('lecon')
    expect(ongletDe('problemes')).toBe('problemes')
  })

  it('ecrit les libelles courts au telephone, entiers sur ordinateur', () => {
    expect(libelleOnglet('problemes', false)).toBe('Problèmes')
    expect(libelleOnglet('problemes', true)).toBe('Grands problèmes')
    expect(libelleOnglet('defis', false)).toBe('Défis')
    expect(libelleOnglet('defis', true)).toBe('Cartes défi')
  })
})

describe('exercices d une notion', () => {
  const ex = getExercisesForSkill('C018')

  it('une case par exercice : juste du premier coup, tente, pas fait', () => {
    const attempts = [
      tentative(ex[0].id, 'C018', true, 1),
      // Rate puis reussi : tente, pas juste du premier coup.
      tentative(ex[1].id, 'C018', false, 2),
      tentative(ex[1].id, 'C018', true, 3),
      // Une autre notion ne compte pas.
      tentative(getExercisesForSkill('C015')[0].id, 'C015', true, 4),
    ]
    const r = exercicesDeLaNotion('C018', attempts)
    expect(r.total).toBe(ex.length)
    expect(r.cases.slice(0, 3)).toEqual(['juste', 'tente', 'pas_fait'])
    expect(r).toMatchObject({ faits: 2, justes: 1 })
  })

  it('juge la premiere reponse meme quand les tentatives arrivent de la plus recente a la plus ancienne', () => {
    const attempts = [tentative(ex[0].id, 'C018', false, 9), tentative(ex[0].id, 'C018', true, 1)]
    expect(exercicesDeLaNotion('C018', attempts).cases[0]).toBe('juste')
  })

  it('dit l etat de la notion, et « il faut d abord » quand un prerequis manque, sans rien fermer', () => {
    expect(etatDeLaNotion({ C018: { ...emptyProgress('C018'), status: 'mastered' } }, 'C018')).toBe('acquis')
    expect(etatDeLaNotion({}, 'C037')).toBe('il_faut_dabord')
    const manquants = prerequisManquants({}, 'C037')
    expect(manquants.map((s) => s.id)).toEqual(getSkill('C037')?.prerequisites)
    expect(texteIlFautDabord(manquants)).toMatch(/^Il faut d’abord : .+\.$/)
    expect(texteIlFautDabord([])).toBe('')
  })
})

describe('cartes defi', () => {
  const cartes = getFlashcardsForSkill('C018')

  it('compte a revoir, sues et jamais vues', () => {
    const defis = {
      [cartes[0].id]: carte(cartes[0].id, 'C018', { last_knew: true }),
      [cartes[1].id]: carte(cartes[1].id, 'C018', { last_knew: false }),
      // Due aujourd'hui, meme sue la derniere fois.
      [cartes[2].id]: carte(cartes[2].id, 'C018', { next_review_at: new Date(2030, 10, 4, 6).toISOString() }),
    }
    const e = etatDesDefis(['C018'], defis, MAINTENANT)
    expect(e).toEqual({ total: cartes.length, sues: 1, aRevoir: 2, dues: 1, nouvelles: cartes.length - 3 })
    expect(e.sues + e.aRevoir + e.nouvelles).toBe(e.total)
    expect(lienDesDefis('C018', e)).toBe('/defi/C018')
  })

  it('fait repasser toutes les cartes quand aucune n est due ni neuve', () => {
    const defis = Object.fromEntries(cartes.map((c) => [c.id, carte(c.id, 'C018', {})]))
    const e = etatDesDefis(['C018'], defis, MAINTENANT)
    expect(e).toMatchObject({ sues: cartes.length, dues: 0, nouvelles: 0 })
    expect(lienDesDefis('C018', e)).toBe('/defi/C018?controle=1')
  })

  it('additionne les notions d un chapitre', () => {
    expect(etatDesDefis(RATIONNELS.skill_ids, {}, MAINTENANT)).toMatchObject({ total: 40, nouvelles: 40 })
  })
})

describe('grands problemes', () => {
  const sx = getSuper('SX-C018-01')!
  const passage = (score: number, reussi: boolean, minutes: number): SuperAttempt => ({
    id: `p${minutes}`,
    super_id: sx.id,
    skill_id: sx.skill_id,
    score,
    total: 9,
    reussi,
    reponses: {},
    duree_s: 600,
    created_at: new Date(MAINTENANT.getTime() + minutes * 60_000).toISOString(),
  })

  it('pas encore, a tenter apres un echec, reussi ensuite, avec le meilleur passage', () => {
    expect(etatDuGrand(sx, [])).toEqual({ sx, etat: 'pas_encore', meilleur: null })
    expect(etatDuGrand(sx, [passage(4, false, 1)])).toMatchObject({ etat: 'a_tenter', meilleur: { score: 4, total: 9 } })
    expect(etatDuGrand(sx, [passage(4, false, 1), passage(8, true, 2)])).toMatchObject({
      etat: 'reussi',
      meilleur: { score: 8 },
    })
  })
})

describe('controle prevu', () => {
  it('rend les chapitres annonces, sans ceux qui n existent plus', () => {
    const c: ControlePrevu = {
      id: 'c',
      eleve_id: 'e',
      date_controle: '2030-11-08',
      chapitres: ['MM-C-06', 'MM-INCONNU', 'MM-C-05'],
      competences: [],
      cree_le: MAINTENANT.toISOString(),
    }
    expect(chapitresDuControle(c).map((m) => m.id)).toEqual(['MM-C-06', 'MM-C-05'])
    expect(chapitresDuControle(null)).toEqual([])
  })

  it('nomme le jour du controle sans ambiguite', () => {
    expect(pourTonControle('2030-11-04', MAINTENANT)).toBe('Pour ton contrôle d’aujourd’hui')
    expect(pourTonControle('2030-11-05', MAINTENANT)).toBe('Pour ton contrôle de demain')
    expect(pourTonControle('2030-11-08', MAINTENANT)).toBe('Pour ton contrôle de vendredi')
    expect(pourTonControle('2030-11-15', MAINTENANT)).toBe('Pour ton contrôle du vendredi 15 novembre')
  })
})

describe('recherche des grands problemes', () => {
  it('trouve un grand probleme par son titre, et rien quand l appelant ne les donne pas', () => {
    const avec = construireIndex({ skills, mindmaps, flashcards, superExercises })
    expect(rechercher('mémo des inverses', avec).grands[0].objet.id).toBe('SX-C018-01')
    expect(rechercher('inverse', construireIndex({ skills, mindmaps, flashcards })).grands).toEqual([])
  })
})

describe('classe d un chapitre, d un coup d oeil (retours du 25 novembre, K2)', () => {
  it('classes triees, sans doublon', () => {
    for (const m of mindmaps) {
      const c = classesDuChapitre(m)
      expect(c.length).toBeGreaterThan(0)
      expect(new Set(c).size).toBe(c.length)
    }
  })
  it('place par rapport a la classe de l eleve', () => {
    expect(placeDeLaClasse('5e', '4e')).toBe('avant')
    expect(placeDeLaClasse('4e', '4e')).toBe('sienne')
    expect(placeDeLaClasse('3e', '4e')).toBe('apres')
    expect(placeDeLaClasse('3e', null)).toBe('sienne')
  })
})
