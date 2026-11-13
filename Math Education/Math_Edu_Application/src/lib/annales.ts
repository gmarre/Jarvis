// Petits textes des annales (A12) et des devoirs blancs (A11), partages par
// les listes et la page d'un sujet. Un devoir blanc est un sujet comme un
// autre (meme correction, ne change pas les niveaux), rattache a un chapitre
// du college : sa classe dans `school_level`, ses lettres de domaine dans `serie`.
import { NOM_COURT, rangDansLaListe } from '@/lib/domaines'
import type { SujetResume } from '@/lib/sujet'

export const EXAMENS: Record<SujetResume['examen'], string> = {
  dnb: 'Brevet',
  eam: 'Épreuve anticipée de 1re',
  bac: 'Baccalauréat',
  devoir: 'Devoir blanc',
}

export function estDevoir(s: Pick<SujetResume, 'examen'>): boolean {
  return s.examen === 'devoir'
}

/** Les annales ne montrent pas les devoirs blancs, qui ont leur page. */
export function sujetsDesAnnales<T extends Pick<SujetResume, 'examen'>>(sujets: T[]): T[] {
  return sujets.filter((s) => !estDevoir(s))
}

/** « BC » -> « Calcul et fractions », « ABC » -> « Numération, calcul et fractions ». */
export function nomDuChapitre(serie: string | null): string {
  const noms = [...(serie ?? '')].map((l, i) => {
    const nom = NOM_COURT[l] ?? l
    return i === 0 ? nom : nom.toLowerCase()
  })
  if (noms.length <= 1) return noms[0] ?? ''
  return `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}`
}

const COLLEGE = ['6e', '5e', '4e', '3e']

/**
 * Les devoirs qu'un eleve voit : ceux de sa classe d'abord, puis des classes
 * d'avant (pour revoir). Au lycee, tout le college, de la 3e a la 6e ; avant
 * la 6e, rien. Dans une classe, les chapitres dans l'ordre des listes.
 */
export function devoirsParClasse<T extends Pick<SujetResume, 'examen' | 'school_level' | 'serie'>>(
  sujets: T[],
  classe: string | null | undefined,
): { classe: string; devoirs: T[] }[] {
  const i = classe ? COLLEGE.indexOf(classe) : -1
  const lycee = !!classe && ['2nde', '1ere', 'Terminale'].includes(classe)
  const classes = lycee ? [...COLLEGE].reverse() : i === -1 ? [] : COLLEGE.slice(0, i + 1).reverse()
  return classes
    .map((c) => ({
      classe: c,
      devoirs: sujets
        .filter((s) => estDevoir(s) && s.school_level === c)
        .sort((a, b) => rangDansLaListe((a.serie ?? '')[0] ?? '') - rangDansLaListe((b.serie ?? '')[0] ?? '')),
    }))
    .filter((g) => g.devoirs.length > 0)
}

/** La liste d'ou vient un sujet, pour les liens de retour. */
export function retourDe(s: Pick<SujetResume, 'examen'>): { to: string; libelle: string } {
  return estDevoir(s)
    ? { to: '/devoirs-blancs', libelle: 'Retour aux devoirs blancs' }
    : { to: '/annales', libelle: 'Retour aux annales' }
}

/** Les deux facons de faire un sujet, dites pour un examen ou pour un devoir. */
export function libellesDesModes(s: Pick<SujetResume, 'examen'>): { epreuve: string; guide: string } {
  return estDevoir(s)
    ? { epreuve: 'Comme en classe', guide: 'Corrigé après chaque exercice, avec les étapes pour te guider. Plus facile qu’en classe.' }
    : { epreuve: 'Comme le jour de l’examen', guide: 'Corrigé après chaque exercice, avec les étapes pour te guider. Plus facile que l’examen.' }
}

/** 120 -> « 2 h », 100 -> « 1 h 40 », 20 -> « 20 min ». */
export function duree(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`
}

/** « Sujet type, écrit par Racine d'après le sujet de 2018 » : jamais présenté comme officiel. */
export function origineDuSujet(s: Pick<SujetResume, 'nature' | 'inspire_de'> & Partial<Pick<SujetResume, 'examen' | 'serie'>>): string {
  if (s.examen === 'devoir') return `Chapitre ${nomDuChapitre(s.serie ?? null).toLowerCase()}, écrit par Racine`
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
