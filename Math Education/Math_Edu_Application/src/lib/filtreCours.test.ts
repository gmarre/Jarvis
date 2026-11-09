import { describe, expect, it } from 'vitest'

import { FILTRES_PAR_DEFAUT, filtrerCreneaux, profsDeLaBarre, villesDesProfs, type CreneauFiltrable } from './filtreCours'

const prof = (id: string, nom: string, domaines: string[] = ['A'], ville = '', niveaux: string[] = []) => ({ id, nom_court: nom, prenom: nom.split(' ')[0], domaines, ville, niveaux })
const MARIE = prof('m', 'Marie D.', ['C'], 'Lyon', ['4e'])
const ELOISE = prof('e', 'Éloïse R.', ['A', 'G'], 'Bordeaux', ['4e', '3e'])
const PAUL = prof('p', 'Paul T.', ['A'], ' lyon ', ['6e'])

function creneau(teacher: CreneauFiltrable['teacher'], heure: number, extra: Partial<CreneauFiltrable> = {}): CreneauFiltrable {
  return {
    slot: { start_at: new Date(2026, 10, 12, heure).toISOString(), domaines: teacher.domaines },
    teacher,
    isBooked: false,
    matchesGaps: false,
    ...extra,
  }
}

const TOUS = [creneau(MARIE, 10), creneau(ELOISE, 18, { matchesGaps: true }), creneau(PAUL, 14), creneau(PAUL, 9, { isBooked: true })]

describe('filtrerCreneaux', () => {
  it('sans filtre, montre tous les professeurs', () => {
    expect(filtrerCreneaux(TOUS, FILTRES_PAR_DEFAUT)).toHaveLength(4)
  })
  it('cherche le nom sans accent ni majuscule', () => {
    const r = filtrerCreneaux(TOUS, { ...FILTRES_PAR_DEFAUT, nom: 'eloise' })
    expect(r.filter((c) => !c.isBooked).map((c) => c.teacher.id)).toEqual(['e'])
  })
  it('garde toujours le cours deja reserve', () => {
    const r = filtrerCreneaux(TOUS, { ...FILTRES_PAR_DEFAUT, nom: 'marie' })
    expect(r.map((c) => c.teacher.id).sort()).toEqual(['m', 'p'])
  })
  it('les professeurs coches, et les seuls tuteurs', () => {
    expect(filtrerCreneaux(TOUS, { ...FILTRES_PAR_DEFAUT, profs: new Set(['m']) }).filter((c) => !c.isBooked)).toHaveLength(1)
    const tuteurs = filtrerCreneaux(TOUS, { ...FILTRES_PAR_DEFAUT, mesProfs: true, tuteurs: new Set(['e']) })
    expect(tuteurs.filter((c) => !c.isBooked).map((c) => c.teacher.id)).toEqual(['e'])
  })
  it('un domaine, les lacunes, et apres 17 h', () => {
    expect(filtrerCreneaux(TOUS, { ...FILTRES_PAR_DEFAUT, domaine: 'G' }).filter((c) => !c.isBooked)).toHaveLength(1)
    const lacunes = filtrerCreneaux(TOUS, { ...FILTRES_PAR_DEFAUT, surMesLacunes: true, aMesLacunes: true })
    expect(lacunes.filter((c) => !c.isBooked).map((c) => c.teacher.id)).toEqual(['e'])
    // Sans lacune connue, le filtre ne cache rien.
    expect(filtrerCreneaux(TOUS, { ...FILTRES_PAR_DEFAUT, surMesLacunes: true })).toHaveLength(4)
    expect(filtrerCreneaux(TOUS, { ...FILTRES_PAR_DEFAUT, apres17h: true }).filter((c) => !c.isBooked)).toHaveLength(1)
  })
})

describe('ville et classe', () => {
  it('la ville sans casse ni espace, la classe enseignee', () => {
    const lyon = filtrerCreneaux(TOUS, { ...FILTRES_PAR_DEFAUT, ville: 'Lyon' })
    expect(lyon.filter((c) => !c.isBooked).map((c) => c.teacher.id).sort()).toEqual(['m', 'p'])
    const en4e = filtrerCreneaux(TOUS, { ...FILTRES_PAR_DEFAUT, maClasse: true, classe: '4e' })
    expect(en4e.filter((c) => !c.isBooked).map((c) => c.teacher.id).sort()).toEqual(['e', 'm'])
    // Sans classe connue, le filtre ne cache rien.
    expect(filtrerCreneaux(TOUS, { ...FILTRES_PAR_DEFAUT, maClasse: true })).toHaveLength(4)
  })
  it('les villes sans doublon', () => {
    expect(villesDesProfs([MARIE, ELOISE, PAUL, prof('x', 'X.')])).toEqual(['Bordeaux', 'Lyon'])
  })
})

describe('profsDeLaBarre', () => {
  it('sans doublon, tuteurs en tete puis par nom', () => {
    const barre = profsDeLaBarre([PAUL, MARIE, PAUL, ELOISE], new Set(['p']))
    expect(barre.map((p) => p.id)).toEqual(['p', 'e', 'm'])
  })
})
