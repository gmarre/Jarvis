import { describe, expect, it } from 'vitest'

import { jeuFiniAujourdhui, prochainPas, rappelsFaitsAujourdhui, type EntreePas, type RappelDuJour } from './prochainPas'
import type { EtapeDuJour } from './revisionCiblee'
import type { Skill } from '@/types/content'

const competence = (id: string) => ({ id, label: `Compétence ${id}` }) as Skill
const rappel = (id: string, kind: RappelDuJour['kind'] = 'controle'): RappelDuJour => ({ kind, skill: competence(id) })

const normal: EntreePas = {
  testAFaire: false,
  testEnPause: false,
  controle: [],
  rappels: [],
  rappelsFaits: 0,
  priorite: competence('A012'),
  devoir: false,
  exercices: 6,
  superAPasser: null,
  superBloque: false,
  jeuFini: false,
  contenuManquant: false,
  leconEnAttente: null,
}

describe('prochainPas, etat par etat (09_arbitrage.md §3.3)', () => {
  it('E0 : le test d’abord, repris s’il est en pause', () => {
    expect(prochainPas({ ...normal, testAFaire: true })).toMatchObject({ etat: 'test', libelle: 'Faire le test', adresse: '/test' })
    expect(prochainPas({ ...normal, testAFaire: true, testEnPause: true }).libelle).toBe('Reprendre le test')
  })

  it('E1 : sans rappel, les exercices de la competence a debloquer', () => {
    const pas = prochainPas(normal)
    expect(pas).toMatchObject({ etat: 'exercices', libelle: 'Commencer', adresse: '/exercice/A012', journeeFinie: false })
    expect(pas.rang).toEqual({ prochaine: 1, total: 1 })
  })

  it('E2 : le controle passe avant tout, rappels et devoir compris', () => {
    const etape = { kind: 'defis', skill: competence('B004'), cartes: 3 } as EtapeDuJour
    const pas = prochainPas({ ...normal, devoir: true, rappels: [rappel('C001')], controle: [etape] })
    expect(pas).toMatchObject({ etat: 'controle', libelle: 'Réviser mon contrôle', adresse: '/defi/B004?controle=1' })
    expect(pas.journeeFinie).toBe(false)
  })

  it('les rappels d’abord, trois au plus par seance', () => {
    const rappels = ['C001', 'C002', 'C003', 'C004', 'C005'].map((id) => rappel(id))
    const pas = prochainPas({ ...normal, rappels: [rappel('C009', 'defi'), ...rappels] })
    expect(pas).toMatchObject({ etat: 'rappel', libelle: 'Commencer', adresse: '/defi/C009' })
    expect(pas.rappels).toHaveLength(3)
    expect(pas.rang).toEqual({ prochaine: 1, total: 4 })
  })

  it('trois rappels faits : les suivants attendent demain, on passe aux exercices', () => {
    const pas = prochainPas({ ...normal, rappels: [rappel('C004'), rappel('C005')], rappelsFaits: 3 })
    expect(pas.etat).toBe('exercices')
    expect(pas.rappels).toHaveLength(0)
    expect(pas.rang).toEqual({ prochaine: 4, total: 4 })
  })

  it('une lecon a relire mene a sa carte mentale', () => {
    const r: RappelDuJour = { kind: 'carte', skill: competence('D001'), mindmap: { id: 'MM-D-01' } as never }
    expect(prochainPas({ ...normal, rappels: [r] }).adresse).toBe('/cartes/MM-D-01')
  })

  it('E10 : un devoir passe avant les rappels', () => {
    const pas = prochainPas({ ...normal, devoir: true, rappels: [rappel('C001')] })
    expect(pas).toMatchObject({ etat: 'devoir', libelle: 'Faire mon devoir', adresse: '/exercice/A012' })
  })

  it('E8 : le grand probleme quand il est la derniere marche', () => {
    expect(prochainPas({ ...normal, superAPasser: 'SX-A012-01' })).toMatchObject({
      etat: 'super',
      libelle: 'Faire le grand problème',
      adresse: '/super/SX-A012-01',
    })
  })

  it('un grand probleme qui ne se repasse pas avant demain finit la journee', () => {
    expect(prochainPas({ ...normal, superAPasser: 'SX-A012-01', superBloque: true }).journeeFinie).toBe(true)
  })

  it('E9 : exercices pas encore ecrits, on revoit la lecon', () => {
    const pas = prochainPas({ ...normal, priorite: null, exercices: 0, contenuManquant: true, leconEnAttente: 'MM-A-02' })
    expect(pas).toMatchObject({ etat: 'contenu', libelle: 'Revoir ma leçon', adresse: '/cartes/MM-A-02', journeeFinie: false })
  })

  it('E5 : un jeu fini et les rappels faits, la journee est finie meme avec une lacune', () => {
    const pas = prochainPas({ ...normal, jeuFini: true, rappelsFaits: 1 })
    expect(pas).toMatchObject({ etat: 'fini', journeeFinie: true, libelle: 'Continuer quand même', continuer: '/exercice/A012' })
  })

  it('un jeu fini ne clot pas la journee tant que des rappels de la seance restent', () => {
    const pas = prochainPas({ ...normal, jeuFini: true, rappels: [rappel('C001')] })
    expect(pas.etat).toBe('rappel')
    expect(pas.travailAFaire).toBe(false)
    expect(pas.rang).toEqual({ prochaine: 2, total: 2 })
  })

  it('tout est acquis : journee finie, la suite dans le parcours', () => {
    const pas = prochainPas({ ...normal, priorite: null, exercices: 0 })
    expect(pas).toMatchObject({ journeeFinie: true, continuer: '/parcours' })
  })
})

const maintenant = new Date(2026, 10, 7, 17, 0)
const ce = (h: number) => new Date(2026, 10, 7, h, 0).toISOString()
const hier = new Date(2026, 10, 6, 17, 0).toISOString()
const t = (skill_id: string, created_at: string) => ({ skill_id, created_at })

describe('jeuFiniAujourdhui', () => {
  const six = () => 6
  it('six reponses aujourd’hui sur une competence, reussies ou non', () => {
    const tentatives = Array.from({ length: 6 }, (_, i) => t('A012', ce(9 + i)))
    expect(jeuFiniAujourdhui(tentatives, {}, six, maintenant)).toBe(true)
    expect(jeuFiniAujourdhui(tentatives.slice(0, 5), {}, six, maintenant)).toBe(false)
  })
  it('les reponses d’hier ne comptent pas', () => {
    const tentatives = Array.from({ length: 6 }, () => t('A012', hier))
    expect(jeuFiniAujourdhui(tentatives, {}, six, maintenant)).toBe(false)
  })
  it('une competence acquise en trois reponses clot le jeu', () => {
    const tentatives = [t('A012', ce(9)), t('A012', ce(10)), t('A012', ce(11))]
    const progress = { A012: { niveau: 4, status: 'mastered', updated_at: ce(11) } }
    expect(jeuFiniAujourdhui(tentatives, progress, six, maintenant)).toBe(true)
  })
  it('un rappel seul n’est pas un jeu', () => {
    const progress = { C001: { niveau: 4, status: 'mastered', updated_at: ce(9) } }
    expect(jeuFiniAujourdhui([t('C001', ce(9))], progress, six, maintenant)).toBe(false)
  })
})

describe('rappelsFaitsAujourdhui', () => {
  it('compte une fois par competence : defis, exercice de rappel, lecon relue', () => {
    const defis = {
      'FC-1': { skill_id: 'B001', updated_at: ce(9) },
      'FC-2': { skill_id: 'B001', updated_at: ce(9) },
      'FC-3': { skill_id: 'B002', updated_at: hier },
    }
    const progress = {
      C001: { niveau: 4, status: 'mastered', updated_at: ce(10) },
      D001: { niveau: 4, status: 'mastered', updated_at: ce(11) },
      A012: { niveau: 1, status: 'in_progress', updated_at: ce(12) },
    }
    const tentatives = [t('C001', ce(10)), t('A012', ce(12)), t('A012', ce(12))]
    expect(rappelsFaitsAujourdhui(tentatives, defis, progress, maintenant)).toBe(3)
  })
})
