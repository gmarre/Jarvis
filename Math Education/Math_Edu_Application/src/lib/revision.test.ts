import { describe, expect, it } from 'vitest'

import { bandeauRevision, jourDuControle, type EntreeBandeau } from './revision'

const base: EntreeBandeau = {
  controle: null,
  pas: { etat: 'exercices', journeeFinie: false },
  priorite: 'Priorités de calcul',
  besoinPour: 'développer une expression',
  chemin: { rang: 1, total: 3 },
  autresLacunes: 2,
  prochaineSeance: 'mercredi 11, environ 20 min',
  devoir: null,
}

describe('bandeauRevision', () => {
  it('montre la compétence à débloquer, ce qu’elle ouvre et l’étape du chemin', () => {
    const b = bandeauRevision(base)!
    expect(b.mode).toBe('debloquer')
    expect(b.titre).toBe('Priorités de calcul')
    expect(b.sous).toBe('Tu en as besoin pour : développer une expression.')
    expect(b.etapes).toEqual(['cours', 'faire', 'faire'])
    expect(b.etapesTexte).toBe('Étape 1 sur 3 avant ce que demande ta classe')
    expect(b.autre).toBe('Puis 2 autres')
    expect(b.ajoutControle).toBe(true)
    expect(b.go).toBe('Go')
  })

  it('fait passer le contrôle avant tout', () => {
    const b = bandeauRevision({
      ...base,
      pas: { etat: 'controle', journeeFinie: false },
      controle: { nom: 'Fractions', jour: 'vendredi 13', joursRestants: 5, aTravailler: 2, chapitres: ['pret', 'cours', 'faire'], controleBlanc: false, autres: 1, testFait: true },
    })!
    expect(b.mode).toBe('controle')
    expect(b.titre).toBe('Fractions, vendredi 13')
    expect(b.sous).toBe('Dans 5 jours. 2 notions à débloquer avant.')
    expect(b.etapesTexte).toBe('1 chapitre prêt sur 3')
    expect(b.autre).toBe('+ 1 autre contrôle')
    expect(b.ajoutControle).toBe(false)
  })

  it('annonce le contrôle blanc la veille', () => {
    const b = bandeauRevision({
      ...base,
      controle: { nom: 'Fractions', jour: 'vendredi 13', joursRestants: 1, aTravailler: 0, chapitres: ['pret', 'pret'], controleBlanc: true, autres: 0, testFait: true },
    })!
    expect(b.sous).toBe('Dernière séance avant ton contrôle.')
    expect(b.go).toBe('Go : contrôle blanc')
    expect(b.note).toContain('contrôle blanc')
  })

  it('commence par le test de 15 questions tant qu’il n’est pas fait', () => {
    const b = bandeauRevision({
      ...base,
      controle: { nom: 'Fractions', jour: 'vendredi 13', joursRestants: 5, aTravailler: 2, chapitres: ['faire'], controleBlanc: false, autres: 0, testFait: false },
    })!
    expect(b.sous).toBe('Dans 5 jours. Go commence par un test de 15 questions pour savoir quoi réviser.')
    expect(b.go).toBe('Go : le test')
    expect(b.etapes).toBeNull()
  })

  it('dit que la séance est faite et propose de continuer en contour', () => {
    const b = bandeauRevision({ ...base, pas: { etat: 'fini', journeeFinie: true } })!
    expect(b.mode).toBe('fait')
    expect(b.sous).toBe('Prochaine séance mercredi 11, environ 20 min.')
    expect(b.goPlein).toBe(false)
  })

  it('remplace l’étape du chemin par le devoir quand Go le fait', () => {
    const b = bandeauRevision({ ...base, devoir: 'pour jeudi' })!
    expect(b.note).toBe('Go fait aussi ton devoir pour jeudi.')
    expect(b.etapes).toBeNull()
  })

  it('ne montre rien sans contrôle ni lacune', () => {
    expect(bandeauRevision({ ...base, priorite: null })).toBeNull()
  })

  it('nomme le jour du contrôle', () => {
    expect(jourDuControle('2026-11-13')).toBe('vendredi 13')
  })
})
