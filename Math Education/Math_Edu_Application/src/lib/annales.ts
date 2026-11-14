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

// --- Problemes du brevet par theme (A12, etape T0) -------------------------------
//
// Pour s'entrainer par theme : chaque probleme (exercice hors automatismes)
// d'un sujet du brevet est range sous un domaine du DAG et s'ouvre seul, en
// mode guide (`/sujet/<id>?exercice=<cle>`). La banque (`serie = "banque"`,
// un fichier par annale, problemes seuls) n'a pas de carte de sujet : ce
// n'est pas une epreuve complete. Un modele D5 ne donne qu'une entree par
// probleme, celle de sa base : ses versions posent le meme probleme.

export const SERIE_BANQUE = 'banque'

export function estDeLaBanque(s: Pick<SujetResume, 'serie'>): boolean {
  return s.serie === SERIE_BANQUE
}

/** Les sujets complets des annales, ceux qui ont une carte (ni devoir blanc, ni banque). */
export function sujetsEnCartes<T extends Pick<SujetResume, 'examen' | 'serie'>>(sujets: T[]): T[] {
  return sujetsDesAnnales(sujets).filter((s) => !estDeLaBanque(s))
}

/** Ce qu'il faut d'un exercice pour le ranger : ni enonce, ni reponse. */
export interface ExerciceResume {
  key: string
  titre: string
  points: number
  partie?: string | null
  questions: { points: number; skill_ids: string[]; etapes: { skill_id: string | null; points: number }[] }[]
}

/** Un sujet complet (contenu de demonstration), lisible (base) ou deja resume. */
export type SujetAClasser = Pick<SujetResume, 'id' | 'examen' | 'nature' | 'inspire_de' | 'titre' | 'serie'> & {
  exercices: ExerciceResume[]
}

/** La coupe de `ExerciceResume`, sur la forme lisible ou complete d'un exercice. */
export function resumerExercices(exercices: ExerciceResume[]): ExerciceResume[] {
  return exercices.map((ex) => ({
    key: ex.key,
    titre: ex.titre,
    points: ex.points,
    partie: ex.partie ?? null,
    questions: ex.questions.map((q) => ({
      points: q.points,
      skill_ids: q.skill_ids ?? [],
      etapes: q.etapes.map((e) => ({ skill_id: e.skill_id ?? null, points: e.points })),
    })),
  }))
}

export function estUnProbleme(ex: Pick<ExerciceResume, 'key' | 'partie'>): boolean {
  return ex.partie !== 'automatismes' && ex.key !== 'auto'
}

/**
 * Le domaine qui porte le plus de points d'etapes ; a egalite, le premier
 * dans l'ordre des listes. Sans etape rattachee au DAG, les competences des
 * questions (points de la question) ; sans rien, null.
 */
export function themeDuProbleme(ex: ExerciceResume): string | null {
  const points = new Map<string, number>()
  const ajouter = (skill: string | null | undefined, n: number) => {
    if (skill) points.set(skill[0], (points.get(skill[0]) ?? 0) + n)
  }
  for (const q of ex.questions) for (const e of q.etapes) ajouter(e.skill_id, e.points)
  if (points.size === 0) for (const q of ex.questions) for (const s of q.skill_ids) ajouter(s, q.points)
  const classes = [...points.entries()].sort((a, b) => b[1] - a[1] || rangDansLaListe(a[0]) - rangDansLaListe(b[0]))
  return classes[0]?.[0] ?? null
}

// Les codes de centre des annales deja reprises ; un code nouveau s'ajoute ici
// (sinon l'origine retombe sur le titre du sujet, jamais sur un nom devine).
const CENTRES: Record<string, string> = {
  MET: 'Métropole',
  AN: 'Amérique du Nord',
  CE: 'centres étrangers',
  // « AS » est l'Amerique du Sud chez Eduscol ; l'Asie prend « ASI ».
  AS: 'Amérique du Sud',
  ASI: 'Asie',
  POL: 'Polynésie',
}
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

/**
 * « D’après le brevet de juin 2019, Amérique du Nord », lu dans `inspire_de`
 * (« DNB-2019-AN-06 ») ; un code qu'on ne sait pas lire ne s'invente pas : le
 * titre du sujet.
 */
export function origineDuProbleme(s: Pick<SujetResume, 'titre' | 'inspire_de'>): string {
  const m = s.inspire_de?.match(/^DNB-(\d{4})-([A-Z]+)-(\d{2})$/)
  const centre = m ? CENTRES[m[2]] : undefined
  const mois = m ? MOIS[Number(m[3]) - 1] : undefined
  if (!m || !centre || !mois) return s.titre
  return `D’après le brevet de ${mois} ${m[1]}, ${centre}`
}

/**
 * « Exercice 1 : le décor de théâtre » -> « Le décor de théâtre » : rangé
 * sous un thème, le numéro dans le sujet d'origine ne dit plus rien.
 */
export function titreDuProbleme(titre: string): string {
  const reste = titre.replace(/^Exercice\s+\d+\s*:\s*/i, '').trim()
  return reste ? reste.charAt(0).toUpperCase() + reste.slice(1) : titre
}

export interface ProblemeDuBrevet {
  sujetId: string
  exercice: string
  titre: string
  points: number
  origine: string
  /** Ouvre le mode guide sur ce probleme. */
  lien: string
}

export interface ThemeDeProblemes {
  /** Lettre du domaine, null pour un probleme hors du DAG. */
  domaine: string | null
  nom: string
  problemes: ProblemeDuBrevet[]
}

/**
 * Tous les problemes des sujets du brevet (modeles, sujets seuls et banque),
 * ranges par theme dans l'ordre des listes. Un modele D5 compte une fois :
 * sa base (`modeles`). Dans un theme, l'ordre des sujets puis des exercices.
 */
export function problemesParTheme(sujets: SujetAClasser[]): ThemeDeProblemes[] {
  const bases = modeles(sujets.filter((s) => s.examen === 'dnb')).map((m) => m.base)
  const parTheme = new Map<string | null, ProblemeDuBrevet[]>()
  for (const s of bases) {
    for (const ex of s.exercices.filter(estUnProbleme)) {
      const theme = themeDuProbleme(ex)
      const liste = parTheme.get(theme) ?? []
      liste.push({
        sujetId: s.id,
        exercice: ex.key,
        titre: titreDuProbleme(ex.titre),
        points: ex.points,
        origine: origineDuProbleme(s),
        lien: `/sujet/${encodeURIComponent(s.id)}?exercice=${encodeURIComponent(ex.key)}`,
      })
      parTheme.set(theme, liste)
    }
  }
  return [...parTheme.entries()]
    .sort((a, b) => (a[0] === null ? 1 : b[0] === null ? -1 : rangDansLaListe(a[0]) - rangDansLaListe(b[0])))
    .map(([domaine, problemes]) => ({ domaine, nom: domaine ? (NOM_COURT[domaine] ?? domaine) : 'Autres problèmes', problemes }))
}
