import type { ExerciseAttempt } from '@/types/domain'

// La fiche d'un eleve dans le temps, vue par son professeur (R9, P2, 23 novembre
// 2026) : les 4 dernieres semaines (exercices, reussite, minutes) et les
// competences qui resistent. Pur et teste : l'ecran ne fait que dessiner.

export interface Semaine {
  /** Lundi de la semaine, « 2026-11-23 ». */
  debut: string
  exercices: number
  reussis: number
  minutes: number
}

export interface CompetenceQuiResiste {
  skillId: string
  erreurs: number
  essais: number
}

const JOUR_MS = 86_400_000

/** « 2026-11-23 » en heure locale. */
function jourDe(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Le lundi (local, a minuit) de la semaine d'une date. */
export function lundiDe(d: Date): Date {
  const l = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  l.setDate(l.getDate() - ((l.getDay() + 6) % 7))
  return l
}

/** Les `n` dernieres semaines, de la plus ancienne a la semaine en cours (comprise). */
export function semaines(tentatives: ExerciseAttempt[], maintenant: Date = new Date(), n = 4): Semaine[] {
  const lundi = lundiDe(maintenant)
  const debuts = Array.from({ length: n }, (_, k) => {
    const d = new Date(lundi)
    d.setDate(d.getDate() - 7 * (n - 1 - k))
    return d
  })
  const res: Semaine[] = debuts.map((d) => ({ debut: jourDe(d), exercices: 0, reussis: 0, minutes: 0 }))
  const secondes = res.map(() => 0)
  for (const t of tentatives) {
    const quand = new Date(t.created_at)
    const k = debuts.findIndex((d, i) => quand >= d && (i === n - 1 ? quand <= maintenant : quand < debuts[i + 1]))
    if (k < 0) continue
    res[k].exercices += 1
    if (t.is_correct) res[k].reussis += 1
    secondes[k] += Math.max(0, t.duration_s)
  }
  res.forEach((s, k) => (s.minutes = Math.round(secondes[k] / 60)))
  return res
}

/**
 * Les competences ou l'eleve se trompe le plus sur les `jours` derniers jours :
 * au moins `minErreurs` erreurs et plus d'erreurs que de reussites. Les plus
 * resistantes d'abord, `max` au plus.
 */
export function competencesQuiResistent(
  tentatives: ExerciseAttempt[],
  maintenant: Date = new Date(),
  { jours = 28, minErreurs = 3, max = 3 }: { jours?: number; minErreurs?: number; max?: number } = {},
): CompetenceQuiResiste[] {
  const depuis = maintenant.getTime() - jours * JOUR_MS
  const parCompetence = new Map<string, CompetenceQuiResiste>()
  for (const t of tentatives) {
    if (Date.parse(t.created_at) < depuis) continue
    const c = parCompetence.get(t.skill_id) ?? { skillId: t.skill_id, erreurs: 0, essais: 0 }
    c.essais += 1
    if (!t.is_correct) c.erreurs += 1
    parCompetence.set(t.skill_id, c)
  }
  return [...parCompetence.values()]
    .filter((c) => c.erreurs >= minErreurs && c.erreurs * 2 > c.essais)
    .sort((a, b) => b.erreurs - a.erreurs || b.erreurs / b.essais - a.erreurs / a.essais || a.skillId.localeCompare(b.skillId))
    .slice(0, max)
}

/** Part de reussite en pourcentage entier, ou null sans exercice. */
export function reussite(s: Semaine): number | null {
  return s.exercices === 0 ? null : Math.round((100 * s.reussis) / s.exercices)
}
