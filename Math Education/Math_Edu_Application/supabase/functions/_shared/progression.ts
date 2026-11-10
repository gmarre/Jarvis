// Lecture et ecriture de la progression d'un eleve, cote serveur (sprint 6).
//
// Les fonctions `corriger` et `rendre-super` l'emploient avec le client
// service_role : depuis la migration 0021, le navigateur ne peut plus ecrire
// ni ses tentatives, ni ses passages, ni sa progression (sauf la relecture
// espacee des cartes mentales). Le calcul lui-meme est dans maitrise.ts,
// partage avec l'application.
//
// Les echeances (controles, relecture) sont posees a 6 h UTC, 8 h a Paris
// l'hiver : le serveur n'a pas le fuseau de l'eleve.

import { epreuveDe, ligneVide, type DerniereReponse, type Epreuve, type LigneProgres } from './maitrise.ts'

// Le client Supabase n'est pas importe ici, pour ne pas lier ce module a une
// version : il est type largement, chaque appel verifie son erreur.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Client = any

export class ErreurProgression extends Error {}

/** Colonnes de skill_progress lues et ecrites, dans l'ordre de LigneProgres. */
const COLONNES =
  'skill_id, status, recent, score, attempts, next_review_at, review_box, updated_at, niveau, exercices_reussis, controles_reussis, prochain_controle, valide_par_test, suppose'

/** Le compte est-il un eleve ? Seul un eleve a une progression. */
export async function estEleve(admin: Client, userId: string): Promise<boolean> {
  const { data, error } = await admin.from('profiles').select('role').eq('id', userId).maybeSingle()
  if (error) throw new ErreurProgression(`Lecture du profil : ${error.message}`)
  return data?.role === 'eleve'
}

/**
 * Le parent a refuse le consentement (migration 0026) : aucun travail n'est
 * enregistre, le compte sera supprime au bout de 30 jours sauf accord.
 */
export async function travailBloque(admin: Client, userId: string): Promise<boolean> {
  const { data, error } = await admin
    .from('profiles')
    .select('consentement_refuse_le, consentement_parental_at, date_naissance')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw new ErreurProgression(`Lecture du consentement : ${error.message}`)
  if (!data?.consentement_refuse_le || data.consentement_parental_at) return false
  // A 15 ans, l'accord du parent n'est plus requis (decision du 26 octobre 2026).
  if (!data.date_naissance) return true
  const quinzeAns = new Date(data.date_naissance)
  quinzeAns.setFullYear(quinzeAns.getFullYear() + 15)
  return quinzeAns.getTime() > Date.now()
}

export const MESSAGE_REFUS = 'Ton parent a refusé son accord : tes réponses ne sont pas enregistrées.'

/** Ligne de progression d'une competence, vide si l'eleve ne l'a jamais travaillee. */
export async function lireLigne(admin: Client, userId: string, skillId: string): Promise<LigneProgres> {
  const { data, error } = await admin
    .from('skill_progress')
    .select(COLONNES)
    .eq('user_id', userId)
    .eq('skill_id', skillId)
    .maybeSingle()
  if (error) throw new ErreurProgression(`Lecture de la progression : ${error.message}`)
  return { ...ligneVide(skillId), ...(data ?? {}) } as LigneProgres
}

export async function ecrireLigne(admin: Client, userId: string, ligne: LigneProgres): Promise<void> {
  const { error } = await admin
    .from('skill_progress')
    .upsert({ ...ligne, user_id: userId }, { onConflict: 'user_id,skill_id' })
  if (error) throw new ErreurProgression(`Ecriture de la progression : ${error.message}`)
}

/** Fenetre des dernieres reponses de la competence (mastery_threshold.out_of). */
export async function fenetreDe(admin: Client, skillId: string): Promise<number> {
  const { data, error } = await admin
    .from('content_skills')
    .select('mastery_threshold')
    .eq('id', skillId)
    .maybeSingle()
  if (error) throw new ErreurProgression(`Lecture de la competence : ${error.message}`)
  const outOf = Number(data?.mastery_threshold?.out_of)
  return Number.isInteger(outOf) && outOf > 0 ? outOf : 5
}

/**
 * Dernier echec de l'eleve sur cet exercice (ISO), ou null : une reussite trop
 * proche ne compte pas. Le test de positionnement compte aussi : il montre ses
 * corriges a la fin (revue de securite du sprint C1). La seance en direct
 * aussi : elle montre le corrige aussitot (revue de securite du sprint C3).
 */
export async function dernierEchecSur(admin: Client, userId: string, exerciseId: string): Promise<string | null> {
  const [exercices, positionnement, seance] = await Promise.all([
    admin
      .from('exercise_attempts')
      .select('created_at')
      .eq('user_id', userId)
      .eq('exercise_id', exerciseId)
      .eq('is_correct', false)
      .order('created_at', { ascending: false })
      .limit(1),
    admin
      .from('placement_reponses')
      .select('created_at')
      .eq('user_id', userId)
      .eq('exercise_id', exerciseId)
      .eq('juste', false)
      .order('created_at', { ascending: false })
      .limit(1),
    admin
      .from('seance_reponses')
      .select('created_at:cree_le')
      .eq('eleve_id', userId)
      .eq('exercise_id', exerciseId)
      .eq('juste', false)
      .order('cree_le', { ascending: false })
      .limit(1),
  ])
  const erreur = exercices.error ?? positionnement.error ?? seance.error
  if (erreur) throw new ErreurProgression(`Lecture des tentatives : ${erreur.message}`)
  const dates = [...(exercices.data ?? []), ...(positionnement.data ?? []), ...(seance.data ?? [])].map((d) => (d as { created_at: string }).created_at)
  return dates.length === 0 ? null : dates.reduce((a, b) => (new Date(a) > new Date(b) ? a : b))
}

/**
 * Derniere reponse de l'eleve sur la competence, avant celle-ci : elle dit si
 * le controle en cours a deja ete rate une fois (seconde chance, audit R4, D3).
 */
export async function derniereReponseSur(admin: Client, userId: string, skillId: string): Promise<DerniereReponse | null> {
  const { data, error } = await admin
    .from('exercise_attempts')
    .select('is_correct, created_at')
    .eq('user_id', userId)
    .eq('skill_id', skillId)
    .order('created_at', { ascending: false })
    .limit(1)
  if (error) throw new ErreurProgression(`Lecture de la derniere reponse : ${error.message}`)
  const ligne = (data ?? [])[0] as { is_correct: boolean; created_at: string } | undefined
  return ligne ? { juste: ligne.is_correct, created_at: ligne.created_at } : null
}

/** Le compte est-il inscrit comme relecteur du contenu (recette de Marius) ? */
export async function estRelecteur(admin: Client, userId: string): Promise<boolean> {
  const { data, error } = await admin.from('content_reviewers').select('user_id').eq('user_id', userId).maybeSingle()
  if (error) throw new ErreurProgression(`Lecture des relecteurs : ${error.message}`)
  return data !== null
}

/** Ce que l'eleve a fait des super exercices dont la competence est la porteuse. */
export async function epreuveDeLEleve(admin: Client, userId: string, skillId: string): Promise<Epreuve> {
  const supers = await admin.from('content_super').select('id').eq('skill_id', skillId)
  if (supers.error) throw new ErreurProgression(`Lecture des super exercices : ${supers.error.message}`)
  const ids = ((supers.data ?? []) as { id: string }[]).map((s) => s.id)
  if (ids.length === 0) return epreuveDe([], [])
  const passages = await admin
    .from('super_attempts')
    .select('super_id, reussi, score, total, created_at')
    .eq('user_id', userId)
    .in('super_id', ids)
  if (passages.error) throw new ErreurProgression(`Lecture des passages : ${passages.error.message}`)
  return epreuveDe(ids, passages.data ?? [])
}
