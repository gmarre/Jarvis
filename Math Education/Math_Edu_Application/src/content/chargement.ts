// Chargement du contenu pedagogique, depuis la base ou depuis les JSON locaux.
//
// Git reste la source du contenu ; scripts/publier.py le publie dans les tables
// content_* (migration 0005). L'application le lit ici, une fois par appareil
// et par publication :
//
//  1. elle lit la derniere ligne de content_publications (une requete legere) ;
//  2. si le cache de l'appareil porte le meme numero de publication, il sert ;
//  3. sinon elle lit les trois tables lisibles, par pages de 1 000 lignes (la
//     limite de PostgREST chez Supabase), en parallele, puis met le cache a jour.
//
// Elle ne lit jamais content_exercise_keys (reponses, corriges) : depuis la
// phase 3, c'est l'Edge Function `corriger` qui s'en sert, et la migration 0006
// en retire la lecture aux eleves.
//
// En mode demonstration, les JSON locaux sont importes a la demande : ils
// forment un chunk a part, telecharge seulement si la demonstration tourne.

import type { SupabaseClient } from '@supabase/supabase-js'

import type {
  Exercise,
  ExercisesBank,
  Flashcard,
  FlashcardsBank,
  Mindmap,
  MindmapsBank,
  PublicExercise,
  Skill,
  SkillsDag,
  SuperBank,
  SuperExercise,
  SuperExerciseComplet,
} from '@/types/content'
import { toPublicExercise, toPublicSuper } from '@/types/content'
import { ecrireCacheIndexe, lireCacheIndexe } from './cacheIndexe'
import { contenuInstalle, installerContenu, type ContenuPedagogique } from './index'

// =============================================================================
// Installation unique
// =============================================================================

let installation: Promise<void> | null = null

/**
 * Garantit que le contenu est installe, en ne le chargeant qu'une fois meme si
 * plusieurs appels arrivent en meme temps (hydratation et changement
 * d'authentification, par exemple). Un echec n'est pas memorise : l'appel
 * suivant retente.
 */
export function assurerContenu(charger: () => Promise<ContenuPedagogique>): Promise<void> {
  if (contenuInstalle()) return Promise.resolve()
  if (!installation) {
    installation = charger()
      .then(installerContenu)
      .catch((cause: unknown) => {
        installation = null
        throw cause
      })
  }
  return installation
}

// =============================================================================
// Source locale (mode demonstration)
// =============================================================================

/**
 * Vrai si cette construction peut tourner en demonstration. Evalue a la
 * construction (Vite remplace ces variables par leur valeur) : faux, la
 * construction elimine les imports ci-dessous, et les JSON, reponses
 * comprises, ne sont meme pas deployes. Sans ce garde, n'importe quel visiteur
 * pourrait les telecharger sans compte.
 */
const DEMONSTRATION_POSSIBLE =
  import.meta.env.MODE === 'test' ||
  import.meta.env.VITE_USE_MOCK === 'true' ||
  !import.meta.env.VITE_SUPABASE_URL ||
  !import.meta.env.VITE_SUPABASE_ANON_KEY

/** Contenu local complet : les exercices y gardent reponse et corrige. */
export interface ContenuLocal extends Omit<ContenuPedagogique, 'exercises' | 'superExercises'> {
  exercises: Exercise[]
  superExercises: SuperExerciseComplet[]
}

/** Ce qu'on installe a partir du contenu local : sans les reponses, comme en production. */
export function versContenuPublic(local: ContenuLocal): ContenuPedagogique {
  return {
    ...local,
    exercises: local.exercises.map(toPublicExercise),
    superExercises: local.superExercises.map(toPublicSuper),
  }
}

export async function chargerContenuLocal(): Promise<ContenuLocal> {
  if (!DEMONSTRATION_POSSIBLE) {
    throw new Error('Contenu local absent de cette construction : il se lit dans la base.')
  }
  const [dag, banque, cartes, defis, sup] = await Promise.all([
    import('./skills_dag.json'),
    import('./exercises.json'),
    import('./mindmaps.json'),
    import('./flashcards.json'),
    import('./super.json'),
  ])
  return {
    skills: (dag.default as unknown as SkillsDag).skills,
    exercises: (banque.default as unknown as ExercisesBank).exercises,
    mindmaps: (cartes.default as unknown as MindmapsBank).mindmaps,
    flashcards: (defis.default as unknown as FlashcardsBank).flashcards,
    superExercises: (sup.default as unknown as SuperBank).super,
  }
}

// =============================================================================
// Source Supabase
// =============================================================================

const PAGE = 1000

/** Change si la forme du cache change : l'ancien est alors ignore. */
const CLE_CACHE = 'racine.contenu.v4'
/**
 * Caches des versions precedentes, a effacer. La v1 (phase 2) contenait les
 * reponses : la laisser sur l'appareil annulerait la phase 3. La v2 n'avait
 * pas les cartes defi. La v3, dans le stockage local, debordait son quota :
 * le cache vit dans IndexedDB depuis C20 (content/cacheIndexe.ts).
 */
const ANCIENS_CACHES = ['racine.contenu.v1', 'racine.contenu.v2', 'racine.contenu.v3']

interface Publication {
  id: number
  nb_skills: number
  nb_exercises: number
  nb_mindmaps: number
  /** Colonne de la migration 0014 : absente avant elle. */
  nb_flashcards?: number
  /** Colonne de la migration 0016 : absente avant elle. */
  nb_super?: number
}

interface Cache {
  publication: number
  contenu: ContenuPedagogique
}

interface LigneExercice {
  id: string
  skill_id: string
  level: PublicExercise['level']
  type: PublicExercise['type']
  statement: string
  image: string | null
  choices: { key: string; text: string }[] | null
  hint: string | null
  answer_unit: string | null
  estimated_duration_s: number | null
  review_status: PublicExercise['review_status']
  programme_ref: string | null
  /** Migration 0044 ; absente avant elle. */
  methode?: PublicExercise['methode']
}

function effacerAnciensCaches() {
  for (const cle of ANCIENS_CACHES) {
    try {
      window.localStorage.removeItem(cle)
    } catch {
      // sans importance
    }
  }
}

/**
 * Libere le stockage local quand une sauvegarde de l'eleve (test d'entree en
 * pause) a besoin de place : depuis C20, le contenu n'y est plus, seuls
 * d'anciens caches peuvent y trainer.
 */
export function libererCacheContenu() {
  effacerAnciensCaches()
}

function ecrireCache(publication: number, contenu: ContenuPedagogique) {
  // Sans attendre : l'eleve n'a pas a patienter pour l'ecriture du cache. Un
  // echec rend seulement la prochaine ouverture plus lente.
  const cache: Cache = { publication, contenu }
  void ecrireCacheIndexe(CLE_CACHE, cache)
}

/** Lit une table entiere, toutes ses pages en parallele. */
async function lireTable<T>(
  db: SupabaseClient,
  table: string,
  ordre: string,
  total: number,
): Promise<T[]> {
  const pages = Math.max(1, Math.ceil(total / PAGE))
  const reponses = await Promise.all(
    Array.from({ length: pages }, (_, i) =>
      db
        .from(table)
        .select('*')
        .order(ordre)
        .range(i * PAGE, (i + 1) * PAGE - 1),
    ),
  )
  const lignes: T[] = []
  for (const { data, error } of reponses) {
    if (error) throw new Error(`Lecture du contenu (${table}) : ${error.message}`)
    for (const ligne of data ?? []) lignes.push(ligne as T)
  }
  return lignes
}

function versExercice(ligne: LigneExercice): PublicExercise {
  return {
    id: ligne.id,
    skill_id: ligne.skill_id,
    level: ligne.level,
    type: ligne.type,
    statement: ligne.statement,
    image: ligne.image,
    ...(ligne.choices ? { choices: ligne.choices } : {}),
    hint: ligne.hint,
    answer_unit: ligne.answer_unit,
    estimated_duration_s: ligne.estimated_duration_s ?? 0,
    review_status: ligne.review_status,
    programme_ref: ligne.programme_ref,
    // L'etiquette « methode » (A7) : absente veut dire classique.
    ...(ligne.methode ? { methode: ligne.methode } : {}),
  }
}

/**
 * Le temps d'ouverture, dans la console (et le journal du telephone, sous
 * « Capacitor/Console ») : sans mesure, impossible de savoir si le contenu
 * pese a l'ouverture (sprint C20, chargement leger).
 */
function noterChargement(source: string, debut: number) {
  console.info(`[racine] contenu prêt : ${source} en ${Math.round(performance.now() - debut)} ms`)
}

/** La derniere publication, ou une erreur. */
async function dernierePublication(db: SupabaseClient): Promise<Publication> {
  const { data: publication, error } = await db
    .from('content_publications')
    // « * » plutot qu'une liste : nb_flashcards n'existe qu'apres la migration
    // 0014, et une colonne nommee absente ferait echouer toute la lecture.
    .select('*')
    .order('id', { ascending: false })
    .limit(1)
    .maybeSingle<Publication>()

  if (error) throw new Error(`Lecture du contenu : ${error.message}`)
  if (!publication) {
    throw new Error('Aucun contenu publié. Lancer scripts/publier.py --apply.')
  }
  return publication
}

/** Lit tout le contenu d'une publication, puis le met en cache. */
async function telecharger(db: SupabaseClient, publication: Publication): Promise<ContenuPedagogique> {
  const nbDefis = publication.nb_flashcards ?? 0
  const nbSuper = publication.nb_super ?? 0
  const [skills, lignesExercices, mindmaps, defis, sup] = await Promise.all([
    lireTable<Skill>(db, 'content_skills', 'id', publication.nb_skills),
    lireTable<LigneExercice>(db, 'content_exercises', 'id', publication.nb_exercises),
    lireTable<Mindmap>(db, 'content_mindmaps', 'id', publication.nb_mindmaps),
    nbDefis > 0
      ? lireTable<Flashcard>(db, 'content_flashcards', 'id', nbDefis)
      : Promise.resolve([] as Flashcard[]),
    nbSuper > 0
      ? lireTable<SuperExercise>(db, 'content_super', 'id', nbSuper)
      : Promise.resolve([] as SuperExercise[]),
  ])

  // Une publication arrivee entre deux lectures melangerait deux versions du
  // contenu. On ne l'installe pas, et surtout on ne la met pas en cache.
  if (
    skills.length !== publication.nb_skills ||
    lignesExercices.length !== publication.nb_exercises ||
    mindmaps.length !== publication.nb_mindmaps ||
    defis.length !== nbDefis ||
    sup.length !== nbSuper
  ) {
    throw new Error('Contenu en cours de publication : recharge la page dans un instant.')
  }

  const contenu: ContenuPedagogique = {
    skills: skills.map((skill) => ({ ...skill, programme_ref: skill.programme_ref ?? [] })),
    exercises: lignesExercices.map(versExercice),
    mindmaps,
    flashcards: defis,
    superExercises: sup,
  }

  ecrireCache(publication.id, contenu)
  return contenu
}

/**
 * Apres une ouverture servie par le cache : une publication plus recente se
 * telecharge en arriere-plan, pour l'ouverture suivante. Un echec (hors ligne)
 * ne gene pas l'eleve : il garde le contenu en cache.
 */
async function rafraichirEnArrierePlan(db: SupabaseClient, publicationEnCache: number): Promise<void> {
  try {
    const publication = await dernierePublication(db)
    if (publication.id !== publicationEnCache) await telecharger(db, publication)
  } catch {
    // sans importance : la prochaine ouverture reessaiera
  }
}

/**
 * Le contenu : celui du cache tout de suite s'il y en a un (sprint C20 : ni
 * attente du reseau a l'ouverture, ni contenu relu a chaque fois), sinon
 * celui du serveur. Une nouvelle publication prend effet a l'ouverture
 * suivante.
 */
export async function chargerContenuSupabase(db: SupabaseClient): Promise<ContenuPedagogique> {
  const debut = performance.now()
  effacerAnciensCaches()
  const enCache = await lireCacheIndexe<Cache>(CLE_CACHE)
  if (enCache) {
    noterChargement('cache', debut)
    void rafraichirEnArrierePlan(db, enCache.publication)
    return enCache.contenu
  }
  const contenu = await telecharger(db, await dernierePublication(db))
  noterChargement('réseau', debut)
  return contenu
}
