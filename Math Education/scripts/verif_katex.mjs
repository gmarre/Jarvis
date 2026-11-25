// Toute formule du contenu compile-t-elle sous KaTeX ? (lycee, L0a)
//
// Pourquoi. L'application rend les formules avec throwOnError: false : une
// formule cassee s'affiche en rouge ou en texte brut devant l'eleve, sans
// aucune alerte. Au lycee (limites, integrales, sommes, coefficients
// binomiaux), les formules s'allongent et le risque monte. Ce script passe
// chaque formule a KaTeX avec throwOnError: true.
//
// Quels delimiteurs comptent. Exactement ceux de l'application : les
// expressions regulieres sont LUES dans ses sources a chaque lancement
// (RichText.tsx, mindmapTree.ts, blocsDeCode.ts), pour que ce controle ne
// puisse pas deriver du rendu reel. Si une source change de forme et que la
// lecture echoue, le script s'arrete en erreur plutot que de ne rien voir.
//
// Entree (stdin, JSON) : [{ "lieu": "EX-A001-D-01 enonce", "texte": "...",
// "rendu": "bloc" | "ligne" | "carte" }]
//   bloc  : <RichText> (paragraphes, blocs de code ```python sortis du texte)
//   ligne : <RichText as="inline"> (propositions, reponse attendue)
//   carte : carte mentale (mindmapTree.ts, ligne par ligne, sans $$)
// Sortie (stdout, JSON) : { "formules": n, "erreurs": [{ lieu, formule, message }] }
// Une erreur est une formule que KaTeX refuse, ou un $ isole (sans partenaire
// dans son paragraphe), que l'eleve verrait tel quel.
//
// Lance par scripts/validate_content.py (check_formules_katex), pas a la main.

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ICI = dirname(fileURLToPath(import.meta.url))
const APP = join(ICI, '..', 'Math_Edu_Application')
const require = createRequire(join(APP, 'package.json'))
// Le KaTeX de l'application, a sa version exacte : un autre KaTeX
// n'accepterait pas forcement les memes commandes.
const katex = require('katex')

function lireRegex(fichier, nom, drapeaux) {
  const source = readFileSync(join(APP, 'src', fichier), 'utf8')
  const m = source.match(new RegExp(`const ${nom} = \\/(.+)\\/([a-z]*)\\s*$`, 'm'))
  if (!m) throw new Error(`${nom} introuvable dans ${fichier} : adapter scripts/verif_katex.mjs`)
  if (m[2] !== drapeaux) throw new Error(`${nom} de ${fichier} a les drapeaux « ${m[2]} », attendu « ${drapeaux} »`)
  return new RegExp(m[1], m[2])
}

const TOKEN = lireRegex('components/ui/RichText.tsx', 'TOKEN', 'g')
const INLINE = lireRegex('lib/mindmapTree.ts', 'INLINE', 'g')
const BLOC = lireRegex('lib/blocsDeCode.ts', 'BLOC', 'gm')

// Memes options que l'application (RichText.renderMath, mindmapTree.renderMath),
// sauf throwOnError, qui fait tout l'interet du controle.
const OPTIONS_TEXTE = { throwOnError: true, strict: false, output: 'html', maxExpand: 200 }
const OPTIONS_CARTE = { throwOnError: true, strict: false, output: 'html' }

// --- Decoupage, recopie de RichText.renderInline --------------------------
function formulesEnLigne(texte, regex, avecDouble, sortie) {
  for (const morceau of texte.split(regex)) {
    if (!morceau) continue
    if (avecDouble && morceau.startsWith('$$') && morceau.endsWith('$$')) {
      sortie.push({ tex: morceau.slice(2, -2), display: true })
    } else if (morceau.startsWith('$') && morceau.endsWith('$') && morceau.length > 2) {
      sortie.push({ tex: morceau.slice(1, -1), display: false })
    } else if (morceau.startsWith('**') && morceau.endsWith('**')) {
      // Le gras est rendu recursivement : une formule en gras compte.
      formulesEnLigne(morceau.slice(2, -2), regex, avecDouble, sortie)
    } else if (!(morceau.startsWith('`') && morceau.endsWith('`')) && morceau.includes('$')) {
      // Un $ reste dans le texte ordinaire : sans partenaire dans son
      // paragraphe (ou sa ligne de carte), il s'affiche tel quel et la
      // formule qu'il ouvrait n'est jamais rendue. Aucun KaTeX ne le voit.
      sortie.push({ isole: morceau.trim() })
    }
  }
  return sortie
}

// --- Recopie de decouperBlocsDeCode (blocsDeCode.ts) ----------------------
function horsBlocsDeCode(texte) {
  const morceaux = []
  let fin = 0
  for (const m of texte.matchAll(BLOC)) {
    const avant = texte.slice(fin, m.index).trim()
    if (avant) morceaux.push(avant)
    fin = (m.index ?? 0) + m[0].length
  }
  const apres = texte.slice(fin).trim()
  if (apres || morceaux.length === 0) morceaux.push(apres)
  return morceaux
}

function formules(texte, rendu) {
  if (rendu === 'ligne') return formulesEnLigne(texte, TOKEN, true, [])
  if (rendu === 'bloc') {
    const sortie = []
    for (const morceau of horsBlocsDeCode(texte)) {
      for (const paragraphe of morceau.split(/\n{2,}/)) formulesEnLigne(paragraphe, TOKEN, true, sortie)
    }
    return sortie
  }
  if (rendu === 'carte') {
    // parseMindmap : ligne par ligne, le # du titre ote, puis renderInlineHtml.
    const sortie = []
    for (const brute of texte.split(/\r?\n/)) {
      const ligne = brute.trim()
      if (ligne === '') continue
      const titre = ligne.match(/^(#{1,6})\s+(.*)$/)
      formulesEnLigne(titre ? titre[2] : ligne, INLINE, false, sortie)
    }
    return sortie
  }
  throw new Error(`rendu inconnu : ${rendu}`)
}

const entrees = JSON.parse(readFileSync(0, 'utf8'))
const erreurs = []
let total = 0
for (const { lieu, texte, rendu } of entrees) {
  for (const { tex, display, isole } of formules(texte, rendu)) {
    if (isole !== undefined) {
      erreurs.push({ lieu, formule: isole, message: 'symbole $ sans partenaire, affiche tel quel' })
      continue
    }
    total += 1
    // Un antislash non double dans le JSON fait un caractere de controle :
    // « \t » de \times devient une tabulation, que KaTeX lit comme une espace
    // (« imes » s'affiche sans erreur) ; de meme \f de \frac, \b de \beta,
    // \r de \rho, \v de \vec. Seul le saut de ligne est permis.
    // eslint-disable-next-line no-control-regex
    const controle = tex.match(/[\u0000-\u0009\u000b-\u001f]/)
    if (controle) {
      const code = controle[0].charCodeAt(0).toString(16).padStart(2, '0')
      erreurs.push({ lieu, formule: tex, message: `caractere de controle 0x${code} : antislash non double dans le JSON ?` })
      continue
    }
    try {
      katex.renderToString(tex, { ...(rendu === 'carte' ? OPTIONS_CARTE : OPTIONS_TEXTE), displayMode: display })
    } catch (e) {
      erreurs.push({ lieu, formule: tex, message: String(e.message ?? e).split('\n')[0] })
    }
  }
}
process.stdout.write(JSON.stringify({ formules: total, erreurs }))
