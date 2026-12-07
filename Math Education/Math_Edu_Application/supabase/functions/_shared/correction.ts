// Correction d'un exercice. Code PARTAGE : l'Edge Function `corriger` (Deno)
// et l'application (mode demonstration, tests) importent ce meme fichier, pour
// qu'une regle de correction ne puisse jamais differer entre les deux.
//
// Contraintes qui en decoulent : aucun import (ni alias `@/`, ni dependance),
// aucune API propre au navigateur ou a Deno. Les types sont structurels :
// `Exercise` (src/types/content.ts) leur est assignable.
//
// Point de vigilance produit : compter faux une reponse juste ecrite autrement
// (0,75 au lieu de 3/4, un espace en trop) casse la confiance de l'eleve plus
// surement qu'un bug. On normalise donc largement avant de comparer, et le
// schema prevoit `answer.accepted` pour les ecritures alternatives.

export interface ChoixACorriger {
  key: string
  text: string
  misconception: string | null
}

/** Reponse texte lue comme de l'algebre (etape 7). Voir « Algebre » plus bas. */
export type FormeAttendue =
  | 'expression'
  | 'reduite'
  | 'developpee'
  | 'factorisee'
  | 'meme_calcul'
  | 'equation'
  | 'inegalite'
  | 'solutions'
  // Lycee (sprint L0b) : « ]-∞ ; 3] ∪ [5 ; +∞[ » et « (2 ; -3) ».
  | 'intervalle'
  | 'coordonnees'

export interface ReponseAttendue {
  value: string | number | boolean
  accepted?: (string | number)[]
  tolerance?: number
  unit?: string | null
  forme?: FormeAttendue
  /** Lettres de l'expression, par defaut ["x"]. */
  variables?: string[]
}

export interface ExerciceACorriger {
  /**
   * `ordre` (lycee, decision du 9 novembre 2026) : remettre les etapes d'une
   * demonstration dans l'ordre. Les etapes sont les `choices`, la reponse est
   * la suite de leurs cles, « c,a,d,b ».
   */
  type: 'numerique' | 'qcm' | 'texte' | 'vrai_faux' | 'ordre'
  choices?: ChoixACorriger[]
  answer: ReponseAttendue
  solution_steps: string[]
}

export interface Correction {
  isCorrect: boolean
  /** Reponse attendue, mise en forme pour l'affichage du corrige. */
  expected: string
  /**
   * Cle de la bonne proposition, pour la mettre en evidence apres correction :
   * la lettre d'un QCM, 'true' ou 'false' pour un vrai/faux, la suite des cles
   * d'un exercice `ordre` (« c,a,d,b »), null sinon.
   */
  expectedKey: string | null
  /**
   * Erreur de raisonnement revelee par le distracteur choisi (QCM). C'est ce
   * qui permet de diagnostiquer et pas seulement de sanctionner.
   */
  misconception: string | null
  /** Corrige etape par etape. */
  solutionSteps: string[]
}

// Accents : un eleve tape souvent « metre » sur une tablette. Aucune reponse de
// la banque ne se distingue d'une autre par un accent : on les retire
// (decomposition NFD, puis suppression des signes U+0300 a U+036F). Ecrit avec
// des codes plutot qu'avec les caracteres eux-memes, invisibles a la relecture.
const DIACRITIQUES = new RegExp(`[${String.fromCharCode(0x300)}-${String.fromCharCode(0x36f)}]`, 'g')

// Exposants (etape 6, puissances) : « 10³ », « 10⁻³ », « 10^3 », « 10**3 »,
// « 10 puissance 3 » s'ecrivent tous « 10^3 ». Un exposant ne se lit comme tel
// qu'apres un chiffre ou une parenthese : apres une lettre, « cm² » reste une
// unite (« cm2 »). Sans cette regle, « 10³ » devenait « 103 » et etait accepte
// pour la reponse 103. Les exposants Unicode sont ecrits par leur code.
const CHIFFRES_EXPOSANTS = [0x2070, 0xb9, 0xb2, 0xb3, 0x2074, 0x2075, 0x2076, 0x2077, 0x2078, 0x2079].map(
  (code) => String.fromCharCode(code),
)
const MOINS_EXPOSANT = String.fromCharCode(0x207b)
const EXPOSANT = new RegExp(`(?<=[\\d)])(${MOINS_EXPOSANT}?[${CHIFFRES_EXPOSANTS.join('')}]+)`, 'g')

function exposantsEnClair(value: string): string {
  return value
    .replace(EXPOSANT, (bloc) =>
      '^' +
      [...bloc]
        .map((c) => (c === MOINS_EXPOSANT ? '-' : String(CHIFFRES_EXPOSANTS.indexOf(c))))
        .join(''),
    )
    .replace(/\*\*/g, '^')
    .replace(/(\d)\s*puissance\s*/g, '$1^')
    .replace(/\^\s*\(\s*(-?\d+)\s*\)/g, '^$1')
    .replace(/\^\s+/g, '^')
}

// Caracteres speciaux ecrits par leur code : l'outil de deploiement des Edge
// Functions transforme les sequences d'echappement en caracteres invisibles a
// la relecture.
const car = (...codes: number[]) => String.fromCharCode(...codes)
const FOIS = car(0xd7)
const AUTRES_FOIS = new RegExp(`[*${car(0xb7, 0x2219, 0x22c5)}]`, 'g')
const CARRE = new RegExp(car(0xb2), 'g')
const CUBE = new RegExp(car(0xb3), 'g')
const ESPACES_SPECIALES = new RegExp(`[${car(0xa0, 0x202f, 0x2009)}]`, 'g')
const MOINS_VARIANTS = new RegExp(`[${car(0x2212, 0x2013, 0x2014, 0x2010, 0x2011, 0xfe63, 0xff0d)}]`, 'g')
const DIVISE = new RegExp(car(0xf7), 'g')
const EURO = car(0x20ac)
const PI = car(0x3c0)
const ENVIRON = car(0x2248)
/**
 * « n = », « x = », « KN = », « SH ≈ », « ≈ » ou « environ » devant une
 * reponse numerique (releve aux lots M5 et M7 de l'etape 8).
 */
// Un nom d'au plus dix signes, crochets, parentheses et primes compris :
// « Aire = », « [AB] = », « (d) = » (releve au lot M4), « L'N' = » (lot M2).
// Etape 9 : l'image ecrite comme au cours, « f(1,5) = 27 », « g(-2) = 4 »
// (releve au lot Q6) ; le nombre entre parentheses n'est pas verifie.
// Etape 14 (probabilites de seconde) : la probabilite ecrite comme au cours,
// « P_T(C) = 0,375 », « PT(C) = », « P(R ∩ D) = 0,024 », « P(A ∪ B) = »,
// « P(Ā) = » (barre combinante). Seuls des noms d'evenements entre les
// parentheses : « P(0,3) = » n'est pas une ecriture de probabilite.
const EVENEMENTS = `[\\p{L}\\s|${car(0x2229, 0x222a, 0x304, 0x305)}]{1,15}`
// Etape 15 (1re, arbitrage 17 du cartographe, 4 decembre 2026) : le terme d'une
// suite « u_4 = », « u_{10} = », « u₄ = » ; le nombre derive « f'(-1) = »,
// « f′(2) = » ; la loi d'une variable aleatoire « P(X = 8) = », « P(X ⩽ 0) = » ;
// le produit scalaire « u⃗ · v⃗ = », « AB⃗·AC⃗ = ».
const INDICES = car(0x2080, 0x2081, 0x2082, 0x2083, 0x2084, 0x2085, 0x2086, 0x2087, 0x2088, 0x2089)
const PRIMES = `'${car(0x2019, 0x2032)}`
const COMPARAISONS = `=<>${car(0x2264, 0x2265, 0x2a7d, 0x2a7e)}`
const FLECHE_VECTEUR = car(0x20d7)
// Reglages de 1re (decembre 2026) : ecritures du cours encore refusees.
// - evenement avec indice : « P(B_3 ∩ R) = », « P(B₃) = », « P_{B_3}(R) = » ; le
//   contenu commence par une lettre (« P(0,3) = » se lit deja comme l'image de 0,3) ;
// - somme ou difference de deux probabilites : « P_A(B) + P_Ā(B) = » ;
// - double inegalite : « P(1 < X ⩽ 3) = » ;
// - esperance, variance, ecart type, avec espace ou calcul : « E (X) = »,
//   « E(X + Y) = », « V(2X - 1) = ». Une lettre au moins entre les parentheses.
const MOINS = `\\-${car(0x2212)}`
const BARRES = car(0x304, 0x305)
const EVENEMENT_INDICE = `\\s*\\p{L}[\\p{L}\\d\\s|_{}${car(0x2229, 0x222a)}${BARRES}${INDICES}]{0,23}`
const CONDITION = `(?:_?\\s*(?:\\{[\\p{L}\\d_{}${BARRES}${INDICES}]{1,8}\\}|\\p{L}[${BARRES}]?(?:_?\\d|[${INDICES}])?))?`
const PROBABILITE = `P\\s*${CONDITION}\\s*\\(${EVENEMENT_INDICE}\\)`
const NOMBRE_SIGNE = `[+${MOINS}]?[\\d,.]+`
const INEGALITE_STRICTE_OU_LARGE = `(?:[<>]=?|[${car(0x2264, 0x2265, 0x2a7d, 0x2a7e)}])`
const PREFIXES_PREMIERE =
  `P\\s*\\(\\s*${NOMBRE_SIGNE}\\s*${INEGALITE_STRICTE_OU_LARGE}\\s*[XYZG]\\s*${INEGALITE_STRICTE_OU_LARGE}\\s*${NOMBRE_SIGNE}\\s*\\)\\s*=` +
  `|${PROBABILITE}(?:\\s*[+${MOINS}]\\s*${PROBABILITE})?\\s*=` +
  `|(?:E|Var|V|${car(0x3c3)})\\s*\\((?=[^)]*\\p{L})[\\p{L}\\d\\s,.+*/_${MOINS}${FOIS}${car(0xb2)}${INDICES}]{1,20}\\)\\s*=`
const PREFIXE_NOMME = new RegExp(
  // La loi d'une variable aleatoire passe avant le nom generique, qui avalerait « P(X = ».
  `^\\s*(?:${PREFIXES_PREMIERE}|P\\s*\\(\\s*[XYZG]\\s*[${COMPARAISONS}]{1,2}\\s*[-+${car(0x2212)}]?[\\d,.]+\\s*\\)\\s*=` +
    `|[\\p{L}\\[\\]()'${car(0x2019)}]{1,10}\\s*[=${ENVIRON}]` +
    `|\\p{L}[${PRIMES}]*\\s*\\(\\s*[-+${car(0x2212)}]?[\\d,.]+\\s*\\)\\s*=` +
    // « u3 = 13 » : l'indice tape sans tiret bas sur un telephone (relecture R1, etape 15).
    `|\\p{L}\\s*(?:_\\s*\\{?\\s*\\d+\\s*\\}?|[${INDICES}]+|\\d{1,3})\\s*=` +
    `|\\p{L}{1,2}\\s*${FLECHE_VECTEUR}?\\s*[${car(0xb7, 0x22c5)}.]\\s*\\p{L}{1,2}\\s*${FLECHE_VECTEUR}?\\s*=` +
    // L'indice peut etre barre : « P_S̄(G) = » (lettre + barre combinante, lot R2).
    // « Card(A ∩ R) = 92 » : le cardinal s'ecrit comme une probabilite (lot R2).
    `|(?:P|Card)\\s*(?:_\\s*)?(?:\\p{L}[${car(0x304, 0x305)}]?)?\\s*\\(${EVENEMENTS}\\)\\s*=` +
    `|${ENVIRON}|environ)\\s*`,
  'iu',
)

/**
 * Signes de multiplication : « 3,2 × 10^4 », « 3,2 x 10^4 », « 3,2*10^4 »,
 * « 3,2·10^4 » s'ecrivent tous avec ×. La lettre x n'est lue comme un signe
 * qu'entre deux nombres, pour ne pas toucher a une inconnue (etape 7).
 * Rien n'est calcule : « 2^5 » n'est pas 32, sinon un eleve repondrait
 * « Calcule 2⁵ » en recopiant l'enonce.
 */
function multiplicationsEnClair(value: string): string {
  return value
    .replace(AUTRES_FOIS, FOIS)
    .replace(/(?<=\d)\s*x\s*(?=\d)/g, FOIS)
    // « 1,496 fois 10^8 » : le mot, tape sur un telephone (relecture, etape 6).
    .replace(/(?<=\d)\s*fois\s*(?=\d)/g, FOIS)
}

/** Minuscules, sans accents, espaces unifiees, virgule decimale unifiee. */
function normalize(value: string): string {
  return multiplicationsEnClair(exposantsEnClair(value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(DIACRITIQUES, '')))
    // cm² et cm2 s'equivalent : l'exposant se tape rarement au clavier.
    .replace(CARRE, '2')
    .replace(CUBE, '3')
    // Espaces insecables, frequents dans les grands nombres ecrits "1 024".
    .replace(ESPACES_SPECIALES, ' ')
    .replace(/\s+/g, ' ')
    .replace(/,(?=\d)/g, '.')
    // Signe moins : le clavier d'un telephone ou un copier-coller donne souvent
    // le moins typographique (U+2212), un tiret demi-cadratin (U+2013) ou un
    // trait d'union insecable. Tous valent « - » (etape 5, nombres relatifs).
    .replace(MOINS_VARIANTS, '-')
    // « 36pi » ou « 36 pi » : la valeur exacte avec π, tapee sans le symbole
    // (etape 8, aires et volumes).
    .replace(/(?<=\d)\s*pi(?![a-z])/g, PI)
    // Apostrophe typographique du clavier d'un telephone, et ponctuation
    // finale : « C’est le triangle ! » vaut « c'est le triangle » (releve en
    // relecture, etape 4a). La ponctuation interne n'est pas touchee.
    .replace(/[’‘`]/g, "'")
    .replace(/[\s.!?;:]+$/, '')
}

/**
 * Durees et horaires : un eleve ecrit « 1 heure et 15 min », « 14:35 » ou
 * « 7 mn 50 s » pour ce que le contenu note « 1 h 15 min », « 14 h 35 »,
 * « 7 min 50 s » (releve en relecture, etape 4a). On ramene tout a h, min et s,
 * on retire le « et » entre deux unites, et on complete l'unite sous-entendue :
 * « 1 h 15 » vaut « 1 h 15 min ». S'applique apres le retrait des espaces.
 */
function normaliseDuree(compact: string): string {
  return compact
    // « 01:15 » et « 01 h 15 » : le zero devant l'heure ne change rien.
    .replace(/^0(\d)(?=[:h])/, '$1')
    .replace(/^(\d{1,2}):(\d{2})$/, '$1h$2')
    // « 1 heure, 15 minutes » : la virgule entre deux unites se lit comme « et ».
    .replace(/(heures?|h|minutes?|mn|min),(?=\d)/g, '$1')
    .replace(/(heures?|h|minutes?|mn|min)et(?=\d)/g, '$1')
    // Un mot entier seulement : « 32 secteurs » n'est pas « 32 s » (A12).
    .replace(/(\d)heures?(?![a-z])/g, '$1h')
    .replace(/(\d)(?:minutes?|mn)(?![a-z])/g, '$1min')
    .replace(/(\d)(?:secondes?|sec)(?![a-z])/g, '$1s')
    .replace(/^(\d+)h(\d+)$/, '$1h$2min')
    .replace(/^(\d+)min(\d+)$/, '$1min$2s')
}

/** Compare sans tenir compte des espaces : "3, 5, 8" vaut "3,5,8". */
function normalizeLoose(value: string): string {
  return normaliseDuree(normalize(value).replace(/\s/g, ''))
}

function toNumber(value: string): number | null {
  let cleaned = normalize(value)
    .replace(/\s/g, '')
    // « (-3) » : la parenthese d'un relatif ecrit comme dans un calcul.
    .replace(/^\(([+-]?\d+(?:\.\d+)?)\)$/, '$1')
    // « 3 ÷ 4 » se lit comme la fraction 3/4 (etape 6).
    .replace(DIVISE, '/')
  if (cleaned === '') return null

  // « −(5/2) » et « (−5)/2 » : le signe devant la fraction, ou un terme entre
  // parentheses, comme dans un calcul ecrit (etape 6, fractions relatives).
  let signe = 1
  const entoure = cleaned.match(/^-\((.+)\)$/)
  if (entoure) {
    signe = -1
    cleaned = entoure[1]
  }
  cleaned = cleaned.replace(/\(([+-]?\d+(?:\.\d+)?)\)/g, '$1')

  // Fraction saisie telle quelle : 3/4.
  const fraction = cleaned.match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/)
  if (fraction) {
    const denominator = Number(fraction[2])
    if (denominator === 0) return null
    return (signe * Number(fraction[1])) / denominator
  }

  // « 1e3 » : Number() lit la notation exponentielle de JavaScript, qu'aucun
  // eleve n'ecrit ; on ne l'accepte pas.
  if (/e/.test(cleaned)) return null
  const parsed = Number(cleaned)
  return Number.isFinite(parsed) ? signe * parsed : null
}

/**
 * Noms des unites ecrits en toutes lettres, sous leur forme normalisee (sans
 * accent ni espace) : « 50 millimètres » vaut « 50 mm » quand l'unite attendue
 * est mm (releve en relecture, etape 4a). Le pluriel est ajoute plus bas.
 */
const NOMS_UNITES: Record<string, string[]> = {
  mm: ['millimetre'],
  cm: ['centimetre'],
  dm: ['decimetre'],
  m: ['metre'],
  dam: ['decametre'],
  hm: ['hectometre'],
  km: ['kilometre'],
  mg: ['milligramme'],
  g: ['gramme', 'gr'],
  kg: ['kilogramme', 'kilo'],
  t: ['tonne'],
  ml: ['millilitre'],
  cl: ['centilitre'],
  dl: ['decilitre'],
  l: ['litre'],
  hl: ['hectolitre'],
  s: ['seconde', 'sec'],
  min: ['minute', 'mn'],
  h: ['heure'],
  '°': ['degre'],
  // Temperatures (etape 5) : « -3 °C », « -3 degres », « -3 degres Celsius »,
  // et « 7,7° » sans le C (releve en relecture, super exercices B2).
  '°c': ['degre', 'degrecelsius', 'degrescelsius', 'c', '°'],
  [EURO]: ['euro', 'eur'],
  // Aires agraires (etape 8, grandeurs du cycle 4).
  ha: ['hectare'],
  a: ['are'],
  // Mesure d'un angle en radians (1re, releve au lot R4).
  rad: ['radian'],
}

/**
 * Toutes les ecritures acceptees d'une unite : symbole, nom, pluriel, carre ou
 * cube. Une unite composee (« km/h », « g/cm³ ») s'ecrit aussi « km.h-1 » ou
 * « kilometres par heure » (etape 8, grandeurs quotients).
 */
function formesUnite(unit: string): Set<string> {
  const symbole = normalizeLoose(unit)
  const quotient = symbole.split('/')
  if (quotient.length === 2 && quotient[0] && quotient[1]) {
    const [haut, bas] = quotient.map((u) => formesUnite(u))
    const formes = new Set<string>()
    for (const h of haut) {
      for (const b of bas) {
        formes.add(`${h}/${b}`)
        formes.add(`${h}par${b}`)
      }
    }
    // « km.h-1 », « km·h-1 », « kmh-1 » : seulement pour un denominateur
    // sans exposant (« g.cm-3 » demanderait de lire l'exposant).
    if (!/[23]$/.test(quotient[1])) {
      for (const sep of ['.', FOIS, '']) formes.add(`${quotient[0]}${sep}${quotient[1]}-1`)
    }
    return formes
  }
  const formes = new Set([symbole])
  const base = symbole.replace(/[23]$/, '')
  const exposant = symbole.slice(base.length)
  const suffixes = exposant === '2' ? ['carre', 'carres'] : exposant === '3' ? ['cube', 'cubes'] : ['']
  for (const nom of NOMS_UNITES[base] ?? []) {
    for (const forme of [nom, `${nom}s`]) {
      for (const suffixe of suffixes) formes.add(forme + suffixe)
    }
  }
  // « 9 cm carrés », « 8 cm cube » : le symbole suivi du mot (releve en
  // relecture, lot figures).
  if (exposant) for (const suffixe of suffixes) formes.add(base + suffixe)
  // « 225 cm^2 » : l'exposant tape comme dans une puissance (relecture, etape 6).
  if (exposant) formes.add(`${base}^${exposant}`)
  return formes
}

/**
 * Un nombre suivi de l'unite attendue, en symbole ou en toutes lettres. Une
 * autre unite que celle attendue n'est pas acceptee : « 5 cm » n'est pas
 * « 5 m ».
 */
function nombreAvecUnite(raw: string, unit: string | null | undefined): number | null {
  if (!unit) return null
  // « +8 °C » : le signe plus d'un relatif positif est permis (etape 5).
  const morceaux = normalizeLoose(raw).match(/^([+-]?\d+(?:\.\d+)?)(.+)$/)
  if (!morceaux || !formesUnite(unit).has(morceaux[2])) return null
  return Number(morceaux[1])
}

/**
 * Fraction ecrite avec son signe, ramenee a « -a/b » ou « a/b » sans etre
 * reduite : « 6/(-10) », « (-6)/10 », « -(6/10) », « 6/-10 » valent tous
 * « -6/10 » (releve en relecture, etape 6), mais « -3/-5 » ne vaut pas « 3/5 ». La
 * forme demandee (irreductible ou non) reste exigee : 6/10 n'est pas 3/5.
 */
function fractionSignee(value: string): string | null {
  let texte = normalizeLoose(value)
  let signe = 1
  const entoure = texte.match(/^-\((.+)\)$/)
  if (entoure) {
    signe = -1
    texte = entoure[1]
  }
  texte = texte.replace(/\((-?\d+(?:\.\d+)?)\)/g, '$1')
  const morceaux = texte.match(/^(-?)(\d+(?:\.\d+)?)\/(-?)(\d+(?:\.\d+)?)$/)
  if (!morceaux) return null
  // « -3/-7 » n'est pas ramene a « 3/7 » : simplifier les deux signes est
  // souvent ce que l'exercice evalue (C034, relecture de l'etape 6).
  // Idem pour « -(-3/7) » et « -(3/-7) » : deux signes moins ne s'annulent
  // jamais ici.
  const signes = [entoure, morceaux[1], morceaux[3]].filter(Boolean).length
  if (signes > 1) return null
  if (morceaux[1] || morceaux[3]) signe = -signe
  return `${signe < 0 ? '-' : ''}${morceaux[2]}/${morceaux[4]}`
}

// =============================================================================
// Algebre (etape 7) : expressions, equations, inegalites, listes de solutions
// =============================================================================
//
// Une reponse de type texte avec `answer.forme` est lue comme de l'algebre,
// pas comme un texte : « 5 + 3x », « 3*x+5 » et « 3 × x + 5 » valent « 3x + 5 ».
// Deux ecritures sont equivalentes si elles prennent la meme valeur en huit
// valeurs de chaque lettre (exact pour les polynomes du college, de degre au
// plus 5). La forme demandee (reduite, factorisee...) se controle ensuite sur
// l'arbre de l'expression. Rien n'est jamais devine : « 3x2 » (x² ? x × 2 ?)
// est refuse.

type Noeud =
  // `nom` : e et π, des nombres comme les autres sauf pour la forme reduite.
  | { t: 'num'; v: number; nom?: 'e' | 'pi' }
  | { t: 'var'; nom: string }
  | { t: 'neg'; e: Noeud }
  | { t: 'racine'; e: Noeud }
  // Lycee (sprint L0b) : ln, exp, sin, cos, tan, et la factorielle n!.
  | { t: 'fn'; f: NomDeFonction; e: Noeud }
  | { t: '!'; e: Noeud }
  | { t: '+' | '-' | '*' | '/' | '^'; g: Noeud; d: Noeud }

const RACINE = car(0x221a)
const INFINI = car(0x221e)
const UNION = car(0x222a)
const APPARTIENT = car(0x2208)
const REELS = car(0x211d)

// Fonctions du lycee. Chaque nom devient un signe a part (zone privee
// d'Unicode) avant la lecture : sans cela, « exp » se lirait e × x × p, et le
// x de « exp » deviendrait un signe fois dans un calcul numerique.
type NomDeFonction = 'ln' | 'exp' | 'sin' | 'cos' | 'tan'
const FONCTIONS: { nom: NomDeFonction; signe: string; calcul: (v: number) => number }[] = [
  { nom: 'exp', signe: car(0xe001), calcul: Math.exp },
  { nom: 'ln', signe: car(0xe002), calcul: Math.log },
  { nom: 'sin', signe: car(0xe003), calcul: Math.sin },
  { nom: 'cos', signe: car(0xe004), calcul: Math.cos },
  { nom: 'tan', signe: car(0xe005), calcul: Math.tan },
]

/**
 * Gamma de Lanczos : n! vaut Γ(n + 1). Les valeurs d'essai ne sont pas
 * entieres (-1,5 ; 0,25…), il faut donc une factorielle definie partout pour
 * comparer « (n + 1)! » et « (n + 1) × n! ». Exacte a 1e-13 pres.
 */
function gamma(z: number): number {
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z))
  const g = 7
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ]
  const x = z - 1
  let a = c[0]
  for (let k = 1; k < g + 2; k++) a += c[k] / (x + k)
  const t = x + g + 0.5
  return Math.sqrt(2 * Math.PI) * Math.pow(t, x + 0.5) * Math.exp(-t) * a
}

/** Factorielle : exacte pour un entier (5! = 120 sans arrondi), Γ(v + 1) sinon. */
function factorielle(v: number): number {
  // Γ n'est pas definie aux entiers negatifs : (-1)! n'existe pas.
  if (Number.isInteger(v) && v < 0) return NaN
  if (Number.isInteger(v) && v <= 170) {
    let r = 1
    for (let k = 2; k <= v; k++) r *= k
    return r
  }
  return gamma(v + 1)
}
const PLUS_OU_MOINS = car(0xb1)
const ENSEMBLE_VIDE = car(0x2205)
// « Ø » ou « ø », la lettre barree du clavier du telephone, pour l'ensemble
// vide (bilan de l'etape 12) : lue comme ∅ dans les solutions et les intervalles.
const LETTRE_BARREE = new RegExp(`[${car(0xd8)}${car(0xf8)}]`, 'g')
const INFERIEUR_OU_EGAL = [car(0x2264), car(0x2a7d)]
const SUPERIEUR_OU_EGAL = [car(0x2265), car(0x2a7e)]
const EXPOSANT_PARTOUT = new RegExp(`${MOINS_EXPOSANT}?[${CHIFFRES_EXPOSANTS.join('')}]+`, 'g')

/** Ecriture ramenee a l'ASCII, sans espace : * pour fois, ^ pour l'exposant, √ pour la racine. */
function texteAlgebrique(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(DIACRITIQUES, '')
    .replace(MOINS_VARIANTS, '-')
    // En algebre, un exposant suit aussi une lettre : x² est un carre.
    .replace(EXPOSANT_PARTOUT, (bloc) =>
      '^' +
      [...bloc].map((c) => (c === MOINS_EXPOSANT ? '-' : String(CHIFFRES_EXPOSANTS.indexOf(c)))).join(''),
    )
    .replace(/\*\*/g, '^')
    .replace(AUTRES_FOIS, '*')
    .replace(new RegExp(FOIS, 'g'), '*')
    .replace(DIVISE, '/')
    .replace(/racine\s*(carree\s*)?(de\s*)?/g, RACINE)
    // « sqrt(29) », ecrit comme sur une calculatrice (releve au lot M5, etape 8).
    .replace(/sqrt\s*/g, RACINE)
    // « 36pi » : π tape en lettres (etape 8), jamais au milieu d'un mot.
    .replace(/(?<![a-z])pi(?![a-z])/g, PI)
    // Crochets ecrits comme au college : « (x − 2)[3x + 4] » (releve en
    // relecture de l'etape 7, lot L5).
    .replace(/\[/g, '(')
    .replace(/\]/g, ')')
    // « x => 7 », « x =< 2 » : l'ordre inverse, frequent au clavier.
    .replace(/=>/g, '>=')
    .replace(/=</g, '<=')
    .replace(ESPACES_SPECIALES, ' ')
    .replace(/\s+/g, '')
    .replace(/(?<=\d),(?=\d)/g, '.')
}

/**
 * Arbre d'une expression, ou null si l'ecriture n'est pas lisible. Une lettre
 * absente de `variables` refuse l'ecriture, sauf x qui se lit alors comme le
 * signe fois (calcul numerique : « (7 + 5) x 3 »).
 */
function lireExpression(texte: string, variables: string[]): Noeud | null {
  // Un nom de fonction fait entierement de lettres de l'expression reste un
  // produit : avec les lettres t, a et n, « tan » vaut t × a × n.
  let avecFonctions = texte
  for (const f of FONCTIONS) {
    if (![...f.nom].every((l) => variables.includes(l))) avecFonctions = avecFonctions.split(f.nom).join(f.signe)
  }
  const s = variables.includes('x') ? avecFonctions : avecFonctions.replace(/x/g, '*')
  // e est la constante d'Euler, sauf si c'est une lettre de l'expression.
  const constanteE = !variables.includes('e')
  const fonctionDe = (c: string | undefined) => FONCTIONS.find((f) => f.signe === c)
  let i = 0
  const voir = (): string | undefined => s[i]
  const debutFacteur = (c: string | undefined) =>
    c !== undefined &&
    (/[\d(]/.test(c) ||
      c === RACINE ||
      c === PI ||
      (constanteE && c === 'e') ||
      fonctionDe(c) !== undefined ||
      variables.includes(c))

  function primaire(): Noeud | null {
    const c = voir()
    if (c === undefined) return null
    // π est une constante, pas une lettre a declarer : « 36π », « 2πr » (etape 8).
    if (c === PI) {
      i += 1
      return { t: 'num', v: Math.PI, nom: 'pi' }
    }
    if (constanteE && c === 'e') {
      i += 1
      return { t: 'num', v: Math.E, nom: 'e' }
    }
    const fonction = fonctionDe(c)
    if (fonction) {
      // « ln x », « ln(2x) », « e^x » : l'argument se lit comme celui de √.
      i += 1
      const e = puissance()
      return e ? { t: 'fn', f: fonction.nom, e } : null
    }
    if (/\d/.test(c)) {
      const m = /^\d+(?:\.\d+)?/.exec(s.slice(i)) as RegExpExecArray
      i += m[0].length
      return { t: 'num', v: Number(m[0]) }
    }
    if (c === '(') {
      i += 1
      const e = somme()
      if (e === null || voir() !== ')') return null
      i += 1
      return e
    }
    if (c === RACINE) {
      i += 1
      const e = puissance()
      return e ? { t: 'racine', e } : null
    }
    if (variables.includes(c)) {
      i += 1
      return { t: 'var', nom: c }
    }
    return null
  }

  function puissance(): Noeud | null {
    let base = primaire()
    // « n! », « (n + 1)! » : la factorielle se lit avant l'exposant.
    while (base && voir() === '!') {
      i += 1
      base = { t: '!', e: base }
    }
    if (!base || voir() !== '^') return base
    i += 1
    let negatif = false
    if (voir() === '-') {
      negatif = true
      i += 1
    }
    const exposant = primaire()
    if (!exposant) return null
    return { t: '^', g: base, d: negatif ? { t: 'neg', e: exposant } : exposant }
  }

  function unaire(): Noeud | null {
    if (voir() === '-') {
      i += 1
      const e = unaire()
      return e ? { t: 'neg', e } : null
    }
    if (voir() === '+') {
      i += 1
      return unaire()
    }
    return puissance()
  }

  function produit(): Noeud | null {
    let g = unaire()
    while (g) {
      const c = voir()
      if (c === '*' || c === '/') {
        i += 1
        const d = unaire()
        if (!d) return null
        g = { t: c, g, d }
      } else if (debutFacteur(c)) {
        // « x2 », « (x+1)2 » : un chiffre colle apres une lettre ou une
        // parenthese est ambigu. Refuse, jamais devine.
        if (/\d/.test(c as string)) return null
        const d = puissance()
        if (!d) return null
        g = { t: '*', g, d }
      } else {
        return g
      }
    }
    return null
  }

  function somme(): Noeud | null {
    let g = produit()
    while (g && (voir() === '+' || voir() === '-')) {
      const op = voir() as '+' | '-'
      i += 1
      const d = produit()
      if (!d) return null
      g = { t: op, g, d }
    }
    return g
  }

  const arbre = somme()
  return arbre && i === s.length ? arbre : null
}

function evaluer(n: Noeud, valeurs: Record<string, number>): number {
  switch (n.t) {
    case 'num':
      return n.v
    case 'var':
      return valeurs[n.nom]
    case 'neg':
      return -evaluer(n.e, valeurs)
    case 'racine':
      return Math.sqrt(evaluer(n.e, valeurs))
    case 'fn': {
      const f = FONCTIONS.find((g) => g.nom === n.f) as (typeof FONCTIONS)[number]
      return f.calcul(evaluer(n.e, valeurs))
    }
    case '!':
      return factorielle(evaluer(n.e, valeurs))
    case '+':
      return evaluer(n.g, valeurs) + evaluer(n.d, valeurs)
    case '-':
      return evaluer(n.g, valeurs) - evaluer(n.d, valeurs)
    case '*':
      return evaluer(n.g, valeurs) * evaluer(n.d, valeurs)
    case '/':
      return evaluer(n.g, valeurs) / evaluer(n.d, valeurs)
    case '^':
      return Math.pow(evaluer(n.g, valeurs), evaluer(n.d, valeurs))
  }
}

function egaux(a: number, b: number, tolerance = 0): boolean {
  // Un infini n'egale que lui-meme : la marge relative ci-dessous deviendrait infinie.
  if (!Number.isFinite(a) || !Number.isFinite(b)) return a === b
  return Math.abs(a - b) <= tolerance + 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))
}

/** Valeurs d'essai : ni 0 ni 1 seuls, pour ne pas confondre x et x², ni 2x et x + 2. */
const POINTS = [-3, -1.5, -0.5, 0.25, 1, 2, 3.5, 7]

/** Meme valeur partout (au signe pres si `signe` vaut -1). */
function equivalentes(a: Noeud, b: Noeud, variables: string[], signe = 1): boolean {
  let essais = 0
  for (let k = 0; k < POINTS.length; k++) {
    const valeurs: Record<string, number> = {}
    variables.forEach((v, j) => {
      valeurs[v] = POINTS[(k + 3 * j) % POINTS.length] + 0.37 * j
    })
    const va = evaluer(a, valeurs)
    const vb = signe * evaluer(b, valeurs)
    // Un point ou l'une des ecritures n'est pas definie ne tranche pas :
    // (n + 1)! et (n + 1) × n! different en n = -1, ou (-1)! n'existe pas
    // (lycee, L0b). Il faut toujours quatre points ou les deux se calculent.
    if (!Number.isFinite(va) || !Number.isFinite(vb)) continue
    if (!egaux(va, vb)) return false
    essais += 1
  }
  return essais >= 4
}

function lettresDe(n: Noeud): Set<string> {
  switch (n.t) {
    case 'num':
      return new Set()
    case 'var':
      return new Set([n.nom])
    case 'neg':
    case 'racine':
    case 'fn':
    case '!':
      return lettresDe(n.e)
    default:
      return new Set([...lettresDe(n.g), ...lettresDe(n.d)])
  }
}

function nombresDe(n: Noeud): number[] {
  switch (n.t) {
    case 'num':
      return [n.v]
    case 'var':
      return []
    case 'neg':
    case 'racine':
    case 'fn':
    case '!':
      return nombresDe(n.e)
    default:
      return [...nombresDe(n.g), ...nombresDe(n.d)]
  }
}

/** Termes d'une somme, avec leur signe : 2x − (−3) donne [+2x, −(−3)]. */
function termes(n: Noeud, signe = 1, sortie: { signe: number; n: Noeud }[] = []) {
  if (n.t === '+') {
    termes(n.g, signe, sortie)
    termes(n.d, signe, sortie)
  } else if (n.t === '-') {
    termes(n.g, signe, sortie)
    termes(n.d, -signe, sortie)
  } else if (n.t === 'neg') {
    termes(n.e, -signe, sortie)
  } else {
    sortie.push({ signe, n })
  }
  return sortie
}

/** Facteurs d'un produit ; le signe ne compte pas dans sa structure (−2x a pour facteurs 2 et x). */
function facteurs(n: Noeud): Noeud[] {
  if (n.t === 'neg') return facteurs(n.e)
  return n.t === '*' ? [...facteurs(n.g), ...facteurs(n.d)] : [n]
}

const estNombre = (n: Noeud) => n.t === 'num' || (n.t === '/' && n.g.t === 'num' && n.d.t === 'num')

/**
 * Signature d'un monome reduit (« x^2 », « x^1*y^1 », « 1 » pour une
 * constante), ou null : deux coefficients (3 × 2x), une lettre repetee (x × x),
 * une parenthese.
 */
function monome(n: Noeud): string | null {
  let coefficients = 0
  const puissances = new Map<string, number>()
  const ajouter = (lettre: string, exposant: number) => {
    if (puissances.has(lettre)) return false
    puissances.set(lettre, exposant)
    return true
  }
  for (const f of facteurs(n)) {
    if (estNombre(f)) {
      coefficients += 1
    } else if (f.t === 'var') {
      if (!ajouter(f.nom, 1)) return null
    } else if (f.t === '^' && f.g.t === 'var' && f.d.t === 'num' && Number.isInteger(f.d.v)) {
      if (!ajouter(f.g.nom, f.d.v)) return null
    } else if (f.t === '/' && f.d.t === 'num' && monome(f.g) !== null && monome(f.g) !== '1') {
      // « x/2 », « 3x/4 » : un coefficient ecrit en diviseur.
      coefficients += 1
      for (const [lettre, exposant] of monome(f.g)!.split('*').map((p) => p.split('^'))) {
        if (!ajouter(lettre, Number(exposant))) return null
      }
    } else {
      return null
    }
  }
  if (coefficients > 1) return null
  return (
    [...puissances.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([lettre, exposant]) => `${lettre}^${exposant}`)
      .join('*') || '1'
  )
}

/**
 * Une somme ecrite a plat : aucune somme entre parentheses derriere un signe
 * (« x − (3 − x) », « −(x − 3) », « x + (2 + x) »). Le controle porte sur
 * l'expression lue et non sur le texte : « (x + 9) » ou « (−24)x² » sont des
 * ecritures reduites (releve en relecture de l'etape 7, lot L3).
 */
function aPlat(n: Noeud): boolean {
  const somme = (e: Noeud) => e.t === '+' || e.t === '-'
  if (n.t === 'neg') return !somme(n.e) && aPlat(n.e)
  if (n.t === '+' || n.t === '-') return !somme(n.d) && aPlat(n.g) && aPlat(n.d)
  return true
}

/**
 * Signature d'un terme reduit qui contient √k, π, e^k ou ln k (1re, releve au
 * lot R4) : « 2e^2 » donne « e^2 », « 3√2/2 » donne « √2 ». Null si le terme se
 * reduit encore : √8, √2 × √3, e^2 × e^3, e^(3 − 1), e^0, 2 × 3π.
 */
function termeIrrationnel(n: Noeud): string | null {
  let coefficients = 0
  const atomes = new Map<string, string>()
  const ajouter = (famille: string, cle: string) => {
    if (atomes.has(famille)) return false
    atomes.set(famille, cle)
    return true
  }
  const lire = (f: Noeud, enBas: boolean): boolean => {
    if (f.t === '/') {
      // « 3√2/2 » n'a qu'un coefficient, la fraction 3/2. Pas de lettre en bas.
      const avant = coefficients
      if (lettresDe(f.d).size > 0) return false
      if (!facteurs(f.g).every((x) => lire(x, enBas))) return false
      const haut = coefficients - avant
      coefficients = 0
      if (!facteurs(f.d).every((x) => lire(x, !enBas))) return false
      if (haut > 1 || coefficients > 1) return false
      coefficients = avant + Math.max(haut, coefficients)
      return true
    }
    const place = enBas ? '/' : ''
    if (f.t === 'num' && !f.nom) {
      coefficients += 1
      return true
    }
    if (f.t === 'num') return ajouter(f.nom as string, `${place}${f.nom}^1`)
    if (f.t === 'var') return ajouter(f.nom, `${f.nom}^1`)
    if (f.t === 'racine') {
      if (f.e.t !== 'num' || f.e.nom || !Number.isInteger(f.e.v) || f.e.v < 2) return false
      for (let k = 2; k * k <= f.e.v; k++) if (f.e.v % (k * k) === 0) return false
      return ajouter('racine', `${place}${RACINE}${f.e.v}`)
    }
    if (f.t === '^' && f.g.t === 'var' && f.d.t === 'num' && Number.isInteger(f.d.v)) {
      return ajouter(f.g.nom, `${f.g.nom}^${f.d.v}`)
    }
    if (f.t === '^' && f.g.t === 'num' && f.g.nom === 'pi' && f.d.t === 'num' && Number.isInteger(f.d.v)) {
      return ajouter('pi', `${place}pi^${f.d.v}`)
    }
    const exposant = f.t === '^' && f.g.t === 'num' && f.g.nom === 'e' ? f.d : f.t === 'fn' && f.f === 'exp' ? f.e : null
    const argument = exposant ?? (f.t === 'fn' && f.f === 'ln' ? f.e : null)
    if (!argument || lettresDe(argument).size > 0 || !formeReduite(argument)) return false
    const v = evaluer(argument, {})
    if (exposant) return v !== 0 && ajouter('e', `${place}e^${v}`)
    // ln 1 et ln e se calculent.
    return v > 0 && v !== 1 && v !== Math.E && ajouter('ln', `${place}ln${v}`)
  }
  if (!facteurs(n).every((f) => lire(f, false)) || coefficients > 1) return null
  return [...atomes.values()].sort().join('*') || '1'
}

/** Somme a plat de termes distincts, √k, π, e^k et ln k compris ; « (1 + √5)/2 » aussi. */
function reduiteAvecIrrationnels(n: Noeud): boolean {
  let e = n
  while (e.t === 'neg') e = e.e
  if (e.t === '/' && e.d.t === 'num' && !e.d.nom && lettresDe(e.g).size === 0) {
    // « (1 + √5)/2 », « -(1 + √5)/2 ». « (1 + 2)/2 » se calcule : refuse par
    // les deux termes de meme signature.
    let haut = e.g
    while (haut.t === 'neg') haut = haut.e
    if (haut.t === '+' || haut.t === '-') return reduiteAvecIrrationnels(haut)
  }
  if (!aPlat(n)) return false
  const signatures = termes(n).map(({ n: terme }) => termeIrrationnel(terme))
  return !signatures.includes(null) && new Set(signatures).size === signatures.length
}

/**
 * Forme reduite (ou developpee) : une somme a plat de monomes distincts. La
 * seconde lecture ne fait qu'ajouter des ecritures : rien de ce qui etait
 * accepte avant elle n'est refuse.
 */
function formeReduite(n: Noeud): boolean {
  return reduiteEnMonomes(n) || reduiteAvecIrrationnels(n)
}

function reduiteEnMonomes(n: Noeud): boolean {
  if (!aPlat(n)) return false
  const vus = new Set<string>()
  for (const { n: terme } of termes(n)) {
    const signature = monome(terme)
    if (signature === null || vus.has(signature)) return false
    vus.add(signature)
  }
  return true
}

/**
 * Coefficients entiers d'un polynome d'une lettre (degre 6 au plus), du terme
 * constant au plus haut degre, ou null s'ils ne sont pas tous entiers. Calcules
 * par interpolation en 0, 1, ..., 6 (systeme de Vandermonde).
 */
function coefficientsEntiers(n: Noeud, lettre: string): number[] | null {
  const taille = 7
  const lignes = Array.from({ length: taille }, (_, k) => {
    const ligne = Array.from({ length: taille }, (_, j) => k ** j)
    ligne.push(evaluer(n, { [lettre]: k }))
    return ligne
  })
  for (let c = 0; c < taille; c++) {
    let pivot = c
    for (let l = c + 1; l < taille; l++) if (Math.abs(lignes[l][c]) > Math.abs(lignes[pivot][c])) pivot = l
    ;[lignes[c], lignes[pivot]] = [lignes[pivot], lignes[c]]
    for (let l = 0; l < taille; l++) {
      if (l === c) continue
      const r = lignes[l][c] / lignes[c][c]
      for (let j = c; j <= taille; j++) lignes[l][j] -= r * lignes[c][j]
    }
  }
  const coefficients = lignes.map((ligne, c) => ligne[taille] / ligne[c])
  if (coefficients.some((x) => !Number.isFinite(x) || Math.abs(x - Math.round(x)) > 1e-6)) return null
  return coefficients.map((x) => Math.round(x))
}

function pgcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : pgcd(b, a % b)
}

/**
 * Un facteur a plusieurs termes qui se factorise encore : ses coefficients ont
 * un diviseur commun (2x + 6), ou la lettre est commune a tous ses termes
 * (2x² − 3x). « Factoriser » au college veut la factorisation complete :
 * « 3(2x² − 3x) » et « 1(2x + 6) » ne sont pas acceptes (releve par les
 * redacteurs de l'etape 7).
 */
function encoreFactorisable(f: Noeud): boolean {
  const lettres = [...lettresDe(f)]
  if (lettres.length !== 1) return false
  const c = coefficientsEntiers(f, lettres[0])
  if (!c) return false
  const nonNuls = c.filter((x) => x !== 0)
  if (nonNuls.length < 2) return false
  if (nonNuls.reduce(pgcd) > 1 || c[0] === 0) return true
  // Une racine rationnelle p/q (p divise le terme constant, q le coefficient
  // dominant) laisse un facteur du premier degre : « x² − 36 » se factorise
  // encore en (x − 6)(x + 6) (releve par le redacteur des super exercices de
  // l'etape 7, lot L7c). « x² + 1 » ou « x² − 2 » restent acceptes.
  const degre = c.length - 1 - [...c].reverse().findIndex((x) => x !== 0)
  if (degre < 2) return false
  const diviseurs = (n: number) => {
    const d: number[] = []
    for (let k = 1; k <= Math.abs(n); k++) if (n % k === 0) d.push(k)
    return d
  }
  const valeur = (x: number) => c.reduce((s, ck, k) => s + ck * x ** k, 0)
  for (const p of diviseurs(c[0])) {
    for (const q of diviseurs(c[degre])) {
      for (const signe of [1, -1]) {
        if (Math.abs(valeur((signe * p) / q)) < 1e-9) return true
      }
    }
  }
  return false
}

/** Une somme de monomes distincts (ou un seul terme) : « x + 3 − 5 » ne l'est pas. */
function termesReduits(n: Noeud): boolean {
  const vus = new Set<string>()
  for (const { n: terme } of termes(n)) {
    const signature = monome(terme)
    if (signature === null || vus.has(signature)) return false
    vus.add(signature)
  }
  return true
}

/**
 * Forme factorisee : un produit (ou une puissance) dont un facteur contient
 * une lettre, factorise completement, chaque facteur reduit. Un facteur 1 ne
 * compte pas : « 1(16x² − 9) » n'est pas une factorisation (releve par les
 * redacteurs de l'etape 7), pas plus que « (x + 3 − 5)(x + 3 + 5) ».
 */
function formeFactorisee(n: Noeud): boolean {
  let e = n
  while (e.t === 'neg') e = e.e
  const reduit = (f: Noeud) => termesReduits(f)
  if (e.t === '^') return lettresDe(e.g).size > 0 && reduit(e.g) && !encoreFactorisable(e.g)
  if (e.t !== '*') return false
  const fs = facteurs(e).filter((f) => !(f.t === 'num' && f.v === 1))
  if (fs.length < 2 && !(fs.length === 1 && fs[0].t === '^')) return false
  return fs.some((f) => lettresDe(f).size > 0) && fs.every(reduit) && !fs.some(encoreFactorisable)
}

const OPERATEURS_INEGALITE: [string[], string][] = [
  [['>=', ...SUPERIEUR_OU_EGAL], '>='],
  [['<=', ...INFERIEUR_OU_EGAL], '<='],
  [['>'], '>'],
  [['<'], '<'],
]
const SENS_INVERSE: Record<string, string> = { '>=': '<=', '<=': '>=', '>': '<', '<': '>' }

/** « x ≥ 4 », « 4 <= x » : la lettre, le sens ramene a « lettre a gauche », la borne. */
function lireInegalite(texte: string, variables: string[]): { lettre: string; op: string; borne: number } | null {
  for (const [ecritures, op] of OPERATEURS_INEGALITE) {
    for (const ecriture of ecritures) {
      const morceaux = texte.split(ecriture)
      if (morceaux.length !== 2) continue
      const [g, d] = morceaux.map((m) => lireExpression(m, variables))
      if (!g || !d) return null
      if (g.t === 'var' && lettresDe(d).size === 0) return { lettre: g.nom, op, borne: evaluer(d, {}) }
      if (d.t === 'var' && lettresDe(g).size === 0) return { lettre: d.nom, op: SENS_INVERSE[op], borne: evaluer(g, {}) }
      return null
    }
  }
  return null
}

/**
 * « a ± b » et « (a ± b)/c » (texte deja normalise, sans espaces) : les deux
 * valeurs, ou null si le morceau n'a pas cette forme. « ±7 » seul reste lu
 * par lireSolutions.
 */
function deuxValeurs(morceau: string): number[] | null {
  const i = morceau.indexOf(PLUS_OU_MOINS)
  if (i <= 0) return null
  const quotient = morceau.match(new RegExp(`^\\((.+)${PLUS_OU_MOINS}(.+)\\)/(.+)$`))
  const [a, b, c] = quotient ? [quotient[1], quotient[2], quotient[3]] : [morceau.slice(0, i), morceau.slice(i + 1), '1']
  const [na, nb, nc] = [a, b, c].map((x) => lireExpression(x, []))
  if (!na || !nb || !nc) return null
  const [va, vb, vc] = [na, nb, nc].map((n) => evaluer(n, {}))
  if (![va, vb, vc].every(Number.isFinite) || vc === 0) return null
  return [(va - vb) / vc, (va + vb) / vc]
}

/** « 3 ; -5/2 », « x = 3 ou x = -2,5 », « ±7 », « 1 ± √5 », « aucune solution » : les valeurs, triees. */
function lireSolutions(texte: string): number[] | null {
  texte = texte.replace(LETTRE_BARREE, ENSEMBLE_VIDE)
  if (/^(aucunesolution|pasdesolution|aucune|s=)?$/.test(texte.replace(ENSEMBLE_VIDE, '').replace(/[{}]/g, ''))) {
    return texte.length > 0 ? [] : null
  }
  // « S = {−5 ; 3/2} » : l'ensemble des solutions ecrit comme en 3e (releve
  // en relecture de l'etape 7, lot L6).
  texte = texte.replace(/^s=/, '').replace(/^\{(.*)\}$/, '$1')
  const valeurs: number[] = []
  for (let morceau of texte.split(/;|et|ou|,/)) {
    // « x = 3 », et en geometrie « hp = √29 » ou « hp ≈ 5,4 » (etape 8).
    morceau = morceau.replace(new RegExp(`^[a-z]{1,2}[=${ENVIRON}]`), '')
    if (morceau === '') return null
    // Etape 15 (1re, arbitrage 18) : « 1 ± √5 » et « (1 ± √5)/2 », les deux
    // racines d'un trinome ecrites d'un coup.
    const pm = deuxValeurs(morceau)
    if (pm) {
      valeurs.push(...pm)
      continue
    }
    let double = false
    if (morceau.startsWith(PLUS_OU_MOINS)) {
      double = true
      morceau = morceau.slice(1)
    }
    const n = lireExpression(morceau, [])
    if (!n) return null
    const v = evaluer(n, {})
    if (!Number.isFinite(v)) return null
    valeurs.push(v)
    if (double) valeurs.push(-v)
  }
  return valeurs.sort((a, b) => a - b)
}

/**
 * « P = 6x » pour une formule de perimetre : le nom de la grandeur, ecrit
 * comme en 6e (P = 2 × (L + l)), est retire avant la lecture d'une
 * expression (releve en relecture de l'etape 7, lot L1). Pas pour une
 * equation ni une inegalite, et jamais quand le nom est une lettre de
 * l'expression : « x = 6x » reste refuse.
 *
 * Etape 9 (fonctions, 3e) : « f(x) = 2x + 3 » et « x ↦ 2x + 3 », ecritures
 * du cours, sont lues comme « 2x + 3 », a condition que la lettre entre
 * parentheses ou devant la fleche soit une variable de l'expression :
 * « f(t) = 2x + 3 » reste refuse.
 */
function sansNom(raw: string, forme: FormeAttendue, variables: string[]): string {
  if (forme === 'equation' || forme === 'inegalite' || forme === 'solutions') return raw
  if (forme === 'intervalle' || forme === 'coordonnees') return raw
  // Lycee : « f'(x) = », « F(x) = » (primes comprises) et « u_n = », « u_{n+1} »
  // Prime typographique ′ comprise : copiee depuis un enonce rendu (relecture R3, etape 15).
  // non : seul l'indice simple, lettre de l'expression, est retire.
  const suite = raw.match(/^\s*\p{L}\s*_\s*\{?\s*(\p{L})\s*\}?\s*=\s*([^=]+)$/u)
  if (suite) return variables.includes(suite[1].toLowerCase()) ? suite[2] : raw
  const fonction =
    raw.match(/^\s*\p{L}['’′″]*\s*\(\s*(\p{L})\s*\)\s*=\s*([^=]+)$/u) ??
    raw.match(/^\s*(\p{L})\s*(?:↦|→|\|->|->)\s*([^=]+)$/u)
  if (fonction) return variables.includes(fonction[1].toLowerCase()) ? fonction[2] : raw
  const m = raw.match(/^\s*(\p{L}+)\s*=\s*([^=]+)$/u)
  if (!m || variables.includes(m[1].toLowerCase())) return raw
  return m[2]
}

/** Une equation deja resolue : une lettre seule d'un cote, un nombre de l'autre. */
function resolue(g: Noeud, d: Noeud): boolean {
  const seule = (n: Noeud) => n.t === 'var'
  const nombre = (n: Noeud) => lettresDe(n).size === 0
  return (seule(g) && nombre(d)) || (seule(d) && nombre(g))
}

/**
 * « 2x + 4 € » pour une expression en euros : l'unite attendue, tapee a la fin,
 * est retiree avant la lecture (releve par les redacteurs de l'etape 7). Une
 * autre unite reste, et l'expression devient illisible : refusee.
 */
function sansUnite(raw: string, unit: string | null | undefined): string {
  if (!unit) return raw
  const texte = texteAlgebrique(raw)
  const formes = [...formesUnite(unit)].sort((a, b) => b.length - a.length)
  for (const forme of formes) {
    if (forme && texte.endsWith(forme) && texte.length > forme.length) return texte.slice(0, -forme.length)
  }
  return raw
}

// =============================================================================
// Lycee (sprint L0b) : infini, intervalles, coordonnees
// =============================================================================

/** Ecriture ramenee a l'ASCII pour l'infini, les intervalles et les coordonnees. */
function texteLycee(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(DIACRITIQUES, '')
    .replace(MOINS_VARIANTS, '-')
    .replace(/[’‘`]/g, "'")
    .replace(ESPACES_SPECIALES, ' ')
    // « plus l'infini », « +infini », « +inf », « + ∞ » : tous valent +∞.
    .replace(/\b(plus|moins)\s*l'?\s*infini/g, (_, signe) => (signe === 'plus' ? '+' : '-') + INFINI)
    .replace(/infini|\binf\b/g, INFINI)
    .replace(/\s+/g, '')
}

/** +1 pour +∞ (ou ∞ seul, ecriture frequente), -1 pour -∞, null sinon. */
function signeInfini(texte: string): 1 | -1 | null {
  if (texte === INFINI || texte === '+' + INFINI) return 1
  if (texte === '-' + INFINI) return -1
  return null
}

/** Valeur d'une borne ou d'une coordonnee : ±∞, ou une expression sans lettre. */
function valeurDe(texte: string): number | null {
  const infini = signeInfini(texte)
  if (infini !== null) return infini * Infinity
  const n = lireExpression(texteAlgebrique(texte), [])
  if (!n) return null
  const v = evaluer(n, {})
  return Number.isFinite(v) ? v : null
}

/**
 * « 2 ; 5 », « 2,5 ; 3 », « 2, 5 » : deux morceaux ou plus. Le point-virgule
 * separe toujours ; sans lui, la virgule separe, comme sur les calculatrices,
 * et un decimal s'ecrit alors avec un point.
 */
function morceaux(texte: string): string[] {
  return texte.includes(';') ? texte.split(';') : texte.split(',')
}

interface Intervalle {
  gauche: number
  droite: number
  gaucheFermee: boolean
  droiteFermee: boolean
}

/**
 * « ]-∞ ; 3] ∪ [5 ; +∞[ », « x ∈ [2 ; 5[ », « S = ∅ », « ℝ » : la liste des
 * intervalles, triee. Null si l'ecriture n'est pas lisible, ou fausse en
 * elle-meme (crochet ferme sur l'infini, bornes dans le desordre).
 */
function lireIntervalles(raw: string): Intervalle[] | null {
  let texte = texteLycee(raw.replace(LETTRE_BARREE, ENSEMBLE_VIDE))
    .replace(new RegExp(`^[a-z](?:_?[a-z])?(?:=|${APPARTIENT})`), '')
    .replace(/^s=/, '')
  if (texte === ENSEMBLE_VIDE || texte === '{}' || texte === 'ensemblevide') return []
  if (texte === REELS || texte === 'r') texte = `]-${INFINI};+${INFINI}[`
  // « ∪ », ou la lettre u tapee entre deux crochets.
  const parties = texte.split(new RegExp(`${UNION}|(?<=[\\[\\]])u(?=[\\[\\]])`))
  const liste: Intervalle[] = []
  for (const partie of parties) {
    const m = /^([[\]])(.+)([[\]])$/.exec(partie)
    if (!m) return null
    const bornes = morceaux(m[2])
    if (bornes.length !== 2) return null
    const [gauche, droite] = bornes.map(valeurDe)
    if (gauche === null || droite === null || gauche >= droite) return null
    const intervalle = { gauche, droite, gaucheFermee: m[1] === '[', droiteFermee: m[3] === ']' }
    if ((intervalle.gaucheFermee && !Number.isFinite(gauche)) || (intervalle.droiteFermee && !Number.isFinite(droite))) {
      return null
    }
    liste.push(intervalle)
  }
  return liste.sort((a, b) => a.gauche - b.gauche)
}

/**
 * Deux bornes egales : la meme infinie, ou deux nombres proches. Jamais
 * `egaux` avec un infini : sa marge relative devient infinie, et 1 « valait »
 * -∞ (releve par l'essai 9 de fin de L0b, ]-∞ ; 1[ accepte pour ]1 ; +∞[).
 */
function memeBorne(a: number, b: number, tolerance: number): boolean {
  return Number.isFinite(a) && Number.isFinite(b) ? egaux(a, b, tolerance) : a === b
}

/**
 * « x = 9 ; y = -4 », « x = 9 et y = -4 », « y = -4 ; x = 9 », « x_A = 9 ;
 * y_A = -4 » : chaque coordonnee porte son nom (1re, releve au lot R5). Rendues
 * dans l'ordre x, y, z. Null si un nom manque, se repete ou change de point.
 */
function coordonneesNommees(texte: string): number[] | null {
  const parties = texte.replace(/^\((.*)\)$/, '$1').split(/(?:;|,|et)+(?=[xyz](?:_?[a-z])?=)/)
  const lues = parties.map((p) => /^([xyz])(?:_?([a-z]))?=([^=]+)$/.exec(p))
  if (lues.length < 2 || lues.some((m) => m === null || m[2] !== lues[0]?.[2])) return null
  const parNom = new Map(lues.map((m) => [m![1], valeurDe(m![3])]))
  const valeurs = ['x', 'y', 'z'].slice(0, lues.length).map((nom) => parNom.get(nom))
  return valeurs.every((v) => typeof v === 'number' && Number.isFinite(v)) ? (valeurs as number[]) : null
}

/**
 * « (2 ; -3) », « A(2 ; -3) », « A = (1/2 ; √3) », « u(1 ; 0 ; 2) » : les
 * coordonnees, dans l'ordre. Les crochets ou le nom du point sont facultatifs.
 */
function lireCoordonnees(raw: string): number[] | null {
  const brut = texteLycee(raw)
    // « u⃗(9 ; -4) » et « (x ; y) = (9 ; -4) » (1re, releve au lot R5).
    .split(FLECHE_VECTEUR)
    .join('')
    .replace(/^\(x[;,]y([;,]z)?\)=(?=\()/, '')
  const nommees = coordonneesNommees(brut)
  if (nommees) return nommees
  const texte = brut
    .replace(/^[a-z]{1,2}'?(?:=(?=\())?/, '')
    .replace(/^\((.*)\)$/, '$1')
  const valeurs = morceaux(texte).map(valeurDe)
  if (valeurs.length < 2 || valeurs.some((v) => v === null || !Number.isFinite(v))) return null
  return valeurs as number[]
}

/**
 * « cos(π/6) » pour √3/2, « e^0 » pour 1, « ln(1) » pour 0 : la correction les
 * evalue, donc l'enonce recopie passait pour la reponse (1re, releve au lot
 * R4). Une fonction n'est lue que si l'attendu, ou une ecriture de `accepted`,
 * en contient une de la meme famille : cos, sin et tan ensemble ; e, exp et ln
 * ensemble (« 2exp(2) » pour 2e², « ln(2e) » pour 1 + ln 2).
 */
function fonctionNonCalculee(saisie: string, attendus: string[], variables: string[]): boolean {
  const presente = (texte: string, noms: string[]) =>
    noms.some((nom) => ![...nom].every((l) => variables.includes(l)) && texte.includes(nom))
  const donne = texteAlgebrique(saisie)
  const voulus = attendus.map(texteAlgebrique)
  const trigo = ['cos', 'sin', 'tan']
  if (presente(donne, trigo) && !voulus.some((v) => presente(v, trigo))) return true
  // Dans l'attendu, tout e compte : au moindre doute, la saisie est lue.
  const exponentielle = presente(donne, ['exp', 'ln']) || (!variables.includes('e') && donne.includes('e^'))
  return exponentielle && !voulus.some((v) => /e|ln/.test(v))
}

/** La saisie `raw` repond-elle a l'attendu `attendu`, sous la forme demandee ? */
function algebreJuste(forme: FormeAttendue, attendu: string, raw: string, variables: string[], tolerance: number): boolean {
  if (forme === 'intervalle') {
    const a = lireIntervalles(raw)
    const b = lireIntervalles(attendu)
    return (
      a !== null &&
      b !== null &&
      a.length === b.length &&
      a.every(
        (x, k) =>
          memeBorne(x.gauche, b[k].gauche, tolerance) &&
          memeBorne(x.droite, b[k].droite, tolerance) &&
          x.gaucheFermee === b[k].gaucheFermee &&
          x.droiteFermee === b[k].droiteFermee,
      )
    )
  }

  if (forme === 'coordonnees') {
    const a = lireCoordonnees(raw)
    const b = lireCoordonnees(attendu)
    return a !== null && b !== null && a.length === b.length && a.every((v, k) => egaux(v, b[k], tolerance))
  }

  const donne = texteAlgebrique(raw)
  const voulu = texteAlgebrique(attendu)
  if (donne === '') return false

  if (forme === 'solutions') {
    // « 2, 4, 6 » : une virgule suivie d'une espace separe des issues (etape
    // 10) ; sans espace, « 2,5 » reste un decimal. Lue avant texteAlgebrique,
    // qui retire les espaces. « 1,2,3 » sans espace est aussi une liste : aucun
    // decimal n'a deux virgules (releve par la relecture de l'etape 10).
    const entiersAccoles = /^[\s{]*[-−]?\d+(?:,[-−]?\d+){2,}[\s}]*$/
    const enListe = (t: string) =>
      texteAlgebrique(entiersAccoles.test(t) ? t.replace(/,/g, ' ; ') : t.replace(/,\s+/g, ' ; '))
    const a = lireSolutions(enListe(raw))
    const b = lireSolutions(enListe(attendu))
    return a !== null && b !== null && a.length === b.length && a.every((v, k) => egaux(v, b[k], tolerance))
  }

  if (forme === 'inegalite') {
    const a = lireInegalite(donne, variables)
    const b = lireInegalite(voulu, variables)
    return a !== null && b !== null && a.lettre === b.lettre && a.op === b.op && egaux(a.borne, b.borne, tolerance)
  }

  if (forme === 'equation') {
    const [ag, ad, ...resteA] = donne.split('=')
    const [bg, bd, ...resteB] = voulu.split('=')
    if (resteA.length || resteB.length || ad === undefined || bd === undefined) return false
    const membres = [ag, ad, bg, bd].map((m) => lireExpression(m, variables))
    if (membres.some((m) => m === null)) return false
    const [g1, d1, g2, d2] = membres as Noeud[]
    // « x = 7 » a la meme difference que « x + 5 = 12 » : c'est la solution,
    // pas l'equation demandee (releve par les redacteurs de l'etape 7). Une
    // ecriture resolue n'est acceptee que si l'attendu l'est aussi.
    if (resolue(g1, d1) && !resolue(g2, d2)) return false
    const ecart1: Noeud = { t: '-', g: g1, d: d1 }
    const ecart2: Noeud = { t: '-', g: g2, d: d2 }
    // Meme equation, ou membres echanges : 42 = 3x + 15 vaut 3x + 15 = 42.
    return equivalentes(ecart1, ecart2, variables, 1) || equivalentes(ecart1, ecart2, variables, -1)
  }

  const a = lireExpression(donne, forme === 'meme_calcul' ? [] : variables)
  const b = lireExpression(voulu, forme === 'meme_calcul' ? [] : variables)
  if (!a || !b) return false

  if (forme === 'meme_calcul') {
    // Meme calcul : memes nombres, meme valeur, et un calcul (pas le resultat).
    const na = nombresDe(a).sort((x, y) => x - y)
    const nb = nombresDe(b).sort((x, y) => x - y)
    return (
      a.t !== 'num' &&
      na.length === nb.length &&
      na.every((v, k) => v === nb[k]) &&
      egaux(evaluer(a, {}), evaluer(b, {}))
    )
  }

  if (!equivalentes(a, b, variables)) return false
  if (forme === 'reduite' || forme === 'developpee') return formeReduite(a)
  if (forme === 'factorisee') return formeFactorisee(a)
  return true
}

/** Le verdict seul : juste ou faux. */
function estJuste(exercise: ExerciceACorriger, raw: string): boolean {
  const expectedValue = exercise.answer.value
  if (raw.trim() === '') return false

  switch (exercise.type) {
    case 'qcm':
      return raw === String(expectedValue)

    case 'vrai_faux':
      return (raw === 'true') === Boolean(expectedValue)

    case 'ordre':
      // Deux etapes independantes peuvent s'echanger : `accepted` liste les
      // autres ordres justes. Espaces et majuscules ne comptent pas.
      return [expectedValue, ...(exercise.answer.accepted ?? [])].some(
        (attendu) => suiteDeCles(String(attendu)) === suiteDeCles(raw),
      )

    case 'numerique': {
      // « n = 13 » pour « Que vaut n ? » : l'eleve recopie la lettre de
      // l'enonce (releve en relecture, etape 6). Seule une lettre isolee est
      // retiree, l'egalite d'un calcul n'est pas lue. En geometrie, le nom d'un
      // segment (deux majuscules) se recopie aussi, avec = ou ≈ : « KN = 20 »,
      // « SH ≈ 3,8 m » (releve au lot M5, etape 8).
      const saisie = raw.replace(PREFIXE_NOMME, '')
      const given = toNumber(saisie) ?? nombreAvecUnite(saisie, exercise.answer.unit)
      const target = toNumber(String(expectedValue))
      // « P(B) = 34 % » : le prefixe se retire aussi devant une ecriture de `accepted`.
      const ecritureAcceptee = matchesAccepted(exercise, raw) || (!saisie.includes('=') && matchesAccepted(exercise, saisie))
      if (given === null || target === null) return ecritureAcceptee
      // La tolerance du contenu est une borne incluse : le bruit des flottants
      // s'y ajoute, sans quoi 8,655 sort de 8,66 ± 0,005 et 8,665 y entre.
      const tolerance = (exercise.answer.tolerance ?? 0) + floatNoise(target)
      return Math.abs(given - target) <= tolerance || ecritureAcceptee
    }

    case 'texte':
    default: {
      // Une limite infinie : « +∞ », « plus l'infini », « +inf » (lycee).
      const infini = signeInfini(texteLycee(String(expectedValue)))
      if (infini !== null) return signeInfini(texteLycee(sansNom(raw, 'expression', []))) === infini
      const forme = exercise.answer.forme
      if (forme) {
        const variables = exercise.answer.variables ?? ['x']
        const saisie = sansUnite(sansNom(raw, forme, variables), exercise.answer.unit)
        const attendus = [expectedValue, ...(exercise.answer.accepted ?? [])].map(String)
        if (fonctionNonCalculee(saisie, attendus, variables)) return false
        return attendus.some((attendu) =>
          algebreJuste(forme, attendu, saisie, variables, exercise.answer.tolerance ?? 0),
        )
      }
      if (
        normalizeLoose(raw) === normalizeLoose(String(expectedValue)) ||
        matchesAccepted(exercise, raw)
      ) {
        return true
      }
      const fraction = fractionSignee(raw)
      if (fraction === null) return false
      return [expectedValue, ...(exercise.answer.accepted ?? [])].some(
        (attendue) => fractionSignee(String(attendue)) === fraction,
      )
    }
  }
}

export function checkAnswer(exercise: ExerciceACorriger, raw: string): Correction {
  const value = exercise.answer.value
  const chosen = exercise.type === 'qcm' ? exercise.choices?.find((c) => c.key === raw) : undefined
  return {
    isCorrect: estJuste(exercise, raw),
    expected: formatExpected(exercise),
    expectedKey:
      exercise.type === 'qcm'
        ? String(value)
        : exercise.type === 'ordre'
          ? suiteDeCles(String(value))
          : exercise.type === 'vrai_faux'
          ? String(Boolean(value))
          : null,
    misconception: chosen?.misconception ?? null,
    solutionSteps: exercise.solution_steps,
  }
}

/**
 * Marge minimale absorbant le bruit des flottants, et rien de plus.
 *
 * Une comparaison stricte comptait faux une reponse juste a cause de la
 * representation binaire : 3/4 saisi comme fraction donne 0.75 exactement, mais
 * une somme comme 0.1 + 0.2 ne vaut pas 0.3 en JavaScript. Cette marge est
 * volontairement minuscule : elle ne valide jamais une reponse arrondie. Une
 * tolerance pedagogique (accepter 0,33 pour un tiers) est une decision de
 * contenu et doit etre posee explicitement dans `answer.tolerance`.
 */
function floatNoise(target: number): number {
  return Math.max(Number.EPSILON, Math.abs(target) * 1e-9)
}

/** « C, a ,D » devient « c,a,d » : la suite des cles d'un exercice `ordre`. */
function suiteDeCles(raw: string): string {
  return raw.toLowerCase().replace(/\s+/g, '')
}

function matchesAccepted(exercise: ExerciceACorriger, raw: string): boolean {
  const accepted = exercise.answer.accepted ?? []
  return accepted.some((value) => normalizeLoose(String(value)) === normalizeLoose(raw))
}

/**
 * Espace fine insecable (U+202F) entre les tranches de trois chiffres de la
 * partie entiere, comme dans les enonces : « 1 000 000 » plutot que
 * « 1000000 » (releve en redaction, etape 6). Ecrite par son code.
 */
function milliers(nombre: string): string {
  const [entiere, decimale] = nombre.split('.')
  const signe = entiere.startsWith('-') ? '-' : ''
  const chiffres = entiere.replace('-', '')
  if (chiffres.length < 4) return nombre
  const groupe = chiffres.replace(/\B(?=(\d{3})+(?!\d))/g, String.fromCharCode(0x202f))
  return signe + groupe + (decimale !== undefined ? `.${decimale}` : '')
}

/** Reponse attendue en clair, pour l'ecran de correction. */
export function formatExpected(exercise: ExerciceACorriger): string {
  const value = exercise.answer.value

  if (exercise.type === 'vrai_faux') return value ? 'Vrai' : 'Faux'

  if (exercise.type === 'qcm') {
    const choice = exercise.choices?.find((c) => c.key === String(value))
    return choice?.text ?? String(value)
  }

  if (exercise.type === 'ordre') {
    return suiteDeCles(String(value))
      .split(',')
      .map((cle) => exercise.choices?.find((c) => c.key === cle)?.text ?? cle)
      .join(' → ')
  }

  const unit = exercise.answer.unit
  // Un nombre s'affiche a la francaise : 3.5 ecrit dans le contenu devient 3,5.
  // Sans cela, le corrige montrait « 3.5 » a un eleve a qui l'on apprend la
  // virgule (domaine D, nombres decimaux).
  // Un prix s'ecrit avec ses centimes : 3,90 €, pas 3,9 € (releve en relecture,
  // etape 3). Un prix entier reste sans decimales : 42 €. Un prix exact a plus
  // de deux decimales (3,125 €, prix unitaire) s'affiche entier : arrondi au
  // centime, le corrige montrait une autre valeur que la reponse juste
  // (releve par le relecteur 6e d'A11).
  const auCentime = typeof value === 'number' && Math.abs(value * 100 - Math.round(value * 100)) < 1e-9
  const prix = unit === '€' && typeof value === 'number' && !Number.isInteger(value) && auCentime
  const nombre = typeof value === 'number' ? (prix ? value.toFixed(2) : String(value)) : String(value)
  // Un negatif s'affiche avec le signe moins typographique, comme dans les
  // enonces : le trait d'union est trop court pour un eleve qui decouvre les
  // relatifs (etape 5). Ecrit par son code, invisible a la relecture.
  const shown =
    typeof value === 'number'
      ? milliers(nombre).replace('.', ',').replace(/^-/, String.fromCharCode(0x2212))
      : nombre
  // Le degre se colle au nombre (« 120° »), toutes les autres unites
  // s'en separent par une espace (« 12 cm »).
  if (unit === '°') return `${shown}°`
  return unit ? `${shown} ${unit}` : shown
}

// =============================================================================
// Recomposition depuis la base
// =============================================================================

/**
 * Ligne lue par l'Edge Function : content_exercises avec sa cle jointe
 * (migration 0005). La base range a part ce qui trahit la reponse.
 */
export interface LigneACorriger {
  type: ExerciceACorriger['type']
  choices: { key: string; text: string }[] | null
  content_exercise_keys: {
    answer: ReponseAttendue
    solution_steps: string[]
    misconceptions: Record<string, string | null>
  } | null
}

export function versExerciceACorriger(ligne: LigneACorriger): ExerciceACorriger | null {
  const cle = ligne.content_exercise_keys
  if (!cle) return null
  return {
    type: ligne.type,
    ...(ligne.choices
      ? {
          choices: ligne.choices.map((choix) => ({
            key: choix.key,
            text: choix.text,
            misconception: cle.misconceptions[choix.key] ?? null,
          })),
        }
      : {}),
    answer: cle.answer,
    solution_steps: cle.solution_steps,
  }
}
