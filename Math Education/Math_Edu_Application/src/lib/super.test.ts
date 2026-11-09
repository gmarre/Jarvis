import { describe, expect, it } from 'vitest'

import type { Correction } from '@/lib/exercise'
import type { SuperQuestion } from '@/types/content'
import { epreuveDe, prochainPassage, resultatSuper, sansFauteDuPassage, seuilDeReussite, superAProposer, superReussi } from './super'

function question(key: string, skill_id: string, points: number): SuperQuestion {
  return { key, skill_id, statement: 's', type: 'numerique', points }
}

function corrige(key: string, isCorrect: boolean): { key: string; correction: Correction } {
  return {
    key,
    correction: { isCorrect, expected: '', expectedKey: null, misconception: null, solutionSteps: [] },
  }
}

const sx = {
  questions: [question('q1', 'C012', 2), question('q2', 'B004', 3), question('q3', 'C012', 3), question('q4', 'D001', 2)],
}

describe('seuilDeReussite', () => {
  it('70 % des points, arrondi au-dessus', () => {
    expect(seuilDeReussite(10)).toBe(7)
    expect(seuilDeReussite(12)).toBe(9)
    expect(seuilDeReussite(7)).toBe(5)
  })
})

describe('resultatSuper', () => {
  it('compte les points des questions justes et liste les competences a retravailler', () => {
    const bilan = resultatSuper(sx, [corrige('q1', true), corrige('q2', true), corrige('q3', false), corrige('q4', false)])
    expect(bilan).toEqual({ score: 5, total: 10, seuil: 7, reussi: false, aRetravailler: ['C012', 'D001'] })
  })

  it('reussi a partir du seuil exactement', () => {
    const bilan = resultatSuper(sx, [corrige('q1', true), corrige('q2', true), corrige('q3', false), corrige('q4', true)])
    expect(bilan.score).toBe(7)
    expect(bilan.reussi).toBe(true)
  })

  it('une question sans resultat compte faux', () => {
    expect(resultatSuper(sx, [corrige('q1', true)]).score).toBe(2)
  })
})

describe('superReussi', () => {
  it('vrai si au moins un passage est reussi', () => {
    const passage = { id: '1', super_id: 'SX-C012-01', skill_id: 'C012', score: 7, total: 10, reussi: true, reponses: {}, duree_s: 0, created_at: '' }
    expect(superReussi('SX-C012-01', [{ ...passage, reussi: false }])).toBe(false)
    expect(superReussi('SX-C012-01', [{ ...passage, reussi: false }, passage])).toBe(true)
  })
})

describe('epreuveDe', () => {
  const p = (super_id: string, score: number, total: number, reussi: boolean, created_at = '2026-10-20T10:00:00Z') => ({
    id: super_id + score, super_id, skill_id: 'C012', score, total, reussi, reponses: {}, duree_s: 0, created_at,
  })
  it('sans super exercice : rien n existe', () => {
    expect(epreuveDe([], [p('SX-C012-01', 10, 10, true)])).toEqual({ existe: false, reussie: false, sansFaute: false })
  })
  it('reussi, puis sans faute, seulement pour ses propres super exercices', () => {
    expect(epreuveDe(['SX-C012-01'], [p('SX-C012-01', 5, 10, false)])).toEqual({ existe: true, reussie: false, sansFaute: false })
    expect(epreuveDe(['SX-C012-01'], [p('SX-C012-01', 8, 10, true)]).sansFaute).toBe(false)
    expect(epreuveDe(['SX-C012-01'], [p('SX-C012-01', 10, 10, true)]).sansFaute).toBe(true)
    expect(epreuveDe(['SX-C012-01'], [p('SX-C013-01', 10, 10, true)]).reussie).toBe(false)
  })
  it('le sans-faute ne vaut qu au tout premier passage (sprint C1)', () => {
    const passages = [p('SX-C012-01', 10, 10, true, '2026-10-22T10:00:00Z'), p('SX-C012-01', 8, 10, true, '2026-10-20T10:00:00Z')]
    expect(epreuveDe(['SX-C012-01'], passages).sansFaute).toBe(false)
    // Copie vide d'abord, corriges lus, puis sans-faute : ne compte pas.
    const apresEchec = [p('SX-C012-01', 0, 10, false, '2026-10-20T10:00:00Z'), p('SX-C012-01', 10, 10, true, '2026-10-22T10:00:00Z')]
    expect(epreuveDe(['SX-C012-01'], apresEchec).sansFaute).toBe(false)
    // Un autre super exercice de la meme competence, passe sans faute du premier coup, l'ouvre.
    expect(epreuveDe(['SX-C012-01', 'SX-C012-02'], [...apresEchec, p('SX-C012-02', 10, 10, true)]).sansFaute).toBe(true)
  })
})

describe('prochainPassage et sansFauteDuPassage', () => {
  const passage = (created_at: string, reussi = false) => ({ super_id: 'SX-C012-01', reussi, created_at })
  const midi = new Date('2026-10-21T12:00:00Z')
  it('jamais passe : libre', () => {
    expect(prochainPassage('SX-C012-01', [], midi)).toBeNull()
  })
  it('passe il y a moins de 24 h : libre 24 h apres le dernier passage', () => {
    const libre = prochainPassage('SX-C012-01', [passage('2026-10-20T08:00:00Z'), passage('2026-10-21T09:00:00Z')], midi)
    expect(libre?.toISOString()).toBe('2026-10-22T09:00:00.000Z')
  })
  it('passe il y a 24 h ou plus : libre ; un autre super exercice ne compte pas', () => {
    expect(prochainPassage('SX-C012-01', [passage('2026-10-20T12:00:00Z')], midi)).toBeNull()
    expect(prochainPassage('SX-C013-01', [passage('2026-10-21T11:00:00Z')], midi)).toBeNull()
  })
  it('sans faute seulement au tout premier passage de ce super exercice', () => {
    const plein = { reussi: true, score: 10, total: 10 }
    expect(sansFauteDuPassage('SX-C012-01', plein, [])).toBe(true)
    expect(sansFauteDuPassage('SX-C012-01', plein, [passage('2026-10-19T08:00:00Z', false)])).toBe(false)
    expect(sansFauteDuPassage('SX-C012-01', plein, [passage('2026-10-19T08:00:00Z', true)])).toBe(false)
    expect(sansFauteDuPassage('SX-C012-01', { reussi: true, score: 9, total: 10 }, [])).toBe(false)
  })
})

describe('superAProposer', () => {
  const passage = (super_id: string, jour: number) => ({ super_id, created_at: new Date(2026, 10, jour).toISOString() })
  it('un probleme jamais tente avant celui deja rate', () => {
    expect(superAProposer(['S1', 'S2'], [passage('S1', 3)])).toBe('S2')
    expect(superAProposer(['S1', 'S2'], [])).toBe('S1')
  })
  it('sinon le plus ancien passage', () => {
    expect(superAProposer(['S1', 'S2'], [passage('S1', 5), passage('S2', 3), passage('S2', 1)])).toBe('S2')
    expect(superAProposer(['S1'], [passage('S1', 5)])).toBe('S1')
    expect(superAProposer([], [])).toBeNull()
  })
})
