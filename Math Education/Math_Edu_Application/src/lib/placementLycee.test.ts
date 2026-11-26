import { describe, expect, it } from 'vitest'

import { exercises, installerContenu, levelRank, mindmaps, skills } from '@/content'
import { answerPlacement, placementExercise, startPlacement, type PlacementState } from './placement'
import { classeEnClair } from './format'
import { ceQueRacineSuit, PARCOURS_VIDE } from './parcoursLycee'
import { rangDeLaClasse } from './grapheVues'
import type { PublicExercise, SchoolLevel, Skill } from '@/types/content'

// Eleves simules de 2nde, 1re et terminale (sprint L0b, PLAN_LYCEE.md §5).
// Le lycee n'est pas encore ecrit : on ajoute au contenu reel un petit
// lycee fictif (Fonctions en 2nde, puis Suites et Analyse en 1re et en
// terminale), pour verifier que le test d'entree et le graphe suivent seuls
// quand le vrai contenu arrivera. Ce fichier a son propre contenu installe :
// vitest isole chaque fichier de test.

function competence(id: string, domaine: string, nom: string, classe: SchoolLevel, prerequis: string[]): Skill {
  return {
    id,
    domain: domaine,
    domain_name: nom,
    label: `Notion ${id}`,
    description: 'Essai',
    prerequisites: prerequis,
    difficulty: 3,
    school_level: classe,
    validation_test: 'Essai',
    mastery_threshold: { required: 2, out_of: 3 },
    exercise_ids: [`EX-${id}-E-01`],
    mindmap_id: null,
  }
}

function exercice(skillId: string): PublicExercise {
  return {
    id: `EX-${skillId}-E-01`,
    skill_id: skillId,
    level: 'entrainement',
    type: 'texte',
    statement: 'Essai',
    image: null,
    hint: null,
    estimated_duration_s: 60,
    review_status: 'brouillon',
    programme_ref: null,
    answer_unit: null,
  }
}

const fonction3e = skills.find((s) => s.domain === 'J' && s.school_level === '3e') as Skill
const LYCEE: Skill[] = [
  competence('J901', 'J', 'Fonctions', '2nde', [fonction3e.id]),
  competence('M901', 'M', 'Suites', '1ere', ['J901']),
  competence('M902', 'M', 'Suites', 'Terminale', ['M901']),
  competence('N901', 'N', 'Analyse', '1ere', ['J901']),
  competence('N902', 'N', 'Analyse', 'Terminale', ['N901']),
]
installerContenu({
  skills: [...skills, ...LYCEE],
  exercises: [...exercises, ...LYCEE.map((s) => exercice(s.id))],
  mindmaps: [...mindmaps],
  flashcards: [],
  superExercises: [],
})

const classeDe = (id: string) => skills.find((s) => s.id === id)?.school_level as SchoolLevel

/** Le test jusqu'au bout, toujours juste ou toujours faux. */
function passer(classe: SchoolLevel, juste: boolean): PlacementState {
  let etat = startPlacement(classe)
  for (let garde = 0; !etat.done && garde < 100; garde++) etat = answerPlacement(etat, juste)
  return etat
}

describe('test d entree d un eleve de lycee', () => {
  for (const classe of ['2nde', '1ere', 'Terminale'] as SchoolLevel[]) {
    for (const juste of [true, false]) {
      it(`${classeEnClair(classe)}, ${juste ? 'toujours juste' : 'toujours faux'} : ni au-dessus de sa classe, ni plus de deux classes en dessous`, () => {
        const etat = passer(classe, juste)
        expect(etat.done).toBe(true)
        expect(etat.asked.length).toBeGreaterThan(0)
        for (const id of etat.asked) {
          const r = levelRank(classeDe(id))
          expect(r).toBeLessThanOrEqual(levelRank(classe))
          expect(r).toBeGreaterThanOrEqual(levelRank(classe) - 2)
          expect(placementExercise(id)).not.toBeNull()
        }
        // Rien n'est juge acquis au-dessus de sa classe, ni une competence ratee.
        // (Ce qui est loin sous la fenetre est suppose acquis : regle de C4.)
        for (const id of etat.mastered) expect(levelRank(classeDe(id))).toBeLessThanOrEqual(levelRank(classe))
        for (const id of etat.failed) expect(etat.mastered).not.toContain(id)
      })
    }
  }

  it('en terminale, commence l Analyse en 1re puis monte a sa classe', () => {
    let etat = startPlacement('Terminale')
    expect(etat.rang).toBe(levelRank('Terminale'))
    for (let garde = 0; etat.current && !etat.current.startsWith('N') && garde < 50; garde++) {
      etat = answerPlacement(etat, true)
    }
    expect(etat.current).toBe('N901')
    etat = answerPlacement(etat, true)
    expect(etat.current).toBe('N902')
  })

  it('en 2nde, interroge des notions de sa classe, jamais la 1re', () => {
    // Depuis le pilote L1 (26 novembre 2026), la 2nde a ses vraies notions :
    // le test les interroge, la notion fictive J901 n'est plus la seule.
    const etat = passer('2nde', true)
    const deLaClasse = (id: string) => (skills.find((s) => s.id === id)?.school_level ?? (id === 'J901' ? '2nde' : null)) === '2nde'
    expect(etat.asked.some(deLaClasse)).toBe(true)
    expect(etat.asked.some((id) => id.startsWith('M') || id.startsWith('N'))).toBe(false)
  })

  it('dessine la terminale a son rang quand elle a du contenu', () => {
    expect(rangDeLaClasse('Terminale')).toBe(levelRank('Terminale'))
  })
})

describe('libellés de classe du lycée', () => {
  it('écrit 1re, et dit que Racine suit la spécialité en 1re et en terminale', () => {
    expect(classeEnClair('1ere')).toBe('1re')
    expect(classeEnClair('Terminale')).toBe('Terminale')
    expect(ceQueRacineSuit('2nde', PARCOURS_VIDE)).toBeUndefined()
    expect(ceQueRacineSuit('1ere', PARCOURS_VIDE)).toMatch(/spécialité maths/)
    expect(ceQueRacineSuit('Terminale', PARCOURS_VIDE)).toMatch(/spécialité maths/)
  })
})
