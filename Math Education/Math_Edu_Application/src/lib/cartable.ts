// Le Cartable (sprint C18, maquettes Cartable.dc.html et Ord-Cartable.dc.html,
// decision de Gauthier du 8 novembre 2026) : la bibliotheque de l'eleve. Les
// domaines, leurs chapitres (les cartes mentales) jusqu'a sa classe, et
// pour chaque chapitre sa lecon, ses exercices, ses cartes defi et ses grands
// problemes.
//
// Module pur : la session (tentatives, cartes defi, passages) arrive en
// parametre, et la date aussi pour que les tests avancent l'horloge. Le contenu
// est lu dans les fonctions, jamais au chargement du fichier (content/index.ts).

import { domains, getExercisesForSkill, getFlashcardsForSkill, getMindmap, getSkill, getSuperForSkill, levelRank, mindmaps } from '@/content'
import { isCleared, statusOf, type ProgressMap } from './dag'
import { defiDu, type DefiProgressMap } from './defis'
import { jourLocal } from './devoirs'
import { NOM_COURT, ORDRE_LISTE, rangDansLaListe } from './domaines'
import type { Mindmap, SchoolLevel, Skill, SuperExercise } from '@/types/content'
import type { ControlePrevu, ExerciseAttempt, SuperAttempt } from '@/types/domain'

// --- Domaines -------------------------------------------------------------

/**
 * Ordre des maquettes : les nombres, puis l'algebre et les fonctions, puis la
 * geometrie et les mesures, enfin les donnees. Une lettre nouvelle se range a
 * la fin, par ordre alphabetique.
 */
export const ORDRE_CARTABLE = ORDRE_LISTE

/** Les noms courts du graphe, sauf deux que les maquettes ecrivent en entier. */
export function nomDuDomaine(id: string): string {
  if (id === 'G') return 'Espace et géométrie'
  if (id === 'P') return 'Grandeurs et mesures'
  return NOM_COURT[id] ?? domains.find((d) => d.id === id)?.name ?? id
}

const rangDuDomaine = rangDansLaListe

/** Lettres des domaines du contenu, dans l'ordre du Cartable. */
export function domainesPresents(): string[] {
  return [...new Set(mindmaps.map((m) => m.domain))].sort((a, b) => rangDuDomaine(a) - rangDuDomaine(b) || a.localeCompare(b))
}

// --- Chapitres --------------------------------------------------------------

/**
 * « Opérer sur les fractions (5e-3e) » devient « Opérer sur les fractions » :
 * la classe entre parentheses dit a une 4e qu'elle lit un chapitre « de 5e »,
 * ce qui fait honte et ne l'aide pas (lib/mots.ts).
 */
export function titreSansClasse(titre: string): string {
  return titre.replace(/\s*\([^()]*\)\s*$/, '').trim()
}

/**
 * Les classes d'un chapitre, de la plus petite a la plus grande, pour la
 * pastille du Cartable. Retours du 25 novembre 2026 (K2) : Gauthier veut voir
 * d'un coup d'oeil a quel niveau appartient chaque notion. Le titre reste sans
 * parentheses (ci-dessus) ; la classe vit dans une pastille neutre, la meme
 * pour une classe passee et pour la sienne, sans jugement.
 */
export function classesDuChapitre(mindmap: Mindmap): SchoolLevel[] {
  return [...new Set(mindmap.school_levels)].sort((a, b) => levelRank(a) - levelRank(b))
}

/** Ou se place une classe par rapport a celle de l'eleve (sans classe : la sienne). */
export function placeDeLaClasse(niveau: SchoolLevel, classe: SchoolLevel | null): 'avant' | 'sienne' | 'apres' {
  if (!classe) return 'sienne'
  const d = levelRank(niveau) - levelRank(classe)
  return d < 0 ? 'avant' : d === 0 ? 'sienne' : 'apres'
}

/** Premiere classe que couvre un chapitre. */
export function premiereClasse(mindmap: Mindmap): number {
  return Math.min(...mindmap.school_levels.map(levelRank))
}

function derniereClasse(mindmap: Mindmap): number {
  return Math.max(...mindmap.school_levels.map(levelRank))
}

/** Le chapitre commence a sa classe ou avant. Sans classe connue, tout est ouvert. */
export function chapitreDeSaClasse(mindmap: Mindmap, classe: SchoolLevel | null): boolean {
  return classe === null || premiereClasse(mindmap) <= levelRank(classe)
}

/**
 * Chapitres d'un domaine. `deSaClasse` : ceux qui commencent a sa classe ou
 * avant, les plus proches de sa classe en tete (c'est ce qu'il travaille
 * aujourd'hui), puis les plus anciens. `plusTard` : ceux des classes suivantes,
 * montres seulement a la demande.
 */
export function chapitresDuDomaine(
  domaine: string,
  classe: SchoolLevel | null,
): { deSaClasse: Mindmap[]; plusTard: Mindmap[] } {
  const du = mindmaps.filter((m) => m.domain === domaine)
  // Un chapitre « 5e-3e » chez une 4e se range a sa classe, pas a la 3e : il
  // ne doit pas passer devant le chapitre qui est tout entier de 4e.
  const plafond = classe === null ? Infinity : levelRank(classe)
  const jusqua = (m: Mindmap) => Math.min(derniereClasse(m), plafond)
  const recentsDabord = (a: Mindmap, b: Mindmap) =>
    jusqua(b) - jusqua(a) || premiereClasse(b) - premiereClasse(a) || a.id.localeCompare(b.id)
  return {
    deSaClasse: du.filter((m) => chapitreDeSaClasse(m, classe)).sort(recentsDabord),
    plusTard: du
      .filter((m) => !chapitreDeSaClasse(m, classe))
      .sort((a, b) => premiereClasse(a) - premiereClasse(b) || a.id.localeCompare(b.id)),
  }
}

export interface DomaineDuCartable {
  id: string
  nom: string
  /** Chapitres jusqu'a sa classe. */
  chapitres: number
  /** Tous les chapitres du domaine, classes suivantes comprises. */
  total: number
}

export function domainesDuCartable(classe: SchoolLevel | null): DomaineDuCartable[] {
  return domainesPresents().map((id) => {
    const { deSaClasse, plusTard } = chapitresDuDomaine(id, classe)
    return { id, nom: nomDuDomaine(id), chapitres: deSaClasse.length, total: deSaClasse.length + plusTard.length }
  })
}

/** Competences d'un chapitre, dans l'ordre de la carte mentale. */
export function notionsDuChapitre(mindmap: Mindmap): Skill[] {
  return mindmap.skill_ids.map((id) => getSkill(id)).filter((s): s is Skill => Boolean(s))
}

/** Grands problemes d'un chapitre, dans l'ordre de ses notions. */
export function grandsDuChapitre(mindmap: Mindmap): SuperExercise[] {
  return notionsDuChapitre(mindmap).flatMap((s) => getSuperForSkill(s.id))
}

export interface ResumeChapitre {
  notions: number
  acquises: number
  exercices: number
  defis: number
  grands: number
}

/** Ce que contient un chapitre, et les notions acquises (barre « x sur n »). */
export function resumeDuChapitre(mindmap: Mindmap, progress: ProgressMap): ResumeChapitre {
  const notions = notionsDuChapitre(mindmap)
  return {
    notions: notions.length,
    acquises: notions.filter((s) => statusOf(progress, s.id) === 'mastered').length,
    exercices: notions.reduce((n, s) => n + getExercisesForSkill(s.id).length, 0),
    defis: notions.reduce((n, s) => n + getFlashcardsForSkill(s.id).length, 0),
    grands: grandsDuChapitre(mindmap).length,
  }
}

/** « 1 notion », « 7 notions » : un nombre et son nom, accordé. */
function compte(n: number, singulier: string, pluriel = `${singulier}s`): string {
  return `${n} ${n > 1 ? pluriel : singulier}`
}

/**
 * « 7 notions · 42 exercices · 40 défis · 7 grands problèmes ». Une partie
 * vide n'est pas ecrite : « 0 grand problème » annoncerait un onglet vide.
 */
export function texteDuContenu(r: ResumeChapitre, motDefis: [string, string] = ['défi', 'défis']): string {
  return [
    compte(r.notions, 'notion'),
    r.exercices > 0 ? compte(r.exercices, 'exercice') : null,
    r.defis > 0 ? compte(r.defis, ...motDefis) : null,
    r.grands > 0 ? compte(r.grands, 'grand problème', 'grands problèmes') : null,
  ]
    .filter(Boolean)
    .join(' · ')
}

// --- Onglets du chapitre --------------------------------------------------

export type OngletChapitre = 'lecon' | 'exercices' | 'defis' | 'problemes'

export const ONGLETS: OngletChapitre[] = ['lecon', 'exercices', 'defis', 'problemes']

/** Le chapitre s'ouvre sur Exercices (decision de Gauthier du 8 novembre 2026). */
export function ongletDe(valeur: string | null): OngletChapitre {
  return (ONGLETS as string[]).includes(valeur ?? '') ? (valeur as OngletChapitre) : 'exercices'
}

/** Libelles courts au telephone (quatre onglets sur 360 px), entiers sur ordinateur. */
export function libelleOnglet(onglet: OngletChapitre, ordinateur: boolean): string {
  switch (onglet) {
    case 'lecon':
      return 'Leçon'
    case 'exercices':
      return 'Exercices'
    case 'defis':
      return ordinateur ? 'Cartes défi' : 'Défis'
    case 'problemes':
      return ordinateur ? 'Grands problèmes' : 'Problèmes'
  }
}

// --- Exercices d'une notion -----------------------------------------------

/** Une case par exercice : juste du premier coup, tente sans l'avoir eu du premier coup, ou pas fait. */
export type CaseExercice = 'juste' | 'tente' | 'pas_fait'

/** Premiere tentative de chaque exercice, qu'importe l'ordre des tentatives recues. */
function premieresTentatives(attempts: ExerciseAttempt[]): Map<string, ExerciseAttempt> {
  const premieres = new Map<string, ExerciseAttempt>()
  for (const a of attempts) {
    const deja = premieres.get(a.exercise_id)
    if (!deja || Date.parse(a.created_at) < Date.parse(deja.created_at)) premieres.set(a.exercise_id, a)
  }
  return premieres
}

export interface ExercicesDeLaNotion {
  cases: CaseExercice[]
  faits: number
  justes: number
  total: number
}

/**
 * Les exercices d'une notion, du plus simple au plus dur. « Juste du premier
 * coup » se juge sur la premiere reponse : un exercice reussi a la deuxieme
 * tentative compte comme tente, pas comme su.
 */
export function exercicesDeLaNotion(skillId: string, attempts: ExerciseAttempt[]): ExercicesDeLaNotion {
  const premieres = premieresTentatives(attempts.filter((a) => a.skill_id === skillId))
  const cases = getExercisesForSkill(skillId).map((e): CaseExercice => {
    const p = premieres.get(e.id)
    if (!p) return 'pas_fait'
    return p.is_correct ? 'juste' : 'tente'
  })
  return {
    cases,
    faits: cases.filter((c) => c !== 'pas_fait').length,
    justes: cases.filter((c) => c === 'juste').length,
    total: cases.length,
  }
}

/**
 * Etat d'une notion pour l'eleve. « Il faut d'abord » : un prerequis n'est pas
 * encore acquis. Le Cartable reste ouvert sur tout (decision de Gauthier du
 * 9 novembre 2026 : voir les cours des annees superieures peut donner envie) ;
 * il dit seulement ce qu'il faudrait savoir avant (prerequisManquants).
 */
export type EtatNotion = 'acquis' | 'en_cours' | 'a_faire' | 'il_faut_dabord'

export function etatDeLaNotion(progress: ProgressMap, skillId: string): EtatNotion {
  switch (statusOf(progress, skillId)) {
    case 'mastered':
      return 'acquis'
    case 'in_progress':
      return 'en_cours'
    case 'available':
      return 'a_faire'
    default:
      return 'il_faut_dabord'
  }
}

/** Les prerequis directs pas encore acquis d'une notion, ses noms pour « Il faut d'abord … ». */
export function prerequisManquants(progress: ProgressMap, skillId: string): Skill[] {
  return (getSkill(skillId)?.prerequisites ?? [])
    .filter((id) => !isCleared(progress, id))
    .map((id) => getSkill(id))
    .filter((s): s is Skill => Boolean(s))
}

/** « Il faut d'abord : Inverse d'un nombre, Diviser des fractions. » */
export function texteIlFautDabord(manquants: Skill[]): string {
  if (manquants.length === 0) return ''
  return `Il faut d’abord : ${manquants.map((s) => s.label).join(', ')}.`
}

export const LIBELLE_ETAT: Record<EtatNotion, string> = {
  acquis: 'Acquis',
  en_cours: 'En cours',
  a_faire: 'À faire',
  il_faut_dabord: 'Il faut d’abord',
}

// --- Cartes defi ----------------------------------------------------------

export interface EtatDefis {
  total: number
  /** Dues aujourd'hui, ou ratees a la derniere revision. */
  aRevoir: number
  /** Sues a la derniere revision et pas encore dues. */
  sues: number
  /** Jamais retournees. */
  nouvelles: number
  /** Dues aujourd'hui seulement : ce que la seance normale de /defi fait repasser. */
  dues: number
}

const SANS_DEFI: EtatDefis = { total: 0, aRevoir: 0, sues: 0, nouvelles: 0, dues: 0 }

export function etatDesDefis(skillIds: string[], defis: DefiProgressMap, maintenant: Date): EtatDefis {
  const etat = { ...SANS_DEFI }
  for (const id of skillIds) {
    for (const carte of getFlashcardsForSkill(id)) {
      const p = defis[carte.id]
      etat.total += 1
      if (!p) etat.nouvelles += 1
      else if (defiDu(p, maintenant)) {
        etat.dues += 1
        etat.aRevoir += 1
      } else if (p.last_knew) etat.sues += 1
      else etat.aRevoir += 1
    }
  }
  return etat
}

/**
 * Ou mene « Réviser » : la seance normale s'il y a des cartes dues ou neuves ;
 * sinon toutes les cartes repassent (?controle=1). Sans cela, /defi aurait
 * repondu « Rien à revoir » a l'eleve qui venait de demander a reviser.
 */
export function lienDesDefis(skillId: string, etat: EtatDefis): string {
  return etat.dues + etat.nouvelles > 0 ? `/defi/${skillId}` : `/defi/${skillId}?controle=1`
}

// --- Grands problemes -----------------------------------------------------

export type EtatGrand = 'reussi' | 'a_tenter' | 'pas_encore'

export interface GrandDuChapitre {
  sx: SuperExercise
  etat: EtatGrand
  /** Meilleur passage, null si jamais tente. */
  meilleur: { score: number; total: number } | null
}

/** Reussi, tente sans reussir (« à tenter » de nouveau), ou jamais tente. */
export function etatDuGrand(sx: SuperExercise, passages: SuperAttempt[]): GrandDuChapitre {
  const siens = passages.filter((p) => p.super_id === sx.id)
  if (siens.length === 0) return { sx, etat: 'pas_encore', meilleur: null }
  const meilleur = siens.reduce((m, p) => (p.score / (p.total || 1) > m.score / (m.total || 1) ? p : m))
  return {
    sx,
    etat: siens.some((p) => p.reussi) ? 'reussi' : 'a_tenter',
    meilleur: { score: meilleur.score, total: meilleur.total },
  }
}

export const LIBELLE_GRAND: Record<EtatGrand, string> = {
  reussi: 'Réussi',
  a_tenter: 'À tenter',
  pas_encore: 'Pas encore',
}

// --- Le controle prevu ------------------------------------------------------

/** Les chapitres du controle, dans l'ordre ou l'eleve les a annonces. */
export function chapitresDuControle(controle: ControlePrevu | null): Mindmap[] {
  if (!controle) return []
  return controle.chapitres.map((id) => getMindmap(id)).filter((m): m is Mindmap => Boolean(m))
}

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

/**
 * « Pour ton contrôle de vendredi » : le jour suffit dans la semaine qui
 * vient ; au-dela, « du vendredi 21 novembre », sinon deux vendredis se
 * confondraient.
 */
export function pourTonControle(dateControle: string, maintenant: Date): string {
  const [a, m, j] = dateControle.split('-').map(Number)
  const date = new Date(a, m - 1, j)
  const aujourdhui = jourLocal(maintenant)
  const ecart = Math.round((Date.UTC(a, m - 1, j) - Date.parse(`${aujourdhui}T00:00:00Z`)) / 86_400_000)
  if (ecart === 0) return 'Pour ton contrôle d’aujourd’hui'
  if (ecart === 1) return 'Pour ton contrôle de demain'
  if (ecart > 1 && ecart < 7) return `Pour ton contrôle de ${JOURS[date.getDay()]}`
  return `Pour ton contrôle du ${JOURS[date.getDay()]} ${j} ${MOIS[m - 1]}`
}

// --- Recherche --------------------------------------------------------------

export type TypeResultat = 'lecon' | 'exercices' | 'defis' | 'grands'

export const TITRE_DU_TYPE: Record<TypeResultat, string> = {
  lecon: 'Leçons',
  exercices: 'Exercices',
  defis: 'Défis',
  grands: 'Grands problèmes',
}

/**
 * Les cartes defi trouvees, rangees par notion : l'eleve revise une notion,
 * pas une carte isolee. L'ordre est celui de la meilleure carte de chaque notion.
 */
export function notionsDesDefis(skillIds: string[]): string[] {
  return [...new Set(skillIds)]
}
