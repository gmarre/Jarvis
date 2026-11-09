import { describe, expect, it } from 'vitest'

import { getSkill, levelRank, skills } from '@/content'
import {
  answerPlacement,
  choixGraine,
  deduireAcquises,
  pickObjectif,
  placementExercise,
  QUESTIONS_PAR_DOMAINE,
  rejouerPositionnement,
  startPlacement,
  type PlacementState,
} from './placement'
import type { SchoolLevel } from '@/types/content'

// Test d'entree par domaine (sprint C4, decision de Gauthier du 26 octobre
// 2026), sur le contenu reel. Les regles a tenir, pour chaque classe :
//   - une question au moins, deux au plus, par domaine teste ;
//   - jamais plus de deux classes sous celle de l'eleve, jamais au-dessus ;
//   - premiere question d'un domaine : la classe d'en dessous quand elle
//     existe ; juste, on monte a sa classe ; faux, on descend d'une classe ;
//   - une competence ratee n'est jamais jugee acquise, ni ce qui en depend.

const CLASSES: SchoolLevel[] = ['CP', 'CE1', 'CE2', 'CM1', 'CM2', '6e', '5e', '4e', '3e']
type Strategie = 'toujours juste' | 'toujours faux' | 'alterne'
const STRATEGIES: Strategie[] = ['toujours juste', 'toujours faux', 'alterne']

const rang = (id: string) => levelRank(getSkill(id)?.school_level ?? 'CP')
const domaine = (id: string) => getSkill(id)?.domain

function derouler(classe: SchoolLevel, strategie: Strategie) {
  let state: PlacementState = startPlacement(classe)
  const reponses: { skillId: string; juste: boolean }[] = []
  while (!state.done && state.current) {
    expect(placementExercise(state.current)).not.toBeNull()
    const juste = strategie === 'toujours juste' ? true : strategie === 'toujours faux' ? false : reponses.length % 2 === 0
    reponses.push({ skillId: state.current, juste })
    state = answerPlacement(state, juste)
    expect(reponses.length).toBeLessThanOrEqual(state.maxQuestions)
  }
  return { state, reponses }
}

const cas = CLASSES.flatMap((classe) => STRATEGIES.map((strategie) => ({ classe, strategie })))

describe('test d entree par domaine', () => {
  it.each(cas)('$classe, $strategie : une ou deux questions par domaine, dans la fenetre', ({ classe, strategie }) => {
    const { state, reponses } = derouler(classe, strategie)
    const r = levelRank(classe)

    expect(state.done).toBe(true)
    expect(state.domaines.length).toBeGreaterThan(0)
    for (const d of state.domaines) {
      const n = reponses.filter((q) => domaine(q.skillId) === d).length
      expect(n).toBeGreaterThanOrEqual(1)
      expect(n).toBeLessThanOrEqual(QUESTIONS_PAR_DOMAINE)
    }
    for (const q of reponses) {
      expect(rang(q.skillId)).toBeGreaterThanOrEqual(r - 2)
      expect(rang(q.skillId)).toBeLessThanOrEqual(r)
    }
    expect(new Set(state.asked).size).toBe(state.asked.length)
  })

  it.each(cas)('$classe, $strategie : rien de rate n est juge acquis', ({ classe, strategie }) => {
    const { state } = derouler(classe, strategie)
    for (const id of state.failed) {
      if (state.correct.includes(id)) continue
      expect(state.mastered).not.toContain(id)
    }
    for (const id of state.correct) expect(state.mastered).toContain(id)
  })

  it('un 6e commence au CM2, monte en 6e quand c est juste, descend au CM1 quand c est faux', () => {
    expect(getSkill(startPlacement('6e').current as string)?.school_level).toBe('CM2')
    // La geometrie a du CM1, du CM2 et du 6e : on y avance en repondant juste.
    let debut = startPlacement('6e')
    while (debut.current && domaine(debut.current) !== 'G') debut = answerPlacement(debut, true)
    expect(getSkill(debut.current as string)?.school_level).toBe('CM2')

    const juste = answerPlacement(debut, true)
    expect(domaine(juste.current as string)).toBe(domaine(debut.current as string))
    expect(getSkill(juste.current as string)?.school_level).toBe('6e')

    const faux = answerPlacement(debut, false)
    expect(domaine(faux.current as string)).toBe(domaine(debut.current as string))
    expect(getSkill(faux.current as string)?.school_level).toBe('CM1')
  })

  it('un 6e qui rate tout ne voit jamais de question de CP, CE1 ou CE2', () => {
    const { reponses } = derouler('6e', 'toujours faux')
    for (const q of reponses) expect(['CP', 'CE1', 'CE2']).not.toContain(getSkill(q.skillId)?.school_level)
  })

  it('un 6e qui rate tout garde comme acquis ce qui est sous ses questions', () => {
    const { state } = derouler('6e', 'toujours faux')
    // Le CP de numeration est sous tout le reste : suppose acquis.
    const cpNumeration = skills.find((s) => s.domain === 'A' && s.school_level === 'CP')
    expect(cpNumeration && state.mastered.includes(cpNumeration.id)).toBe(true)
  })

  it('un CP commence a sa classe, faute de classe en dessous', () => {
    const debut = startPlacement('CP')
    expect(getSkill(debut.current as string)?.school_level).toBe('CP')
  })

  it('pose une premiere question meme sans classe renseignee', () => {
    const debut = startPlacement(null)
    expect(debut.current).not.toBeNull()
  })
})

/** Prerequis, directs ou non, et dependants d'une competence, sur le contenu reel. */
function fermeture(id: string, sens: 'bas' | 'haut'): Set<string> {
  const vus = new Set<string>()
  const file = [id]
  while (file.length > 0) {
    const courant = file.shift() as string
    const voisins =
      sens === 'bas'
        ? (getSkill(courant)?.prerequisites ?? [])
        : skills.filter((s) => s.prerequisites.includes(courant)).map((s) => s.id)
    for (const v of voisins) if (!vus.has(v)) { vus.add(v); file.push(v) }
  }
  return vus
}

describe('le meme chemin du graphe (revue C4, P8 et P10)', () => {
  it.each(cas)('$classe, $strategie : la seconde question suit la premiere quand un chemin existe', ({ classe, strategie }) => {
    const { reponses } = derouler(classe, strategie)
    const r = levelRank(classe)
    for (let i = 0; i + 1 < reponses.length; i++) {
      const premiere = reponses[i]
      const seconde = reponses[i + 1]
      if (domaine(premiere.skillId) !== domaine(seconde.skillId)) continue
      const d = domaine(premiere.skillId)
      const sens = premiere.juste ? 'haut' : 'bas'
      const chemin = fermeture(premiere.skillId, sens)
      // Un candidat sur le chemin existait-il dans la fenetre permise ?
      const rangs = premiere.juste ? [r] : [rang(premiere.skillId) - 1, rang(premiere.skillId) - 2].filter((x) => x >= r - 2)
      const possible = skills.some(
        (s) => s.domain === d && chemin.has(s.id) && rangs.includes(levelRank(s.school_level)) && placementExercise(s.id) !== null,
      )
      if (possible) expect(chemin.has(seconde.skillId)).toBe(true)
      i += 1
    }
  })
})

describe('deduireAcquises', () => {
  it('dans un domaine teste, tout ce qui est sous la question la plus basse est suppose acquis', () => {
    const sixieme = skills.find((s) => s.domain === 'G' && s.school_level === '6e')
    if (!sixieme) throw new Error('Pas de geometrie de 6e')
    const acquises = deduireAcquises([sixieme.id], [sixieme.id], [])
    for (const s of skills.filter((x) => x.domain === 'G' && levelRank(x.school_level) < levelRank('6e'))) {
      expect(acquises).toContain(s.id)
    }
  })

  it('une reponse juste a un exercice deja vu ne prouve rien', () => {
    const debut = startPlacement('6e', [])
    const exo = placementExercise(debut.current as string)
    if (!exo) throw new Error('Pas d exercice')
    const dejaVu = { ...debut, vus: [exo.id] }
    const apres = answerPlacement(dejaVu, true, exo.id)
    expect(apres.correct).not.toContain(debut.current)
    expect(apres.asked).toContain(debut.current)
  })

  it('le test pose de preference un exercice jamais vu', () => {
    const debut = startPlacement('6e', [])
    const id = debut.current as string
    const premier = placementExercise(id)
    if (!premier) throw new Error('Pas d exercice')
    const autre = placementExercise(id, [premier.id])
    expect(autre?.id).not.toBe(premier.id)
  })

  const avecPrerequis = skills.find((s) => s.prerequisites.length > 0 && s.school_level === '6e')

  it('une reussite valide la competence et ses prerequis', () => {
    if (!avecPrerequis) throw new Error('Aucune competence de 6e avec prerequis')
    const acquises = deduireAcquises([avecPrerequis.id], [avecPrerequis.id], [])
    expect(acquises).toContain(avecPrerequis.id)
    for (const p of avecPrerequis.prerequisites) expect(acquises).toContain(p)
  })

  it('un echec garde ses prerequis supposes acquis, mais pas lui-meme', () => {
    if (!avecPrerequis) throw new Error('Aucune competence de 6e avec prerequis')
    const acquises = deduireAcquises([avecPrerequis.id], [], [avecPrerequis.id])
    expect(acquises).not.toContain(avecPrerequis.id)
    for (const p of avecPrerequis.prerequisites) expect(acquises).toContain(p)
  })

  it('un prerequis rate bloque ce qui en depend', () => {
    if (!avecPrerequis) throw new Error('Aucune competence de 6e avec prerequis')
    const [p] = avecPrerequis.prerequisites
    const acquises = deduireAcquises([avecPrerequis.id, p], [], [avecPrerequis.id, p])
    expect(acquises).not.toContain(p)
    expect(acquises).not.toContain(avecPrerequis.id)
  })
})

describe('pickObjectif', () => {
  it('vise une competence de la classe de l eleve, pas deja acquise', () => {
    const { state } = derouler('6e', 'alterne')
    const objectif = pickObjectif(state.mastered, '6e')
    expect(objectif).not.toBeNull()
    expect(state.mastered).not.toContain(objectif)
    expect(levelRank(getSkill(objectif as string)?.school_level ?? 'CP')).toBeLessThanOrEqual(levelRank('6e'))
  })
})

describe('rejouerPositionnement', () => {
  it('retrouve exactement l etat du test a partir des reponses gardees par le serveur', () => {
    let state = startPlacement('6e')
    const reponses = []
    for (let i = 0; i < 5 && state.current; i++) {
      const exercice = placementExercise(state.current, state.vus)!
      const juste = i % 2 === 0
      reponses.push({ exercise_id: exercice.id, skill_id: state.current, juste })
      state = answerPlacement(state, juste, exercice.id)
    }
    const rejoue = rejouerPositionnement('6e', [], reponses)
    expect(rejoue?.state).toEqual(state)
    expect(rejoue?.trace.map((t) => t.correct)).toEqual([true, false, true, false, true])
  })

  it('refuse des reponses qui ne suivent pas le deroule du test', () => {
    const autre = skills.find((s) => s.id !== startPlacement('6e').current)!
    expect(rejouerPositionnement('6e', [], [{ exercise_id: 'EX-A001-D-01', skill_id: autre.id, juste: true }])).toBeNull()
  })
})

// Retours de Gauthier du 9 novembre 2026 : le test d'entree etait toujours le
// meme. La graine (debut de la session) le fait varier, sans casser la reprise.
describe('variation du test par la graine', () => {
  function questions(niveau: SchoolLevel, graine: string): string[] {
    let state = startPlacement(niveau, [], graine)
    const posees: string[] = []
    for (let i = 0; i < 40 && state.current; i++) {
      const exercice = placementExercise(state.current, state.vus, state.graine)!
      posees.push(exercice.id)
      state = answerPlacement(state, i % 2 === 0, exercice.id)
    }
    return posees
  }

  it('choixGraine est stable, et sans graine rend le dernier element', () => {
    expect(choixGraine(['a', 'b', 'c'], undefined, 'x')).toBe('c')
    expect(choixGraine(['a', 'b', 'c'], 'g1', 'x')).toBe(choixGraine(['a', 'b', 'c'], 'g1', 'x'))
    expect(choixGraine([], 'g1', 'x')).toBeUndefined()
  })

  it('deux sessions posent des questions differentes, une meme session les memes', () => {
    for (const niveau of ['CM1', '6e', '4e'] as SchoolLevel[]) {
      const a = questions(niveau, '2026-11-09T10:00:00.000Z')
      expect(questions(niveau, '2026-11-09T10:00:00.000Z')).toEqual(a)
      const graines = ['2026-11-09T11:00:00.000Z', '2026-11-10T08:30:00.000Z', '2026-11-12T17:45:12.000Z']
      expect(graines.some((g) => questions(niveau, g).join() !== a.join())).toBe(true)
    }
  })

  it('garde les regles du test : deux questions au plus par domaine, rien sous le plancher', () => {
    for (const g of ['g1', 'g2', 'g3', 'g4']) {
      let state = startPlacement('5e', [], g)
      while (state.current) {
        expect(rang(state.current)).toBeGreaterThanOrEqual(levelRank('5e') - 2)
        expect(rang(state.current)).toBeLessThanOrEqual(levelRank('5e'))
        const exercice = placementExercise(state.current, state.vus, state.graine)!
        expect(exercice).not.toBeNull()
        state = answerPlacement(state, false, exercice.id)
      }
      const parDomaine = new Map<string, number>()
      for (const id of state.asked) parDomaine.set(domaine(id)!, (parDomaine.get(domaine(id)!) ?? 0) + 1)
      for (const n of parDomaine.values()) expect(n).toBeLessThanOrEqual(QUESTIONS_PAR_DOMAINE)
    }
  })

  it('la reprise depuis le serveur retombe sur le meme test avec la meme graine', () => {
    const graine = '2026-11-09T10:00:00.000Z'
    let state = startPlacement('6e', [], graine)
    const reponses = []
    for (let i = 0; i < 5 && state.current; i++) {
      const exercice = placementExercise(state.current, state.vus, state.graine)!
      reponses.push({ exercise_id: exercice.id, skill_id: state.current, juste: i % 2 === 1 })
      state = answerPlacement(state, i % 2 === 1, exercice.id)
    }
    expect(rejouerPositionnement('6e', [], reponses, graine)?.state).toEqual(state)
  })
})
