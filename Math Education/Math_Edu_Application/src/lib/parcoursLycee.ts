// Voie et options de maths au lycee (Gauthier, 9 novembre 2026, Q5 : « quand
// tu choisis ta classe, il faut aussi savoir exactement dans quelle classe tu
// es »). Revient sur la decision 3 de PLAN_LYCEE.md (pas de nouveau champ).
//
// La 2nde est commune a tous (2nde generale et technologique) : rien a
// demander. En 1re et en terminale, l'eleve dit sa voie et ses maths en un
// seul choix ; en voie technologique, sa serie. Chaque phrase dit honnetement
// ce que Racine fait pour lui aujourd'hui (regle « jamais de texte mensonger »).

import type { ParcoursActif } from '@/content'

export type VoieLycee = 'generale' | 'technologique'
export const SERIES_TECHNO = ['STMG', 'STI2D', 'STL', 'ST2S', 'STD2A', 'STHR', 'S2TMD', 'STAV'] as const
export type SerieTechno = (typeof SERIES_TECHNO)[number]
export type OptionMaths = 'specialite' | 'expertes' | 'complementaires'

export interface ParcoursLycee {
  voie_lycee: VoieLycee | null
  serie_techno: SerieTechno | null
  options_maths: OptionMaths[]
}

export const PARCOURS_VIDE: ParcoursLycee = { voie_lycee: null, serie_techno: null, options_maths: [] }

/** Le choix unique propose a l'ecran. */
export type ChoixParcours = 'gen-spe' | 'gen-spe-exp' | 'gen-comp' | 'gen-sans' | 'techno'

const LIBELLES: Record<ChoixParcours, string> = {
  'gen-spe': 'Générale, spécialité maths',
  'gen-spe-exp': 'Générale, spécialité maths et maths expertes',
  'gen-comp': 'Générale, maths complémentaires',
  'gen-sans': 'Générale, sans maths en option',
  techno: 'Technologique',
}

/** Seules la 1re et la terminale ont une voie a choisir. */
export function demandeLeParcours(classe: string | null | undefined): boolean {
  return classe === '1ere' || classe === 'Terminale'
}

/** Les choix de la classe : expertes et complementaires n'existent qu'en terminale. */
export function choixDeLaClasse(classe: string | null | undefined): { value: ChoixParcours; label: string }[] {
  if (!demandeLeParcours(classe)) return []
  const ordre: ChoixParcours[] =
    classe === 'Terminale' ? ['gen-spe', 'gen-spe-exp', 'gen-comp', 'gen-sans', 'techno'] : ['gen-spe', 'gen-sans', 'techno']
  return ordre.map((value) => ({ value, label: classe === '1ere' && value === 'gen-sans' ? 'Générale, sans spécialité maths' : LIBELLES[value] }))
}

export function parcoursDuChoix(choix: ChoixParcours | '', serie: SerieTechno | null): ParcoursLycee {
  switch (choix) {
    case 'gen-spe':
      return { voie_lycee: 'generale', serie_techno: null, options_maths: ['specialite'] }
    case 'gen-spe-exp':
      return { voie_lycee: 'generale', serie_techno: null, options_maths: ['specialite', 'expertes'] }
    case 'gen-comp':
      return { voie_lycee: 'generale', serie_techno: null, options_maths: ['complementaires'] }
    case 'gen-sans':
      return { voie_lycee: 'generale', serie_techno: null, options_maths: [] }
    case 'techno':
      return { voie_lycee: 'technologique', serie_techno: serie, options_maths: [] }
    default:
      return PARCOURS_VIDE
  }
}

export function choixDuParcours(p: ParcoursLycee): ChoixParcours | '' {
  if (p.voie_lycee === 'technologique') return 'techno'
  if (p.voie_lycee !== 'generale') return ''
  if (p.options_maths.includes('expertes')) return 'gen-spe-exp'
  if (p.options_maths.includes('specialite')) return 'gen-spe'
  if (p.options_maths.includes('complementaires')) return 'gen-comp'
  return 'gen-sans'
}

/** Le parcours a garder pour cette classe : vide hors de 1re et de terminale, sans option impossible. */
export function parcoursPourLaClasse(classe: string | null | undefined, p: ParcoursLycee): ParcoursLycee {
  if (!demandeLeParcours(classe)) return PARCOURS_VIDE
  const choix = choixDuParcours(p)
  if (choix === '' || !choixDeLaClasse(classe).some((c) => c.value === choix)) return PARCOURS_VIDE
  return p
}

/** Message d'erreur si le parcours manque ou est incomplet ; null sinon. */
export function erreurDeParcours(classe: string | null | undefined, p: ParcoursLycee): string | null {
  if (!demandeLeParcours(classe)) return null
  if (parcoursPourLaClasse(classe, p).voie_lycee === null) return 'Choisis ta voie et tes maths.'
  if (p.voie_lycee === 'technologique' && !p.serie_techno) return 'Choisis ta série.'
  return null
}

/** « 1re, spécialité maths », « Tle STMG »… pour le profil et le professeur. */
export function parcoursEnClair(p: ParcoursLycee): string {
  if (p.voie_lycee === 'technologique') return p.serie_techno ? `série ${p.serie_techno}` : 'voie technologique'
  if (p.voie_lycee !== 'generale') return ''
  if (p.options_maths.includes('expertes')) return 'spécialité maths et maths expertes'
  if (p.options_maths.includes('specialite')) return 'spécialité maths'
  if (p.options_maths.includes('complementaires')) return 'maths complémentaires'
  return 'sans maths en option'
}

/** Ce que Racine fait aujourd'hui pour cet eleve, dit sans promettre plus. */
export function ceQueRacineSuit(classe: string | null | undefined, p: ParcoursLycee): string | undefined {
  if (!demandeLeParcours(classe)) return undefined
  const choix = choixDuParcours(parcoursPourLaClasse(classe, p))
  // Depuis la publication de la 1re (5 decembre 2026), le contenu est masque par
  // parcours (parcoursContenuDe) : la phrase dit le parcours vraiment suivi.
  // La terminale n'est pas encore ecrite : on dit qu'on suit celui de 1re.
  const enTerminale = classe === 'Terminale'
  const enCours = 'certains exercices sont encore en cours d’écriture.'
  const tronc = 'les maths de l’enseignement scientifique (tronc commun)'
  switch (choix) {
    case 'gen-spe':
      return 'Racine suit le programme de la spécialité maths.'
    case 'gen-spe-exp':
      return 'Racine suit le programme de la spécialité maths ; les maths expertes viendront plus tard.'
    case 'gen-comp':
      return `Les maths complémentaires viendront plus tard. En attendant, Racine suit ${tronc} de 1re.`
    case 'gen-sans':
      return enTerminale
        ? `Racine suit ${tronc} de 1re ; celles de terminale viendront plus tard.`
        : `Racine suit ${tronc} ; ${enCours}`
    case 'techno':
      return enTerminale
        ? 'Racine suit les maths de 1re de la voie technologique ; celles de terminale viendront plus tard.'
        : `Racine suit les maths de la voie technologique ; ${enCours}`
    default:
      return 'Racine suit le programme de la spécialité maths. Les autres options viendront plus tard.'
  }
}

/**
 * Le parcours de contenu d'un eleve de 1re ou de terminale (decision de Gauthier
 * du 3 decembre 2026 : spécialité et tronc commun, l'affichage selon le choix).
 * Generale avec specialite : `specialite` ; generale sans : `integree` (maths de
 * l'enseignement scientifique) ; technologique : `techno`. Tant que la voie
 * n'est pas choisie : la specialite, comme le dit ceQueRacineSuit. Null pour
 * tous les autres comptes : rien n'est masque.
 */
export function parcoursContenuDe(
  profile: ({ role?: string | null; niveau_scolaire?: string | null } & Partial<ParcoursLycee>) | null | undefined,
): ParcoursActif | null {
  if (!profile || profile.role !== 'eleve' || !demandeLeParcours(profile.niveau_scolaire)) return null
  if (profile.voie_lycee === 'technologique') return { parcours: 'techno', std2a: profile.serie_techno === 'STD2A' }
  if (profile.voie_lycee === 'generale' && !(profile.options_maths ?? []).includes('specialite')) {
    return { parcours: 'integree', std2a: false }
  }
  return { parcours: 'specialite', std2a: false }
}
