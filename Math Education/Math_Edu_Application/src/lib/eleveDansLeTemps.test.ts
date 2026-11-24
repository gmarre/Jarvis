import { describe, expect, it } from 'vitest'

import { competencesQuiResistent, lundiDe, reussite, semaines } from '@/lib/eleveDansLeTemps'
import type { ExerciseAttempt } from '@/types/domain'

// Mardi 24 novembre 2026, 10 h (heure locale).
const MAINTENANT = new Date(2026, 10, 24, 10, 0, 0)

function t(jour: Date, skill: string, juste: boolean, secondes = 60): ExerciseAttempt {
  return { id: `${jour.getTime()}-${skill}-${juste}`, exercise_id: 'x', skill_id: skill, answer: '', is_correct: juste, duration_s: secondes, created_at: jour.toISOString() }
}

describe('eleveDansLeTemps', () => {
  it('le lundi de la semaine, a minuit', () => {
    expect(lundiDe(MAINTENANT)).toEqual(new Date(2026, 10, 23))
    // Un dimanche appartient a la semaine commencee le lundi d'avant.
    expect(lundiDe(new Date(2026, 10, 29, 20))).toEqual(new Date(2026, 10, 23))
  })

  it('range les exercices dans les 4 dernieres semaines, semaine en cours comprise', () => {
    const s = semaines(
      [
        t(new Date(2026, 10, 24, 9), 'B001', true, 120),
        t(new Date(2026, 10, 23, 18), 'B001', false, 60),
        t(new Date(2026, 10, 18, 18), 'B002', true),
        t(new Date(2026, 10, 2, 18), 'B002', true),
        // Trop ancien (avant le lundi 2 novembre) : ignore.
        t(new Date(2026, 10, 1, 18), 'B002', true),
      ],
      MAINTENANT,
    )
    expect(s.map((x) => x.debut)).toEqual(['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23'])
    expect(s.map((x) => x.exercices)).toEqual([1, 0, 1, 2])
    expect(s[3]).toMatchObject({ reussis: 1, minutes: 3 })
    expect(reussite(s[3])).toBe(50)
    expect(reussite(s[1])).toBeNull()
  })

  it('les competences qui resistent : au moins 3 erreurs, plus d’erreurs que de reussites, sur 28 jours', () => {
    const hier = new Date(2026, 10, 23, 18)
    const vieux = new Date(2026, 9, 1)
    const liste = [
      ...[1, 2, 3, 4].map(() => t(hier, 'C010', false)),
      t(hier, 'C010', true),
      ...[1, 2, 3].map(() => t(hier, 'B006', false)),
      ...[1, 2, 3].map(() => t(hier, 'B006', true)),
      ...[1, 2, 3].map(() => t(hier, 'D001', false)),
      ...[1, 2, 3, 4, 5].map(() => t(vieux, 'G001', false)),
    ]
    expect(competencesQuiResistent(liste, MAINTENANT)).toEqual([
      { skillId: 'C010', erreurs: 4, essais: 5 },
      { skillId: 'D001', erreurs: 3, essais: 3 },
    ])
  })
})
