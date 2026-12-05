import { describe, expect, it } from 'vitest'

import {
  ceQueRacineSuit,
  choixDeLaClasse,
  choixDuParcours,
  erreurDeParcours,
  PARCOURS_VIDE,
  parcoursDuChoix,
  parcoursEnClair,
  parcoursPourLaClasse,
} from './parcoursLycee'

describe('parcours du lycee', () => {
  it('ne demande rien avant la 1re', () => {
    expect(choixDeLaClasse('2nde')).toEqual([])
    expect(choixDeLaClasse('3e')).toEqual([])
    expect(erreurDeParcours('2nde', PARCOURS_VIDE)).toBeNull()
    expect(ceQueRacineSuit('2nde', PARCOURS_VIDE)).toBeUndefined()
  })
  it('expertes et complementaires seulement en terminale', () => {
    expect(choixDeLaClasse('1ere').map((c) => c.value)).toEqual(['gen-spe', 'gen-sans', 'techno'])
    expect(choixDeLaClasse('Terminale').map((c) => c.value)).toContain('gen-spe-exp')
    // Un parcours de terminale garde en passant en 1re est oublie.
    expect(parcoursPourLaClasse('1ere', parcoursDuChoix('gen-comp', null))).toEqual(PARCOURS_VIDE)
    expect(parcoursPourLaClasse('2nde', parcoursDuChoix('gen-spe', null))).toEqual(PARCOURS_VIDE)
  })
  it('aller et retour entre le choix et le parcours', () => {
    for (const c of ['gen-spe', 'gen-spe-exp', 'gen-comp', 'gen-sans', 'techno'] as const) {
      expect(choixDuParcours(parcoursDuChoix(c, 'STMG'))).toBe(c)
    }
    expect(choixDuParcours(PARCOURS_VIDE)).toBe('')
  })
  it('exige la voie, puis la serie en technologique', () => {
    expect(erreurDeParcours('1ere', PARCOURS_VIDE)).toMatch(/voie/)
    expect(erreurDeParcours('Terminale', parcoursDuChoix('techno', null))).toMatch(/série/)
    expect(erreurDeParcours('Terminale', parcoursDuChoix('techno', 'STI2D'))).toBeNull()
  })
  it('dit honnetement ce que Racine suit', () => {
    expect(ceQueRacineSuit('Terminale', parcoursDuChoix('gen-spe', null))).toBe('Racine suit le programme de la spécialité maths.')
    expect(ceQueRacineSuit('Terminale', parcoursDuChoix('gen-comp', null))).toMatch(/^Les maths complémentaires viendront plus tard\. En attendant, Racine/)
    // 1re publiee (5 decembre 2026) : le parcours suivi est dit tel quel.
    expect(ceQueRacineSuit('1ere', parcoursDuChoix('gen-sans', null))).toMatch(/^Racine suit les maths de l’enseignement scientifique/)
    expect(ceQueRacineSuit('1ere', parcoursDuChoix('techno', 'STMG'))).toMatch(/^Racine suit les maths de la voie technologique/)
    expect(ceQueRacineSuit('Terminale', parcoursDuChoix('techno', 'STMG'))).toMatch(/celles de terminale viendront plus tard\.$/)
    for (const c of ['gen-sans', 'techno'] as const) {
      expect(ceQueRacineSuit('1ere', parcoursDuChoix(c, 'STMG'))).not.toMatch(/spécialité/)
    }
    expect(parcoursEnClair(parcoursDuChoix('techno', 'STMG'))).toBe('série STMG')
    expect(parcoursEnClair(parcoursDuChoix('gen-spe-exp', null))).toBe('spécialité maths et maths expertes')
  })
})
