import { describe, expect, it } from 'vitest'

import { getMindmap, getSkill } from '@/content'
import { entreeDe, etapesDe, etapesEnClair, maSeance, motCourt, quoiDuRappel } from './seanceDuJour'
import type { SeanceEnCours } from './seanceEnCours'
import type { Session } from '@/data/repository'
import type { DailyPlan } from '@/state/usePlan'
import type { Skill } from '@/types/content'

const prevues = [
  { quoi: 'Un rappel', adresse: '/exercice/A001?rappel=1' },
  { quoi: 'La leçon', adresse: '/cartes/MM-C-05' },
  { quoi: 'Les cartes défi', adresse: '/defi/C013' },
  { quoi: 'Les exercices', adresse: '/exercice/C013' },
]

describe('ma seance d aujourd hui (R6)', () => {
  it('le mot court sous chaque rond', () => {
    expect(prevues.map((e) => motCourt(e.quoi))).toEqual(['Rappel', 'Leçon', 'Défis', 'Exercices'])
    expect(motCourt('Cartes défi : Fractions égales')).toBe('Défis')
    expect(motCourt('Exercices : Fractions égales')).toBe('Exercices')
    expect(motCourt('Le grand problème')).toBe('Problème')
    expect(motCourt('Cherche d’abord')).toBe('Cherche')
    expect(motCourt('Rappel : Fractions égales')).toBe('Rappel')
  })

  it('un rappel dit sa notion (retours du 25 novembre, S1)', () => {
    const skill = getSkill('A001') as Skill
    expect(quoiDuRappel({ kind: 'controle', skill })).toBe(`Rappel : ${skill.label}`)
    const carte = getMindmap('MM-C-05')
    if (carte) expect(quoiDuRappel({ kind: 'carte', skill, mindmap: carte })).toBe(`Rappel : ${carte.title}`)
  })

  it('sans seance lancee : la liste que Go lancerait, rien de coche', () => {
    const s = maSeance(prevues, null, false)
    expect(s.lancee).toBe(false)
    expect(s.etapes.map((e) => e.etat)).toEqual(['prochaine', 'a_faire', 'a_faire', 'a_faire'])
  })

  it('seance lancee : sa liste fait foi, cochee au fil des etapes', () => {
    const lancee: SeanceEnCours = { jour: '2026-11-10', etapes: prevues, faites: 2 }
    // Les rappels faits disparaissent de la liste prevue : la seance lancee garde la sienne.
    const s = maSeance(prevues.slice(1), lancee, false)
    expect(s.lancee).toBe(true)
    expect(s.etapes.map((e) => e.etat)).toEqual(['faite', 'faite', 'prochaine', 'a_faire'])
    expect(s.faite).toBe(false)
  })

  it('toutes les etapes faites, ou la journee finie : seance faite', () => {
    const lancee: SeanceEnCours = { jour: '2026-11-10', etapes: prevues, faites: 4 }
    expect(maSeance([], lancee, false).faite).toBe(true)
    const finie = maSeance([], null, true)
    expect(finie.faite).toBe(true)
    expect(finie.etapes).toEqual([])
  })

  it('une seance lancee mais pas commencee ne masque pas une autre liste', () => {
    const autre: SeanceEnCours = { jour: '2026-11-10', etapes: [{ quoi: 'Les exercices', adresse: '/exercice/B002' }], faites: 0 }
    expect(maSeance(prevues, autre, false).lancee).toBe(false)
  })
})

// « Cherche d'abord » dans Go (decision 10 du plan du contenu), sur le contenu
// reel : C032 (6e, carte MM-C-04, qui en a un), C031 (CM2, meme carte), A029
// (5e, carte MM-A-06, qui n'en a pas).
describe('cherche d’abord avant la leçon (décision 10)', () => {
  const competence = (id: string): Skill => {
    const s = getSkill(id)
    if (!s) throw new Error(`compétence ${id} absente du contenu`)
    return s
  }

  /** Le plan du jour reduit a ce que lisent entreeDe et etapesDe. */
  const planPour = (p: Skill, controle: DailyPlan['controle'] = null): DailyPlan =>
    ({
      controle,
      priority: p,
      path: [],
      devoirs: [],
      pas: { etat: 'travail', rappels: [], travailAFaire: true, adresse: `/exercice/${p.id}`, journeeFinie: false },
    }) as unknown as DailyPlan

  const sessionAvec = (attempts: { skill_id: string }[] = []): Session => ({ attempts }) as unknown as Session

  it('les cartes du cas d’essai sont celles qu’on croit', () => {
    expect(competence('C032').school_level).toBe('6e')
    expect(competence('C032').mindmap_id).toBe('MM-C-04')
    expect(competence('C031').school_level).toBe('CM2')
    expect(competence('C031').mindmap_id).toBe('MM-C-04')
    expect(competence('A029').school_level).toBe('5e')
    expect(getMindmap('MM-A-06')?.autrement?.some((a) => a.methode === 'probleme_ouvert')).toBe(false)
  })

  it('présent pour une compétence nouvelle de 6e dont la carte en a un, juste avant la leçon', () => {
    const plan = planPour(competence('C032'))
    const e = entreeDe(plan, sessionAvec())
    expect(e.lecon).toBe(true)
    expect(e.chercheDAbord).toBe(true)
    const etapes = etapesDe(plan, e)
    const i = etapes.findIndex((x) => x.adresse === '/cartes/MM-C-04/cherche?competence=C032')
    expect(i).toBeGreaterThanOrEqual(0)
    expect(etapes[i].quoi).toBe('Cherche d’abord')
    expect(etapes[i + 1]).toEqual({ quoi: 'La leçon', adresse: '/cartes/MM-C-04' })
  })

  it('absent pour une compétence du primaire, même sur une carte qui en a un', () => {
    const plan = planPour(competence('C031'))
    const e = entreeDe(plan, sessionAvec())
    expect(e.lecon).toBe(true)
    expect(e.chercheDAbord).toBe(false)
    expect(etapesDe(plan, e).some((x) => x.adresse.endsWith('/cherche'))).toBe(false)
  })

  it('absent pour une compétence déjà travaillée (pas de leçon non plus)', () => {
    const plan = planPour(competence('C032'))
    const e = entreeDe(plan, sessionAvec([{ skill_id: 'C032' }]))
    expect(e.lecon).toBe(false)
    expect(e.chercheDAbord).toBe(false)
    expect(etapesDe(plan, e).some((x) => x.adresse.endsWith('/cherche'))).toBe(false)
  })

  it('absent pour une carte sans « Cherche d’abord »', () => {
    const plan = planPour(competence('A029'))
    const e = entreeDe(plan, sessionAvec())
    expect(e.lecon).toBe(true)
    expect(e.chercheDAbord).toBe(false)
    expect(etapesDe(plan, e).some((x) => x.adresse.endsWith('/cherche'))).toBe(false)
  })

  it('absent en mode contrôle', () => {
    const c032 = competence('C032')
    const controle = {
      controle: { chapitres: ['MM-C-04'], date_controle: '2026-11-20' },
      aujourdhui: [{ kind: 'exercices', skill: c032 }],
    } as unknown as DailyPlan['controle']
    const plan = planPour(c032, controle)
    const e = entreeDe(plan, sessionAvec())
    expect(e.chercheDAbord).toBe(false)
    expect(etapesDe(plan, e).some((x) => x.adresse.endsWith('/cherche'))).toBe(false)
  })
})

describe('etapesEnClair (accueil A, 2 decembre 2026)', () => {
  it('compte les etapes identiques qui se suivent', () => {
    expect(etapesEnClair(['Rappel', 'Rappel', 'Rappel', 'Leçon', 'Défis', 'Exercices'])).toBe('3 rappels, leçon, défis, exercices')
  })
  it('ne double pas le s d un mot deja au pluriel', () => {
    expect(etapesEnClair(['Exercices', 'Exercices'])).toBe('2 exercices')
  })
  it('garde les etapes separees qui ne se suivent pas', () => {
    expect(etapesEnClair(['Rappel', 'Leçon', 'Rappel'])).toBe('Rappel, leçon, rappel')
  })
  it('liste vide : texte vide', () => {
    expect(etapesEnClair([])).toBe('')
  })
})
