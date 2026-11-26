import { describe, expect, it } from 'vitest'

import { getDependents, levelRank, skills } from '@/content'
import { ancestorsOf } from './dag'
import { competencesVisibles, descendantsOf, placer, rangDeLaClasse, type VueGraphe } from './grapheVues'

const VUES: VueGraphe[] = ['constellation', 'metro', 'racines']
const CINQUIEME = rangDeLaClasse('5e')
const jamaisAcquise = () => false

describe('placer', () => {
  for (const vue of VUES) {
    it(`${vue} : place chaque competence, une seule fois, sans coordonnee invalide`, () => {
      const { positions } = placer(vue, skills, CINQUIEME, jamaisAcquise)
      expect(positions.size).toBe(skills.length)
      for (const p of positions.values()) {
        expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true)
      }
      // Deux competences ne se posent jamais au meme endroit.
      const cles = new Set([...positions.values()].map((p) => `${Math.round(p.x)}|${Math.round(p.y)}`))
      expect(cles.size).toBe(skills.length)
    })
  }

  it('constellation : une classe plus haute est plus loin du centre', () => {
    const { positions } = placer('constellation', skills, CINQUIEME, jamaisAcquise)
    const distance = (id: string) => Math.hypot(positions.get(id)!.x, positions.get(id)!.y)
    const cp = skills.filter((s) => s.school_level === 'CP').map((s) => distance(s.id))
    const troisieme = skills.filter((s) => s.school_level === '3e').map((s) => distance(s.id))
    expect(Math.max(...cp)).toBeLessThan(Math.min(...troisieme))
  })

  it('metro : une ligne par domaine, et la station « ici » est la premiere pas encore acquise', () => {
    const acquises = new Set(skills.filter((s) => levelRank(s.school_level) <= levelRank('CE1')).map((s) => s.id))
    const { positions, decor } = placer('metro', skills, CINQUIEME, (id) => acquises.has(id))
    if (decor.kind !== 'metro') throw new Error('decor inattendu')
    for (const ligne of decor.lignes) {
      const stations = skills.filter((s) => s.domain === ligne.domaine)
      for (const s of stations) expect(positions.get(s.id)!.y).toBe(ligne.y)
      const premiere = stations
        .filter((s) => !acquises.has(s.id))
        .map((s) => positions.get(s.id)!.x)
        .sort((a, b) => a - b)[0]
      expect(ligne.ici).toBe(premiere ?? null)
    }
  })

  it('racines : les classes d avant sous le sol, la classe au ras, la suite au-dessus', () => {
    const { positions } = placer('racines', skills, CINQUIEME, jamaisAcquise)
    for (const s of skills) {
      const y = positions.get(s.id)!.y
      const rang = levelRank(s.school_level)
      if (rang < CINQUIEME) expect(y).toBeGreaterThan(30)
      if (rang > CINQUIEME) expect(y).toBeLessThan(-30)
    }
  })
})

describe('competencesVisibles', () => {
  it('« ma classe et ses racines » garde la classe et tous ses prerequis, rien au-dessus', () => {
    const visibles = competencesVisibles('classe', CINQUIEME)
    const ids = new Set(visibles.map((s) => s.id))
    for (const s of skills.filter((x) => levelRank(x.school_level) === CINQUIEME)) {
      expect(ids.has(s.id)).toBe(true)
      for (const a of ancestorsOf(s.id)) expect(ids.has(a)).toBe(true)
    }
    expect(visibles.every((s) => levelRank(s.school_level) <= CINQUIEME)).toBe(true)
    expect(competencesVisibles('tout', CINQUIEME)).toHaveLength(skills.length)
  })

  it('une classe sans contenu (lycee) se dessine comme la plus haute classe ecrite', () => {
    // Depuis le pilote L1 (26 novembre 2026), la 2nde a ses competences :
    // la terminale, encore vide, se dessine comme elle.
    expect(rangDeLaClasse('2nde')).toBeGreaterThan(rangDeLaClasse('3e'))
    expect(rangDeLaClasse('Terminale')).toBe(rangDeLaClasse('2nde'))
  })
})

describe('descendantsOf', () => {
  it('rend tout ce qui se debloque en cascade, et chacun l a pour racine', () => {
    const depart = skills.find((s) => s.school_level === 'CE1')!
    for (const id of descendantsOf(depart.id)) expect(ancestorsOf(id)).toContain(depart.id)
  })

  it('s arrete au nombre de crans demande', () => {
    const depart = skills.find((s) => s.school_level === 'CP' && descendantsOf(s.id).size > 20)!
    const proches = descendantsOf(depart.id, 2)
    expect(proches.size).toBeLessThan(descendantsOf(depart.id).size)
    for (const id of getDependents(depart.id)) expect(proches.has(id)).toBe(true)
  })
})
