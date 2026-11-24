import { describe, expect, it } from 'vitest'

import { autrementApresErreurs } from './leconEnCartes'
import type { Autrement } from '@/types/content'

const a = (id: string, methode: Autrement['methode']): Autrement => ({ id, idee: 'i', methode, titre: id, texte: '…', review_status: 'relu_agent' })

const LECONS = [
  { id: 'MM-1', title: 'Fractions', skill_ids: ['C001', 'C002'], autrement: [a('cherche', 'probleme_ouvert'), a('img', 'image'), a('bar', 'barres')] },
  { id: 'MM-2', title: 'Durées', skill_ids: ['P014'], autrement: [] },
]

describe('« Voir autrement » après deux erreurs (R8)', () => {
  it('prend la méthode de l’exercice quand la leçon l’a', () => {
    expect(autrementApresErreurs(LECONS, 'C002', 'barres')).toMatchObject({ autrement: { id: 'bar' }, mindmapId: 'MM-1', lecon: 'Fractions' })
  })
  it('sinon la première explication, jamais un « Cherche d’abord »', () => {
    expect(autrementApresErreurs(LECONS, 'C001', 'mots')?.autrement.id).toBe('img')
    expect(autrementApresErreurs(LECONS, 'C001', null)?.autrement.id).toBe('img')
  })
  it('rien quand la leçon n’a pas d’explication, ou qu’aucune leçon ne contient la compétence', () => {
    expect(autrementApresErreurs(LECONS, 'P014')).toBeNull()
    expect(autrementApresErreurs(LECONS, 'Z999')).toBeNull()
  })
})
