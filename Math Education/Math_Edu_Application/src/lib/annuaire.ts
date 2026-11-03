// Annuaire des professeurs pour l'eleve (sprint C10, retour n° 13 de
// Gauthier) : les professeurs qui enseignent sa classe, ceux qui couvrent ses
// domaines a travailler d'abord. Module pur : le catalogue et la progression
// arrivent en arguments.

import { domains } from '@/content'
import { domainProgress, type ProgressMap } from './dag'
import type { SchoolLevel } from '@/types/content'
import type { Teacher } from '@/types/domain'

/**
 * Les domaines les plus faibles de l'eleve sur sa classe (trois au plus), du
 * plus faible au moins faible. Meme regle que eleves_visibles (0038) : un
 * domaine fini n'y est pas, et sans aucun travail on ne dit rien.
 */
export function domainesATravailler(progress: ProgressMap, niveau: SchoolLevel | null, nombre = 3): string[] {
  const aTravaille = Object.values(progress).some((p) => p.attempts > 0 || p.status === 'mastered')
  if (!niveau || !aTravaille) return []
  return domains
    .map((d) => domainProgress(progress, d.id, niveau))
    .filter((d) => d.total > 0 && d.ratio < 1)
    .sort((a, b) => a.ratio - b.ratio || b.total - a.total || a.id.localeCompare(b.id))
    .slice(0, nombre)
    .map((d) => d.id)
}

export interface ProfPourEleve {
  teacher: Teacher
  /** Domaines a travailler de l'eleve que ce professeur couvre, dans l'ordre de l'eleve. */
  couverts: string[]
}

export interface FiltreAnnuaire {
  niveau: SchoolLevel | null
  domainesFaibles: string[]
  /** Un domaine choisi par l'eleve, ou null pour tous. */
  domaine: string | null
  /** Montrer aussi les professeurs d'autres classes. */
  toutesClasses: boolean
}

/** Professeurs verifies, filtres puis tries : domaines couverts, note, experience. */
export function profsPourEleve(teachers: Teacher[], filtre: FiltreAnnuaire): ProfPourEleve[] {
  return teachers
    .filter((t) => t.verifie)
    .filter((t) => filtre.toutesClasses || !filtre.niveau || t.niveaux.includes(filtre.niveau))
    .filter((t) => !filtre.domaine || t.domaines.includes(filtre.domaine))
    .map((teacher) => ({ teacher, couverts: filtre.domainesFaibles.filter((d) => teacher.domaines.includes(d)) }))
    .sort(
      (a, b) =>
        b.couverts.length - a.couverts.length ||
        b.teacher.note - a.teacher.note ||
        b.teacher.nb_cours - a.teacher.nb_cours,
    )
}

/** Nom d'un domaine pour l'affichage (« Fractions »), sa lettre a defaut. */
export function nomDuDomaine(id: string): string {
  return domains.find((d) => d.id === id)?.name ?? id
}
