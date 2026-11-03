// Les trois dessins du graphe des competences (sprint C7, decision de Gauthier
// du 3 novembre 2026 : l'eleve choisit le sien dans « Mon graphe ») :
//  - constellation : un disque, une part par domaine, un anneau par classe,
//    du CP au centre a la 3e au bord ;
//  - metro : une ligne par domaine, une colonne par classe ; le trait plein
//    s'arrete a la premiere station pas encore acquise ;
//  - racines : la classe de l'eleve au ras du sol, les classes d'avant en
//    racines, d'autant plus profondes qu'elles sont anciennes, la suite au-dessus.
//
// Module pur : il place les competences et decrit le decor, le composant
// GrapheRacine ne fait que dessiner. Teste dans grapheVues.test.ts.

import { domains, getDependents, levelRank, skills } from '@/content'
import { ancestorsOf } from './dag'
import type { SchoolLevel, Skill } from '@/types/content'
import { SCHOOL_LEVELS } from '@/types/content'

export type VueGraphe = 'constellation' | 'metro' | 'racines'
export type FiltreGraphe = 'tout' | 'classe'

export interface Point {
  x: number
  y: number
}

/**
 * Ordre autour du disque et de haut en bas : les domaines qui se parlent le
 * plus sont voisins (calcul et grandeurs, decimaux et proportionnalite...).
 */
export const ORDRE_DOMAINES = ['A', 'B', 'D', 'C', 'E', 'P', 'G', 'K', 'L', 'J', 'F'] as const

export const NOM_COURT: Record<string, string> = {
  A: 'Numération',
  B: 'Calcul',
  C: 'Fractions',
  D: 'Décimaux',
  E: 'Proportionnalité',
  F: 'Algèbre',
  G: 'Géométrie',
  J: 'Fonctions',
  K: 'Statistiques',
  L: 'Probabilités',
  P: 'Grandeurs',
}

/** Domaines du contenu, dans l'ordre du dessin ; une lettre nouvelle se range a la fin. */
function domainesDuDessin(): string[] {
  const presents = new Set(domains.map((d) => d.id))
  const connus = ORDRE_DOMAINES.filter((d) => presents.has(d))
  return [...connus, ...[...presents].filter((d) => !connus.includes(d as (typeof ORDRE_DOMAINES)[number])).sort()]
}

/** Rang de la classe dans le dessin : au-dela du contenu (lycee), la plus haute classe ecrite. */
export function rangDeLaClasse(classe: SchoolLevel | null): number {
  const plusHaute = Math.max(...skills.map((s) => levelRank(s.school_level)))
  if (!classe) return plusHaute
  return Math.min(levelRank(classe), plusHaute)
}

/** Nombre de classes dessinees : du CP a la plus haute classe du contenu. */
function nombreDeClasses(): number {
  return Math.max(...skills.map((s) => levelRank(s.school_level))) + 1
}

export const NOMS_DES_CLASSES: readonly string[] = SCHOOL_LEVELS

/**
 * Ce qui se debloque une fois cette competence acquise, jusqu'a `crans`
 * generations. Sans limite, une lacune de CE1 allumait 269 competences et le
 * dessin disparaissait sous le bleu : deux crans suffisent a comprendre.
 */
export function descendantsOf(skillId: string, crans = Infinity): Set<string> {
  const vus = new Set<string>()
  let front = [skillId]
  for (let cran = 0; cran < crans && front.length > 0; cran++) {
    const suivant: string[] = []
    for (const id of front) {
      for (const d of getDependents(id)) {
        if (vus.has(d)) continue
        vus.add(d)
        suivant.push(d)
      }
    }
    front = suivant
  }
  return vus
}

/** « Ma classe et ses racines » : les competences de la classe et tous leurs prerequis. */
export function competencesVisibles(filtre: FiltreGraphe, rangClasse: number): Skill[] {
  if (filtre === 'tout') return skills
  const garde = new Set<string>()
  for (const s of skills) {
    if (levelRank(s.school_level) !== rangClasse) continue
    garde.add(s.id)
    for (const id of ancestorsOf(s.id)) garde.add(id)
  }
  return skills.filter((s) => garde.has(s.id))
}

/** Par domaine et par classe, dans l'ordre du contenu (les prerequis viennent avant). */
function parCase(liste: Skill[]): Map<string, Skill[]> {
  const cases = new Map<string, Skill[]>()
  for (const s of liste) {
    const cle = `${s.domain}|${levelRank(s.school_level)}`
    cases.set(cle, [...(cases.get(cle) ?? []), s])
  }
  return cases
}

// --- Decor de chaque dessin ------------------------------------------------------------

export interface DecorConstellation {
  kind: 'constellation'
  anneaux: { rang: number; r: number }[]
  secteurs: { domaine: string; a0: number; a1: number }[]
  rayonExterieur: number
}

export interface DecorMetro {
  kind: 'metro'
  colonnes: { rang: number; x: number; largeur: number }[]
  lignes: { domaine: string; y: number; x0: number; x1: number; ici: number | null }[]
  marge: number
  haut: number
  bas: number
}

export interface DecorRacines {
  kind: 'racines'
  etages: { rang: number; y: number }[]
  sol: number
  gauche: number
  droite: number
  haut: number
  bas: number
  domaines: { domaine: string; x: number }[]
}

export interface Placement {
  positions: Map<string, Point>
  rayon: number
  decor: DecorConstellation | DecorMetro | DecorRacines
}

export function placer(
  vue: VueGraphe,
  liste: Skill[],
  rangClasse: number,
  estAcquise: (skillId: string) => boolean,
): Placement {
  if (vue === 'metro') return placerMetro(liste, estAcquise)
  if (vue === 'racines') return placerRacines(liste, rangClasse)
  return placerConstellation(liste)
}

function placerConstellation(liste: Skill[]): Placement {
  const positions = new Map<string, Point>()
  const ordre = domainesDuDessin()
  // Un vide en haut du disque, pour les noms des classes.
  const ouverture = 0.42
  const etendue = 2 * Math.PI - ouverture
  const ecart = 0.035
  const rayon = (rang: number) => 70 + rang * 56
  const cases = parCase(liste)
  const secteurs: DecorConstellation['secteurs'] = []
  let a = -Math.PI / 2 + ouverture / 2
  for (const domaine of ordre) {
    const nombre = liste.filter((s) => s.domain === domaine).length
    if (nombre === 0) continue
    const largeur = etendue * (nombre / liste.length)
    const a0 = a + ecart / 2
    const a1 = a + largeur - ecart / 2
    secteurs.push({ domaine, a0, a1 })
    for (let rang = 0; rang < nombreDeClasses(); rang++) {
      const cellule = cases.get(`${domaine}|${rang}`) ?? []
      cellule.forEach((s, j) => {
        const t = cellule.length === 1 ? 0.5 : j / (cellule.length - 1)
        const angle = a0 + (a1 - a0) * (0.08 + 0.84 * t)
        // Trop serres sur un anneau : un sur deux un peu dedans, un peu dehors.
        const serre = (rayon(rang) * (a1 - a0)) / cellule.length < 15
        const r = rayon(rang) + (serre ? (j % 2 ? 11 : -11) : 0)
        positions.set(s.id, { x: Math.cos(angle) * r, y: Math.sin(angle) * r })
      })
    }
    a += largeur
  }
  const anneaux = Array.from({ length: nombreDeClasses() }, (_, rang) => ({ rang, r: rayon(rang) }))
  return {
    positions,
    rayon: 6,
    decor: { kind: 'constellation', anneaux, secteurs, rayonExterieur: rayon(nombreDeClasses() - 1) + 16 },
  }
}

function placerMetro(liste: Skill[], estAcquise: (skillId: string) => boolean): Placement {
  const positions = new Map<string, Point>()
  const colonne = 176
  const marge = 150
  const interligne = 66
  const ordre = domainesDuDessin().filter((d) => liste.some((s) => s.domain === d))
  const cases = parCase(liste)
  const lignes: DecorMetro['lignes'] = []
  ordre.forEach((domaine, i) => {
    const y = 60 + i * interligne
    for (let rang = 0; rang < nombreDeClasses(); rang++) {
      const cellule = cases.get(`${domaine}|${rang}`) ?? []
      cellule.forEach((s, j) => {
        const pas = cellule.length === 1 ? (colonne - 36) / 2 : (j * (colonne - 36)) / (cellule.length - 1)
        positions.set(s.id, { x: marge + rang * colonne + 18 + pas, y })
      })
    }
    const stations = liste
      .filter((s) => s.domain === domaine)
      .map((s) => ({ id: s.id, x: (positions.get(s.id) as Point).x }))
      .sort((p, q) => p.x - q.x)
    const premiere = stations.find((p) => !estAcquise(p.id))
    lignes.push({
      domaine,
      y,
      x0: stations[0].x,
      x1: stations[stations.length - 1].x,
      ici: premiere ? premiere.x : null,
    })
  })
  const colonnes = Array.from({ length: nombreDeClasses() }, (_, rang) => ({
    rang,
    x: marge + rang * colonne,
    largeur: colonne,
  }))
  return {
    positions,
    rayon: 6.5,
    decor: { kind: 'metro', colonnes, lignes, marge, haut: 14, bas: 60 + ordre.length * interligne },
  }
}

function placerRacines(liste: Skill[], rangClasse: number): Placement {
  const positions = new Map<string, Point>()
  const etage = 100
  const ordre = domainesDuDessin()
  const centre = (ordre.length - 1) / 2
  const cases = parCase(liste)
  // Les racines s'ecartent en descendant, la ramure en montant.
  const ecartement = (rang: number) => {
    const profondeur = Math.abs(rang - rangClasse)
    return rang <= rangClasse ? 96 + profondeur * 12 : 96 + profondeur * 22
  }
  ordre.forEach((domaine, i) => {
    for (let rang = 0; rang < nombreDeClasses(); rang++) {
      const cellule = cases.get(`${domaine}|${rang}`) ?? []
      const largeur = ecartement(rang) * 0.82
      cellule.forEach((s, j) => {
        const dx = cellule.length === 1 ? 0 : (j / (cellule.length - 1) - 0.5) * largeur
        const dy = cellule.length > 3 ? (j % 2 ? 12 : -12) : 0
        positions.set(s.id, { x: (i - centre) * ecartement(rang) + dx, y: (rang - rangClasse) * -etage + dy })
      })
    }
  })
  let gauche = 0
  let droite = 0
  for (const p of positions.values()) {
    gauche = Math.min(gauche, p.x)
    droite = Math.max(droite, p.x)
  }
  const etages = Array.from({ length: nombreDeClasses() }, (_, rang) => ({ rang, y: (rang - rangClasse) * -etage }))
  return {
    positions,
    rayon: 6,
    decor: {
      kind: 'racines',
      etages,
      sol: 18,
      gauche: gauche - 140,
      droite: droite + 60,
      haut: (nombreDeClasses() - 1 - rangClasse) * -etage - 40,
      bas: rangClasse * etage + 60,
      domaines: ordre.map((domaine, i) => ({ domaine, x: (i - centre) * ecartement(0) })),
    },
  }
}

/** Le trait d'un prerequis vers ce qu'il permet, dans la forme du dessin. */
export function traitDuLien(vue: VueGraphe, a: Point, b: Point): string {
  if (vue === 'racines') {
    const my = (a.y + b.y) / 2
    return `M${a.x},${a.y} C${a.x},${my} ${b.x},${my} ${b.x},${b.y}`
  }
  if (vue === 'metro') {
    const mx = (a.x + b.x) / 2
    return `M${a.x},${a.y} C${mx},${a.y} ${mx},${b.y} ${b.x},${b.y}`
  }
  // Constellation : la courbe passe vers le centre, comme une orbite.
  const k = 0.55
  return `M${a.x},${a.y} Q${((a.x + b.x) / 2) * k},${((a.y + b.y) / 2) * k} ${b.x},${b.y}`
}

/** Arc d'un secteur de la constellation. */
export function arcDuSecteur(r: number, a0: number, a1: number): string {
  const x0 = Math.cos(a0) * r
  const y0 = Math.sin(a0) * r
  const x1 = Math.cos(a1) * r
  const y1 = Math.sin(a1) * r
  return `M${x0},${y0} A${r},${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1},${y1}`
}
