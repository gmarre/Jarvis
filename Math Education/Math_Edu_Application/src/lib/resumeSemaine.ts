// « Mes 7 derniers jours » a l'accueil (R6, combinaison A des maquettes R1,
// validee par Gauthier le 10 novembre 2026).
//
// Les memes chiffres que le resume envoye au parent le dimanche : meme
// fonction `resumer` (supabase/functions/_shared/rapport.ts), memes regles
// (rapport-hebdo : niveau 4 ou plus, ligne modifiee dans les 7 jours, hors
// supposees du test). L'eleve et son parent lisent donc le meme nombre.
//
// « Acquise ou confirmée » et non « acquise cette semaine » : une ligne au
// niveau 4 modifiee dans la semaine peut etre un rappel reussi ; la date
// d'acquisition n'est pas enregistree.
//
// Module pur.

import { resumer, type ResumeSemaine } from '../../supabase/functions/_shared/rapport'
import type { Niveau } from './maitrise'
import type { ExerciseAttempt, FlashcardProgress, SkillProgress, SuperAttempt } from '@/types/domain'

const SEPT_JOURS_MS = 7 * 24 * 3600 * 1000

export interface SemaineDeLEleve extends ResumeSemaine {
  /** Competences travaillees ces 7 jours, la plus recente d'abord, avec leur niveau d'aujourd'hui. */
  niveaux: { skillId: string; niveau: Niveau }[]
  /** Rien a montrer : le bandeau se cache plutot que d'afficher des zeros. */
  vide: boolean
}

export function resumeSemaine(
  h: {
    attempts: ExerciseAttempt[]
    progress: Record<string, SkillProgress | undefined>
    defis: Record<string, FlashcardProgress | undefined>
    superAttempts: SuperAttempt[]
  },
  maintenant: Date,
): SemaineDeLEleve {
  const depuis = maintenant.getTime() - SEPT_JOURS_MS
  const recent = (date: string | null | undefined) => Boolean(date) && new Date(date as string).getTime() >= depuis

  const tentatives = h.attempts.filter((a) => recent(a.created_at))
  const acquises = Object.values(h.progress).filter((p) => p && p.niveau >= 4 && !p.suppose && recent(p.updated_at)).length
  const cartesRevues = Object.values(h.defis).filter((d) => d && recent(d.updated_at)).length
  const superReussis = h.superAttempts.filter((s) => s.reussi && recent(s.created_at)).length
  const r = resumer({ tentatives, acquises, cartesRevues, superReussis })

  const vues = new Set<string>()
  const niveaux: SemaineDeLEleve['niveaux'] = []
  for (const a of [...tentatives].sort((x, y) => y.created_at.localeCompare(x.created_at))) {
    if (vues.has(a.skill_id)) continue
    vues.add(a.skill_id)
    niveaux.push({ skillId: a.skill_id, niveau: (h.progress[a.skill_id]?.niveau ?? 0) as Niveau })
  }

  return { ...r, niveaux, vide: r.exercices === 0 && r.cartesRevues === 0 && r.superReussis === 0 }
}
