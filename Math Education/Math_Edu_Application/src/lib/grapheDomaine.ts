// Graphe par domaine (sprint C17, PLAN_ACCUEIL.md §4, maquettes Graphe et
// Ord-Graphe du 8 novembre 2026).
//
// Un domaine a la fois, en plein ecran : les competences rangees par classe,
// la classe de l'eleve en haut et les racines en bas, sans zoom ni pincement.
// Au telephone 4 points par ligne, a l'ordinateur 9 : la grille est un
// parametre, le placement est le meme.
//
// Les liens vers un autre domaine ne sont pas dessines (ils traverseraient
// tout l'ecran) : ils deviennent une pastille « +N » sur le point et une liste
// dans la fiche, avec « Voir en Calcul » (retour de Gauthier du 8 novembre).
//
// Module pur : il lit le DAG installe et la progression recue, rien d'autre.
// Teste dans grapheDomaine.test.ts.

import { domains, getDependents, getSkill, levelRank, skills } from '@/content'
import { ancestorsOf, byCursus, estSupposee, findRootGaps, isCleared, statusOf, type ProgressMap } from './dag'
import { NOM_COURT, ORDRE_LISTE } from './domaines'
import { classeEnClair } from './format'
import type { Skill } from '@/types/content'
import { SCHOOL_LEVELS } from '@/types/content'

/** Les quatre etats de la legende. « À débloquer » est le mot eleve de la lacune racine (C11). */
export type EtatPoint = 'acquis' | 'cours' | 'debloquer' | 'faire'

export const LIBELLE_ETAT: Record<EtatPoint, string> = {
  acquis: 'Acquis',
  cours: 'En cours',
  debloquer: 'À débloquer',
  faire: 'À faire',
}


/** Nom court d'un domaine pour « Voir en Calcul » ; a defaut, son nom complet. */
export function nomCourtDomaine(domaineId: string): string {
  return NOM_COURT[domaineId] ?? domains.find((d) => d.id === domaineId)?.name ?? domaineId
}

/**
 * Nom court ecrit sous le point. Le contenu n'a qu'un libelle complet (jusqu'a
 * 80 signes) : on garde ce qui precede le premier « : » ou « ; », qui nomme
 * la notion (« Théorème de Pythagore : calculer une longueur »). Le libelle
 * complet reste dans la fiche et dans le nom lu par le lecteur d'ecran.
 */
export function nomCourt(label: string): string {
  const coupe = label.split(/\s*[:;]\s/)[0].trim()
  return coupe.length > 0 ? coupe : label
}

/** Rang de la classe de l'eleve ; au-dela du contenu (lycee), la plus haute classe ecrite. */
export function rangDeClasse(classe: string | null | undefined): number {
  const plusHaute = Math.max(...skills.map((s) => levelRank(s.school_level)))
  if (!classe) return plusHaute
  const rang = SCHOOL_LEVELS.indexOf(classe as (typeof SCHOOL_LEVELS)[number])
  return rang === -1 ? plusHaute : Math.min(rang, plusHaute)
}

/** « 4e », « CM2 » : le nom de la classe d'un rang. */
export function nomDeClasse(rang: number): string {
  return classeEnClair(SCHOOL_LEVELS[rang])
}

/**
 * Les lacunes racines de l'eleve : ce qui bloque les competences de sa classe
 * (tous domaines confondus), et qui se trouve sous sa classe. Une competence
 * de sa classe, ouverte, est du travail normal (« à faire ») ; « à débloquer »
 * ne designe que ce qui manque en arriere, comme sur la maquette.
 *
 * Avant le test de depart, on ne sait rien : l'appelant passe `connu: false`
 * et rien n'est annonce a debloquer (regle « jamais de texte mensonger »).
 */
export function lacunesRacines(progress: ProgressMap, rangClasse: number, connu = true): Set<string> {
  const lacunes = new Set<string>()
  if (!connu) return lacunes
  for (const s of skills) {
    if (levelRank(s.school_level) !== rangClasse) continue
    for (const id of findRootGaps(progress, s.id)) {
      const racine = getSkill(id)
      if (racine && levelRank(racine.school_level) < rangClasse) lacunes.add(id)
    }
  }
  return lacunes
}

/**
 * Etat d'un point : acquis d'abord, puis la lacune racine, puis le travail
 * commence. « En cours » dit seulement que l'eleve a deja repondu : un
 * prerequis d'un autre domaine peut manquer encore (Pythagore commence, les
 * carres a debloquer en Calcul, comme sur la maquette), statusOf dirait alors
 * « verrouillé » et l'eleve ne reconnaitrait pas son travail.
 */
export function etatPoint(progress: ProgressMap, skillId: string, lacunes: Set<string>): EtatPoint {
  if (statusOf(progress, skillId) === 'mastered') return 'acquis'
  if (lacunes.has(skillId)) return 'debloquer'
  if ((progress[skillId]?.attempts ?? 0) > 0) return 'cours'
  return 'faire'
}

export interface ResumeDomaine {
  id: string
  nom: string
  /** Competences acquises jusqu'a la classe de l'eleve comprise. */
  acquises: number
  total: number
  /** Au moins une lacune racine dans ce domaine. */
  aDebloquer: boolean
}

/** La liste des domaines : « acquises jusqu'à ma classe », et la pastille « à débloquer ». */
export function resumeDesDomaines(progress: ProgressMap, rangClasse: number, lacunes: Set<string>): ResumeDomaine[] {
  const presents = domains.map((d) => d.id)
  const ordre = [
    ...ORDRE_LISTE.filter((id) => presents.includes(id)),
    ...presents.filter((id) => !(ORDRE_LISTE as readonly string[]).includes(id)).sort(),
  ]
  return ordre.map((id) => {
    const liste = skills.filter((s) => s.domain === id && levelRank(s.school_level) <= rangClasse)
    return {
      id,
      nom: domains.find((d) => d.id === id)?.name ?? id,
      acquises: liste.filter((s) => statusOf(progress, s.id) === 'mastered').length,
      total: liste.length,
      aDebloquer: skills.some((s) => s.domain === id && lacunes.has(s.id)),
    }
  })
}

/**
 * Domaine ouvert d'office quand l'eleve touche « Graphe » (retours de Gauthier
 * du 9 novembre 2026 : arriver sur un graphe ouvert, et savoir quoi faire) :
 * celui de la priorite du jour, sinon le premier qui a quelque chose a
 * debloquer, sinon le premier de la liste. Null si aucun domaine n'a de contenu.
 */
export function domaineAOuvrir(liste: ResumeDomaine[], prioriteId: string | null): string | null {
  const avecContenu = liste.filter((d) => d.total > 0)
  const domainePriorite = prioriteId ? getSkill(prioriteId)?.domain : undefined
  if (domainePriorite && avecContenu.some((d) => d.id === domainePriorite)) return domainePriorite
  return (avecContenu.find((d) => d.aDebloquer) ?? avecContenu[0])?.id ?? null
}

// --- Placement -------------------------------------------------------------------------

export interface Grille {
  /** Points par ligne : 4 au telephone, 9 a l'ordinateur. */
  parLigne: number
  /** Largeur d'une cellule, qui est aussi la zone a toucher (44 px au moins). */
  cellule: number
  /** Hauteur d'une ligne de points (point, nom court sur deux lignes, marge). */
  hauteurLigne: number
  /** Hauteur du titre d'une classe (« 4e · ta classe »). */
  hauteurTitre: number
}

export const GRILLE_TELEPHONE: Grille = { parLigne: 4, cellule: 82, hauteurLigne: 92, hauteurTitre: 30 }
export const GRILLE_ORDINATEUR: Grille = { parLigne: 9, cellule: 100, hauteurLigne: 94, hauteurTitre: 30 }

/** Le centre du point visible est a 22 px du haut de sa ligne (point de 36 a 40 px). */
const CENTRE_DANS_LA_LIGNE = 22

export interface PointPlace {
  skill: Skill
  nomCourt: string
  etat: EtatPoint
  /** Centre du point, en px dans le repere du graphe. */
  x: number
  y: number
  /** Prerequis directs pris dans d'autres domaines : la pastille « +N ». */
  autres: Skill[]
  /** L'un d'eux est a debloquer : la pastille passe a l'orange. */
  autreADebloquer: boolean
  /**
   * Combien de ces prerequis sont acquis : la pastille dit « 1/2 » (retours de
   * Gauthier du 9 novembre 2026 : savoir si le renvoi est reussi, ou en partie).
   */
  autresAcquis: number
  /** Niveau de maitrise sur 5 (skill_progress, lib/maitrise.ts), ecrit dans le point. */
  niveau: number
}

export interface TitreClasse {
  rang: number
  texte: string
  y: number
  saClasse: boolean
}

export interface LienPlace {
  de: string
  vers: string
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface GraphePlace {
  points: PointPlace[]
  titres: TitreClasse[]
  liens: LienPlace[]
  largeur: number
  hauteur: number
  /** Rang de la classe la plus haute affichee. */
  plafond: number
}

export interface OptionsPlacement {
  rangClasse: number
  /** Faux : « Jusqu'à ma classe » (par defaut) ; vrai : tout le domaine. */
  tout: boolean
  grille: Grille
  lacunes: Set<string>
}

/** Ordre dans une classe : le cursus (difficulte, puis identifiant), stable d'un affichage a l'autre. */
function competencesDuDomaine(domaineId: string, plafond: number): Skill[] {
  return skills
    .filter((s) => s.domain === domaineId && levelRank(s.school_level) <= plafond)
    .sort((a, b) => byCursus(a.id, b.id))
}

/**
 * Place les competences d'un domaine : une bande par classe, de la plus haute
 * (en haut) a la plus ancienne (en bas), lignes de `parLigne` points
 * centrees. Seuls les prerequis du meme domaine deviennent des traits.
 */
export function placerDomaine(domaineId: string, progress: ProgressMap, options: OptionsPlacement): GraphePlace {
  const { grille, lacunes, rangClasse } = options
  const plusHaute = Math.max(0, ...skills.filter((s) => s.domain === domaineId).map((s) => levelRank(s.school_level)))
  const plafond = options.tout ? plusHaute : Math.min(rangClasse, plusHaute)
  const liste = competencesDuDomaine(domaineId, plafond)
  const largeur = grille.parLigne * grille.cellule

  const points: PointPlace[] = []
  const titres: TitreClasse[] = []
  const position = new Map<string, { x: number; y: number }>()
  let y = 4
  for (let rang = plafond; rang >= 0; rang--) {
    const duRang = liste.filter((s) => levelRank(s.school_level) === rang)
    if (duRang.length === 0) continue
    titres.push({
      rang,
      texte: nomDeClasse(rang) + (rang === rangClasse ? ' · ta classe' : ''),
      y,
      saClasse: rang === rangClasse,
    })
    y += grille.hauteurTitre
    for (let i = 0; i < duRang.length; i += grille.parLigne) {
      const ligne = duRang.slice(i, i + grille.parLigne)
      // Une ligne incomplete est centree : le dessin reste symetrique.
      const decalage = ((grille.parLigne - ligne.length) * grille.cellule) / 2
      ligne.forEach((skill, k) => {
        const x = decalage + k * grille.cellule + grille.cellule / 2
        const cy = y + CENTRE_DANS_LA_LIGNE
        position.set(skill.id, { x, y: cy })
        const autres = skill.prerequisites
          .map((id) => getSkill(id))
          .filter((p): p is Skill => !!p && p.domain !== domaineId)
          .sort((a, b) => byCursus(a.id, b.id))
        points.push({
          skill,
          nomCourt: nomCourt(skill.label),
          etat: etatPoint(progress, skill.id, lacunes),
          x,
          y: cy,
          autres,
          autreADebloquer: autres.some((p) => etatPoint(progress, p.id, lacunes) === 'debloquer'),
          autresAcquis: autres.filter((p) => etatPoint(progress, p.id, lacunes) === 'acquis').length,
          niveau: progress[skill.id]?.niveau ?? 0,
        })
      })
      y += grille.hauteurLigne
    }
    y += 4
  }

  const liens: LienPlace[] = []
  for (const s of liste) {
    const b = position.get(s.id)
    if (!b) continue
    for (const p of s.prerequisites) {
      const a = position.get(p)
      if (!a) continue
      liens.push({ de: p, vers: s.id, x1: a.x, y1: a.y, x2: b.x, y2: b.y })
    }
  }

  return { points, titres, liens, largeur, hauteur: y + 8, plafond }
}

// --- Point touche --------------------------------------------------------------------

export interface Surbrillance {
  /** Tous les prerequis, directs et indirects : le chemin vers la racine, en orange. */
  chemin: Set<string>
  /** Ce que le point ouvre directement, en bleu. */
  ouvre: Set<string>
}

export function surbrillanceDe(skillId: string): Surbrillance {
  return { chemin: new Set(ancestorsOf(skillId)), ouvre: new Set(getDependents(skillId)) }
}

export type TypeLien = 'chemin' | 'ouvre' | 'neutre'

/** Un trait est sur le chemin s'il relie deux marches du chemin (ou mene au point) ; il ouvre s'il part du point. */
export function typeDeLien(lien: Pick<LienPlace, 'de' | 'vers'>, choix: string, s: Surbrillance): TypeLien {
  if (s.chemin.has(lien.de) && (s.chemin.has(lien.vers) || lien.vers === choix)) return 'chemin'
  if (lien.de === choix && s.ouvre.has(lien.vers)) return 'ouvre'
  return 'neutre'
}

export interface PrerequisFiche {
  skill: Skill
  etat: EtatPoint
}

export interface FichePoint {
  skill: Skill
  etat: EtatPoint
  /** « Il faut d'abord » : prerequis directs du meme domaine. */
  avant: PrerequisFiche[]
  /** « Il faut aussi, dans d'autres domaines ». */
  autres: PrerequisFiche[]
  /** « Ça ouvre » : ce qui en depend directement, tous domaines. */
  ouvre: Skill[]
  /**
   * La marche par laquelle commencer pour atteindre ce point : sa premiere
   * lacune racine dans le cursus, dans n'importe quel domaine. Null si le
   * point est acquis, ou s'il est lui-meme la prochaine marche.
   */
  racine: Skill | null
  /** Niveau de maitrise sur 5, et s'il n'est que suppose par le test de depart. */
  niveau: number
  supposee: boolean
}

export function ficheDe(skillId: string, progress: ProgressMap, lacunes: Set<string>): FichePoint | null {
  const skill = getSkill(skillId)
  if (!skill) return null
  const prerequis = skill.prerequisites
    .map((id) => getSkill(id))
    .filter((p): p is Skill => !!p)
    .sort((a, b) => byCursus(a.id, b.id))
    .map((p) => ({ skill: p, etat: etatPoint(progress, p.id, lacunes) }))
  const ouvre = getDependents(skillId)
    .map((id) => getSkill(id))
    .filter((d): d is Skill => !!d)
    .sort((a, b) => byCursus(a.id, b.id))
  const premiere = isCleared(progress, skillId)
    ? null
    : (findRootGaps(progress, skillId).find((id) => id !== skillId) ?? null)
  return {
    skill,
    etat: etatPoint(progress, skillId, lacunes),
    avant: prerequis.filter((p) => p.skill.domain === skill.domain),
    autres: prerequis.filter((p) => p.skill.domain !== skill.domain),
    ouvre,
    racine: premiere ? (getSkill(premiere) ?? null) : null,
    niveau: progress[skillId]?.niveau ?? 0,
    supposee: estSupposee(progress[skillId]),
  }
}

/**
 * Ce que veut dire chaque niveau, pour l'eleve (table de maitrise du
 * 20 octobre 2026, supabase/functions/_shared/maitrise.ts) : une seule
 * reussite ne suffit pas a dire qu'une competence est acquise.
 */
export const SENS_DU_NIVEAU: Record<number, string> = {
  0: 'Pas commencée : tu ne l’as pas encore travaillée.',
  1: 'Premier pas : un premier exercice réussi.',
  2: 'En route : un exercice d’entraînement réussi.',
  3: 'Presque : un exercice de maîtrise réussi, il reste le grand problème.',
  4: 'Acquise : elle ouvre la suite. Des rappels espacés vérifient qu’elle tient.',
  5: 'Solide : acquise pour de bon.',
}

/**
 * Grille a la largeur reelle. Telephone : 4 points par ligne, cellules
 * etirees. Ordinateur : 9 par ligne quand la place le permet ; a cote du rail
 * et de la fiche (1366 px), il en tient moins, et on prefere des noms lisibles
 * (cellules de 96 px au moins) a un defilement de cote. Partagee par le graphe
 * de l'eleve et celui que voient son professeur et son parent.
 */
export function grillePour(large: boolean, largeur: number | null): Grille {
  if (!large) {
    if (!largeur) return GRILLE_TELEPHONE
    return { ...GRILLE_TELEPHONE, cellule: Math.max(76, Math.min(100, Math.floor(largeur / GRILLE_TELEPHONE.parLigne))) }
  }
  if (!largeur) return GRILLE_ORDINATEUR
  const parLigne = Math.max(5, Math.min(GRILLE_ORDINATEUR.parLigne, Math.floor(largeur / 96)))
  return { ...GRILLE_ORDINATEUR, parLigne, cellule: Math.min(120, Math.floor(largeur / parLigne)) }
}
