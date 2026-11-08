import { describe, expect, it } from 'vitest'

import { getSkill } from '@/content'
import { emptyProgress, isExercisable, type ProgressMap } from './dag'
import { etatRedescente, jamaisVusDabord, marcheEnDessous } from './redescente'
import type { SkillProgress } from '@/types/domain'

const acquise = (id: string, autres: Partial<SkillProgress> = {}): SkillProgress => ({
  ...emptyProgress(id),
  status: 'mastered',
  niveau: 4,
  recent: [true, true],
  attempts: 2,
  ...autres,
})

describe('etatRedescente', () => {
  it('montre un exemple après deux erreurs de suite, une marche après trois', () => {
    expect(etatRedescente(1)).toBe('aucune')
    expect(etatRedescente(2)).toBe('exemple')
    expect(etatRedescente(3)).toBe('marche')
    expect(etatRedescente(5)).toBe('marche')
  })
})

describe('jamaisVusDabord', () => {
  it('met les exercices jamais tentés devant, puis les ratés, puis les réussis', () => {
    const exos = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }]
    const tentatives = [
      { exercise_id: 'a', is_correct: true },
      { exercise_id: 'b', is_correct: false },
    ]
    expect(jamaisVusDabord(exos, tentatives).map((e) => e.id)).toEqual(['c', 'd', 'b', 'a'])
  })
})

describe('marcheEnDessous', () => {
  // Pythagore (G040) demande des notions de trois autres domaines (B052, A035, D009) et G017.
  const prerequis = getSkill('G040')?.prerequisites.filter((id) => isExercisable(id)) ?? []

  it('choisit d’abord un prérequis pas encore franchi, même dans un autre domaine', () => {
    const progress: ProgressMap = Object.fromEntries(prerequis.map((id) => [id, acquise(id)]))
    progress.B052 = { ...emptyProgress('B052'), niveau: 2, attempts: 3 }
    expect(marcheEnDessous(progress, 'G040')).toBe('B052')
  })

  it('soupçonne ensuite un prérequis supposé acquis au test', () => {
    const progress: ProgressMap = Object.fromEntries(prerequis.map((id) => [id, acquise(id)]))
    progress.A035 = acquise('A035', { suppose: true, recent: [] })
    expect(marcheEnDessous(progress, 'G040')).toBe('A035')
  })

  it('ne propose rien quand tous les prérequis sont solidement acquis', () => {
    const progress: ProgressMap = Object.fromEntries(prerequis.map((id) => [id, acquise(id)]))
    expect(marcheEnDessous(progress, 'G040')).toBeNull()
  })
})
