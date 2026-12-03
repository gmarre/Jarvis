import type { ExerciseAttempt, Mentorat, ObjectifMentorat, VerdictMentorat } from '@/types/domain'

// Le mentorat, formule A (M1, decisions de Gauthier du 23 novembre 2026) :
// 9 semaines, bilans a 3, 6 et 9 semaines. Meme calcul que
// `semaine_du_mentorat` (migration 0050), pour que l'ecran dise ce que la base
// acceptera.

export const SEMAINES_MENTORAT = 9
export const SEMAINES_BILAN = [3, 6, 9] as const
export const MENTORES_PAR_MENTOR = 2

const JOUR_MS = 86_400_000

/** La semaine en cours (1 a 9) d'un mentorat commence le jour `debut`, ou null hors des 9 semaines. */
export function semaineEnCours(debut: string | null, aujourdhui: string): number | null {
  if (!debut) return null
  const jours = Math.round((Date.parse(`${aujourdhui}T00:00:00Z`) - Date.parse(`${debut}T00:00:00Z`)) / JOUR_MS)
  const semaine = Math.floor(jours / 7) + 1
  return semaine >= 1 && semaine <= SEMAINES_MENTORAT ? semaine : null
}

/** Le premier bilan que le mentor doit encore ecrire (semaine atteinte, pas de texte), ou null. */
export function bilanAttendu(m: Pick<Mentorat, 'etat' | 'debut' | 'bilans'>, aujourdhui: string): 3 | 6 | 9 | null {
  if (m.etat !== 'actif') return null
  const en = semaineEnCours(m.debut, aujourdhui)
  if (en === null) return null
  return SEMAINES_BILAN.find((s) => s <= en && !m.bilans.some((b) => b.semaine === s)) ?? null
}

/** Le point de l'eleve pour la semaine en cours, ou null. */
export function pointDeLaSemaine(m: Pick<Mentorat, 'debut' | 'semaines'>, aujourdhui: string) {
  const en = semaineEnCours(m.debut, aujourdhui)
  return en === null ? null : (m.semaines.find((s) => s.semaine === en) ?? null)
}

/** Les points de l'eleve qui attendent la reponse du mentor. */
export function pointsSansReponse(m: Pick<Mentorat, 'semaines'>): number[] {
  return m.semaines.filter((s) => s.point && !s.reponse).map((s) => s.semaine)
}

/** Le mentorat en cours ou propose d'un eleve (au plus un), s'il existe. */
export function mentoratOuvert<M extends Pick<Mentorat, 'etat'>>(liste: M[]): M | null {
  return liste.find((m) => m.etat === 'actif') ?? liste.find((m) => m.etat === 'propose') ?? null
}

// --- Fiche synthese du mentorat (retours du 25 novembre 2026, M1 a M7) ------------------

export type EtatJalon = 'fait' | 'maintenant' | 'a_venir' | 'manque'

export interface SemaineDuPlan {
  semaine: number
  /** « 2026-11-26 » : premier jour de la semaine. */
  du: string
  au: string
  /** Point de l'eleve ecrit, reponse du mentor ecrite. */
  point: boolean
  reponse: boolean
  /** Semaine de bilan (3, 6, 9) et bilan ecrit. */
  bilan: boolean
  bilanEcrit: boolean
  etat: EtatJalon
}

const plusJours = (jour: string, n: number) => new Date(Date.parse(`${jour}T00:00:00Z`) + n * JOUR_MS).toISOString().slice(0, 10)

/**
 * Le plan des 9 semaines, jalon par jalon : dates, point de l'eleve, reponse
 * du mentor, bilans. Sans date de debut (mentorat propose), les semaines sont
 * comptees a partir d'aujourd'hui, comme le ferait un accord ce jour.
 */
export function planDuMentorat(m: Pick<Mentorat, 'etat' | 'debut' | 'semaines' | 'bilans'>, aujourdhui: string): SemaineDuPlan[] {
  const debut = m.debut ?? aujourdhui
  const en = m.debut ? semaineEnCours(m.debut, aujourdhui) : null
  const passees = m.debut ? Math.floor((Date.parse(`${aujourdhui}T00:00:00Z`) - Date.parse(`${m.debut}T00:00:00Z`)) / JOUR_MS / 7) + 1 : 0
  return Array.from({ length: SEMAINES_MENTORAT }, (_, i) => {
    const semaine = i + 1
    const s = m.semaines.find((x) => x.semaine === semaine)
    const bilan = (SEMAINES_BILAN as readonly number[]).includes(semaine)
    const bilanEcrit = m.bilans.some((b) => b.semaine === semaine)
    const point = Boolean(s?.point)
    const reponse = Boolean(s?.reponse)
    const complete = point && (!bilan || bilanEcrit)
    let etat: EtatJalon = 'a_venir'
    if (m.etat === 'actif' && en === semaine) etat = complete ? 'fait' : 'maintenant'
    else if (m.etat !== 'propose' && semaine < passees) etat = complete ? 'fait' : 'manque'
    return { semaine, du: plusJours(debut, 7 * i), au: plusJours(debut, 7 * i + 6), point, reponse, bilan, bilanEcrit, etat }
  })
}

/** « 4 points sur 6 semaines passees » : la regularite, pour l'eleve, le mentor et le parent. */
export function regularite(plan: SemaineDuPlan[]): { faits: number; attendus: number } {
  const attendus = plan.filter((s) => s.etat !== 'a_venir').length
  return { faits: plan.filter((s) => s.etat !== 'a_venir' && s.point).length, attendus }
}

// --- Espace Mentorat v2 : objectifs concrets et mesures (0056, 3 decembre 2026) ---------
//
// Decisions de Gauthier : 1 a 3 objectifs a la fois ; une notion compte comme
// reussie au niveau 4 sur 5 (« l'important c'est d'avoir min 4/5 ») ; le taux
// se lit dans un anneau. Rapport : `_travail/design/U3_mentorat_v2/rapport.md` §4.

/** Le niveau a partir duquel une notion de l'objectif compte comme reussie. */
export const NIVEAU_REUSSI = 4
/** Fenetre de la reussite aux exercices, et nombre minimal d'exercices pour en donner un taux. */
export const JOURS_REUSSITE = 14
export const EXERCICES_MIN_TAUX = 5

type Niveaux = Record<string, { niveau?: number } | undefined>

/** Les notions d'un objectif concret (0056), ou rien pour un objectif d'avant (texte seul). */
export function notionsDe(o: Pick<ObjectifMentorat, 'notions'>): string[] {
  return o.notions ?? []
}

/**
 * Avancement de l'anneau, de 0 a 100 : la somme des niveaux des notions, chacun
 * plafonne a 4, sur 4 fois le nombre de notions. Il bouge des le premier
 * exercice reussi, ce qui compte pour un collegien ; 100 = objectif atteint.
 */
export function avancementObjectif(notions: string[], progres: Niveaux): number {
  if (notions.length === 0) return 0
  const somme = notions.reduce((s, id) => s + Math.min(progres[id]?.niveau ?? 0, NIVEAU_REUSSI), 0)
  return Math.round((100 * somme) / (NIVEAU_REUSSI * notions.length))
}

/** « 1 sur 4 » : les notions de l'objectif au niveau 4 ou plus. */
export function notionsReussies(notions: string[], progres: Niveaux): number {
  return notions.filter((id) => (progres[id]?.niveau ?? 0) >= NIVEAU_REUSSI).length
}

/** Atteint : toutes les notions au niveau 4 ou plus (jamais pour un objectif sans notion). */
export function objectifAtteint(notions: string[], progres: Niveaux): boolean {
  return notions.length > 0 && notionsReussies(notions, progres) === notions.length
}

/**
 * Reussite aux exercices des notions de l'objectif, sur les 14 derniers jours.
 * Sous 5 exercices, pas de taux : un chiffre sur 2 exercices tromperait.
 */
export function reussiteRecente(
  notions: string[],
  tentatives: Pick<ExerciseAttempt, 'skill_id' | 'is_correct' | 'created_at'>[],
  maintenant: Date,
): { faits: number; justes: number; taux: number | null } {
  const depuis = maintenant.getTime() - JOURS_REUSSITE * 86_400_000
  const lot = new Set(notions)
  const recentes = tentatives.filter((t) => lot.has(t.skill_id) && Date.parse(t.created_at) >= depuis)
  const justes = recentes.filter((t) => t.is_correct).length
  return {
    faits: recentes.length,
    justes,
    taux: recentes.length >= EXERCICES_MIN_TAUX ? Math.round((100 * justes) / recentes.length) : null,
  }
}

/** Le verdict que Racine propose au mentor au bilan : il tranche, ceci n'est qu'une suggestion. */
export function verdictPropose(avancement: number): VerdictMentorat {
  if (avancement >= 100) return 'atteint'
  if (avancement >= 50) return 'en_partie'
  return 'pas_atteint'
}

/** L'objectif a montrer en grand : le premier en cours, sinon le dernier fixe. */
export function objectifEnTete<O extends Pick<ObjectifMentorat, 'rang' | 'etat'>>(objectifs: O[]): O | null {
  const tries = [...objectifs].sort((a, b) => a.rang - b.rang)
  return tries.find((o) => (o.etat ?? 'en_cours') === 'en_cours') ?? tries[tries.length - 1] ?? null
}

/** Le prochain bilan (3, 6 ou 9) a partir d'une semaine du mentorat, ou null apres la 9e. */
export function prochainBilan(semaine: number | null): 3 | 6 | 9 | null {
  if (semaine === null) return null
  return SEMAINES_BILAN.find((s) => s >= semaine) ?? null
}
