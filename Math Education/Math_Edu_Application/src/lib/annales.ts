// Petits textes des annales (A12), partages par la liste et la page d'un sujet.
import type { SujetResume } from '@/lib/sujet'

export const EXAMENS: Record<SujetResume['examen'], string> = {
  dnb: 'Brevet',
  eam: 'Épreuve anticipée de 1re',
  bac: 'Baccalauréat',
}

/** 120 -> « 2 h », 100 -> « 1 h 40 », 20 -> « 20 min ». */
export function duree(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`
}

/** « Sujet type, écrit par Racine d'après le sujet de 2018 » : jamais présenté comme officiel. */
export function origineDuSujet(s: Pick<SujetResume, 'nature' | 'inspire_de'>): string {
  if (s.nature === 'officiel') return 'Sujet officiel'
  const annee = s.inspire_de?.match(/(\d{4})/)?.[1]
  return annee ? `Sujet type, écrit par Racine d’après le sujet de ${annee}` : 'Sujet type, écrit par Racine'
}

/** Chronometre : « 1:05:09 » ou « 42:07 ». */
export function chrono(secondes: number): string {
  const s = Math.max(0, Math.floor(secondes))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`
}

/** Nom d'une partie d'epreuve (format 2027) : « Automatismes », « Problèmes ». */
export function libellePartie(key: string): string {
  if (key === 'automatismes') return 'Automatismes'
  if (key === 'problemes') return 'Problèmes'
  return key.charAt(0).toUpperCase() + key.slice(1)
}
