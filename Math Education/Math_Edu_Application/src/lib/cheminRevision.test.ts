import { describe, expect, it } from 'vitest'

import { getSkill } from '@/content'
import { ancestorsOf, emptyProgress, findPrimaryRootGap, type ProgressMap } from './dag'
import { skills } from '@/content'
import {
  butDeLaRacine,
  cheminDepuis,
  cheminVers,
  cibleDeRevision,
  jourDuControle,
  marchesDeRevision,
  resumeDuTravail,
  type CibleRevision,
} from './cheminRevision'
import type { ControlePrevu } from '@/types/domain'

function acquises(ids: string[]): ProgressMap {
  return Object.fromEntries(
    ids.map((id) => [id, { ...emptyProgress(id), status: 'mastered' as const, niveau: 4 as const, attempts: 3 }]),
  )
}

function controle(competences: string[], date = '2026-11-13'): ControlePrevu {
  return { id: 'c1', eleve_id: 'e1', date_controle: date, chapitres: ['MM-x'], competences, cree_le: '2026-11-01T10:00:00Z' }
}

const objectif = (id: string): CibleRevision => ({ nature: 'objectif', skill: getSkill(id)!, controle: null })

describe('cibleDeRevision', () => {
  it('le controle passe avant l objectif et la priorite', () => {
    const c = cibleDeRevision({}, { controle: controle(['G017', 'G040']), objectif: getSkill('A001')!, priorite: null })
    expect(c?.nature).toBe('controle')
    // La notion la plus avancee du controle.
    expect(c?.skill.id).toBe('G040')
  })

  it('une notion deja franchie ne sert pas de cible tant qu il en reste a faire', () => {
    const c = cibleDeRevision(acquises(['G040']), { controle: controle(['G017', 'G040']), objectif: null, priorite: null })
    expect(c?.skill.id).toBe('G017')
  })

  it('sans controle : l objectif, puis la priorite ; sans rien : pas de cible', () => {
    expect(cibleDeRevision({}, { controle: null, objectif: getSkill('G040')!, priorite: getSkill('A001')! })?.nature).toBe(
      'objectif',
    )
    expect(cibleDeRevision({}, { controle: null, objectif: null, priorite: getSkill('A001')! })?.skill.id).toBe('A001')
    expect(cibleDeRevision({}, { controle: null, objectif: null, priorite: null })).toBeNull()
    // Un controle aux notions inconnues ne cache pas l'objectif.
    expect(cibleDeRevision({}, { controle: controle(['Z999']), objectif: getSkill('G040')!, priorite: null })?.nature).toBe(
      'objectif',
    )
  })
})

describe('cheminVers', () => {
  it('de la racine a la cible, chaque marche prerequis direct de la suivante', () => {
    const chemin = cheminVers({}, 'G040')
    expect(chemin[chemin.length - 1]).toBe('G040')
    expect(chemin[0]).toBe(findPrimaryRootGap({}, 'G040'))
    for (let i = 0; i + 1 < chemin.length; i++) {
      expect(getSkill(chemin[i + 1])!.prerequisites).toContain(chemin[i])
    }
    expect(new Set(chemin).size).toBe(chemin.length)
  })

  it('traverse les domaines quand la racine est ailleurs', () => {
    const ailleurs = getSkill('G040')!.prerequisites.find((id) => getSkill(id)?.domain !== 'G')!
    const progress = acquises(ancestorsOf('G040').filter((id) => id !== ailleurs))
    expect(cheminVers(progress, 'G040')).toEqual([ailleurs, 'G040'])
  })

  it('une seule marche quand la cible est prete ou acquise', () => {
    expect(cheminVers(acquises(ancestorsOf('G040')), 'G040')).toEqual(['G040'])
    expect(cheminVers(acquises(['G040']), 'G040')).toEqual(['G040'])
    expect(cheminVers({}, 'Z999')).toEqual([])
  })
})

describe('marchesDeRevision', () => {
  it('racine en bas, cible en haut, une phrase vraie par marche', () => {
    const marches = marchesDeRevision({}, objectif('G040'))
    expect(marches[0].estRacine).toBe(true)
    expect(marches[0].etat).toBe('racine')
    expect(marches[marches.length - 1].estCible).toBe(true)
    expect(marches[marches.length - 1].pourquoi).toBe("C'est le but : ta racine y mène, marche par marche.")
    for (let i = 0; i + 1 < marches.length; i++) {
      expect(marches[i].pourquoi).toContain(`Pour « ${marches[i + 1].nomCourt} », il faut d'abord celle-ci.`)
    }
  })

  it('pour un controle : sa date, et les marches qui en font partie', () => {
    const chemin = cheminVers({}, 'G040')
    const c = controle([chemin[chemin.length - 2], 'G040'])
    const cible = cibleDeRevision({}, { controle: c, objectif: null, priorite: null })!
    const marches = marchesDeRevision({}, cible)
    expect(marches[marches.length - 1].pourquoi).toBe(`C'est une notion de ton contrôle du ${jourDuControle('2026-11-13')}.`)
    expect(marches[marches.length - 2].dansLeControle).toBe(true)
    expect(marches[marches.length - 2].pourquoi).toContain('Elle fait aussi partie de ton contrôle.')
  })

  it('etats : acquis, en cours, a faire', () => {
    const chemin = cheminVers({}, 'G040')
    const progress: ProgressMap = { [chemin[1]]: { ...emptyProgress(chemin[1]), attempts: 2 } }
    const marches = marchesDeRevision(progress, objectif('G040'))
    expect(marches[1].etat).toBe('cours')
    expect(marches[marches.length - 1].etat).toBe('faire')
    expect(marchesDeRevision(acquises(['G040']), objectif('G040'))[0].etat).toBe('acquis')
  })
})

describe('textes', () => {
  it('le jour du controle, en date locale', () => {
    expect(jourDuControle('2026-11-13')).toBe('vendredi 13')
  })

  it('le travail d une marche ne cite que ce qui existe et s ouvre', () => {
    expect(resumeDuTravail({ mindmapId: 'MM-1', exercices: 6, defis: 4, ouverte: true })).toBe(
      'la leçon, 6 exercices, 4 cartes défi',
    )
    expect(resumeDuTravail({ mindmapId: 'MM-1', exercices: 6, defis: 1, ouverte: false })).toBe('la leçon')
    expect(resumeDuTravail({ mindmapId: null, exercices: 1, defis: 1, ouverte: true })).toBe('1 exercice, 1 carte défi')
    expect(resumeDuTravail({ mindmapId: null, exercices: 0, defis: 0, ouverte: true })).toBeNull()
  })
})

describe('Mon chemin depuis la racine (retours du 25 novembre, H1 a H5, captures de Gauthier)', () => {
  // L'eleve de 3e des captures : racine F025 (ax + b = cx + d), tout le reste du college acquis sauf la 3e.
  const progress = acquises([...skills.filter((x) => ['CP', 'CE1', 'CE2', 'CM1', 'CM2', '6e', '5e', '4e'].includes(x.school_level) && x.id !== 'F025' && x.id !== 'F066').map((x) => x.id)])
  const de3e = skills.filter((x) => x.school_level === '3e').map((x) => x.id)

  it('le but est une notion de 3e que la racine debloque, jamais x² = a qui n en depend pas', () => {
    const but = butDeLaRacine(progress, 'F025', de3e)
    expect(but).not.toBeNull()
    expect(but).not.toBe('F068')
    expect(ancestorsOf(but as string)).toContain('F025')
  })

  it('chaque marche est un prerequis direct de la suivante, de la racine au but', () => {
    const but = butDeLaRacine(progress, 'F025', de3e) as string
    const chemin = cheminDepuis(progress, 'F025', but)
    expect(chemin[0]).toBe('F025')
    expect(chemin[chemin.length - 1]).toBe(but)
    for (let i = 1; i < chemin.length; i++) expect(getSkill(chemin[i])!.prerequisites).toContain(chemin[i - 1])
  })

  it('un but qui ne depend pas de la racine ne donne pas de chemin, et la vue en grand part bien de la racine', () => {
    expect(cheminDepuis(progress, 'F025', 'F068')).toEqual([])
    const but = butDeLaRacine(progress, 'F025', de3e) as string
    const marches = marchesDeRevision(progress, objectif(but), 'F025')
    expect(marches[0].skill.id).toBe('F025')
    expect(marches[0].estRacine).toBe(true)
    expect(marches.filter((m) => m.estCible)).toHaveLength(1)
  })
})
