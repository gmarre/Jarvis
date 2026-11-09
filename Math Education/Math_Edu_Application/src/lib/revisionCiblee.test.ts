import { describe, expect, it } from 'vitest'

import { getFlashcardsForSkill, getSuperForSkill } from '@/content'
import { emptyProgress, type ProgressMap } from './dag'
import { jourLocal } from './devoirs'
import { chapitresDeLaClasse, planDuControle, prochainControle, type Historique } from './revisionCiblee'
import type { ControlePrevu } from '@/types/domain'

const MAINTENANT = new Date(2030, 10, 4, 17, 0)

function dansJours(n: number): string {
  const d = new Date(MAINTENANT)
  d.setDate(d.getDate() + n)
  return jourLocal(d)
}

function controle(jours: number, competences: string[]): ControlePrevu {
  return {
    id: 'c1',
    eleve_id: 'e1',
    date_controle: dansJours(jours),
    chapitres: ['MM-C-03'],
    competences,
    cree_le: new Date(2030, 10, 1, 12, 0).toISOString(),
  }
}

const vide: Historique = { progress: {}, defis: {}, attempts: [], superAttempts: [] }

function acquises(ids: string[]): ProgressMap {
  const p: ProgressMap = {}
  for (const id of ids) p[id] = { ...emptyProgress(id), status: 'mastered', niveau: 4 }
  return p
}

// Un chapitre de 5e dont toutes les competences ont des cartes defi.
const chapitre = chapitresDeLaClasse('5e').find(
  (c) => c.competences.length >= 3 && c.competences.every((s) => getFlashcardsForSkill(s.id).length > 0),
)!
const ids = chapitre.competences.map((s) => s.id)

describe('chapitresDeLaClasse', () => {
  it('propose les cartes mentales de la classe, avec ses competences cochees', () => {
    const chapitres = chapitresDeLaClasse('5e')
    expect(chapitres.length).toBeGreaterThan(10)
    for (const c of chapitres) {
      expect(c.mindmap.school_levels).toContain('5e')
      expect(c.competences.length).toBeGreaterThan(0)
    }
    expect(chapitre).toBeDefined()
  })
})

describe('prochainControle', () => {
  it('prend le plus proche a venir, aujourd hui compris, jamais un controle passe', () => {
    const passe = { ...controle(-1, ids), id: 'passe' }
    const loin = { ...controle(9, ids), id: 'loin' }
    const jourJ = { ...controle(0, ids), id: 'jourJ' }
    expect(prochainControle([loin, passe, jourJ], MAINTENANT)?.id).toBe('jourJ')
    expect(prochainControle([passe], MAINTENANT)).toBeNull()
  })
})

describe('planDuControle', () => {
  it('etale les competences jusqu a la veille, cartes defi d abord', () => {
    const plan = planDuControle(controle(10, ids), vide, MAINTENANT)
    expect(plan.joursRestants).toBe(10)
    expect(plan.pretes).toBe(0)
    // 9 jours de travail avant la veille : une competence par jour suffit.
    const parJour = Math.ceil(ids.length / 9)
    const competencesDuJour = new Set(plan.aujourdhui.map((e) => e.skill.id))
    expect(competencesDuJour.size).toBe(parJour)
    expect(plan.aujourdhui[0].kind).toBe('defis')
    // Non acquise : apres les cartes, les exercices.
    expect(plan.aujourdhui.map((e) => e.kind)).toContain('exercices')
  })

  it('serre le rythme quand la date approche', () => {
    const plan = planDuControle(controle(2, ids), vide, MAINTENANT)
    // Un seul jour de travail avant la veille : tout le chapitre aujourd hui.
    expect(new Set(plan.aujourdhui.map((e) => e.skill.id)).size).toBe(ids.length)
  })

  it('une competence acquise est prete une fois revisee depuis l annonce, pas avant', () => {
    const [premiere] = ids
    const carte = getFlashcardsForSkill(premiere)[0]
    const revue = (quand: Date) => ({
      ...vide,
      progress: acquises([premiere]),
      defis: {
        [carte.id]: {
          card_id: carte.id,
          skill_id: premiere,
          box: 2,
          next_review_at: dansJours(3),
          reviews: 1,
          last_knew: true,
          updated_at: quand.toISOString(),
        },
      },
    })
    const etat = (h: Historique) => planDuControle(controle(10, ids), h, MAINTENANT).competences.find((c) => c.skill.id === premiere)?.etat
    expect(etat(revue(new Date(2030, 9, 20)))).toBe('a_revoir')
    expect(etat(revue(new Date(2030, 10, 3)))).toBe('prete')
    expect(etat(vide)).toBe('a_travailler')
  })

  it('la veille : revision eclair des cartes et un super exercice', () => {
    const plan = planDuControle(controle(1, ids), { ...vide, progress: acquises(ids) }, MAINTENANT)
    expect(plan.aujourdhui.filter((e) => e.kind === 'defis').length).toBe(Math.min(ids.length, 8))
    const avecSuper = ids.some((id) => getSuperForSkill(id).length > 0)
    expect(plan.aujourdhui.some((e) => e.kind === 'super')).toBe(avecSuper)
  })

  it('tout est pret avant la veille : les cartes dues, et le grand probleme du chapitre pret', () => {
    const progress = acquises(ids)
    const attempts = ids.map((id, i) => ({
      id: `a${i}`,
      exercise_id: 'x',
      skill_id: id,
      answer: '1',
      is_correct: true,
      duration_s: 30,
      created_at: new Date(2030, 10, 3).toISOString(),
    }))
    // Le controle porte sur le chapitre de ces competences.
    const surLeChapitre = { ...controle(8, ids), chapitres: [chapitre.mindmap.id] }
    const plan = planDuControle(surLeChapitre, { ...vide, progress, attempts }, MAINTENANT)
    expect(plan.pretes).toBe(ids.length)
    // Le chapitre est pret : son grand probleme (s'il en a un), et rien d'autre.
    const avecSuper = ids.some((id) => getSuperForSkill(id).length > 0)
    expect(plan.aujourdhui.map((e) => e.kind)).toEqual(avecSuper ? ['super'] : [])
    // Une fois tente depuis l'annonce, il ne revient pas le lendemain.
    if (avecSuper) {
      const sx = plan.aujourdhui[0]
      const passe = sx.kind === 'super' ? sx.superExercise.id : ''
      const superAttempts = [{ id: 's1', super_id: passe, skill_id: sx.skill.id, score: 3, total: 9, reussi: false, reponses: {}, duree_s: 600, created_at: new Date(2030, 10, 4, 9).toISOString() }]
      const ensuite = planDuControle(surLeChapitre, { ...vide, progress, attempts, superAttempts }, MAINTENANT)
      expect(ensuite.aujourdhui.some((e) => e.kind === 'super' && e.superExercise.id === passe)).toBe(false)
    }
  })
})
