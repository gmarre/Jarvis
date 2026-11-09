import { describe, expect, it } from 'vitest'

import { skills } from '@/content'
import { domainesATravailler, profsPourEleve, type FiltreAnnuaire } from './annuaire'
import { emptyProgress, type ProgressMap } from './dag'
import type { Teacher } from '@/types/domain'

const prof = (id: string, niveaux: string[], domaines: string[], autre: Partial<Teacher> = {}): Teacher => ({
  id,
  prenom: id,
  nom_court: id,
  titre: '',
  note: 4.5,
  nb_cours: 10,
  domaines,
  experience: '',
  methode: '',
  niveaux,
  ville: '',
  verifie: true,
  photo_url: null,
  photo_attente_url: null,
  ...autre,
})

const FILTRE: FiltreAnnuaire = { niveau: '4e', domainesFaibles: ['C', 'G'], domaine: null, toutesClasses: false }

describe('profsPourEleve', () => {
  const catalogue = [
    prof('a', ['4e'], ['A']),
    prof('cg', ['4e', '3e'], ['G', 'C']),
    prof('c', ['5e', '4e'], ['C'], { note: 4.9 }),
    prof('cm', ['CM1'], ['C', 'G']),
    prof('cache', ['4e'], ['C', 'G'], { verifie: false }),
  ]

  it('montre les professeurs verifies de sa classe, ceux qui couvrent ses domaines faibles d abord', () => {
    const liste = profsPourEleve(catalogue, FILTRE)
    expect(liste.map((p) => p.teacher.id)).toEqual(['cg', 'c', 'a'])
    expect(liste[0].couverts).toEqual(['C', 'G'])
    expect(liste[2].couverts).toEqual([])
  })

  it('filtre par domaine, et ouvre aux autres classes sur demande', () => {
    expect(profsPourEleve(catalogue, { ...FILTRE, domaine: 'G' }).map((p) => p.teacher.id)).toEqual(['cg'])
    expect(profsPourEleve(catalogue, { ...FILTRE, toutesClasses: true }).map((p) => p.teacher.id)).toContain('cm')
  })
})

describe('domainesATravailler', () => {
  it('ne dit rien avant tout travail', () => {
    expect(domainesATravailler({}, '4e')).toEqual([])
  })

  it('rend au plus trois domaines non finis de la classe, sans un domaine acquis', () => {
    const quatrieme = skills.filter((s) => s.school_level === '4e')
    const progress: ProgressMap = {}
    // Tout acquis en 4e, sauf une competence de fractions : seul C reste.
    for (const s of quatrieme) progress[s.id] = { ...emptyProgress(s.id), status: 'mastered', attempts: 3 }
    const fraction = quatrieme.find((s) => s.domain === 'C')!
    progress[fraction.id] = { ...emptyProgress(fraction.id), attempts: 1 }
    expect(domainesATravailler(progress, '4e')).toEqual(['C'])

    for (const s of quatrieme) progress[s.id] = { ...emptyProgress(s.id), attempts: 1 }
    expect(domainesATravailler(progress, '4e')).toHaveLength(3)
  })
})
