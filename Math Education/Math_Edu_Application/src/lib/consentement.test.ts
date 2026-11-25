import { describe, expect, it } from 'vitest'

import { dateSuppression, parentRattache, travailBloque } from './consentement'

const eleve = { role: 'eleve' as const, consentement_refuse_le: null, consentement_parental_at: null, date_naissance: '2015-03-01' }

describe('refus du consentement', () => {
  it('bloque un eleve dont le parent a refuse', () => {
    expect(travailBloque(eleve)).toBe(false)
    expect(travailBloque({ ...eleve, consentement_refuse_le: '2026-10-20T10:00:00Z' })).toBe(true)
  })

  it('un accord venu apres le refus leve le blocage', () => {
    expect(travailBloque({ ...eleve, consentement_refuse_le: '2026-10-20T10:00:00Z', consentement_parental_at: '2026-10-22T10:00:00Z' })).toBe(false)
  })

  it('ne concerne que les eleves', () => {
    expect(travailBloque({ ...eleve, role: 'parent', consentement_refuse_le: '2026-10-20T10:00:00Z' })).toBe(false)
  })

  it('annonce la suppression 30 jours apres le refus', () => {
    expect(dateSuppression(eleve)).toBeNull()
    const d = dateSuppression({ ...eleve, consentement_refuse_le: '2026-10-20T10:00:00Z' })
    expect(d?.toISOString().slice(0, 10)).toBe('2026-11-19')
  })

  it('a 15 ans, le refus ne s applique plus', () => {
    const quinze = new Date()
    quinze.setFullYear(quinze.getFullYear() - 15)
    quinze.setDate(quinze.getDate() - 1)
    const naissance = quinze.toISOString().slice(0, 10)
    expect(travailBloque({ ...eleve, consentement_refuse_le: '2026-10-20T10:00:00Z', date_naissance: naissance })).toBe(false)
  })
})

describe('parent rattache (retours du 25 novembre, A5)', () => {
  it('seulement avec une adresse confirmee', () => {
    expect(parentRattache({ consentement_parental_at: '2026-11-25T10:00:00Z', email_parent: 'p@test.fr' })).toBe(true)
    expect(parentRattache({ consentement_parental_at: null, email_parent: 'p@test.fr' })).toBe(false)
    expect(parentRattache({ consentement_parental_at: '2026-11-25T10:00:00Z', email_parent: null })).toBe(false)
  })
})
