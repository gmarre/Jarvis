// Compare la correction en ligne (Edge Function `corriger`) au code local
// (`_shared/correction.ts`), saisie par saisie.
//
// Pourquoi. `correction.ts` est le meme fichier pour l'application et le
// serveur, mais le serveur ne le recoit qu'au deploiement : apres une regle
// modifiee, rien ne prouve que la version en ligne est celle du depot. Ce
// script le prouve sur le contenu publie (exercices et questions de super
// exercices), avec des saisies justes, des variantes et des erreurs.
//
// Comment. Un compte temporaire, confirme, passe en role « prof » et inscrit
// relecteur du contenu, appelle `corriger` sans mode : correction seule, rien
// n'est ecrit en base (reservee aux relecteurs depuis le sprint C1). Le compte est supprime a la fin, meme en cas
// d'echec. Le contenu compare est celui de `src/content` (l'export de la banque) :
// a lancer APRES `scripts/publier.py`, sinon la base sert une autre version.
//
// Usage (depuis Math_Edu_Application) :
//   node supabase/tests/comparer-correction.mjs [--domaines K,L] [--max 4000]
// Necessite SUPABASE_SERVICE_ROLE_KEY dans .env.local (sans prefixe VITE_).

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ICI = dirname(fileURLToPath(import.meta.url))
const APP = resolve(ICI, '../..')
const require = createRequire(import.meta.url)

function lireEnv() {
  const env = {}
  for (const ligne of readFileSync(resolve(APP, '.env.local'), 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(ligne)
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
  return env
}

const env = lireEnv()
const URL_BASE = env.VITE_SUPABASE_URL?.replace(/\/+$/, '')
const ANON = env.VITE_SUPABASE_ANON_KEY
const SERVICE = env.SUPABASE_SERVICE_ROLE_KEY
if (!URL_BASE || !ANON || !SERVICE) {
  console.error('VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY ou SUPABASE_SERVICE_ROLE_KEY manquante dans .env.local.')
  process.exit(2)
}

const args = process.argv.slice(2)
const option = (nom) => {
  const i = args.indexOf(nom)
  return i >= 0 ? args[i + 1] : undefined
}
const domaines = option('--domaines')?.split(',').map((d) => d.trim().toUpperCase())
const MAX = Number(option('--max') ?? 6000)

// --- Correction locale : correction.ts transpile en memoire ------------------

const ts = require(resolve(APP, 'node_modules', 'typescript'))
const source = readFileSync(resolve(APP, 'supabase', 'functions', '_shared', 'correction.ts'), 'utf8')
const js = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText
const mod = { exports: {} }
new Function('module', 'exports', 'require', js)(mod, mod.exports, require)
const { checkAnswer } = mod.exports

// --- Saisies a comparer ------------------------------------------------------

/** Justes, variantes d'ecriture et erreurs plausibles pour une question. */
function saisies(q) {
  const v = q.answer?.value
  const out = new Set([''])
  if (q.type === 'qcm') for (const c of q.choices ?? []) out.add(c.key)
  else if (q.type === 'vrai_faux') ['true', 'false', 'vrai', 'faux'].forEach((s) => out.add(s))
  else {
    const t = String(v)
    out.add(t)
    out.add(t.replace('.', ','))
    for (const a of q.answer?.accepted ?? []) out.add(String(a))
    if (q.answer?.unit) out.add(`${t.replace('.', ',')} ${q.answer.unit}`)
    const n = Number(String(v).replace(',', '.'))
    if (Number.isFinite(n)) {
      out.add(String(n + 1).replace('.', ','))
      out.add(String(-n).replace('.', ','))
      out.add(String(n * 10).replace('.', ','))
    }
    if (q.answer?.forme === 'solutions') {
      const parts = t.split(/\s*;\s*/)
      out.add(parts.join(', '))
      out.add(parts.join(','))
      out.add([...parts].reverse().join(' ; '))
      out.add(parts.slice(0, -1).join(' ; '))
    }
  }
  return [...out]
}

const contenu = (nom) => {
  const j = JSON.parse(readFileSync(resolve(APP, 'src', 'content', nom), 'utf8'))
  return Array.isArray(j) ? j : Object.values(j).find(Array.isArray)
}
const garde = (skill) => !domaines || domaines.includes(skill[0])

const cas = []
for (const e of contenu('exercises.json')) {
  if (garde(e.skill_id)) for (const s of saisies(e)) cas.push({ id: e.id, q: e, s })
}
for (const sx of contenu('super.json')) {
  if (!garde(sx.skill_id)) continue
  for (const q of sx.questions) for (const s of saisies(q)) cas.push({ id: `${sx.id}#${q.key}`, q, s })
}
if (cas.length > MAX) {
  console.error(`${cas.length} saisies, au-dela de --max ${MAX} : restreindre avec --domaines.`)
  process.exit(2)
}

// --- Compte temporaire ---------------------------------------------------------

const marqueur = Date.now().toString(36)
const email = `racine-comparaison-${marqueur}@example.com`
const MDP = `Cmp-${marqueur}-Ab1!`
const enTeteService = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'Content-Type': 'application/json' }

async function creerCompte() {
  const r = await fetch(`${URL_BASE}/auth/v1/admin/users`, {
    method: 'POST',
    headers: enTeteService,
    body: JSON.stringify({ email, password: MDP, email_confirm: true, user_metadata: { prenom: 'Comparaison' } }),
  })
  const j = await r.json()
  if (!r.ok) throw new Error(`creation du compte : ${j.msg ?? j.message ?? r.status}`)
  // Hors eleve : la correction seule n'est ouverte qu'aux autres roles.
  const p = await fetch(`${URL_BASE}/rest/v1/profiles?id=eq.${j.id}`, {
    method: 'PATCH',
    headers: enTeteService,
    body: JSON.stringify({ role: 'prof' }),
  })
  if (!p.ok) throw new Error(`role du compte : HTTP ${p.status}`)
  // La correction seule est reservee aux relecteurs du contenu (sprint C1) ;
  // la ligne disparait avec le compte (on delete cascade).
  const r2 = await fetch(`${URL_BASE}/rest/v1/content_reviewers`, {
    method: 'POST',
    headers: enTeteService,
    body: JSON.stringify({ user_id: j.id }),
  })
  if (!r2.ok) throw new Error(`relecteur temporaire : HTTP ${r2.status}`)
  return j.id
}

async function connexion() {
  const r = await fetch(`${URL_BASE}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: ANON, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: MDP }),
  })
  const j = await r.json()
  if (!r.ok) throw new Error(`connexion : ${j.error_description ?? j.msg ?? r.status}`)
  return j.access_token
}

async function corrigerEnLigne(jeton, id, reponse) {
  for (let essai = 0; essai < 3; essai += 1) {
    const r = await fetch(`${URL_BASE}/functions/v1/corriger`, {
      method: 'POST',
      headers: { apikey: ANON, Authorization: `Bearer ${jeton}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ exercise_id: id, reponse }),
    })
    if (r.status === 429 || r.status >= 500) {
      await new Promise((ok) => setTimeout(ok, 1000 * (essai + 1)))
      continue
    }
    const j = await r.json()
    if (!r.ok) return { erreur: `HTTP ${r.status} ${j.erreur ?? ''}` }
    return j
  }
  return { erreur: 'serveur indisponible apres 3 essais' }
}

// --- Comparaison ----------------------------------------------------------------

let id = null
let code = 0
try {
  id = await creerCompte()
  const jeton = await connexion()
  console.log(`${cas.length} saisies a comparer${domaines ? ` (domaines ${domaines.join(', ')})` : ''}.`)
  const ecarts = []
  let fait = 0
  const PARALLELE = 8
  for (let i = 0; i < cas.length; i += PARALLELE) {
    await Promise.all(
      cas.slice(i, i + PARALLELE).map(async (c) => {
        const local = checkAnswer(c.q, c.s)
        const distant = await corrigerEnLigne(jeton, c.id, c.s)
        if (distant.erreur || distant.isCorrect !== local.isCorrect || distant.expected !== local.expected) {
          ecarts.push({ id: c.id, saisie: c.s, local: local.isCorrect, enLigne: distant.erreur ?? distant.isCorrect })
        }
      }),
    )
    fait = Math.min(i + PARALLELE, cas.length)
    if (fait % 400 < PARALLELE) console.log(`  ${fait} / ${cas.length}`)
  }
  // Un exercice absent en ligne (contenu local pas encore publie, lot A10 par
  // exemple) n'est pas un ecart de correction : il est compte a part.
  const absents = ecarts.filter((e) => String(e.enLigne).includes('Exercice inconnu'))
  const vrais = ecarts.filter((e) => !String(e.enLigne).includes('Exercice inconnu'))
  if (absents.length) {
    const ids = [...new Set(absents.map((e) => e.id))]
    console.log(`\n${ids.length} exercice(s) absent(s) en ligne (pas encore publies) : ${ids.join(', ')}`)
  }
  if (vrais.length) {
    code = 1
    console.log(`\n${vrais.length} ecart(s) de correction :`)
    for (const e of vrais.slice(0, 50)) console.log(`  ${e.id}  « ${e.saisie} »  local ${e.local}, en ligne ${e.enLigne}`)
  } else if (absents.length) {
    console.log(`\nIDENTIQUES sur les ${cas.length - absents.length} saisies des exercices publies.`)
  } else {
    console.log(`\nIDENTIQUES : ${cas.length} saisies, meme verdict et meme reponse attendue en ligne et en local.`)
  }
} catch (cause) {
  code = 2
  console.error(`Echec : ${cause instanceof Error ? cause.message : cause}`)
} finally {
  if (id) {
    const r = await fetch(`${URL_BASE}/auth/v1/admin/users/${id}`, { method: 'DELETE', headers: enTeteService })
    console.log(r.ok ? 'Compte temporaire supprime.' : `ATTENTION : compte ${email} a supprimer a la main.`)
  }
}
process.exit(code)
