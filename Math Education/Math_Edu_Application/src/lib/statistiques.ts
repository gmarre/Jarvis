// Les statistiques de Profil, onglet « Mes progrès » (sprint C18, maquettes
// Profil.dc.html et Ord-Profil.dc.html ; decision de Gauthier du 8 novembre
// 2026 : toutes les statistiques vivent dans Profil).
//
// Tout se calcule a l'affichage depuis ce que la base garde deja : les
// tentatives, les cartes defi, les passages des grands problemes, la
// progression, les controles annonces. Rien n'est stocke en plus, et l'ecran
// ne dit que ce qui se mesure :
//  - une seance est un jour avec au moins une reponse d'exercice, comme la
//    flamme de l'accueil (lib/serie.ts) ;
//  - le rythme vise est celui d'aujourd'hui : la base ne garde pas
//    l'historique des changements de rythme ;
//  - une carte defi ne garde que sa derniere revision : « sues » veut dire
//    sues a la derniere revision, pas du premier coup ;
//  - l'explication vue (la regle seule ou « Voir autrement ») n'est pas encore
//    enregistree : la reussite selon l'explication n'est pas calculee.
//
// Module pur : la date arrive en parametre, pour que les tests avancent l'horloge.

import { getMindmap } from '@/content'
import { bilanDuMois, moisDe } from './bilanMois'
import { ORDRE_CARTABLE, titreSansClasse } from './cartable'
import { domainProgress, type ProgressMap } from './dag'
import type { DefiProgressMap } from './defis'
import { jourLocal } from './devoirs'
import { addDays, startOfDay, startOfWeek } from './format'
import { planDuControle, type Historique } from './revisionCiblee'
import type { SchoolLevel } from '@/types/content'
import type { ControlePrevu, Devoir, ExerciseAttempt, SuperAttempt } from '@/types/domain'

/** Fenetre des chiffres « ces 4 semaines ». */
export const JOURS_FENETRE = 28

/** Part en pour cent, arrondie ; null quand il n'y a rien a mesurer (jamais « 0 % » pour « rien fait »). */
export function pourcent(n: number, sur: number): number | null {
  return sur > 0 ? Math.round((100 * n) / sur) : null
}

// --- Semaines et seances ----------------------------------------------------

export interface Semaine {
  /** Lundi de la semaine, « 2026-11-02 ». */
  lundi: string
  /** Seances faites (jours avec au moins une reponse). */
  faites: number
  /** Seances visees : le rythme de l'eleve. */
  visees: number
  tenue: boolean
  /** La semaine en cours : elle n'est pas encore finie. */
  enCours: boolean
  /** Semaine finie avant l'inscription : elle ne compte ni pour ni contre l'eleve. */
  avantInscription: boolean
}

/**
 * Les `nombre` dernieres semaines, de la plus ancienne a la plus recente (la
 * semaine en cours en dernier). `dates` : horodatages des reponses.
 */
export function semainesDeTravail(
  dates: string[],
  nombre: number,
  rythme: number,
  creeLe: string | null,
  maintenant: Date,
): Semaine[] {
  const jours = new Set(dates.map((d) => startOfDay(new Date(d)).getTime()))
  const cetteSemaine = startOfWeek(maintenant)
  const inscription = creeLe ? startOfDay(new Date(creeLe)).getTime() : null
  const semaines: Semaine[] = []
  for (let i = nombre - 1; i >= 0; i--) {
    const lundi = addDays(cetteSemaine, -7 * i)
    let faites = 0
    for (let j = 0; j < 7; j++) if (jours.has(startOfDay(addDays(lundi, j)).getTime())) faites += 1
    const finDeSemaine = startOfDay(addDays(lundi, 7)).getTime()
    semaines.push({
      lundi: jourLocal(lundi),
      faites,
      visees: rythme,
      tenue: rythme > 0 && faites >= rythme,
      enCours: i === 0,
      avantInscription: inscription !== null && finDeSemaine <= inscription && faites === 0,
    })
  }
  return semaines
}

/**
 * Seances tenues par rapport au rythme, sur les semaines donnees. Une seance
 * de plus qu'il n'en visait une semaine ne rattrape pas une semaine manquee :
 * « 11 sur 12 » doit dire combien de seances prevues ont ete tenues.
 */
export function seancesTenues(semaines: Semaine[]): { faites: number; visees: number } {
  const comptees = semaines.filter((s) => !s.avantInscription)
  return {
    faites: comptees.reduce((n, s) => n + Math.min(s.faites, s.visees), 0),
    visees: comptees.reduce((n, s) => n + s.visees, 0),
  }
}

/**
 * Semaines tenues d'affilee, en remontant depuis la plus recente. La semaine
 * en cours compte si elle est deja tenue, et ne rompt rien sinon : elle n'est
 * pas finie, rien n'est encore manque.
 */
export function semainesTenuesDaffilee(semaines: Semaine[]): number {
  let n = 0
  for (let i = semaines.length - 1; i >= 0; i--) {
    const s = semaines[i]
    if (s.tenue) n += 1
    else if (s.enCours) continue
    else break
  }
  return n
}

// --- Reussite ---------------------------------------------------------------

function depuis(maintenant: Date, jours: number): number {
  return maintenant.getTime() - jours * 86_400_000
}

/**
 * Exercices dont la premiere reponse tombe dans la fenetre, et ceux reussis
 * a cette premiere reponse. Un exercice refait apres coup ne compte pas deux
 * fois : on mesure ce que l'eleve savait en arrivant.
 */
export function justesDuPremierCoup(
  attempts: Pick<ExerciseAttempt, 'exercise_id' | 'is_correct' | 'created_at'>[],
  maintenant: Date,
  jours = JOURS_FENETRE,
): { justes: number; total: number } {
  const premieres = new Map<string, { juste: boolean; t: number }>()
  for (const a of attempts) {
    const t = Date.parse(a.created_at)
    const deja = premieres.get(a.exercise_id)
    if (!deja || t < deja.t) premieres.set(a.exercise_id, { juste: a.is_correct, t })
  }
  const debut = depuis(maintenant, jours)
  const dans = [...premieres.values()].filter((p) => p.t >= debut && p.t <= maintenant.getTime())
  return { justes: dans.filter((p) => p.juste).length, total: dans.length }
}

export interface ReussiteParType {
  /** Cartes revisees dans la fenetre, et celles sues a cette derniere revision. */
  defis: { sues: number; total: number }
  exercices: { justes: number; total: number }
  /** Points obtenus sur les points possibles, passages de la fenetre. */
  grands: { points: number; total: number }
}

/** « Ce qui marche pour toi », selon le type de travail. */
export function reussiteParType(
  attempts: Pick<ExerciseAttempt, 'exercise_id' | 'is_correct' | 'created_at'>[],
  defis: DefiProgressMap,
  passages: Pick<SuperAttempt, 'score' | 'total' | 'created_at'>[],
  maintenant: Date,
  jours = JOURS_FENETRE,
): ReussiteParType {
  const debut = depuis(maintenant, jours)
  const dansLaFenetre = (iso: string) => {
    const t = Date.parse(iso)
    return t >= debut && t <= maintenant.getTime()
  }
  const revues = Object.values(defis).filter((p) => dansLaFenetre(p.updated_at))
  const recents = passages.filter((p) => dansLaFenetre(p.created_at))
  return {
    defis: { sues: revues.filter((p) => p.last_knew).length, total: revues.length },
    exercices: justesDuPremierCoup(attempts, maintenant, jours),
    grands: {
      points: recents.reduce((n, p) => n + p.score, 0),
      total: recents.reduce((n, p) => n + p.total, 0),
    },
  }
}

// --- Domaines ---------------------------------------------------------------

export interface DomaineDuProfil {
  id: string
  acquises: number
  total: number
}

/**
 * Notions acquises par domaine, de toutes les classes jusqu'a la sienne : sur
 * sa seule classe, la barre restait vide des semaines pour l'eleve en
 * difficulte (audit UX, Q1).
 */
export function domainesDuProfil(progress: ProgressMap, classe: SchoolLevel | null): DomaineDuProfil[] {
  return ORDRE_CARTABLE.map((id) => domainProgress(progress, id, classe ?? undefined, classe !== null))
    .filter((d) => d.total > 0)
    .map((d) => ({ id: d.id, acquises: d.mastered, total: d.total }))
}

// --- Controles --------------------------------------------------------------

export interface ControleDuProfil {
  controle: ControlePrevu
  /** Titres des chapitres, sans la classe. */
  chapitres: string[]
  aVenir: boolean
  /** Notions pretes (acquises et revisees depuis l'annonce) ; null pour un controle passe. */
  pretes: number | null
  notions: number
}

/** Les controles a venir, le plus proche d'abord, puis les passes, le plus recent d'abord. */
export function controlesDuProfil(controles: ControlePrevu[], h: Historique, maintenant: Date): ControleDuProfil[] {
  const aujourdhui = jourLocal(maintenant)
  const lignes = controles.map((controle): ControleDuProfil => {
    const aVenir = controle.date_controle >= aujourdhui
    return {
      controle,
      chapitres: controle.chapitres
        .map((id) => getMindmap(id))
        .filter((m): m is NonNullable<typeof m> => Boolean(m))
        .map((m) => titreSansClasse(m.title)),
      aVenir,
      pretes: aVenir ? planDuControle(controle, h, maintenant).pretes : null,
      notions: controle.competences.length,
    }
  })
  return [
    ...lignes.filter((l) => l.aVenir).sort((a, b) => a.controle.date_controle.localeCompare(b.controle.date_controle)),
    ...lignes.filter((l) => !l.aVenir).sort((a, b) => b.controle.date_controle.localeCompare(a.controle.date_controle)),
  ]
}

// --- Mon mois ---------------------------------------------------------------

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

export function nomDuMois(date: Date): string {
  return MOIS[date.getMonth()]
}

/** « Mon mois de novembre », « Mon mois d'octobre ». */
export function titreDuMois(date: Date): string {
  const nom = nomDuMois(date)
  return /^[aeiouéèêâ]/i.test(nom) ? `Mon mois d’${nom}` : `Mon mois de ${nom}`
}

function compte(n: number, singulier: string, pluriel = `${singulier}s`): string {
  return `${n} ${n > 1 ? pluriel : singulier}`
}

/**
 * Le mois en une phrase : « 12 séances, 9 notions acquises, 2 contrôles, 1
 * devoir fait sur 2. » Les memes chiffres que la carte « Mon mois » du parent
 * et du professeur (lib/bilanMois.ts) ; ce qui vaut zero et n'a pas eu lieu
 * (aucun controle, aucun devoir) n'est pas ecrit.
 */
export function phraseDuMois(
  maintenant: Date,
  attempts: { skill_id: string; is_correct: boolean; created_at: string }[],
  passages: { reussi: boolean; created_at: string }[],
  progress: ProgressMap,
  devoirs: Devoir[],
  controles: ControlePrevu[],
): { phrase: string; acquises: number } {
  const mois = moisDe(maintenant)
  const b = bilanDuMois(mois, attempts, passages, progress, devoirs)
  const nbControles = controles.filter((c) => c.date_controle.startsWith(mois)).length
  const morceaux = [
    compte(b.joursDeTravail, 'séance'),
    compte(b.acquises.length, 'notion acquise', 'notions acquises'),
    nbControles > 0 ? compte(nbControles, 'contrôle') : null,
    b.superReussis > 0 ? compte(b.superReussis, 'grand problème réussi', 'grands problèmes réussis') : null,
    b.devoirs.total > 0
      ? `${compte(b.devoirs.faits, 'devoir fait', 'devoirs faits')} sur ${b.devoirs.total}`
      : null,
  ].filter(Boolean)
  return { phrase: `${morceaux.join(', ')}.`, acquises: b.acquises.length }
}
