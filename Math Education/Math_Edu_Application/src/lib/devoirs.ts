import type { Devoir } from '@/types/domain'

// Devoirs donnes par un professeur (sprint C2, migration 0027). Un devoir est
// fait quand sa competence est acquise : rien a cocher, c'est le travail qui
// le prouve. Les devoirs ouverts passent en tete du plan du jour, le plus
// proche de son echeance d'abord.

/** Devoirs dont la competence n'est pas encore acquise, par echeance croissante. */
export function devoirsOuverts(devoirs: Devoir[], estAcquise: (skillId: string) => boolean): Devoir[] {
  return devoirs
    .filter((d) => !estAcquise(d.skill_id))
    .sort((a, b) => a.echeance.localeCompare(b.echeance) || a.cree_le.localeCompare(b.cree_le))
}

/** « en retard » apres l'echeance (le jour meme compte encore), « a faire » sinon. */
export function etatDevoir(devoir: Devoir, acquise: boolean, aujourdhui: string): 'fait' | 'en_retard' | 'a_faire' {
  if (acquise) return 'fait'
  return devoir.echeance < aujourdhui ? 'en_retard' : 'a_faire'
}

/** La date du jour, locale, au format de `echeance`. */
export function jourLocal(date: Date = new Date()): string {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const j = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${m}-${j}`
}
