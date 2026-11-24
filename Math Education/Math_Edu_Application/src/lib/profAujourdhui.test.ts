import { describe, expect, it } from 'vitest'

import { coursSansCompteRendu, demandesEnAttente, elevesARelancer, joursEntre, raisonsDeRelancer, texteRaison, type EleveSuivi } from '@/lib/profAujourdhui'
import type { SuiviProf } from '@/types/domain'

const PROF = 'prof-1'
const AUJOURDHUI = '2026-11-24'
const MAINTENANT = new Date('2026-11-24T10:00:00Z')

function suivi(prenom: string, etat: SuiviProf['etat'] = 'actif', demande_par: SuiviProf['demande_par'] = 'prof'): SuiviProf {
  return { suivi_id: `s-${prenom}`, eleve_id: `e-${prenom}`, prenom, niveau_scolaire: '5e', etat, partage: true, demande_le: '2026-11-01', demande_par }
}

function eleve(prenom: string, autre: Partial<EleveSuivi> = {}): EleveSuivi {
  return {
    suivi: suivi(prenom),
    // Un exercice hier : actif par defaut.
    tentatives: [{ id: 't', exercise_id: 'x', skill_id: 'B001', answer: '1', is_correct: true, duration_s: 10, created_at: '2026-11-23T18:00:00Z' }],
    devoirs: [],
    controles: [],
    messages: [],
    progression: {},
    ...autre,
  }
}

describe('profAujourdhui', () => {
  it('compte les jours entre deux dates', () => {
    expect(joursEntre('2026-11-24', '2026-11-30')).toBe(6)
    expect(joursEntre('2026-11-24', '2026-11-24')).toBe(0)
  })

  it('un eleve actif sans rien en attente n’est pas a relancer', () => {
    expect(raisonsDeRelancer(eleve('Léa'), PROF, AUJOURDHUI, MAINTENANT)).toEqual([])
  })

  it('le dernier message de l’eleve ou du parent attend une reponse ; pas celui du professeur', () => {
    const msg = (auteur: string, quand: string) => ({ id: quand, suivi_id: 's', auteur_id: auteur, texte: '…', cree_le: quand, signale_le: null })
    const attend = eleve('Léa', { messages: [msg(PROF, '2026-11-20T10:00:00Z'), msg('e-Léa', '2026-11-22T10:00:00Z')] })
    expect(raisonsDeRelancer(attend, PROF, AUJOURDHUI, MAINTENANT)).toEqual([{ type: 'message', depuis: '2026-11-22T10:00:00Z' }])
    const repondu = eleve('Léa', { messages: [msg('e-Léa', '2026-11-20T10:00:00Z'), msg(PROF, '2026-11-22T10:00:00Z')] })
    expect(raisonsDeRelancer(repondu, PROF, AUJOURDHUI, MAINTENANT)).toEqual([])
  })

  it('un devoir en retard compte seulement sur une progression partagee', () => {
    const devoir = { id: 'd', prof_id: PROF, eleve_id: 'e', skill_id: 'B002', echeance: '2026-11-20', cree_le: '2026-11-10' }
    const enRetard = eleve('Léa', { devoirs: [devoir] })
    expect(raisonsDeRelancer(enRetard, PROF, AUJOURDHUI, MAINTENANT)).toEqual([{ type: 'devoir_en_retard', skillId: 'B002', echeance: '2026-11-20' }])
    expect(raisonsDeRelancer(eleve('Léa', { devoirs: [devoir], progression: null }), PROF, AUJOURDHUI, MAINTENANT)).toEqual([])
    // Le jour meme compte encore.
    expect(raisonsDeRelancer(eleve('Léa', { devoirs: [{ ...devoir, echeance: AUJOURDHUI }] }), PROF, AUJOURDHUI, MAINTENANT)).toEqual([])
  })

  it('un controle dans 7 jours ou moins, jamais un controle passe', () => {
    const c = (date: string) => ({ id: date, eleve_id: 'e', date_controle: date, chapitres: [], competences: [], cree_le: '2026-11-01' })
    const e = eleve('Léa', { controles: [c('2026-11-26'), c('2026-12-10'), c('2026-11-20')] })
    expect(raisonsDeRelancer(e, PROF, AUJOURDHUI, MAINTENANT)).toEqual([{ type: 'controle_proche', date: '2026-11-26', dansJours: 2 }])
  })

  it('une semaine sans exercice, ou aucun exercice, c’est decrocher', () => {
    const vieux = [{ id: 't', exercise_id: 'x', skill_id: 'B001', answer: '1', is_correct: true, duration_s: 10, created_at: '2026-11-14T10:00:00Z' }]
    expect(raisonsDeRelancer(eleve('Léa', { tentatives: vieux }), PROF, AUJOURDHUI, MAINTENANT)).toEqual([{ type: 'inactif', jours: 10 }])
    expect(raisonsDeRelancer(eleve('Léa', { tentatives: [] }), PROF, AUJOURDHUI, MAINTENANT)).toEqual([{ type: 'inactif', jours: null }])
  })

  it('range les eleves par nombre de raisons et ignore les suivis non actifs', () => {
    const tom = eleve('Tom', { tentatives: [] })
    const ali = eleve('Ali', { tentatives: [], controles: [{ id: 'c', eleve_id: 'e', date_controle: '2026-11-25', chapitres: [], competences: [], cree_le: '2026-11-01' }] })
    const fini = { ...eleve('Zoé', { tentatives: [] }), suivi: suivi('Zoé', 'termine') }
    expect(elevesARelancer([tom, eleve('Léa'), fini, ali], PROF, AUJOURDHUI, MAINTENANT).map((r) => r.suivi.prenom)).toEqual(['Ali', 'Tom'])
  })

  it('seules les demandes des eleves attendent le professeur', () => {
    const s = [suivi('A', 'demande', 'eleve'), suivi('B', 'demande', 'prof'), suivi('C')]
    expect(demandesEnAttente(s).map((x) => x.prenom)).toEqual(['A'])
  })

  it('dit chaque raison en clair', () => {
    const nom = () => 'Les tables de 6 à 9'
    expect(texteRaison({ type: 'controle_proche', date: 'x', dansJours: 1 }, nom)).toBe('a un contrôle demain')
    expect(texteRaison({ type: 'devoir_en_retard', skillId: 'B006', echeance: 'x' }, nom)).toBe('devoir en retard : Les tables de 6 à 9')
    expect(texteRaison({ type: 'inactif', jours: 9 }, nom)).toBe('aucun exercice depuis 9 jours')
  })
})

describe('cours sans compte rendu (R9, P3)', () => {
  const s = (id: string, start_at: string, places_prises = 2, prof_id = PROF) => ({ id, prof_id, start_at, places_prises })
  it('commencés, avec un inscrit, depuis moins de 14 jours, sans compte rendu, le plus récent d’abord', () => {
    const slots = [
      s('hier', '2026-11-23T17:00:00Z'),
      s('ce-matin', '2026-11-24T08:00:00Z'),
      s('demain', '2026-11-25T17:00:00Z'),
      s('vide', '2026-11-22T17:00:00Z', 0),
      s('vieux', '2026-11-01T17:00:00Z'),
      s('ecrit', '2026-11-21T17:00:00Z'),
      s('autre-prof', '2026-11-23T17:00:00Z', 2, 'prof-2'),
    ]
    expect(coursSansCompteRendu(slots, PROF, [{ slot_id: 'ecrit' }], MAINTENANT).map((x) => x.id)).toEqual(['ce-matin', 'hier'])
  })
})
