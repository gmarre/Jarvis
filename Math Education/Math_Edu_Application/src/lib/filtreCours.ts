// Filtres de « Réserver un cours » (retours de Gauthier du 9 novembre 2026).
//
// Avec quelques professeurs, une grille suffit ; avec des centaines, l'eleve
// doit pouvoir choisir : par nom, en cochant des professeurs dans la barre
// qui defile, ses seuls professeurs tuteurs, ceux qui enseignent un domaine,
// une notion a debloquer, sa classe, ou ceux de sa ville (0042, R3).
// Un cours deja reserve reste toujours visible : le cacher ferait croire
// qu'il a disparu.

import { normaliser } from './recherche'

export interface CreneauFiltrable {
  slot: { start_at: string; domaines: string[] }
  teacher: { id: string; nom_court: string; prenom: string; domaines: string[]; ville?: string; niveaux?: string[] }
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
  /** Un domaine du DAG, ou null pour tous ; une notion a debloquer donne son domaine. */
  domaine: string | null
  /** La notion choisie (son domaine est dans `domaine`), pour l'affichage du choix. */
  notion: string | null
  /** Une ville, ou null pour toutes. */
  ville: string | null
  /** Seulement les professeurs qui enseignent dans la classe de l'eleve. */
  maClasse: boolean
  /** Classe de l'eleve, ou null. */
  classe: string | null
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
  notion: null,
  ville: null,
  maClasse: false,
  classe: null,
  surMesLacunes: false,
  aMesLacunes: false,
  apres17h: false,
}

/** Le professeur correspond-il au nom, a la selection et aux tuteurs ? (sans les creneaux) */
export function profRetenu(
  teacher: CreneauFiltrable['teacher'],
  f: Pick<FiltresCours, 'nom' | 'profs' | 'mesProfs' | 'tuteurs'> & Partial<Pick<FiltresCours, 'ville' | 'maClasse' | 'classe'>>,
): boolean {
  if (f.ville && normaliser(teacher.ville ?? '').trim() !== normaliser(f.ville).trim()) return false
  if (f.maClasse && f.classe && !(teacher.niveaux ?? []).includes(f.classe)) return false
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

/** Les villes dites par les professeurs, sans doublon (casse et accents compris), par ordre alphabetique. */
export function villesDesProfs(profs: CreneauFiltrable['teacher'][]): string[] {
  const parCle = new Map<string, string>()
  for (const p of profs) {
    const v = (p.ville ?? '').trim()
    if (v && !parCle.has(normaliser(v))) parCle.set(normaliser(v), v)
  }
  return [...parCle.values()].sort((a, b) => a.localeCompare(b, 'fr'))
}
