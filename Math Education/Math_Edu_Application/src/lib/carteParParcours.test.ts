import { describe, expect, it } from 'vitest'

import { carteDuParcours } from './carteParParcours'
import type { Autrement, Mindmap } from '@/types/content'

// Decision du 4 decembre 2026 : l'eleve de 1re ne lit que les parties de son parcours.

const autrement = (id: string, idee: string): Autrement =>
  ({ id, idee, methode: 'mots', titre: id, texte: '', review_status: 'brouillon' }) as Autrement

const carte: Mindmap = {
  id: 'MM-T-01',
  title: 'Essai',
  domain: 'M',
  skill_ids: ['A1', 'B1', 'C1'],
  school_levels: ['1ere'],
  review_status: 'brouillon',
  programme_ref: null,
  markdown: [
    '# Essai',
    '## Partie A (1re)',
    '### Définition : a',
    '## Partie B (1re)',
    '### Propriété : b',
    '#### détail de b',
    '## Partie C (1re)',
    '### Méthode : c',
  ].join('\n'),
  autrement: [autrement('X1', 'Définition : a'), autrement('X2', 'Propriété : b'), autrement('X3', 'Partie C')],
}

describe('carteDuParcours', () => {
  it('rend la carte telle quelle quand tout est visible', () => {
    expect(carteDuParcours(carte, () => true)).toBe(carte)
  })

  it('rend null quand aucune competence de la carte n’est du parcours', () => {
    expect(carteDuParcours(carte, () => false)).toBeNull()
  })

  it('retire les parties masquees, leurs competences et leurs explications', () => {
    const vue = carteDuParcours(carte, (id) => id !== 'B1')!
    expect(vue.skill_ids).toEqual(['A1', 'C1'])
    expect(vue.markdown).toBe(
      ['# Essai', '## Partie A (1re)', '### Définition : a', '## Partie C (1re)', '### Méthode : c'].join('\n'),
    )
    expect(vue.autrement?.map((a) => a.id)).toEqual(['X1', 'X3'])
    // La carte installee n'est pas modifiee.
    expect(carte.skill_ids).toEqual(['A1', 'B1', 'C1'])
  })

  it('garde une partie en plus (« Erreurs à éviter »), qui ne porte aucune competence', () => {
    const avecFin = { ...carte, markdown: carte.markdown + '\n## Erreurs à éviter\n### Erreur : z' }
    const vue = carteDuParcours(avecFin, (id) => id === 'A1')!
    expect(vue.markdown).toBe(['# Essai', '## Partie A (1re)', '### Définition : a', '## Erreurs à éviter', '### Erreur : z'].join('\n'))
  })
})
