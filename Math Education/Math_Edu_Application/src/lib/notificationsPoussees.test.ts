import { describe, expect, it } from 'vitest'

import {
  contenuDevoir,
  contenuMessage,
  destinataireDuMessage,
  encoreRecent,
  routeSure,
} from '../../supabase/functions/_shared/notifications'

// Regles de la fonction « notifier » (R14, case E4) : meme fichier que le serveur.

describe('notifications poussees', () => {
  const suivi = { prof_id: 'prof', eleve_id: 'eleve' }

  it('envoie a l autre membre du suivi, jamais a un tiers', () => {
    expect(destinataireDuMessage('prof', suivi)).toBe('eleve')
    expect(destinataireDuMessage('eleve', suivi)).toBe('prof')
    expect(destinataireDuMessage('intrus', suivi)).toBeNull()
  })

  it('ne notifie qu une ecriture de moins de deux minutes', () => {
    const t = Date.parse('2026-11-30T20:00:00Z')
    expect(encoreRecent('2026-11-30T19:59:00Z', t)).toBe(true)
    expect(encoreRecent('2026-11-30T19:57:59Z', t)).toBe(false)
    // Horloge de la base un peu en avance : toleree, mais pas un futur lointain.
    expect(encoreRecent('2026-11-30T20:00:20Z', t)).toBe(true)
    expect(encoreRecent('2026-11-30T20:05:00Z', t)).toBe(false)
    expect(encoreRecent('pas une date', t)).toBe(false)
  })

  it('garde un texte neutre, sans le contenu du message', () => {
    // Option M2 (2 decembre 2026) : l'eleve arrive dans son espace Mentorat, sur le bon onglet.
    expect(contenuMessage(true)).toEqual({ titre: 'Nouveau message', corps: 'Ton mentor t’a écrit.', route: '/mentorat?onglet=messages' })
    expect(contenuMessage(false)).toEqual({ titre: 'Nouveau message', corps: 'Ton élève t’a écrit.', route: '/messages' })
    expect(contenuDevoir().route).toBe('/mentorat?onglet=semaine')
    for (const r of ['/mentorat?onglet=messages', '/mentorat?onglet=semaine']) expect(routeSure(r)).toBe(r)
    expect(routeSure('/mentorat?onglet=autre')).toBeNull()
  })

  it('n ouvre que les ecrans prevus depuis une notification', () => {
    expect(routeSure('/messages')).toBe('/messages')
    expect(routeSure('/admin')).toBeNull()
    expect(routeSure('https://exemple.fr')).toBeNull()
    expect(routeSure(undefined)).toBeNull()
  })
})
