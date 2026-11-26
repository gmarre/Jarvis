import { describe, expect, it } from 'vitest'

import { mentoratActifDuSuivi, mentoratActifEntre } from './mentoratActif'
import type { Mentorat } from '@/types/domain'

const m = (etat: Mentorat['etat']): Mentorat => ({
  id: 'm1', suivi_id: 's1', prof_id: 'p1', eleve_id: 'e1', etat, propose_le: '2026-11-26T10:00:00Z',
  debut: null, accepte_le: null, termine_le: null, objectifs: [], semaines: [], bilans: [],
})

describe('mentorat actif (retours du 25 novembre, 0053)', () => {
  it('seul un mentorat actif ouvre les messages et les devoirs', () => {
    expect(mentoratActifDuSuivi([m('actif')], 's1')).toBe(true)
    expect(mentoratActifDuSuivi([m('propose')], 's1')).toBe(false)
    expect(mentoratActifDuSuivi([m('termine')], 's1')).toBe(false)
    expect(mentoratActifDuSuivi([m('actif')], 's2')).toBe(false)
    expect(mentoratActifEntre([m('actif')], 'p1', 'e1')).toBe(true)
    expect(mentoratActifEntre([m('actif')], 'p1', 'e2')).toBe(false)
  })
})
