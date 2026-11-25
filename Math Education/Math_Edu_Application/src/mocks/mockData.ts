// Donnees factices, isolees dans ce seul fichier.
//
// Regle posee dans le brief design : aucun composant ne contient de donnee en
// dur. Le jour ou Supabase remplace le repository mock, ce fichier disparait
// sans toucher a un seul ecran.
//
// L'histoire simulee s'appuie sur le vrai contenu (`src/content`) :
// Lea, 4e, bloque sur la simplification de fractions (C007, son niveau).
// En remontant le DAG, la cause n'est pas en 4e : c'est le sens du
// denominateur (C003), vu en CE1. C'est exactement la promesse du produit.

import { skills } from '@/content'
import { addDays, startOfWeek } from '@/lib/format'
import { emptyProgress, nextReviewDate } from '@/lib/dag'
import type { ProgressMap } from '@/lib/dag'
import type {
  AvailabilitySlot,
  Booking,
  PlacementResult,
  Profile,
  SkillProgress,
  Teacher,
  CourseOffer,
} from '@/types/domain'

/** Competence visee par Lea : celle vue en classe en ce moment. */
export const OBJECTIF_SKILL_ID = 'C007'

/** Competences maitrisees par Lea au moment ou elle arrive sur l'application. */
const MASTERED = [
  'A001',
  'A002',
  'A003',
  'A004',
  'A005',
  'A006',
  'A007',
  'A008',
  'A009',
  'A011',
  'B001',
  'B005',
  'B006',
  'C001',
  'C002',
]

/**
 * Competences deja commencees sans etre acquises. A010 et C003 ont tous leurs
 * prerequis acquis : ce sont les deux lacunes racines de Lea.
 */
const IN_PROGRESS: Record<string, boolean[]> = {
  // Fenetre des dernieres tentatives. Seuil de C003 : 2 reussites sur 3, Lea
  // arrive donc avec un echec au compteur et tout reste a faire.
  C003: [false],
  A010: [false],
}

/**
 * Competences maitrisees dont la revision tombe aujourd'hui. Le rang Leitner
 * donne l'echeance suivante : J+1, J+3, J+7 puis J+21.
 */
const DUE_TODAY: Record<string, number> = {
  C001: 2,
  C002: 1,
  A009: 3,
  A011: 4,
}

function buildProgress(now: Date): ProgressMap {
  const progress: ProgressMap = {}
  const today = new Date(now)
  today.setHours(6, 0, 0, 0)

  for (const skill of skills) {
    const isMastered = MASTERED.includes(skill.id)
    const started = IN_PROGRESS[skill.id]

    if (isMastered) {
      const box = DUE_TODAY[skill.id]
      const { required, out_of: outOf } = skill.mastery_threshold
      progress[skill.id] = {
        skill_id: skill.id,
        status: 'mastered',
        recent: Array.from({ length: outOf }, (_, index) => index < required),
        score: required,
        attempts: outOf,
        review_box: box ?? 4,
        // Sans echeance du jour, la carte a ete revue recemment : on projette
        // la prochaine revision dans le futur pour ne pas polluer le rappel.
        next_review_at: box ? today.toISOString() : nextReviewDate(4, now).toISOString(),
        updated_at: addDays(now, -3).toISOString(),
        // Acquise par le travail ; un controle est du aujourd'hui pour les
        // cartes du jour, pour que la demonstration montre la file « A reviser ».
        niveau: 4,
        exercices_reussis: [],
        controles_reussis: box ? 0 : 1,
        prochain_controle: box ? today.toISOString() : addDays(now, 10).toISOString(),
        valide_par_test: false,
      }
      continue
    }

    if (started) {
      progress[skill.id] = {
        skill_id: skill.id,
        status: 'in_progress',
        recent: started,
        score: started.filter(Boolean).length,
        attempts: started.length,
        review_box: 0,
        next_review_at: null,
        updated_at: addDays(now, -1).toISOString(),
        niveau: started.some(Boolean) ? 1 : 0,
        exercices_reussis: [],
        controles_reussis: 0,
        prochain_controle: null,
        valide_par_test: false,
      }
      continue
    }

    progress[skill.id] = emptyProgress(skill.id)
  }

  return progress
}

export const teachers: Teacher[] = [
  {
    id: 'prof-marc',
    prenom: 'Marc',
    nom_court: 'Marc B.',
    titre: 'Professeur agrégé',
    note: 4.9,
    nb_cours: 128,
    domaines: ['C', 'A'],
    experience: '12 ans en collège, dont 6 en réseau d’éducation prioritaire.',
    methode: 'Partir de ce que l’élève sait déjà, puis un exercice à la fois.',
    niveaux: ['6e', '5e', '4e', '3e'],
    ville: 'Lyon',
    verifie: true,
    photo_url: null,
    photo_attente_url: null,
  },
  {
    id: 'prof-sarah',
    prenom: 'Sarah',
    nom_court: 'Sarah K.',
    titre: 'Professeure certifiée',
    note: 4.8,
    nb_cours: 94,
    domaines: ['B', 'A'],
    experience: '',
    methode: '',
    niveaux: ['CM1', 'CM2', '6e'],
    ville: 'Bordeaux',
    verifie: true,
    photo_url: null,
    photo_attente_url: null,
  },
  {
    id: 'prof-ines',
    prenom: 'Inès',
    nom_court: 'Inès R.',
    titre: 'Étudiante agrégative',
    note: 4.7,
    nb_cours: 41,
    domaines: ['C'],
    experience: '',
    methode: '',
    niveaux: ['5e', '4e'],
    ville: 'Lyon',
    verifie: true,
    photo_url: null,
    photo_attente_url: null,
  },
]

/**
 * Creneaux de la semaine en cours, generes a partir de la date du jour : une
 * date en dur donnerait un calendrier vide des la semaine suivante.
 */
function buildSlots(now: Date): AvailabilitySlot[] {
  const monday = startOfWeek(now)
  const slots: AvailabilitySlot[] = []

  // [jour depuis lundi, heure, professeur, places deja prises]
  const grid: [number, number, string, number][] = [
    [0, 15, 'prof-marc', 0],
    [0, 17, 'prof-sarah', 1],
    [1, 14, 'prof-marc', 3],
    [1, 16, 'prof-ines', 0],
    [3, 14, 'prof-marc', 1],
    [3, 16, 'prof-sarah', 0],
    [3, 18, 'prof-ines', 2],
    [4, 15, 'prof-marc', 0],
    [4, 16, 'prof-ines', 1],
    [4, 18, 'prof-sarah', 0],
    [5, 14, 'prof-marc', 3],
    [5, 15, 'prof-sarah', 3],
    // La semaine suivante : le week-end, il restait sinon zero creneau libre a
    // venir, et la demonstration comme les tests de reservation tombaient a vide.
    [7, 15, 'prof-marc', 0],
    [8, 16, 'prof-ines', 1],
  ]

  for (const [dayOffset, hour, profId, taken] of grid) {
    const start = addDays(monday, dayOffset)
    start.setHours(hour, 0, 0, 0)
    const teacher = teachers.find((t) => t.id === profId)
    slots.push({
      id: `slot-${dayOffset}-${hour}-${profId}`,
      prof_id: profId,
      start_at: start.toISOString(),
      duree_min: 90,
      capacite: 3,
      places_prises: taken,
      prix_eur: 20,
      domaines: teacher?.domaines ?? [],
      offer_id: null,
      reserve_suivi: false,
    })
  }

  return slots
}

/** Le cours deja reserve par Lea : jeudi 14h avec Marc B. */
function buildBookings(now: Date): Booking[] {
  return [
    {
      id: 'booking-lea-1',
      slot_id: 'slot-3-14-prof-marc',
      eleve_id: 'eleve-lea',
      skill_id: 'C003',
      cree_le: addDays(now, -2).toISOString(),
      paid_at: addDays(now, -2).toISOString(),
    },
  ]
}

export function buildLeaProfile(now: Date = new Date()): Profile {
  const inscription = new Date(now)
  inscription.setMonth(inscription.getMonth() - 5)

  return {
    id: 'eleve-lea',
    role: 'eleve',
    prenom: 'Léa',
    nom: 'Dubois',
    email: 'lea.d@email.fr',
    niveau_scolaire: '4e',
    voie_lycee: null,
    serie_techno: null,
    options_maths: [],
    date_naissance: '2012-03-14',
    email_parent: 'parent@email.fr',
    consentement_parental_at: inscription.toISOString(),
    consentement_refuse_le: null,
    role_choisi_le: inscription.toISOString(),
    cree_le: inscription.toISOString(),
    partage_progression_prof: true,
    resume_hebdo_parent: true,
    rappels_revision: false,
    abonnement: {
      prix_mensuel: 9.99,
      engagement_mois: 6,
      actif: true,
      jour_renouvellement: 12,
    },
    chemins_choisis: [],
    rythme_jours: 3,
    jours_travail: [],
    theme: null,
    tableau: null,
    // Accord du parent deja donne : la demonstration montre une proposition recue.
    visible_profs: true,
  }
}

/** Profil professeur, pour la vue "ouvrir des creneaux" de l'ecran 7. */
export const profMarcProfile: Profile = {
  id: 'prof-marc',
  role: 'prof',
  prenom: 'Marc',
  nom: 'Bernard',
  email: 'marc.b@email.fr',
  niveau_scolaire: null,
  voie_lycee: null,
  serie_techno: null,
  options_maths: [],
  date_naissance: null,
  email_parent: null,
  consentement_parental_at: null,
  consentement_refuse_le: null,
  role_choisi_le: '2026-01-08T09:00:00.000Z',
  cree_le: '2026-01-08T09:00:00.000Z',
  partage_progression_prof: true,
  resume_hebdo_parent: false,
  rappels_revision: false,
  abonnement: null,
  chemins_choisis: [],
  rythme_jours: 3,
  jours_travail: [],
  theme: null,
  tableau: null,
  visible_profs: false,
}

/**
 * Parent de demonstration, rattache a Lea (retours du 25 novembre 2026, D7) :
 * sans lui, l'espace parent ne se voyait qu'en creant de vrais comptes.
 */
export const parentDemoProfile: Profile = {
  ...profMarcProfile,
  id: 'parent-claire',
  role: 'parent',
  prenom: 'Claire',
  nom: 'Durand',
  email: 'claire.d@email.fr',
}

export interface MockSnapshot {
  profile: Profile
  progress: ProgressMap
  objectifSkillId: string | null
  placement: PlacementResult | null
  bookings: Booking[]
}

/** Etat de demonstration : le compte de Lea, deja diagnostique. */
export function buildLeaSnapshot(now: Date = new Date()): MockSnapshot {
  return {
    profile: buildLeaProfile(now),
    progress: buildProgress(now),
    objectifSkillId: OBJECTIF_SKILL_ID,
    placement: {
      questions_posees: 24,
      competences_maitrisees: MASTERED.length,
      competences_totales: skills.length,
      lacunes_racines: ['C003', 'A010'],
      objectif_skill_id: OBJECTIF_SKILL_ID,
      estimation_semaines: 3,
    },
    bookings: buildBookings(now),
  }
}

/**
 * Etat d'un compte tout juste cree : aucune progression, consentement parental
 * en attente. C'est lui qui alimente les etats vides des maquettes.
 */
export function buildNewAccountSnapshot(profile: Profile): MockSnapshot {
  const progress: ProgressMap = {}
  for (const skill of skills) progress[skill.id] = emptyProgress(skill.id)

  return { profile, progress, objectifSkillId: null, placement: null, bookings: [] }
}

export function buildCatalog(now: Date = new Date()): {
  teachers: Teacher[]
  slots: AvailabilitySlot[]
  offers: CourseOffer[]
} {
  return { teachers, slots: buildSlots(now), offers: [] }
}

/** Utilitaire de lecture : la progression d'une competence, jamais undefined. */
export function progressOf(progress: ProgressMap, skillId: string): SkillProgress {
  return (
    progress[skillId] ?? emptyProgress(skillId)
  )
}
