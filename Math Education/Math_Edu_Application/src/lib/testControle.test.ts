import { describe, expect, it } from 'vitest'

import { getSkill } from '@/content'
import { chapitresApresTest, demarrerTest, prochaineQuestion, QUESTIONS_DU_TEST, repondre, resultatDuTest, type EtatTest } from './testControle'

// Un controle de 4e sur les fractions : le chapitre de 4e (MM-C-06) et
// l'addition de 5e (MM-C-05), avec de vraies competences du DAG.
const CONTROLE = { chapitres: ['MM-C-06', 'MM-C-05'], competences: ['C015', 'C036', 'C037', 'C013', 'C033'] }

function jouer(e: EtatTest, reponses: (id: string) => boolean): EtatTest {
  let etat = e
  for (let q = prochaineQuestion(etat); q; q = prochaineQuestion(etat)) etat = repondre(etat, q.skillId, reponses(q.skillId), {})
  return etat
}

describe('le test du contrôle', () => {
  it('alterne les chapitres et commence par le plus exigeant', () => {
    const e = demarrerTest(CONTROLE)
    const q1 = prochaineQuestion(e)!
    expect(q1.chapitre).toBe('MM-C-06')
    expect(getSkill(q1.skillId)?.school_level).toBe('4e')
    const q2 = prochaineQuestion(repondre(e, q1.skillId, true, {}))!
    expect(q2.chapitre).toBe('MM-C-05')
  })

  it('descend sur les prérequis après une erreur', () => {
    let e = demarrerTest({ chapitres: ['MM-C-05'], competences: ['C013'] })
    e = repondre(e, 'C013', false, {})
    const suivante = prochaineQuestion(e)!
    expect(getSkill('C013')?.prerequisites).toContain(suivante.skillId)
  })

  it('ne repose pas ce qui est sous une réussite', () => {
    const fin = jouer(demarrerTest(CONTROLE), () => true)
    // C036 (enchaîner les opérations) repose sur C013 : réussie, C013 n'est plus demandée.
    expect(fin.posees.map((p) => p.skillId)).not.toContain('C013')
  })

  it('pose quinze questions au plus, en descendant jusqu’à la racine', () => {
    const fin = jouer(demarrerTest(CONTROLE), () => false)
    expect(fin.posees.length).toBe(QUESTIONS_DU_TEST)
    const r = resultatDuTest(fin)
    expect(r.reussies).toEqual([])
    expect(r.racines.length).toBeGreaterThan(0)
    // Une racine n'a aucun prérequis raté pendant le test.
    for (const id of r.racines) {
      expect(getSkill(id)?.prerequisites.some((p) => r.ratees.includes(p))).toBe(false)
    }
  })

  it('dit pour chaque chapitre s’il est prêt ou ce qu’il reste à débloquer', () => {
    const r = { reussies: ['C015', 'C036', 'C037'], ratees: ['C013', 'C011'], racines: ['C011'] }
    const parChapitre = chapitresApresTest(CONTROLE, r)
    expect(parChapitre.find((c) => c.chapitre === 'MM-C-06')?.etat).toBe('pret')
    expect(parChapitre.find((c) => c.chapitre === 'MM-C-05')).toEqual({ chapitre: 'MM-C-05', etat: 'debloquer', aDebloquer: 1 })
  })
})
