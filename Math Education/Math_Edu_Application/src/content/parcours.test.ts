import { afterEach, describe, expect, it } from 'vitest'

import {
  appliquerParcours,
  flashcards,
  getFlashcardsForSkill,
  getMindmap,
  getSkill,
  installerContenu,
  mindmaps,
  skills,
  superExercises,
  type ContenuPedagogique,
} from './index'
import { parcoursContenuDe } from '@/lib/parcoursLycee'
import type { Skill } from '@/types/content'

// Parcours de 1re (decision de Gauthier du 3 decembre 2026) : l'eleve ne voit
// que les notions de son parcours ; la 2nde reste commune ; getSkill connait tout.

const s = (id: string, niveau: Skill['school_level'], prerequis: string[] = [], parcours?: Skill['parcours']): Skill =>
  ({
    id,
    domain: id[0],
    domain_name: id[0],
    label: id,
    description: '',
    prerequisites: prerequis,
    difficulty: 6,
    school_level: niveau,
    validation_test: '',
    mastery_threshold: { required: 3, out_of: 4 },
    exercise_ids: [],
    mindmap_id: null,
    ...(parcours ? { parcours } : {}),
  }) as Skill

const contenu = {
  skills: [
    s('F080', '2nde'),
    s('N006', '1ere', ['F080'], ['specialite', 'techno']),
    s('N039', '1ere', ['N006'], ['specialite']),
    s('N041', '1ere', ['F080'], ['integree', 'techno']),
    s('Q021', '1ere', [], ['techno']),
  ],
  exercises: [],
  mindmaps: [],
} as unknown as ContenuPedagogique

const ids = () => skills.map((x) => x.id).sort()

afterEach(() => appliquerParcours(null))

describe('masque du parcours', () => {
  it('sans parcours (college, professeur, parent) : tout est visible', () => {
    installerContenu(contenu)
    expect(ids()).toEqual(['F080', 'N006', 'N039', 'N041', 'Q021'])
  })

  it('specialite, integree, techno : chacun ses notions, la 2nde pour tous', () => {
    installerContenu(contenu)
    appliquerParcours({ parcours: 'specialite', std2a: false })
    expect(ids()).toEqual(['F080', 'N006', 'N039'])
    appliquerParcours({ parcours: 'integree', std2a: false })
    expect(ids()).toEqual(['F080', 'N041'])
    appliquerParcours({ parcours: 'techno', std2a: false })
    expect(ids()).toEqual(['F080', 'N006', 'N041', 'Q021'])
    // getSkill connait toujours tout (un prof ou un parent peut nommer une notion masquee).
    expect(getSkill('N039')?.id).toBe('N039')
  })

  it('STD2A : l algorithmique du tronc commun techno est masquee', () => {
    installerContenu(contenu)
    appliquerParcours({ parcours: 'techno', std2a: true })
    expect(ids()).toEqual(['F080', 'N006', 'N041'])
  })

  it('le parcours pose avant l installation s applique a l installation', () => {
    appliquerParcours({ parcours: 'integree', std2a: false })
    installerContenu(contenu)
    expect(ids()).toEqual(['F080', 'N041'])
  })
})

describe('parcoursContenuDe', () => {
  const eleve = { role: 'eleve', niveau_scolaire: '1ere' }
  it('traduit la voie et les options du profil', () => {
    expect(parcoursContenuDe({ ...eleve, voie_lycee: 'generale', options_maths: ['specialite'] })).toEqual({ parcours: 'specialite', std2a: false })
    expect(parcoursContenuDe({ ...eleve, voie_lycee: 'generale', options_maths: [] })).toEqual({ parcours: 'integree', std2a: false })
    expect(parcoursContenuDe({ ...eleve, voie_lycee: 'technologique', serie_techno: 'STMG' })).toEqual({ parcours: 'techno', std2a: false })
    expect(parcoursContenuDe({ ...eleve, voie_lycee: 'technologique', serie_techno: 'STD2A' })).toEqual({ parcours: 'techno', std2a: true })
    // Voie pas encore choisie : la specialite, comme le dit ceQueRacineSuit.
    expect(parcoursContenuDe({ ...eleve, voie_lycee: null })).toEqual({ parcours: 'specialite', std2a: false })
  })

  it('rien a masquer hors de la 1re et de la terminale, et pour les adultes', () => {
    expect(parcoursContenuDe({ role: 'eleve', niveau_scolaire: '2nde' })).toBeNull()
    expect(parcoursContenuDe({ role: 'eleve', niveau_scolaire: '4e' })).toBeNull()
    expect(parcoursContenuDe({ role: 'prof', niveau_scolaire: '1ere' })).toBeNull()
    expect(parcoursContenuDe(null)).toBeNull()
  })
})

describe('cartes mentales et parcours', () => {
  const carte = {
    id: 'MM-N-99',
    title: 'Essai',
    domain: 'N',
    skill_ids: ['N006', 'N039'],
    school_levels: ['1ere'],
    review_status: 'brouillon',
    programme_ref: null,
    markdown: '# Essai\n## Dérivée (1re)\n### Définition : d\n## Exponentielle (1re)\n### Définition : e',
  }
  const avecCarte = { ...contenu, mindmaps: [carte] } as unknown as ContenuPedagogique

  it('techno : la carte ne garde que ses parties du parcours ; integree : elle disparait', () => {
    installerContenu(avecCarte)
    expect(getMindmap('MM-N-99')?.skill_ids).toEqual(['N006', 'N039'])
    appliquerParcours({ parcours: 'techno', std2a: false })
    expect(getMindmap('MM-N-99')?.skill_ids).toEqual(['N006'])
    expect(getMindmap('MM-N-99')?.markdown).not.toContain('Exponentielle')
    appliquerParcours({ parcours: 'integree', std2a: false })
    expect(getMindmap('MM-N-99')).toBeUndefined()
    expect(mindmaps).toHaveLength(0)
  })
})

describe('cartes defi, super exercices et parcours', () => {
  const defi = (id: string, skill_id: string) => ({ id, skill_id, recto: 'r', verso: 'v', review_status: 'brouillon' })
  const sup = (id: string, skill_id: string) => ({ id, skill_id, title: id, contexte: '', questions: [] })
  const avecDefis = {
    ...contenu,
    flashcards: [defi('FC-N006-01', 'N006'), defi('FC-N039-01', 'N039')],
    superExercises: [sup('SX-N006-01', 'N006'), sup('SX-N039-01', 'N039')],
  } as unknown as ContenuPedagogique

  it('la recherche ne lit que les cartes et super exercices des notions du parcours', () => {
    installerContenu(avecDefis)
    expect(flashcards.map((f) => f.id)).toEqual(['FC-N006-01', 'FC-N039-01'])
    appliquerParcours({ parcours: 'techno', std2a: false })
    expect(flashcards.map((f) => f.id)).toEqual(['FC-N006-01'])
    expect(superExercises.map((sx) => sx.id)).toEqual(['SX-N006-01'])
    // Par la competence, on garde l'acces direct (on n'y arrive que si elle est visible).
    expect(getFlashcardsForSkill('N039')).toHaveLength(1)
  })
})
