// Petits textes des annales (A12) et des devoirs blancs (A11), partages par
// les listes et la page d'un sujet. Un devoir blanc est un sujet comme un
// autre (meme correction, ne change pas les niveaux), rattache a un chapitre
// du college : sa classe dans `school_level`, ses lettres de domaine dans `serie`.
import { NOM_COURT, rangDansLaListe } from '@/lib/domaines'
import { cleDuModele, type SujetResume } from '@/lib/sujet'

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

// --- Modeles et versions (decision D5) ------------------------------------------
//
// Un modele regroupe les sujets freres (meme examen, nature « type », meme
// `inspire_de`, jamais un devoir blanc : `cleDuModele`). Une version s'ecrit
// dans l'adresse, un chiffre par exercice : `?v=3142231` prend l'exercice 1
// dans le 3e frere, l'exercice 2 dans le 1er, etc. (freres tries par
// identifiant). Elle tient dans l'adresse pour qu'un rechargement ou un lien
// partage rouvre le meme sujet.

export interface Modele<T> {
  /** Le premier frere par identifiant : la carte ouvre celui-ci. */
  base: T
  /** Tous les freres, tries par identifiant (le rang d'un chiffre de `v`). */
  versions: T[]
}

/** Les modeles d'une liste, dans l'ordre ou chacun apparait pour la premiere fois. */
export function modeles<T extends Pick<SujetResume, 'id' | 'examen' | 'nature' | 'inspire_de'>>(sujets: T[]): Modele<T>[] {
  const groupes = new Map<string, T[]>()
  for (const s of sujets) {
    const cle = cleDuModele(s)
    groupes.set(cle, [...(groupes.get(cle) ?? []), s])
  }
  return [...groupes.values()].map((freres) => {
    // Ordre des codes, comme le validateur (Python) : le rang ne depend pas de la langue.
    const versions = [...freres].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    return { base: versions[0], versions }
  })
}

/**
 * Les rangs (0 pour le premier frere) d'une version lue dans l'adresse, ou
 * null si elle ne convient pas : un chiffre de 1 a nbVersions par exercice.
 */
export function lireVersion(v: string | null | undefined, nbEx: number, nbVersions: number): number[] | null {
  if (!v || nbEx < 1 || nbVersions < 2 || v.length !== nbEx || !/^[1-9]+$/.test(v)) return null
  const rangs = [...v].map((c) => Number(c) - 1)
  return rangs.every((r) => r < nbVersions) ? rangs : null
}

/**
 * Une version tiree au hasard, differente de `eviter` (la version qu'on
 * quitte). Au plus 9 freres comptent : un chiffre par exercice.
 */
export function tirerVersion(nbEx: number, nbVersions: number, eviter: string | null, alea: () => number = Math.random): string {
  const n = Math.min(nbVersions, 9)
  const chiffres = Array.from({ length: nbEx }, () => 1 + Math.min(n - 1, Math.floor(alea() * n)))
  if (n >= 2 && chiffres.join('') === eviter) chiffres[0] = (chiffres[0] % n) + 1
  return chiffres.join('')
}

/** La version que sert un sujet sans `v` : tout le premier frere. */
export function versionDeBase(nbEx: number): string {
  return '1'.repeat(nbEx)
}

/** « Sujet comme celui de 2018 » : le nom d'un modele, sans numero de frere. */
export function titreDuModele(s: Pick<SujetResume, 'titre' | 'inspire_de'>): string {
  const annee = s.inspire_de?.match(/(\d{4})/)?.[1]
  return annee ? `Sujet comme celui de ${annee}` : s.titre
}

/** « Sujet comme celui de 2018, version 3142231 ». */
export function titreDeLaVersion(s: Pick<SujetResume, 'titre' | 'inspire_de'>, v: string): string {
  return `${titreDuModele(s)}, version ${v}`
}
