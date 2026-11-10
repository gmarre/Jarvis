import { describe, expect, it } from 'vitest'

import { resumeSemaine } from './resumeSemaine'
import type { ExerciseAttempt, FlashcardProgress, SkillProgress } from '@/types/domain'

const MAINTENANT = new Date(2026, 10, 10, 18, 0)
const ilYA = (jours: number) => new Date(MAINTENANT.getTime() - jours * 86400000).toISOString()

function tentative(skill_id: string, jours: number, juste: boolean): ExerciseAttempt {
  return { id: `${skill_id}-${jours}`, exercise_id: `EX-${skill_id}-E-01`, skill_id, answer: '1', is_correct: juste, duration_s: 30, created_at: ilYA(jours) }
}

function ligne(niveau: number, jours: number, suppose = false): SkillProgress {
  return {
    skill_id: 'X',
    status: 'mastered',
    recent: [],
    score: 0,
    attempts: 0,
    next_review_at: null,
    review_box: 0,
    updated_at: ilYA(jours),
    niveau: niveau as SkillProgress['niveau'],
    exercices_reussis: [],
    controles_reussis: 0,
    prochain_controle: null,
    valide_par_test: false,
    suppose,
  }
}

describe('mes 7 derniers jours (R6)', () => {
  it('les memes chiffres que le resume du parent', () => {
    const s = resumeSemaine(
      {
        attempts: [tentative('C013', 1, true), tentative('C013', 1, false), tentative('B002', 3, true), tentative('A001', 9, true)],
        progress: { C013: ligne(2, 1), B002: ligne(4, 3), A001: ligne(4, 9), D001: ligne(4, 2, true) },
        defis: { 'FC-1': { updated_at: ilYA(2) } as FlashcardProgress, 'FC-2': { updated_at: ilYA(12) } as FlashcardProgress },
        superAttempts: [],
      },
      MAINTENANT,
    )
    expect(s.jours).toBe(2)
    expect(s.exercices).toBe(3)
    expect(s.justes).toBe(2)
    // Hors la vieille (9 jours) et la supposee du test.
    expect(s.acquises).toBe(1)
    expect(s.cartesRevues).toBe(1)
    expect(s.niveaux).toEqual([
      { skillId: 'C013', niveau: 2 },
      { skillId: 'B002', niveau: 4 },
    ])
    expect(s.vide).toBe(false)
  })

  it('rien ces 7 jours : vide, le bandeau se cache', () => {
    expect(resumeSemaine({ attempts: [tentative('A001', 9, true)], progress: {}, defis: {}, superAttempts: [] }, MAINTENANT).vide).toBe(true)
  })
})
