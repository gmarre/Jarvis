import { describe, expect, it } from 'vitest'

import { ligneNiveau, niveauEnMots, rappelsAvantSolide, repartitionNiveaux } from './niveaux'
import type { SkillProgress } from '@/types/domain'

function ligne(p: Partial<SkillProgress>): SkillProgress {
  return {
    skill_id: 'A001',
    status: 'in_progress',
    recent: [],
    score: 0,
    attempts: 0,
    next_review_at: null,
    review_box: 0,
    updated_at: null,
    niveau: 0,
    exercices_reussis: [],
    controles_reussis: 0,
    prochain_controle: null,
    valide_par_test: false,
    suppose: false,
    ...p,
  }
}

describe('le niveau en mots (P6)', () => {
  it('pas commencee sans ligne de progres', () => {
    const n = niveauEnMots(undefined)
    expect(n.niveau).toBe(0)
    expect(n.mot).toBe('Pas commencée')
    expect(ligneNiveau(n)).toBe('Niveau 0 sur 5, pas commencée')
  })

  it('niveaux 1 et 2 calques sur les marches (P5)', () => {
    expect(niveauEnMots(ligne({ niveau: 1, exercices_reussis: ['EX-A001-D-01'] })).phrase).toContain('un exercice d’entraînement')
    const n = niveauEnMots(ligne({ niveau: 2, exercices_reussis: ['EX-A001-D-01', 'EX-A001-E-01'] }))
    expect(ligneNiveau(n)).toBe('Niveau 2 sur 5, en route')
    expect(n.phrase).toBe('Encore un exercice de maîtrise à réussir.')
    expect(niveauEnMots(ligne({ niveau: 2, exercices_reussis: ['EX-A001-M-01'] })).phrase).toBe('Encore un exercice réussi.')
  })

  it('niveau 3 : presque (exercices faits) ou a revoir (rouverte)', () => {
    const presque = niveauEnMots(ligne({ niveau: 3, exercices_reussis: ['EX-A001-E-01', 'EX-A001-M-01'] }))
    expect(presque.mot).toBe('Presque')
    expect(presque.phrase).toBe('Il te reste le grand problème.')
    const rouverte = niveauEnMots(ligne({ niveau: 3, exercices_reussis: [] }))
    expect(rouverte.rouverte).toBe(true)
    expect(rouverte.mot).toBe('À revoir')
    expect(ligneNiveau(rouverte)).toBe('Niveau 3 sur 5, à revoir')
  })

  it('niveau 4 : les rappels qui restent avant le 5 (D2)', () => {
    const futur = new Date(Date.now() + 86400000).toISOString()
    expect(niveauEnMots(ligne({ niveau: 4, controles_reussis: 0, prochain_controle: futur })).phrase).toBe(
      'Elle ouvre la suite. Encore 3 rappels réussis pour qu’elle soit solide.',
    )
    expect(niveauEnMots(ligne({ niveau: 4, controles_reussis: 2, prochain_controle: futur })).phrase).toBe(
      'Elle ouvre la suite. Encore un rappel réussi pour qu’elle soit solide.',
    )
    expect(rappelsAvantSolide(ligne({ niveau: 4, valide_par_test: true, controles_reussis: 1 }))).toBe(1)
    expect(rappelsAvantSolide(ligne({ niveau: 2 }))).toBe(0)
  })

  it('niveau 4 suppose au test : Go la verifie (D4)', () => {
    const n = niveauEnMots(ligne({ niveau: 4, suppose: true, valide_par_test: true, prochain_controle: null }))
    expect(n.supposee).toBe(true)
    expect(n.phrase).toContain('d’après ton test de départ')
  })

  it('niveau 5 : solide', () => {
    expect(ligneNiveau(niveauEnMots(ligne({ niveau: 5 })))).toBe('Niveau 5 sur 5, solide')
  })
})

describe('repartition des niveaux (Profil)', () => {
  it('compte chaque competence a son niveau, absentes au niveau 0', () => {
    const progress = {
      A001: ligne({ niveau: 4 }),
      A002: ligne({ niveau: 3, exercices_reussis: [] }),
      A003: ligne({ niveau: 5 }),
    }
    const r = repartitionNiveaux(progress, ['A001', 'A002', 'A003', 'A004'])
    expect(r.parNiveau).toEqual([1, 0, 0, 1, 1, 1])
    expect(r.aRevoir).toBe(1)
    expect(r.total).toBe(4)
  })
})
