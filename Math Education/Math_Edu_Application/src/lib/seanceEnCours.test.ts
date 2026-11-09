import { describe, expect, it, vi } from 'vitest'

import { ecrireSeance, lireSeance, marquerFaite, nouvelleSeance, suiteDeSeance } from './seanceEnCours'

const LUNDI = new Date(2026, 10, 9, 17)
const ETAPES = [
  { quoi: 'Rappel', adresse: '/exercice/A010' },
  { quoi: 'La leçon', adresse: '/cartes/MM-C-02' },
  { quoi: '3 cartes défi', adresse: '/defi/C006' },
  { quoi: '6 exercices', adresse: '/exercice/C006' },
]

describe('la séance en cours', () => {
  it('avance étape par étape et dit la suite', () => {
    let s = nouvelleSeance(ETAPES, LUNDI)
    expect(suiteDeSeance(s)).toEqual({ etape: ETAPES[0], rang: 1, total: 4 })
    s = marquerFaite(s, '/exercice/A010')
    s = marquerFaite(s, '/cartes/MM-C-02')
    expect(suiteDeSeance(s)?.etape.quoi).toBe('3 cartes défi')
    s = marquerFaite(s, '/defi/C006?seance=1')
    s = marquerFaite(s, '/exercice/C006')
    expect(suiteDeSeance(s)).toBeNull()
  })

  it('ignore un écran hors séance, et compte les étapes sautées', () => {
    const s = nouvelleSeance(ETAPES, LUNDI)
    expect(marquerFaite(s, '/exercice/B052')).toBe(s)
    // L'élève est allé droit aux exercices : tout ce qui précède est compté.
    expect(marquerFaite(s, '/exercice/C006').faites).toBe(4)
  })

  it('ne garde la séance que le jour même', () => {
    // Un stockage de session minimal : les tests tournent sans navigateur.
    const memoire = new Map<string, string>()
    vi.stubGlobal('window', {
      sessionStorage: {
        getItem: (k: string) => memoire.get(k) ?? null,
        setItem: (k: string, v: string) => void memoire.set(k, v),
        removeItem: (k: string) => void memoire.delete(k),
      },
    })
    ecrireSeance(nouvelleSeance(ETAPES, LUNDI))
    expect(lireSeance(LUNDI)?.etapes.length).toBe(4)
    expect(lireSeance(new Date(2026, 10, 10, 9))).toBeNull()
    ecrireSeance(null)
    expect(lireSeance(LUNDI)).toBeNull()
    vi.unstubAllGlobals()
  })
})
