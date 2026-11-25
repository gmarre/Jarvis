// La lecon en cartes (R2, option 5 des maquettes R1 validee par Gauthier le
// 10 novembre 2026, `_travail/R1_maquettes/rapport_lecon.md`).
//
// Le Markdown des cartes mentales est decoupe en fiche, sans toucher au
// contenu : `#` le titre, `##` une partie, `###` une idee (une carte), `####`
// les calculs et exemples sous l'idee. Sur les 79 lecons, 1 839 idees, aucune
// ligne hors titre.
//
// Le type de l'idee vient de son debut, quand le contenu le dit :
// « Erreur à éviter » (445 idees), « Méthode », « Contrôle ». Les autres sont
// des regles. Une idee qui commence par un nom court suivi de « : »
// (« Même dénominateur : on additionne… ») prend ce nom pour titre.
//
// Le verso « Voir autrement » (A7, A8, migration 0044) : chaque explication
// est rattachee a l'idee dont la ligne ### commence par son champ `idee` (le
// premier qui correspond, une explication par idee) ; un « Cherche d'abord »
// (probleme_ouvert) se rattache a une ligne ## et s'affiche en tete de partie.
// Une idee sans explication n'a aucun bouton (regle : jamais de bouton inerte).
//
// Module pur.

import type { Autrement, Flashcard, Mindmap } from '@/types/content'

export type TypeIdee = 'regle' | 'methode' | 'controle' | 'piege'

export interface Idee {
  /** « p1-i3 » : partie 1, idee 3, stable pour le sommaire et les ancres. */
  id: string
  type: TypeIdee
  /** Titre court, ou null quand l'idee n'en a pas (le texte suffit). */
  titre: string | null
  /** Markdown en ligne (gras, formules). */
  texte: string
  /** Les lignes `####` sous l'idee : calculs, exemples. */
  calculs: string[]
  /** La ligne ### telle qu'ecrite (Markdown brut) : ancre de « Voir autrement ». */
  source: string
  /** L'autre explication de l'idee, s'il y en a une. */
  autrement?: Autrement
}

export interface Partie {
  titre: string
  /** « 5e » quand le titre de la partie le dit entre parentheses, sinon null. */
  classe: string | null
  idees: Idee[]
  /** La ligne ## telle qu'ecrite : ancre d'un « Cherche d'abord ». */
  source: string
  /** « Cherche d'abord » : question posee avant les idees de la partie. */
  chercheDAbord?: Autrement
}

export interface LeconEnCartes {
  titre: string
  parties: Partie[]
  nbIdees: number
  /** Idees qui ont une autre explication (sommaire, compteur). */
  nbAutrement: number
}

/** Etiquette affichee sur la carte, pour chaque type. */
export const LIBELLE_TYPE: Record<TypeIdee, string> = {
  regle: 'Règle',
  methode: 'Méthode',
  controle: 'Je contrôle',
  piege: 'Erreur à éviter',
}

const PREFIXES: { type: Exclude<TypeIdee, 'regle'>; motif: RegExp }[] = [
  { type: 'piege', motif: /^Erreur à éviter\s*:\s*/i },
  { type: 'methode', motif: /^Méthode\s*:\s*/i },
  { type: 'controle', motif: /^Contrôle\s*:\s*/i },
]

/** Majuscule au debut, sans toucher a une formule ni a du gras. */
function majuscule(t: string): string {
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/**
 * Le contenu ecrit les idees sans point final (c'etait un noeud de carte
 * mentale) ; en carte, ce sont des phrases : on ajoute le point.
 */
export function finirPhrase(t: string): string {
  const fin = t.trimEnd()
  return /[.!?:;…»)]$/.test(fin) ? fin : `${fin}.`
}

/** Au-dela, le debut n'est plus un titre mais une phrase. */
const TITRE_MAX = 40

/**
 * Coupe « Titre : texte » au premier « : » hors formule, si le debut est
 * court. Un « : » dans `$…$` (rare) ne coupe pas.
 */
export function couperTitre(ligne: string): { titre: string | null; texte: string } {
  let dansFormule = false
  for (let i = 0; i < ligne.length; i++) {
    const c = ligne[i]
    if (c === '$') dansFormule = !dansFormule
    if (!dansFormule && c === ':' && ligne[i - 1] === ' ' && ligne[i + 1] === ' ') {
      const titre = ligne.slice(0, i - 1).trim()
      const texte = ligne.slice(i + 2).trim()
      if (titre.length > 0 && titre.length <= TITRE_MAX && texte.length > 0) {
        return { titre, texte: majuscule(texte) }
      }
      break
    }
  }
  return { titre: null, texte: ligne }
}

function idee(id: string, ligne: string): Idee {
  for (const { type, motif } of PREFIXES) {
    if (motif.test(ligne)) {
      const reste = ligne.replace(motif, '')
      return { id, type, titre: null, texte: finirPhrase(majuscule(reste)), calculs: [], source: ligne }
    }
  }
  const { titre, texte } = couperTitre(ligne)
  return { id, type: 'regle', titre, texte: finirPhrase(texte), calculs: [], source: ligne }
}

function partie(titre: string): Partie {
  const m = titre.match(/^(.*?)\s*\((CP|CE1|CE2|CM1|CM2|6e|5e|4e|3e|2nde|1re|Tle)\)\s*$/)
  return { titre: m ? m[1] : titre, classe: m ? m[2] : null, idees: [], source: titre }
}

export function leconEnCartes(markdown: string, titreParDefaut = 'Leçon', autrement: Autrement[] = []): LeconEnCartes {
  let titre = titreParDefaut
  const parties: Partie[] = []
  let courante: Partie | null = null
  let derniere: Idee | null = null

  const partieCourante = (): Partie => {
    if (!courante) {
      courante = { titre: '', classe: null, idees: [], source: '' }
      parties.push(courante)
    }
    return courante
  }

  for (const brute of markdown.split(/\r?\n/)) {
    const ligne = brute.trim()
    if (ligne === '') continue
    const titreMd = ligne.match(/^(#{1,6})\s+(.*)$/)
    const niveau = titreMd ? titreMd[1].length : 3
    const texte = titreMd ? titreMd[2].trim() : ligne

    if (niveau === 1) {
      titre = texte
    } else if (niveau === 2) {
      courante = partie(texte)
      parties.push(courante)
      derniere = null
    } else if (niveau === 3 || derniere === null) {
      // Un calcul sans idee au-dessus devient lui-meme une idee.
      const p = partieCourante()
      derniere = idee(`p${parties.indexOf(p) + 1}-i${p.idees.length + 1}`, texte)
      p.idees.push(derniere)
    } else {
      derniere.calculs.push(majuscule(texte))
    }
  }

  const utiles = parties.filter((p) => p.idees.length > 0)
  const nbAutrement = rattacherAutrement(utiles, autrement)
  return { titre, parties: utiles, nbIdees: utiles.reduce((n, p) => n + p.idees.length, 0), nbAutrement }
}

/**
 * Pose chaque explication sur la premiere idee (ou partie, pour un « Cherche
 * d'abord ») dont la ligne commence par son ancre. Une ancre qui ne touche
 * rien (idee reecrite apres coup) est ignoree : mieux vaut pas de verso qu'un
 * verso sous la mauvaise regle. Le validateur le signale a la publication.
 */
function rattacherAutrement(parties: Partie[], autrement: Autrement[]): number {
  let n = 0
  for (const a of autrement) {
    const ancre = a.idee.trim()
    if (!ancre) continue
    if (a.methode === 'probleme_ouvert') {
      const p = parties.find((x) => !x.chercheDAbord && x.source.startsWith(ancre))
      if (p) p.chercheDAbord = a
      continue
    }
    const i = parties.flatMap((p) => p.idees).find((x) => !x.autrement && x.source.startsWith(ancre))
    if (i) {
      i.autrement = a
      n += 1
    }
  }
  return n
}

/** Les lignes `##` de la carte, dans l'ordre, parties vides comprises. */
function lignesDeParties(markdown: string): string[] {
  return markdown
    .split(/\r?\n/)
    .map((l) => l.trim().match(/^##\s+(.*)$/)?.[1]?.trim())
    .filter((t): t is string => Boolean(t))
}

/**
 * Le « Cherche d'abord » d'une carte (decision 10 du plan du contenu), ou null.
 *
 * Avec une competence, celui de SA partie seulement : Go le sert avant la lecon
 * de cette competence, et un probleme pose pour une autre partie de la carte
 * sortirait de sa chaine (MM-Q-03 : celui de Q007 servait avant Q008 et Q010).
 * Convention du contenu, verifiee sur les 46 cartes qui en ont un : la i-eme
 * ligne `##` porte la i-eme competence de `skill_ids` ; les parties en plus
 * (« Erreurs à éviter ») viennent apres et ne portent aucune competence.
 *
 * Sans competence (page ouverte hors de Go), la premiere explication
 * `probleme_ouvert` de la carte.
 */
export function chercheDAbordDe(
  mindmap: Pick<Mindmap, 'autrement'> & Partial<Pick<Mindmap, 'markdown' | 'skill_ids'>> | null | undefined,
  skillId?: string | null,
): Autrement | null {
  const ouverts = mindmap?.autrement?.filter((a) => a.methode === 'probleme_ouvert') ?? []
  if (!skillId) return ouverts[0] ?? null
  const rang = mindmap?.skill_ids?.indexOf(skillId) ?? -1
  const sa = rang >= 0 ? lignesDeParties(mindmap?.markdown ?? '')[rang] : undefined
  if (!sa) return null
  return ouverts.find((a) => a.idee.trim() !== '' && sa.startsWith(a.idee.trim())) ?? null
}

/**
 * L'explication « Voir autrement » proposee apres deux erreurs de suite (R8,
 * Gauthier le 23 novembre 2026) : prise dans la lecon qui contient la
 * competence, de la methode de l'exercice quand elle existe, sinon la premiere ;
 * jamais un « Cherche d'abord », qui n'explique pas. L'ecran nomme la lecon d'ou
 * elle vient : une explication voisine de la meme lecon reste honnete.
 */
export function autrementApresErreurs(
  mindmaps: Pick<Mindmap, 'id' | 'title' | 'skill_ids' | 'autrement'>[],
  skillId: string,
  methode?: Autrement['methode'] | null,
): { autrement: Autrement; mindmapId: string; lecon: string } | null {
  for (const m of mindmaps) {
    if (!m.skill_ids.includes(skillId)) continue
    const explications = (m.autrement ?? []).filter((a) => a.methode !== 'probleme_ouvert')
    const choisie = (methode && explications.find((a) => a.methode === methode)) || explications[0]
    if (choisie) return { autrement: choisie, mindmapId: m.id, lecon: m.title }
  }
  return null
}

/** Ce que l'eleve lit a cote de « Voir autrement » (charte A7, §2). */
export const LIBELLE_METHODE: Record<Autrement['methode'], string> = {
  mots: 'Avec des mots',
  concret: 'Dans la vie',
  image: 'En image',
  barres: 'Avec des barres',
  exemple_resolu: 'Pas à pas',
  variation: 'Un cran à la fois',
  plusieurs_methodes: 'Deux chemins',
  probleme_ouvert: 'Cherche d’abord',
  autocontrole: 'Je vérifie seul',
}

/** Ancre d'une idee dans la page (sommaire, defilement). */
export function ancreIdee(id: string): string {
  return `idee-${id}`
}

/** Les cartes defi de « Je vérifie » : une par competence de la lecon, puis les suivantes, trois au plus. */
export function cartesAVerifier(parCompetence: Flashcard[][], combien = 3): Flashcard[] {
  const choisies: Flashcard[] = []
  for (let rang = 0; choisies.length < combien; rang++) {
    const tour = parCompetence.map((l) => l[rang]).filter((c): c is Flashcard => Boolean(c))
    if (tour.length === 0) break
    choisies.push(...tour.slice(0, combien - choisies.length))
  }
  return choisies
}
