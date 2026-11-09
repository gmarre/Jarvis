// Filtres de « Réserver un cours » (retours de Gauthier du 9 novembre 2026).
//
// Avec quelques professeurs, une grille suffit ; avec des centaines, l'eleve
// doit pouvoir choisir : par nom, en cochant des professeurs dans la barre
// qui defile, ses seuls professeurs tuteurs, ou ceux qui enseignent un domaine.
// La ville viendra avec une colonne en base (plan du 9 novembre, R3).
// Un cours deja reserve reste toujours visible : le cacher ferait croire
// qu'il a disparu.

import { normaliser } from './recherche'

export interface CreneauFiltrable {
  slot: { start_at: string; domaines: string[] }
  teacher: { id: string; nom_court: string; prenom: string; domaines: string[] }
  isBooked: boolean
  matchesGaps: boolean
}

export interface FiltresCours {
  /** Texte cherche dans le nom du professeur. */
  nom: string
  /** Professeurs coches dans la barre ; vide : tous. */
  profs: ReadonlySet<string>
  /** Seulement les professeurs tuteurs de l'eleve (suivis actifs). */
  mesProfs: boolean
  /** Identifiants des professeurs tuteurs. */
  tuteurs: ReadonlySet<string>
  /** Un domaine du DAG, ou null pour tous. */
  domaine: string | null
  /** Seulement ce qui couvre ce que l'eleve doit debloquer (s'il y a des lacunes). */
  surMesLacunes: boolean
  aMesLacunes: boolean
  /** Seulement a partir de 17 h. */
  apres17h: boolean
}

export const FILTRES_PAR_DEFAUT: FiltresCours = {
  nom: '',
  profs: new Set(),
  mesProfs: false,
  tuteurs: new Set(),
  domaine: null,
  surMesLacunes: false,
  aMesLacunes: false,
  apres17h: false,
}

/** Le professeur correspond-il au nom, a la selection et aux tuteurs ? (sans les creneaux) */
export function profRetenu(
  teacher: CreneauFiltrable['teacher'],
  f: Pick<FiltresCours, 'nom' | 'profs' | 'mesProfs' | 'tuteurs'>,
): boolean {
  if (f.profs.size > 0 && !f.profs.has(teacher.id)) return false
  if (f.mesProfs && !f.tuteurs.has(teacher.id)) return false
  const cherche = normaliser(f.nom).trim()
  if (cherche && !normaliser(`${teacher.prenom} ${teacher.nom_court}`).includes(cherche)) return false
  return true
}

export function filtrerCreneaux<T extends CreneauFiltrable>(creneaux: T[], f: FiltresCours): T[] {
  return creneaux.filter((c) => {
    if (c.isBooked) return true
    if (!profRetenu(c.teacher, f)) return false
    if (f.domaine && !c.slot.domaines.includes(f.domaine) && !c.teacher.domaines.includes(f.domaine)) return false
    if (f.surMesLacunes && f.aMesLacunes && !c.matchesGaps) return false
    if (f.apres17h && new Date(c.slot.start_at).getHours() < 17) return false
    return true
  })
}

/** Les professeurs de la barre : tous ceux qui publient, tuteurs en tete, puis par nom. */
export function profsDeLaBarre<P extends CreneauFiltrable['teacher']>(profs: P[], tuteurs: ReadonlySet<string>): P[] {
  const uniques = [...new Map(profs.map((p) => [p.id, p])).values()]
  return uniques.sort((a, b) => {
    const t = Number(tuteurs.has(b.id)) - Number(tuteurs.has(a.id))
    return t !== 0 ? t : a.nom_court.localeCompare(b.nom_court, 'fr')
  })
}
