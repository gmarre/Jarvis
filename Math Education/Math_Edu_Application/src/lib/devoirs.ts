import { estDeLaBanque, modeles } from '@/lib/annales'
import type { SujetAttempt, SujetResume } from '@/lib/sujet'
import type { Devoir, DevoirSujet } from '@/types/domain'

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

/**
 * Les sujets qu'un professeur peut donner en devoir d'entrainement (R9, P4) :
 * les devoirs blancs de la classe de l'eleve et, en 3e, un sujet de brevet par
 * modele (sa version de base). Ni la banque ni les sujets d'une autre classe.
 */
export function entrainementsPour<T extends Pick<SujetResume, 'id' | 'examen' | 'nature' | 'inspire_de' | 'school_level' | 'serie'>>(
  sujets: T[],
  niveau: string | null | undefined,
): T[] {
  if (!niveau) return []
  const devoirsBlancs = sujets.filter((s) => s.examen === 'devoir' && s.school_level === niveau)
  const brevets = niveau === '3e' ? modeles(sujets.filter((s) => s.examen === 'dnb' && !estDeLaBanque(s))).map((m) => m.base) : []
  return [...devoirsBlancs, ...brevets]
}

/**
 * Un devoir d'entrainement est « fait » quand l'eleve a rendu ce sujet en entier
 * depuis qu'il lui a ete donne ; « en retard » apres l'echeance, comme un devoir
 * de competence.
 */
export function etatDevoirSujet(
  devoir: Pick<DevoirSujet, 'sujet_id' | 'echeance' | 'cree_le'>,
  passages: Pick<SujetAttempt, 'sujet_id' | 'mode' | 'created_at'>[],
  aujourdhui: string,
): 'fait' | 'en_retard' | 'a_faire' {
  const rendu = passages.some((p) => p.sujet_id === devoir.sujet_id && p.mode === 'epreuve' && p.created_at >= devoir.cree_le)
  if (rendu) return 'fait'
  return devoir.echeance < aujourdhui ? 'en_retard' : 'a_faire'
}
