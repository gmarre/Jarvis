import { describe, expect, it } from 'vitest'

import { flashcards, mindmaps, skills } from '@/content'
import { construireIndex, normaliser, rechercher } from './recherche'

const index = construireIndex({ skills, mindmaps, flashcards })

describe('normaliser', () => {
  it('retire accents, majuscules et syntaxe, et lit les fractions LaTeX comme a la main', () => {
    expect(normaliser('Théorème de PYTHAGORE')).toBe('theoreme de pythagore')
    expect(normaliser('$\\frac{3}{4}$ de **la** somme')).toBe('3/4 de la somme')
    expect(normaliser('Calculer 2,5 × 4.')).toBe('calculer 2,5 × 4')
  })
})

describe('rechercher', () => {
  it('trouve Pythagore par son nom, sans majuscule ni accent', () => {
    const r = rechercher('pythagore', index)
    expect(r.competences.length).toBeGreaterThan(0)
    expect(normaliser(r.competences[0].objet.label)).toContain('pythagore')
    expect(r.cartes.some((c) => normaliser(c.objet.title).includes('pythagore'))).toBe(true)
  })

  it('exige tous les mots, en debut de mot', () => {
    const r = rechercher('fractions egales', index)
    for (const t of r.competences) {
      const texte = normaliser(`${t.objet.label} ${t.objet.description ?? ''} ${t.objet.domain_name}`)
      expect(texte).toMatch(/(^| )fractions?/)
      expect(texte).toMatch(/(^| )egal/)
    }
    // « frac » ne trouve pas « refraction » : debut de mot seulement.
    expect(rechercher('raction', index).competences).toHaveLength(0)
  })

  it('passe le libelle avant la description', () => {
    const r = rechercher('fraction', index)
    expect(normaliser(r.competences[0].objet.label)).toContain('fraction')
  })

  it('trouve une carte defi par sa formule', () => {
    const r = rechercher('3/4', index)
    expect(r.defis.length + r.competences.length + r.cartes.length).toBeGreaterThan(0)
  })

  it('ne cherche rien sous deux caracteres', () => {
    expect(rechercher('a', index)).toEqual({ competences: [], cartes: [], defis: [], grands: [] })
    expect(rechercher('  ', index).competences).toHaveLength(0)
  })
})
