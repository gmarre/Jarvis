import type { ProgressMap } from './dag'
import type { Devoir } from '@/types/domain'

// Bilan d'un mois (sprint C2-C3, page « Mon mois », decision du 26 octobre
// 2026), calcule a l'affichage a partir de ce qui est deja enregistre.
//
// La base ne garde pas la date d'acquisition d'une competence ni ne marque une
// reponse comme controle : le bilan dit donc ce qu'il sait mesurer, sans
// arrondir. « Acquises » = competences travaillees dans le mois et acquises
// aujourd'hui (niveau 4 ou 5).

export interface BilanMois {
  joursDeTravail: number
  exercicesReussis: number
  superReussis: number
  /** Competences travaillees dans le mois, acquises aujourd'hui. */
  acquises: string[]
  /** Devoirs a rendre dans le mois, et ceux dont la competence est acquise. */
  devoirs: { total: number; faits: number }
}

/** « 2026-10 » d'une date, en heure locale. */
export function moisDe(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function bilanDuMois(
  mois: string,
  tentatives: { skill_id: string; is_correct: boolean; created_at: string }[],
  passagesSuper: { reussi: boolean; created_at: string }[],
  progress: ProgressMap,
  devoirs: Devoir[],
): BilanMois {
  const duMois = tentatives.filter((t) => moisDe(new Date(t.created_at)) === mois)
  const jours = new Set(duMois.map((t) => new Date(t.created_at).toDateString()))
  const travaillees = new Set(duMois.map((t) => t.skill_id))
  const acquises = [...travaillees].filter((id) => (progress[id]?.niveau ?? 0) >= 4).sort()
  const devoirsDuMois = devoirs.filter((d) => d.echeance.startsWith(mois))
  return {
    joursDeTravail: jours.size,
    exercicesReussis: duMois.filter((t) => t.is_correct).length,
    superReussis: passagesSuper.filter((p) => p.reussi && moisDe(new Date(p.created_at)) === mois).length,
    acquises,
    devoirs: {
      total: devoirsDuMois.length,
      faits: devoirsDuMois.filter((d) => (progress[d.skill_id]?.niveau ?? 0) >= 4).length,
    },
  }
}
