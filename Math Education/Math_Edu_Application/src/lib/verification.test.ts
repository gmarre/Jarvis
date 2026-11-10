import { describe, expect, it } from 'vitest'

import { emptyProgress } from './dag'
import { supposeeAVerifier } from './verification'
import type { SkillProgress } from '@/types/domain'

const MAINTENANT = new Date(2026, 10, 10, 17, 0)
const supposee = (id: string): SkillProgress => ({ ...emptyProgress(id), status: 'mastered', niveau: 4, suppose: true })
const avecExercices = () => true

describe('supposeeAVerifier (audit R4, D4)', () => {
  it('propose le premier prerequis direct seulement suppose', () => {
    const progress = {
      A001: { ...emptyProgress('A001'), status: 'mastered' as const, niveau: 4 as const, prochain_controle: '2026-11-20T06:00:00.000Z' },
      A002: supposee('A002'),
    }
    expect(supposeeAVerifier(['A001', 'A002'], progress, [], avecExercices, MAINTENANT)).toBe('A002')
  })

  it('rien si aucun prerequis n est suppose, ou s il n a pas d exercice', () => {
    expect(supposeeAVerifier(['A001'], {}, [], avecExercices, MAINTENANT)).toBeNull()
    expect(supposeeAVerifier(['A002'], { A002: supposee('A002') }, [], () => false, MAINTENANT)).toBeNull()
  })

  it('une seule par seance : une reponse aujourd hui sur un prerequis suffit', () => {
    const progress = { A002: supposee('A002'), A003: supposee('A003') }
    const aujourdhui = [{ skill_id: 'A002', created_at: new Date(2026, 10, 10, 16, 50).toISOString() }]
    expect(supposeeAVerifier(['A002', 'A003'], progress, aujourdhui, avecExercices, MAINTENANT)).toBeNull()
    const hier = [{ skill_id: 'A002', created_at: new Date(2026, 10, 9, 16, 50).toISOString() }]
    expect(supposeeAVerifier(['A002', 'A003'], progress, hier, avecExercices, MAINTENANT)).toBe('A002')
  })
})
