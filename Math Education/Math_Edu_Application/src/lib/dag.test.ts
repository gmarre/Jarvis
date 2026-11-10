import { describe, expect, it } from 'vitest'

import { domains, getExercisesForSkill, levelRank, skills } from '@/content'
import {
  REVIEW_INTERVALS_DAYS,
  applyAttempt,
  domainProgress,
  emptyProgress,
  fenetreDuChemin,
  findPrimaryRootGap,
  findRootGaps,
  isExercisable,
  nextReviewDate,
  overallProgress,
  statusOf,
  type ProgressMap,
} from './dag'

// Le moteur de progression est la brique differenciante du produit. Trois
// regles, et ces tests les verrouillent : deblocage par les prerequis, seuil de
// maitrise sur fenetre glissante, redescente en cas d'echec repete.

function masteredMap(ids: string[]): ProgressMap {
  const progress: ProgressMap = {}
  for (const id of ids) {
    progress[id] = { ...emptyProgress(id), status: 'mastered' }
  }
  return progress
}

/** Une competence qui a des prerequis et des exercices : le cas utile a tester. */
function skillWithPrerequisites() {
  const found = skills.find(
    (skill) => skill.prerequisites.length > 0 && getExercisesForSkill(skill.id).length > 0,
  )
  if (!found) throw new Error('Le contenu ne contient aucune competence testable a prerequis')
  return found
}

describe('statusOf', () => {
  it('verrouille tant qu un prerequis manque', () => {
    const skill = skillWithPrerequisites()
    expect(statusOf({}, skill.id)).toBe('locked')
  })

  it('ouvre quand tous les prerequis sont acquis', () => {
    const skill = skillWithPrerequisites()
    expect(statusOf(masteredMap(skill.prerequisites), skill.id)).toBe('available')
  })

  it('deduit le verrouillage au lieu de le stocker', () => {
    const skill = skillWithPrerequisites()
    // Un statut perime en base ne doit pas survivre a une correction du DAG.
    const stale: ProgressMap = { [skill.id]: { ...emptyProgress(skill.id), status: 'available' } }
    expect(statusOf(stale, skill.id)).toBe('locked')
  })
})

describe('applyAttempt', () => {
  const skill = skillWithPrerequisites()
  const base = masteredMap(skill.prerequisites)
  const { out_of: outOf } = skill.mastery_threshold
  const exos = getExercisesForSkill(skill.id).map((e) => e.id)
  const maitrise = exos.find((id) => /-M-/.test(id)) as string
  const autre = exos.find((id) => !/-M-/.test(id)) as string

  it('acquiert la competence avec deux exercices differents dont un de maitrise', () => {
    const premier = applyAttempt(base, skill.id, autre, true)
    expect(premier.justMastered).toBe(false)
    expect(premier.progress.niveau).toBe(1)
    const progress = { ...base, [skill.id]: premier.progress }
    const second = applyAttempt(progress, skill.id, maitrise, true)

    expect(second.justMastered).toBe(true)
    expect(second.progress.status).toBe('mastered')
    expect(second.progress.niveau).toBe(4)
    expect(second.progress.prochain_controle).not.toBeNull()
    // La carte mentale entre en relecture espacee.
    expect(second.progress.review_box).toBe(1)
    expect(second.progress.next_review_at).not.toBeNull()
  })

  it('ne valide pas avec le meme exercice reussi deux fois', () => {
    const premier = applyAttempt(base, skill.id, maitrise, true)
    const second = applyAttempt({ ...base, [skill.id]: premier.progress }, skill.id, maitrise, true)
    expect(second.justMastered).toBe(false)
    expect(second.progress.status).toBe('in_progress')
  })

  it('un controle rate deux fois rouvre une competence acquise (seconde chance, D3)', () => {
    const acquise = applyAttempt(
      { ...base, [skill.id]: applyAttempt(base, skill.id, autre, true).progress },
      skill.id,
      maitrise,
      true,
    ).progress
    const echeance = new Date(new Date(acquise.prochain_controle as string).getTime() + 3600_000)
    const premiere = applyAttempt({ ...base, [skill.id]: acquise }, skill.id, autre, false, echeance)
    expect(premiere.controle).toBe('seconde_chance')
    expect(premiere.progress.niveau).toBe(4)
    const rate = applyAttempt({ ...base, [skill.id]: premiere.progress }, skill.id, maitrise, false, echeance, undefined, null, {
      juste: false,
      created_at: echeance.toISOString(),
    })

    expect(rate.controle).toBe('rate')
    expect(rate.progress.niveau).toBe(3)
    expect(rate.progress.status).toBe('in_progress')
    expect(rate.shouldDescend).toBe(false)
  })

  it('propose de redescendre apres une fenetre pleine sans aucune reussite', () => {
    let progress: ProgressMap = {}
    let outcome = applyAttempt(progress, skill.id, autre, false)

    for (let i = 1; i < outOf; i += 1) {
      progress = { ...progress, [skill.id]: outcome.progress }
      outcome = applyAttempt(progress, skill.id, autre, false)
    }

    expect(outcome.shouldDescend).toBe(true)
    expect(outcome.descendTo.length).toBeGreaterThan(0)
  })

  it('ne propose pas de redescendre quand tous les prerequis sont acquis', () => {
    // Il n'y a nulle part ou aller : la competence est juste difficile.
    let progress = base
    let outcome = applyAttempt(progress, skill.id, autre, false)

    for (let i = 1; i < outOf; i += 1) {
      progress = { ...progress, [skill.id]: outcome.progress }
      outcome = applyAttempt(progress, skill.id, autre, false)
    }

    expect(outcome.shouldDescend).toBe(false)
    expect(outcome.descendTo).toHaveLength(0)
  })
})

describe('nextReviewDate', () => {
  it('suit le rythme de Leitner J+1, J+3, J+7, J+21', () => {
    const from = new Date('2026-09-27T10:00:00.000Z')

    REVIEW_INTERVALS_DAYS.forEach((days, index) => {
      const date = nextReviewDate(index + 1, from)
      const ecart = Math.round((date.getTime() - from.getTime()) / 86400000)
      expect(ecart).toBeGreaterThanOrEqual(days - 1)
      expect(ecart).toBeLessThanOrEqual(days)
    })
  })

  it('borne les rangs hors plage au lieu de produire une date invalide', () => {
    expect(Number.isNaN(nextReviewDate(0).getTime())).toBe(false)
    expect(Number.isNaN(nextReviewDate(99).getTime())).toBe(false)
  })
})

describe('findPrimaryRootGap', () => {
  it('ne rend jamais une competence sans exercice', () => {
    // Regression : la priorite du jour pouvait annoncer "0 exercices" puis
    // ouvrir un ecran vide.
    for (const skill of skills) {
      const priority = findPrimaryRootGap({}, skill.id)
      if (priority) expect(isExercisable(priority)).toBe(true)
    }
  })

  it('rend null plutot qu une lacune inexercable', () => {
    const sansExercice = skills.find((skill) => !isExercisable(skill.id))
    if (!sansExercice) return

    const gaps = findRootGaps({}, sansExercice.id)
    if (!gaps.some(isExercisable)) {
      expect(findPrimaryRootGap({}, sansExercice.id)).toBeNull()
    }
  })

  it('ne rend rien quand tout est maitrise', () => {
    const progress = masteredMap(skills.map((skill) => skill.id))
    for (const skill of skills) {
      expect(findPrimaryRootGap(progress, skill.id)).toBeNull()
    }
  })
})

describe('fenetreDuChemin (sprint C2)', () => {
  const etape = (n: number, status: 'mastered' | 'available' | 'locked', isTarget = false) => ({ n, status, isTarget })
  const long = [etape(0, 'mastered'), ...Array.from({ length: 40 }, (_, k) => etape(k + 1, k === 0 ? 'available' : 'locked')), etape(41, 'locked', true)]

  it('montre le dernier acquis, l etape en cours, les 5 suivantes et l objectif', () => {
    const f = fenetreDuChemin(long)
    expect(f.tete.map((e) => e.n)).toEqual([0, 1, 2, 3, 4, 5, 6])
    expect(f.cachees).toHaveLength(34)
    expect(f.fin.map((e) => e.n)).toEqual([41])
  })

  it('ne replie rien quand il resterait une ou deux etapes a cacher', () => {
    const court = long.slice(0, 9).concat(etape(41, 'locked', true))
    expect(fenetreDuChemin(court)).toEqual({ tete: court, cachees: [], fin: [] })
  })

  it('suit l etape en cours quand l eleve avance', () => {
    const avance = long.map((e) => (e.n <= 20 ? { ...e, status: 'mastered' as const } : e))
    const f = fenetreDuChemin(avance)
    expect(f.tete[0].n).toBe(20)
    expect(f.tete[1].n).toBe(21)
  })
})

describe('overallProgress', () => {
  it("se mesure sur la seule classe demandee", () => {
    const sixieme = skills.filter((s) => s.school_level === '6e')
    const ids = domains.map((d) => d.id)
    const progress = masteredMap(sixieme.slice(0, 3).map((s) => s.id))
    const classe = overallProgress(progress, ids, '6e')
    expect(classe.total).toBe(sixieme.length)
    expect(classe.mastered).toBe(3)
    expect(overallProgress(progress, ids).total).toBe(skills.length)
  })
})

describe('domainProgress jusqu’a une classe', () => {
  it('compte toutes les classes jusqu’a la sienne, jamais au-dela', () => {
    const domaine = skills[0].domain
    const seule = domainProgress({}, domaine, 'CM2')
    const jusqua = domainProgress({}, domaine, 'CM2', true)
    const tout = domainProgress({}, domaine)
    expect(jusqua.total).toBeGreaterThanOrEqual(seule.total)
    expect(jusqua.total).toBeLessThanOrEqual(tout.total)
    const attendu = skills.filter((s) => s.domain === domaine && levelRank(s.school_level) <= levelRank('CM2')).length
    expect(jusqua.total).toBe(attendu)
  })
})
