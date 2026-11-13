// Edge Function `rendre-sujet` (v3) : corrige la copie d'un sujet d'examen et
// enregistre le passage (etape A12, migration 0045 ; sujets assembles,
// decision D5, migration 0047).
//
// Pourquoi par le serveur. Les reponses, les corriges et les grilles
// d'auto-evaluation ne sont jamais envoyes au navigateur (content_sujet_keys) :
// le navigateur envoie la copie, la fonction corrige chaque etape avec
// correction.ts et compte les points (_shared/sujet.ts). Un sujet ne change
// pas les niveaux de maitrise (decision 15 du 10 novembre 2026) : il donne un
// bilan par competence, que l'application transforme en revision ciblee.
//
// Deux appels :
//   1. Rendre : POST { sujet_id, mode: "epreuve" | "guide", exercice? (guide),
//      composition? (epreuve), reponses: { e4q1b: "16", ... }, duree_s? }.
//      Une etape sans reponse est comptee fausse. Sortie : { corrections,
//      bilan, questions (corriges et grilles des questions corrigees),
//      passage }.
//      Sujet assemble (D5) : `composition` = { ex1: "<sujet frere>", ... }
//      donne, pour chaque exercice de la base `sujet_id`, le frere d'ou il est
//      pris. Chaque etape est corrigee avec les cles de ce frere, le total ne
//      compte que les etapes servies, et la composition est gardee dans le
//      passage. Refus (400) : source d'un autre modele ou inconnue, exercice
//      sans source, cle inconnue, points differents. En mode guide,
//      l'application envoie directement le frere de l'exercice (`sujet_id`).
//   2. Auto-evaluation : POST { action: "auto_evaluation", passage_id,
//      coches: { "4.1b.0": true, ... } }, une seule fois par passage, apres la
//      correction ; d'un sujet assemble, les grilles sont celles des freres de
//      la composition. Sortie : { passage }.
//
// Ordre de mise en ligne : la migration 0047 avant cette version, qui lit et
// ecrit la colonne `composition`.
//
// Deploiement : skill `deployer-fonction` (.claude/skills).

import { createClient } from 'npm:@supabase/supabase-js@2'

import { checkAnswer, versExerciceACorriger, type Correction, type LigneACorriger } from '../_shared/correction.ts'
import { ErreurProgression, estEleve, MESSAGE_REFUS, travailBloque } from '../_shared/progression.ts'
import {
  assemblerSujet,
  bilanSujet,
  ErreurAssemblage,
  etapesAssemblees,
  etapesDuSujet,
  pointsAutoEvalues,
  questionsAssemblees,
  type CleQuestion,
  type Composition,
  type SujetPublic,
} from '../_shared/sujet.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const ID_SUJET = /^[A-Z0-9][A-Z0-9-]{3,59}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/** Aucune reponse legitime n'approche cette longueur. */
const LONGUEUR_MAX = 200
/** Un sujet de bac a une centaine d'etapes au plus. */
const REPONSES_MAX = 300
/** Un sujet a une dizaine d'exercices au plus : autant de sources au plus. */
const EXERCICES_MAX = 20
const CLE_EXERCICE = /^[A-Za-z0-9_-]{1,10}$/

const COLONNES_PASSAGE =
  'id, sujet_id, mode, exercice, points_corriges, total_corriges, points_auto, total_auto, auto_evaluation, auto_le, reponses, bilan, duree_s, created_at, composition'

function repondre(statut: number, corps: unknown): Response {
  return new Response(JSON.stringify(corps), {
    status: statut,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
}

const admin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  { auth: { persistSession: false, autoRefreshToken: false } },
)

interface CleEtape {
  key: string
  answer: NonNullable<LigneACorriger['content_exercise_keys']>['answer']
  solution_steps: string[]
  misconceptions: Record<string, string | null>
}

function objetSimple(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

interface ClesDuSujet {
  etapes: CleEtape[]
  questions: CleQuestion[]
}

/** Les cles de plusieurs sujets (la base et ses sources), indexees par sujet. */
async function lireCles(ids: string[]): Promise<Record<string, ClesDuSujet>> {
  const { data, error } = await admin.from('content_sujet_keys').select('sujet_id, etapes, questions').in('sujet_id', ids)
  if (error) throw new ErreurProgression(`Lecture des cles : ${error.message}`)
  return Object.fromEntries((data ?? []).map((l) => [l.sujet_id as string, { etapes: l.etapes, questions: l.questions } as ClesDuSujet]))
}

/** Composition envoyee : null si absente, undefined si invalide. */
function lireComposition(brut: unknown): Composition | null | undefined {
  if (brut === undefined || brut === null) return null
  if (!objetSimple(brut)) return undefined
  const entrees = Object.entries(brut)
  if (entrees.length === 0 || entrees.length > EXERCICES_MAX) return undefined
  for (const [cle, id] of entrees) {
    if (!CLE_EXERCICE.test(cle) || typeof id !== 'string' || !ID_SUJET.test(id)) return undefined
  }
  return brut as Composition
}

Deno.serve(async (requete) => {
  if (requete.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (requete.method !== 'POST') return repondre(405, { erreur: 'POST attendu' })

  const jeton = requete.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? ''
  const { data: utilisateur, error: erreurAuth } = await admin.auth.getUser(jeton)
  if (erreurAuth || !utilisateur.user) return repondre(401, { erreur: 'Connexion requise' })
  const userId = utilisateur.user.id

  let corps: Record<string, unknown>
  try {
    const brut = await requete.json()
    if (!objetSimple(brut)) return repondre(400, { erreur: 'Corps JSON attendu' })
    corps = brut
  } catch {
    return repondre(400, { erreur: 'Corps JSON attendu' })
  }

  try {
    if (!(await estEleve(admin, userId))) {
      return repondre(403, { erreur: 'Seul un compte élève rend un sujet' })
    }
    if (await travailBloque(admin, userId)) return repondre(403, { erreur: MESSAGE_REFUS })

    // --- 2. Auto-evaluation d'un passage deja corrige ---------------------------
    if (corps.action === 'auto_evaluation') {
      const passageId = corps.passage_id
      if (typeof passageId !== 'string' || !UUID.test(passageId)) return repondre(400, { erreur: 'passage_id invalide' })
      if (!objetSimple(corps.coches) || Object.keys(corps.coches).length > REPONSES_MAX) {
        return repondre(400, { erreur: 'coches invalides' })
      }
      const lu = await admin
        .from('sujet_attempts')
        .select('id, user_id, sujet_id, exercice, auto_le, composition')
        .eq('id', passageId)
        .maybeSingle()
      if (lu.error) throw new ErreurProgression(`Lecture du passage : ${lu.error.message}`)
      if (!lu.data || lu.data.user_id !== userId) return repondre(404, { erreur: 'Passage introuvable' })
      if (lu.data.auto_le) return repondre(409, { erreur: 'Ton auto-évaluation est déjà enregistrée.' })
      // Sujet assemble : les grilles viennent des freres de la composition.
      const composition = (lu.data.composition ?? null) as Composition | null
      const ids = [...new Set([lu.data.sujet_id as string, ...Object.values(composition ?? {})])]
      const cles = await lireCles(ids)
      if (!cles[lu.data.sujet_id]) return repondre(404, { erreur: 'Sujet inconnu' })
      let questions: CleQuestion[]
      try {
        questions = composition
          ? questionsAssemblees(lu.data.sujet_id, composition, cles, Object.keys(composition))
          : cles[lu.data.sujet_id].questions
      } catch (cause) {
        // Un frere retire du contenu depuis la copie : on le dit, sans
        // compter faux en silence.
        if (cause instanceof ErreurAssemblage) return repondre(404, { erreur: 'Sujet inconnu' })
        throw cause
      }
      const auto = pointsAutoEvalues(questions, corps.coches, lu.data.exercice)
      // « auto_le is null » dans la mise a jour : deux envois simultanes n'en
      // ecrivent qu'un.
      const { data: passage, error } = await admin
        .from('sujet_attempts')
        .update({ points_auto: auto.points, total_auto: auto.total, auto_evaluation: auto.retenues, auto_le: new Date().toISOString() })
        .eq('id', passageId)
        .is('auto_le', null)
        .select(COLONNES_PASSAGE)
        .maybeSingle()
      if (error) throw new ErreurProgression(`Ecriture de l'auto-évaluation : ${error.message}`)
      if (!passage) return repondre(409, { erreur: 'Ton auto-évaluation est déjà enregistrée.' })
      return repondre(200, { passage })
    }

    // --- 1. Rendre une copie ------------------------------------------------------
    const sujetId = corps.sujet_id
    if (typeof sujetId !== 'string' || !ID_SUJET.test(sujetId)) return repondre(400, { erreur: 'sujet_id invalide' })
    const mode = corps.mode
    if (mode !== 'epreuve' && mode !== 'guide') return repondre(400, { erreur: 'mode invalide' })
    const exercice = mode === 'guide' ? corps.exercice : null
    if (mode === 'guide' && (typeof exercice !== 'string' || exercice.length === 0 || exercice.length > 10)) {
      return repondre(400, { erreur: 'exercice attendu en mode guidé' })
    }
    const composition = lireComposition(corps.composition)
    if (composition === undefined) return repondre(400, { erreur: 'composition invalide' })
    if (composition && mode !== 'epreuve') return repondre(400, { erreur: 'composition en mode épreuve seulement' })
    if (!objetSimple(corps.reponses) || Object.keys(corps.reponses).length > REPONSES_MAX) {
      return repondre(400, { erreur: 'reponses invalides' })
    }
    const reponses = corps.reponses
    for (const valeur of Object.values(reponses)) {
      if (typeof valeur !== 'string' || valeur.length > LONGUEUR_MAX) return repondre(400, { erreur: 'reponses invalides' })
    }
    const duree =
      typeof corps.duree_s === 'number' && Number.isFinite(corps.duree_s)
        ? Math.min(Math.max(Math.round(corps.duree_s), 0), 86_400)
        : 0

    // La base et ses sources : une ligne par sujet, une source au plus par
    // exercice (la composition a au plus EXERCICES_MAX entrees).
    const ids = [...new Set([sujetId, ...Object.values(composition ?? {})])]
    const [publiques, cles] = await Promise.all([
      admin.from('content_sujets').select('id, examen, nature, inspire_de, total_points, exercices').in('id', ids),
      lireCles(ids),
    ])
    if (publiques.error) throw new ErreurProgression(`Lecture du sujet : ${publiques.error.message}`)
    const lignes = (publiques.data ?? []) as Pick<SujetPublic, 'id' | 'examen' | 'nature' | 'inspire_de' | 'total_points' | 'exercices'>[]
    const base = lignes.find((l) => l.id === sujetId)
    if (!base || !cles[sujetId]) return repondre(404, { erreur: 'Sujet inconnu' })

    let exercices = base.exercices
    if (composition) {
      try {
        exercices = assemblerSujet(base, lignes.filter((l) => l.id !== sujetId), composition).exercices
      } catch (cause) {
        if (cause instanceof ErreurAssemblage) return repondre(400, { erreur: cause.message })
        throw cause
      }
    }
    if (exercice && !exercices.some((ex) => ex.key === exercice)) return repondre(404, { erreur: 'Exercice inconnu' })
    const etapes = etapesDuSujet(exercices, exercice as string | null)
    // Chaque etape avec la cle du sujet d'ou vient son exercice (sans
    // composition, tout vient de la base). Une cle absente est une erreur du
    // serveur, jamais une etape comptee fausse en silence.
    let parCle: Map<string, CleEtape>
    let questions: CleQuestion[]
    try {
      parCle = etapesAssemblees(sujetId, composition, cles, etapes)
      questions = questionsAssemblees(sujetId, composition, cles, exercices.map((ex) => ex.key))
    } catch (cause) {
      if (cause instanceof ErreurAssemblage) throw new ErreurProgression(cause.message)
      throw cause
    }

    const corrections: Record<string, Correction> = {}
    for (const { etape } of etapes) {
      const k = parCle.get(etape.key)
      const aCorriger = k
        ? versExerciceACorriger({
            type: etape.type as LigneACorriger['type'],
            choices: etape.choices ?? null,
            content_exercise_keys: { answer: k.answer, solution_steps: k.solution_steps, misconceptions: k.misconceptions },
          })
        : null
      if (!aCorriger) throw new ErreurProgression(`Cle absente pour ${sujetId}#${etape.key}`)
      const reponse = typeof reponses[etape.key] === 'string' ? (reponses[etape.key] as string) : ''
      corrections[etape.key] = checkAnswer(aCorriger, reponse)
    }

    const bilan = bilanSujet(etapes, (key) => corrections[key]?.isCorrect === true)
    const servies = questions.filter((q) => !exercice || q.exercice === exercice)
    const totalAuto = servies.reduce((n, q) => n + q.grille.reduce((m, c) => m + c.points, 0), 0)

    const { data: passage, error: erreurPassage } = await admin
      .from('sujet_attempts')
      .insert({
        user_id: userId,
        sujet_id: sujetId,
        mode,
        exercice,
        points_corriges: bilan.points,
        total_corriges: bilan.total,
        points_auto: 0,
        total_auto: totalAuto,
        reponses: Object.fromEntries(
          etapes.map(({ etape }) => [
            etape.key,
            { reponse: typeof reponses[etape.key] === 'string' ? reponses[etape.key] : '', juste: corrections[etape.key].isCorrect },
          ]),
        ),
        bilan: bilan.parCompetence,
        duree_s: duree,
        composition,
      })
      .select(COLONNES_PASSAGE)
      .single()
    if (erreurPassage) throw new ErreurProgression(`Ecriture du passage : ${erreurPassage.message}`)

    return repondre(200, { corrections, bilan, questions: servies, passage })
  } catch (cause) {
    return repondre(500, { erreur: cause instanceof Error ? cause.message : String(cause) })
  }
})
