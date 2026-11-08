import { describe, expect, it } from 'vitest'

import { heureBornee, planifierNotifications, type EntreePlanification } from './notificationsTelephone'

// Horloge fixee : mardi 20 octobre 2026, 10 h (heure locale).
const MAINTENANT = new Date(2026, 9, 20, 10, 0)
const le = (jour: number) => new Date(2026, 9, jour, 9).toISOString()
const LUN_MER_VEN = [1, 3, 5]

const entree = (reglage: Partial<EntreePlanification> = {}): EntreePlanification => ({
  joursTravail: LUN_MER_VEN,
  heure: '17:00',
  controles: [],
  journeeFaite: false,
  maintenant: MAINTENANT,
  ...reglage,
})

describe('heureBornee', () => {
  it('ramene une heure de nuit dans la plage permise', () => {
    expect(heureBornee('06:00')).toBe('07:30')
    expect(heureBornee('22:15')).toBe('19:00')
    expect(heureBornee('17:45')).toBe('17:45')
  })

  it('prend 17:00 pour une heure illisible', () => {
    expect(heureBornee('')).toBe('17:00')
  })
})

describe('planifierNotifications', () => {
  it('ne notifie que les jours de travail, a l heure choisie, sur 14 jours', () => {
    const prevues = planifierNotifications(entree())
    // Du mardi 20 au lundi 2 novembre : mer 21, ven 23, lun 26, mer 28, ven 30, lun 2.
    expect(prevues.map((p) => p.quand.getDate())).toEqual([21, 23, 26, 28, 30, 2])
    expect(prevues.every((p) => p.quand.getHours() === 17 && p.quand.getMinutes() === 0)).toBe(true)
    expect(prevues[0].titre).toBe('C’est ton jour de maths')
  })

  it('annonce un controle le jour de son echeance, meme hors des jours de travail', () => {
    const prevues = planifierNotifications(entree({ controles: [{ competence: 'Fractions égales', echeance: le(22) }] }))
    const jeudi = prevues.find((p) => p.quand.getDate() === 22)
    expect(jeudi?.titre).toBe('Contrôle du jour')
    expect(jeudi?.corps).toContain('Fractions égales')
  })

  it('regroupe plusieurs controles du meme jour en une seule notification', () => {
    const controles = [
      { competence: 'A', echeance: le(21) },
      { competence: 'B', echeance: le(21) },
    ]
    const mercredi = planifierNotifications(entree({ controles })).filter((p) => p.quand.getDate() === 21)
    expect(mercredi).toHaveLength(1)
    expect(mercredi[0].titre).toBe('2 contrôles aujourd’hui')
  })

  it('reporte les controles en retard sur la premiere notification', () => {
    const prevues = planifierNotifications(entree({ joursTravail: [], controles: [{ competence: 'A', echeance: le(15) }] }))
    expect(prevues).toHaveLength(1)
    expect(prevues[0].quand.getDate()).toBe(20)
    expect(prevues[0].titre).toBe('Contrôle du jour')
  })

  it('ne notifie pas aujourd hui quand la journee est faite', () => {
    const prevues = planifierNotifications(entree({ joursTravail: [2], journeeFaite: true }))
    expect(prevues.map((p) => p.quand.getDate())).toEqual([27])
  })

  it('saute aujourd hui quand l heure est passee', () => {
    const soir = new Date(2026, 9, 20, 18, 0)
    const prevues = planifierNotifications(entree({ joursTravail: [2], maintenant: soir }))
    expect(prevues.map((p) => p.quand.getDate())).toEqual([27])
  })

  it('ne programme jamais la nuit, meme avec une heure demandee hors plage', () => {
    const prevues = planifierNotifications(entree({ heure: '23:30' }))
    expect(prevues.every((p) => p.quand.getHours() === 19 && p.quand.getMinutes() === 0)).toBe(true)
  })

  it('donne a chaque jour un identifiant stable, pour remplacer sans doublon', () => {
    const [premiere] = planifierNotifications(entree())
    expect(premiere.id).toBe(20261021)
  })

  it('previent le second jour manque que la flamme s eteint, meme un jour de repos, puis propose de la relancer', () => {
    // Serie de 3 jours (sam 17, dim 18, lun 19) ; mardi 20 manque, pardonne.
    const prevues = planifierNotifications(entree({ datesTravail: [le(17), le(18), le(19)] }))
    const parJour = Object.fromEntries(prevues.map((p) => [p.quand.getDate(), p]))
    expect(parJour[21].titre).toBe('🔥 Ta flamme de 3 jours s’éteint ce soir')
    // Jeudi 22 n'est pas un jour de travail : le message part quand meme.
    expect(parJour[22].titre).toBe('Relance ta flamme')
    expect(parJour[22].corps).toContain('série de 3 jours')
    expect(parJour[23].corps).toBe('15 minutes pour avancer sur ton parcours.')
    // Toujours une seule notification par jour.
    expect(new Set(prevues.map((p) => p.id)).size).toBe(prevues.length)
  })

  it('avant 15 ans, ne parle jamais de perte : seulement la semaine a tenir (Q7)', () => {
    const prevues = planifierNotifications(entree({ datesTravail: [le(17), le(18), le(19)], sansPerte: true }))
    const textes = prevues.map((p) => `${p.titre} ${p.corps}`).join(' | ')
    expect(textes).not.toMatch(/s’éteint|arrêtée|Relance/)
    // Jeudi 22 n'est pas un jour de travail : plus de message ce jour-la.
    expect(prevues.some((p) => p.quand.getDate() === 22)).toBe(false)
    expect(prevues.find((p) => p.quand.getDate() === 21)?.corps).toBe('Une séance aujourd’hui et ta semaine est tenue.')
  })

  it('parle de la flamme encore vivante avant le jour ou elle est en jeu', () => {
    const prevues = planifierNotifications(
      entree({ datesTravail: [le(18), le(19), new Date(2026, 9, 20, 8).toISOString()], journeeFaite: true }),
    )
    const parJour = Object.fromEntries(prevues.map((p) => [p.quand.getDate(), p]))
    expect(parJour[21].corps).toBe('Ta flamme de 3 jours t’attend : 15 minutes pour la prolonger.')
    expect(parJour[22].titre).toBe('🔥 Ta flamme de 3 jours s’éteint ce soir')
    expect(parJour[23].titre).toBe('Relance ta flamme')
  })

  it('n alerte pas pour une serie de moins de 3 jours', () => {
    const prevues = planifierNotifications(entree({ datesTravail: [le(18), le(19)] }))
    expect(prevues.some((p) => p.titre.includes('flamme'))).toBe(false)
  })

  it('l alerte du jour mentionne le controle qui tombe ce jour-la', () => {
    const prevues = planifierNotifications(
      entree({ datesTravail: [le(17), le(18), le(19)], controles: [{ competence: 'Fractions', echeance: le(21) }] }),
    )
    const mercredi = prevues.find((p) => p.quand.getDate() === 21)
    expect(mercredi?.corps).toBe('Ton contrôle du jour suffit pour la garder allumée.')
  })
})
