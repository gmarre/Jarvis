// Planche des ecrans en six largeurs (sprint R5) : npm run ecrans.
// Configuration, largeurs et serveur : playwright.ecrans.config.cjs.
//
// Un projet par largeur ; dans chaque projet, cinq parcours (public, Lea 4e,
// eleve de CM1 neuf, professeur, parent) qui capturent chaque ecran en pleine
// page et le mesurent. Un ecran qui echoue est note dans les mesures, la suite
// continue : la planche doit sortir meme incomplete.
//
// Sortie : « Management de Projet/captures/R5/ » : <ecran>_<largeur>.png,
// mesures_<largeur>.json, mesures.json (toutes les largeurs) et index.html.

const fs = require('fs')
const path = require('path')
const { expect, test } = require('@playwright/test')

const DOSSIER = path.join(__dirname, '..', '..', 'Management de Projet', 'captures', 'R5')
const EXERCICES = path.join(__dirname, '..', '..', 'Spécifications DAG, Exos, Mindcards', 'content', 'exercices')
const CLE = 'racine.session.v2'
const LARGEURS = [360, 390, 768, 1024, 1366, 1920]

/** Mesures de cette largeur, ecrites a la fin du projet. */
const mesures = []

test.setTimeout(20 * 60_000)

// ---------------------------------------------------------------------------
// Mesures dans la page
// ---------------------------------------------------------------------------

/**
 * Tout se calcule dans le navigateur, sur l'ecran tel qu'il est rendu.
 * - defilement horizontal de la page ;
 * - elements qui sortent de l'ecran sans etre dans un conteneur qui defile ou
 *   coupe (un carrousel voulu n'est pas un defaut), le plus exterieur seulement ;
 * - cibles (liens, boutons, onglets, champs) visibles de moins de 44 px de haut ;
 * - texte de moins de 14 px, regroupe par taille ;
 * - etendue du texte dans main et plus large paragraphe (colonnes trop larges,
 *   vides immenses).
 */
function mesurerDansLaPage() {
  const vw = window.innerWidth
  const doc = document.documentElement
  const visible = (el) => {
    const s = getComputedStyle(el)
    if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false
    const r = el.getBoundingClientRect()
    return r.width > 1 && r.height > 1
  }
  const cache = new Map()
  const visibleEnChaine = (el) => {
    if (cache.has(el)) return cache.get(el)
    let ok = true
    for (let p = el; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p)
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) {
        ok = false
        break
      }
    }
    cache.set(el, ok)
    return ok
  }
  const texteDe = (el) =>
    (el.getAttribute('aria-label') || el.innerText || el.getAttribute('title') || el.getAttribute('placeholder') || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 70)
  const classeDe = (el) => (typeof el.className === 'string' ? el.className : el.getAttribute('class') || '').slice(0, 160)
  const decrire = (el) => {
    const r = el.getBoundingClientRect()
    return {
      balise: el.tagName.toLowerCase(),
      texte: texteDe(el),
      classe: classeDe(el),
      gauche: Math.round(r.left),
      droite: Math.round(r.right),
      largeur: Math.round(r.width),
      hauteur: Math.round(r.height),
    }
  }

  // Un ancetre qui coupe ou fait defiler, lui-meme dans l'ecran : l'element ne deborde pas de la page.
  const contenu = (el) => {
    for (let p = el.parentElement; p && p !== document.body && p !== doc; p = p.parentElement) {
      const s = getComputedStyle(p)
      if (s.overflowX !== 'visible' || (p instanceof SVGElement && p.tagName.toLowerCase() === 'svg')) {
        const r = p.getBoundingClientRect()
        if (r.right <= vw + 1 && r.left >= -1) return true
      }
    }
    return false
  }

  const tous = [...document.body.querySelectorAll('*')]
  const sortants = new Set()
  for (const el of tous) {
    if (['script', 'style', 'noscript', 'br'].includes(el.tagName.toLowerCase())) continue
    const r = el.getBoundingClientRect()
    if (r.width <= 1 || r.height <= 1) continue
    if (r.right <= vw + 1 && r.left >= -1) continue
    if (!visibleEnChaine(el) || contenu(el)) continue
    sortants.add(el)
  }
  const horsEcran = [...sortants].filter((el) => !sortants.has(el.parentElement)).slice(0, 25).map(decrire)

  const CIBLES =
    'a[href], button, [role="button"], [role="tab"], [role="radio"], [role="switch"], [role="checkbox"], [role="link"], input:not([type="hidden"]), select, textarea, summary'
  const petites = []
  for (const el of document.querySelectorAll(CIBLES)) {
    if (!visible(el) || !visibleEnChaine(el)) continue
    // Une case a cocher dans son label : c'est le label qu'on touche.
    if (el.tagName === 'INPUT' && ['checkbox', 'radio'].includes(el.type) && el.closest('label')) continue
    const r = el.getBoundingClientRect()
    if (r.height >= 44) continue
    const d = decrire(el)
    d.enLigne = getComputedStyle(el).display === 'inline'
    petites.push(d)
  }

  const parTaille = new Map()
  const marcheur = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  let gaucheTexte = Infinity
  let droiteTexte = -Infinity
  const main = document.querySelector('main') || document.body
  for (let n = marcheur.nextNode(); n; n = marcheur.nextNode()) {
    const t = n.textContent.replace(/\s+/g, ' ').trim()
    if (t.length < 2) continue
    const el = n.parentElement
    if (!el || el.closest('script, style, .katex-mathml, .sr-only')) continue
    if (!visibleEnChaine(el)) continue
    const plage = document.createRange()
    plage.selectNodeContents(n)
    const r = plage.getBoundingClientRect()
    if (r.width <= 1 || r.height <= 1) continue
    if (main.contains(el)) {
      gaucheTexte = Math.min(gaucheTexte, r.left)
      droiteTexte = Math.max(droiteTexte, r.right)
    }
    const taille = Math.round(parseFloat(getComputedStyle(el).fontSize) * 10) / 10
    if (taille >= 14) continue
    const cle = String(taille)
    const g = parTaille.get(cle) || { taille, nombre: 0, exemples: [] }
    g.nombre++
    if (g.exemples.length < 6 && !g.exemples.includes(t.slice(0, 50))) g.exemples.push(t.slice(0, 50))
    parTaille.set(cle, g)
  }
  const petitTexte = [...parTaille.values()].sort((a, b) => a.taille - b.taille)

  // La ligne de texte la plus longue a lire : paragraphes de plus de 80 signes.
  let paragraphe = null
  for (const p of main.querySelectorAll('p, li')) {
    const t = (p.innerText || '').trim()
    if (t.length < 80 || !visible(p)) continue
    const r = p.getBoundingClientRect()
    const taille = parseFloat(getComputedStyle(p).fontSize)
    const signes = Math.round(r.width / (taille * 0.5))
    if (!paragraphe || r.width > paragraphe.largeur) {
      paragraphe = { largeur: Math.round(r.width), taille, signesParLigne: signes, texte: t.slice(0, 60) }
    }
  }

  return {
    url: location.pathname + location.search,
    largeurFenetre: vw,
    largeurPage: doc.scrollWidth,
    hauteurPage: doc.scrollHeight,
    defilementHorizontal: doc.scrollWidth > vw,
    horsEcran,
    petitesCibles: petites.length,
    petitesCiblesDetail: petites.slice(0, 40),
    petitTexte,
    petitTexteTotal: petitTexte.reduce((s, g) => s + g.nombre, 0),
    texteDeA: Number.isFinite(gaucheTexte) ? [Math.round(gaucheTexte), Math.round(droiteTexte)] : null,
    paragrapheLePlusLarge: paragraphe,
  }
}

// ---------------------------------------------------------------------------
// Outils
// ---------------------------------------------------------------------------

let ordre = 0

/** Attendre que l'ecran soit pose : chargements a la demande, polices, animations. */
async function poser(page) {
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {})
  await page
    .waitForFunction(() => !document.body.innerText.includes('Ouverture de ton espace') && !document.querySelector('[aria-busy="true"]'), null, {
      timeout: 15_000,
    })
    .catch(() => {})
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(700)
}

/**
 * Une etape : preparer l'ecran, le capturer en pleine page, le mesurer.
 * Un echec est note et n'arrete pas le parcours.
 */
async function ecran(page, testInfo, id, legende, preparer, options = {}) {
  const tailleInitiale = page.viewportSize()
  const largeur = tailleInitiale.width
  const rang = ++ordre
  try {
    if (preparer) await preparer()
    await poser(page)
    const m = await page.evaluate(mesurerDansLaPage)
    fs.mkdirSync(DOSSIER, { recursive: true })
    const fichier = path.join(DOSSIER, `${id}_${largeur}.png`)
    if (options.fenetreHaute) {
      // La capture pleine page de Playwright casse le cadrage de la carte
      // mentale (transform NaN, carte vide sur l'image) alors qu'un vrai
      // redimensionnement la recadre bien (verifie a 1366, 1024 et 768 px).
      // On agrandit donc la fenetre a la hauteur de la page, comme un ecran tres haut.
      const taille = page.viewportSize()
      const hauteur = await page.evaluate(() => document.documentElement.scrollHeight)
      await page.setViewportSize({ width: taille.width, height: Math.max(hauteur, taille.height) })
      await attendreCarte(page)
      await page.screenshot({ path: fichier, animations: 'disabled' })
      await page.setViewportSize(taille)
    } else {
      await page.screenshot({ path: fichier, fullPage: true, animations: 'disabled' })
    }
    mesures.push({ id, legende, rang, largeur, ...m })
  } catch (e) {
    mesures.push({ id, legende, rang, largeur, erreur: String(e.message || e).replace(/\x1b\[[0-9;]*m/g, '').split('\n')[0].slice(0, 300) })
    // Fenetre rendue a sa taille, puis une capture de l'etat pour comprendre l'echec.
    await page.setViewportSize(tailleInitiale).catch(() => {})
    await page.screenshot({ path: path.join(DOSSIER, `${id}_${largeur}.png`), fullPage: true }).catch(() => {})
  }
}

/**
 * La carte mentale (markmap) se recadre en plusieurs temps : capturee trop
 * tot, elle parait vide ou coupee alors qu'elle finit par tenir (verifie a
 * 390 et 1366 px). On attend que son cadrage ne bouge plus.
 */
async function attendreCarte(page) {
  let avant = null
  await page.waitForTimeout(2500)
  for (let i = 0; i < 20; i++) {
    await page.waitForTimeout(400)
    const t = await page.evaluate(() => document.querySelector('svg.markmap > g, svg g')?.getAttribute('transform') ?? null)
    if (t && t === avant) return
    avant = t
  }
}

async function lea(page) {
  await page.goto('/connexion')
  await page.getByRole('button', { name: 'Élève de démonstration (Léa, 4e)' }).click()
  await expect(page).toHaveURL(/\/travail/, { timeout: 30_000 })
}

/** Inscription par email puis profil (meme chemin que les parcours e2e). */
async function inscription(page, { prenom, email, role }) {
  await page.goto('/connexion')
  if (role === 'parent') await page.getByRole('radio', { name: 'Parent' }).click()
  await page.getByLabel('Prénom').fill(prenom)
  await page.getByLabel('Nom', { exact: true }).fill('Martin')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Mot de passe', { exact: true }).fill('motdepasse-solide-42')
  await page.getByLabel('Confirme le mot de passe').fill('motdepasse-solide-42')
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
}

/** Exercices de la competence, reponses comprises, lus dans le contenu source. */
function exercicesDe(skillId) {
  const fichier = path.join(EXERCICES, skillId[0], `${skillId}.json`)
  return fs.existsSync(fichier) ? JSON.parse(fs.readFileSync(fichier, 'utf8')) : []
}

/** Morceau d'enonce reconnaissable a l'ecran : du texte sans formule ni gras. */
function empreinte(enonce) {
  const morceaux = enonce
    .replace(/\*\*/g, '')
    .split(/\$[^$]*\$|\n/)
    .map((m) => m.replace(/\s+/g, ' ').trim())
    .filter((m) => m.length >= 12)
    .sort((a, b) => b.length - a.length)
  return morceaux[0] ? morceaux[0].slice(0, 40) : null
}

/** Donne la bonne reponse a l'exercice affiche ; faux si on ne l'a pas reconnu. */
async function repondreJuste(page, skillId) {
  const texte = (await page.locator('body').innerText()).replace(/\s+/g, ' ')
  const exercice = exercicesDe(skillId).find((e) => {
    const m = empreinte(e.statement)
    return m && texte.includes(m)
  })
  if (!exercice) return false
  const valeur = exercice.answer.value
  if (exercice.type === 'qcm') {
    await page.evaluate((cle) => {
      const radio = [...document.querySelectorAll('[role="radiogroup"] [role="radio"]')].find(
        (b) => b.querySelector('span')?.textContent?.trim() === cle,
      )
      radio?.click()
    }, String(valeur))
  } else if (exercice.type === 'vrai_faux') {
    await page.getByRole('radio', { name: valeur === true || valeur === 'true' ? 'Vrai' : 'Faux', exact: true }).click()
  } else if (exercice.type === 'numerique' || exercice.type === 'texte') {
    await page.getByLabel('Ta réponse').fill(String(valeur))
  } else {
    return false
  }
  await page.getByRole('button', { name: 'Valider' }).click()
  await expect(page.getByText(/C'est juste|Pas encore\. La réponse était/)).toBeVisible()
  return true
}

/** Repondre faux a l'exercice affiche. */
async function repondreFaux(page) {
  await expect(page.getByRole('button', { name: 'Valider' })).toBeVisible({ timeout: 20_000 })
  const champ = page.getByPlaceholder(/Ta réponse/)
  if (await champ.count()) await champ.fill('999999')
  else await page.getByRole('radiogroup').getByRole('radio').first().click()
  await page.getByRole('button', { name: 'Valider' }).click()
  await expect(page.getByText(/C'est juste|Pas encore\. La réponse était/)).toBeVisible()
}

/** Passer une question du test d'entree ; faux quand le test est fini. */
async function passerQuestion(page) {
  await page.waitForFunction(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent?.includes('Je ne sais pas encore'))
    return !b || !b.disabled
  })
  const passer = page.getByRole('button', { name: 'Je ne sais pas encore' })
  if (!(await passer.isVisible().catch(() => false))) return false
  await passer.click()
  return true
}

// ---------------------------------------------------------------------------
// Parcours
// ---------------------------------------------------------------------------

// Premier ecran d'une largeur : Vite peut encore preparer ses dependances
// (cache propre a la planche), d'ou une premiere ouverture sans chronometre serre.
test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage()
  await page.goto('/connexion', { timeout: 180_000 })
  await page.getByRole('button', { name: 'Créer mon compte' }).waitFor({ timeout: 180_000 })
  await page.close()
})

test('public : connexion et inscription', async ({ page }, ti) => {
  await ecran(page, ti, 'P01_inscription', 'Accueil public : créer un compte (/connexion)', () => page.goto('/connexion'))
  await ecran(page, ti, 'P02_connexion', 'Se connecter (/connexion)', () =>
    page.getByRole('button', { name: 'Se connecter', exact: true }).click(),
  )
  await ecran(page, ti, 'P03_rapport_jeton', 'Rapport du dimanche ouvert par lien (/rapport/:jeton)', () =>
    page.goto('/rapport/jeton-de-planche'),
  )
})

test('eleve : Léa, 4e', async ({ page }, ti) => {
  await lea(page)
  const competence = await page.locator('[data-competence]').first().getAttribute('data-competence')

  await ecran(page, ti, 'E01_accueil', 'Accueil élève (/travail)')
  await ecran(page, ti, 'E02_go', 'Go : la séance du jour (/go)', async () => {
    await page.getByRole('link', { name: 'Go', exact: true }).first().click()
    await expect(page).toHaveURL(/\/go$/)
  })
  await ecran(page, ti, 'E03_seance', 'Séance : première étape après « C’est parti »', async () => {
    await page.getByRole('button', { name: 'C’est parti' }).click()
    await expect(page).not.toHaveURL(/\/go$/)
  })

  await ecran(page, ti, 'E04_exercice', `Exercice, question (/exercice/${competence})`, async () => {
    await page.goto(`/exercice/${competence}`)
    await expect(page.getByRole('button', { name: 'Valider' })).toBeVisible({ timeout: 20_000 })
  })
  await ecran(page, ti, 'E05_correction_fausse', 'Exercice, correction d’une réponse fausse', () => repondreFaux(page))
  await ecran(page, ti, 'E06_correction_juste', 'Exercice, correction d’une réponse juste', async () => {
    await page.getByRole('button', { name: /Exercice suivant/ }).click()
    await expect(page.getByRole('button', { name: 'Valider' })).toBeVisible()
    if (!(await repondreJuste(page, competence))) throw new Error('exercice affiché non reconnu dans le contenu')
  })

  await ecran(page, ti, 'E07_defi', `Carte défi, recto (/defi/${competence})`, async () => {
    await page.goto(`/defi/${competence}`)
    await expect(page.getByRole('button', { name: 'Retourner la carte' })).toBeVisible({ timeout: 20_000 })
  })
  await ecran(page, ti, 'E08_defi_verso', 'Carte défi, verso', () => page.getByRole('button', { name: 'Retourner la carte' }).click())

  await ecran(page, ti, 'E09_super_accueil', 'Super exercice, accueil (/super/SX-C012-01)', async () => {
    await page.goto('/super/SX-C012-01')
    await expect(page.getByRole('button', { name: 'Commencer' })).toBeVisible({ timeout: 20_000 })
  })
  await ecran(page, ti, 'E10_super_question', 'Super exercice, une question', () => page.getByRole('button', { name: 'Commencer' }).click())
  await ecran(page, ti, 'E11_super_resultat', 'Super exercice, copie rendue', async () => {
    const suivante = page.getByRole('button', { name: 'Question suivante' })
    while (await suivante.isVisible()) await suivante.click()
    await page.getByRole('button', { name: 'Rendre ma copie' }).click()
    await expect(page.getByRole('heading', { name: /points$/ })).toBeVisible()
  })

  await ecran(page, ti, 'E12_graphe_domaines', 'Graphe, liste des domaines (/graphe?liste=1)', async () => {
    await page.goto('/graphe?liste=1')
    await expect(page.getByRole('heading', { name: 'Mon graphe' })).toBeVisible({ timeout: 30_000 })
  })
  await ecran(page, ti, 'E13_graphe_domaine', 'Graphe d’un domaine (/graphe/G)', async () => {
    await page.goto('/graphe/G')
    await expect(page.locator('[data-point]').first()).toBeVisible({ timeout: 30_000 })
  })
  await ecran(page, ti, 'E14_graphe_fiche', 'Graphe, fiche d’une compétence (/graphe/G?point=G040)', async () => {
    await page.goto('/graphe/G?point=G040')
    await expect(page.getByRole('region', { name: 'Fiche de la compétence' })).toBeVisible({ timeout: 30_000 })
  })
  await ecran(page, ti, 'E15_dessin_complet', 'Dessin complet (/graphe/dessin)', async () => {
    await page.goto('/graphe/dessin?depuis=G')
    await expect(page.getByRole('heading', { name: 'Tout le programme' })).toBeVisible({ timeout: 30_000 })
  })
  await ecran(page, ti, 'E16_comprendre', 'Comprendre ma révision (/comprendre)', async () => {
    await page.goto('/comprendre')
    await expect(page.locator('[data-marche]').first()).toBeVisible({ timeout: 30_000 })
    await expect(page.locator('[data-allumee="false"]')).toHaveCount(0, { timeout: 30_000 })
  })

  await ecran(page, ti, 'E17_cartable', 'Cartable, accueil (/cartable)', async () => {
    await page.goto('/cartable')
    await expect(page.getByRole('link', { name: /^Fractions/ })).toBeVisible({ timeout: 30_000 })
  })
  await ecran(page, ti, 'E18_cartable_domaine', 'Cartable, un domaine (/cartable/C)', async () => {
    await page.goto('/cartable/C')
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 20_000 })
  })
  await ecran(page, ti, 'E19_cartable_chapitre', 'Cartable, un chapitre, onglet Exercices', async () => {
    await page.goto('/cartable/chapitre/MM-C-06')
    await expect(page.getByRole('tab', { name: 'Exercices' })).toBeVisible({ timeout: 20_000 })
  })
  await ecran(page, ti, 'E20_cartable_lecon', 'Cartable, un chapitre, onglet Leçon', async () => {
    await page.getByRole('tab', { name: 'Leçon' }).click()
    await attendreCarte(page)
  }, { fenetreHaute: true })
  await ecran(page, ti, 'E21_cartable_defis', 'Cartable, un chapitre, onglet Défis', () =>
    page.getByRole('tab', { name: /^(Cartes défi|Défis)$/ }).click(),
  )
  await ecran(page, ti, 'E22_lecon_carte', 'Leçon, carte mentale (/cartes/MM-C-06)', async () => {
    await page.goto('/cartes/MM-C-06')
    await expect(page.getByRole('link', { name: 'Fiche à imprimer' })).toBeVisible({ timeout: 20_000 })
    await attendreCarte(page)
  }, { fenetreHaute: true })
  await ecran(page, ti, 'E23_lecon_fiche', 'Leçon, fiche à imprimer (/cartes/MM-C-06/fiche)', async () => {
    await page.goto('/cartes/MM-C-06/fiche')
    await expect(page.getByText("L'essentiel")).toBeVisible({ timeout: 20_000 })
  })
  await ecran(page, ti, 'E24_lecons_liste', 'Liste des leçons (/cartes)', async () => {
    await page.goto('/cartes')
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 20_000 })
  })
  await ecran(page, ti, 'E25_recherche', 'Recherche « fraction » (/recherche)', async () => {
    await page.goto('/recherche')
    await page.getByLabel('Rechercher dans le cours').fill('fraction')
    await expect(page.getByRole('region', { name: 'Compétences' })).toBeVisible()
  })
  await ecran(page, ti, 'E26_cartable_recherche', 'Recherche du Cartable « inverse » (/cartable/recherche)', async () => {
    await page.goto('/cartable/recherche')
    await page.getByRole('searchbox', { name: 'Chercher dans le cartable' }).fill('inverse')
    await expect(page.getByRole('heading', { name: 'Exercices' })).toBeVisible()
  })

  await ecran(page, ti, 'E27_cours', 'Réserver un cours, calendrier (/cours)', async () => {
    await page.goto('/cours')
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 20_000 })
  })
  await ecran(page, ti, 'E28_profil', 'Profil, mes progrès (/profil)', async () => {
    await page.goto('/profil')
    await expect(page.getByText('Mes progrès').first()).toBeVisible({ timeout: 20_000 })
  })
  await ecran(page, ti, 'E29_profil_reglages', 'Profil, mes réglages (/profil?onglet=reglages)', async () => {
    await page.goto('/profil?onglet=reglages')
    await expect(page.getByRole('region', { name: 'Abonnement' }).first()).toBeVisible({ timeout: 20_000 })
    await page.waitForLoadState('load')
  })
  await ecran(page, ti, 'E30_abonnement', 'Abonnement (/abonnement)', async () => {
    await page.goto('/abonnement')
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 20_000 })
  })
  await ecran(page, ti, 'E31_parcours', 'Parcours, ancien écran atteint par lien (/parcours)', async () => {
    await page.goto('/parcours')
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 20_000 })
  })
  await ecran(page, ti, 'E32_mes_profs', 'Mes professeurs (/mes-profs)', async () => {
    await page.goto('/mes-profs')
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 20_000 })
  })
  await ecran(page, ti, 'E33_annuaire_profs', 'Trouver un professeur (/profs)', async () => {
    await page.goto('/profs')
    await expect(page.getByRole('heading', { name: 'Trouver un professeur' })).toBeVisible({ timeout: 20_000 })
  })
  await ecran(page, ti, 'E34_prof_public', 'Page publique d’un professeur (/profs/prof-marc)', async () => {
    await page.goto('/profs/prof-marc')
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 20_000 })
  })
})

test('eleve : CM1 neuf, profil, rythme et test d’entrée', async ({ page }, ti) => {
  const largeur = page.viewportSize().width
  await inscription(page, { prenom: 'Jules', email: `jules.r5.${largeur}@example.com` })
  await ecran(page, ti, 'N01_bienvenue', 'Nouveau compte : profil (/bienvenue)', () => expect(page).toHaveURL(/\/bienvenue/))
  await ecran(page, ti, 'N02_rythme', 'Nouveau compte : rythme (/rythme)', async () => {
    await page.getByLabel('Niveau scolaire').selectOption({ label: 'CM1' })
    await page.getByLabel('Date de naissance').fill('2016-03-01')
    await page.getByLabel('Email du parent').fill('parent.jules@example.com')
    await page.getByText('Mon parent autorise').click()
    await page.getByRole('button', { name: 'Continuer' }).click()
    await expect(page).toHaveURL(/\/rythme/)
  })
  await ecran(page, ti, 'N03_test_accueil', 'Test d’entrée, accueil (/test)', async () => {
    await page.getByRole('radio', { name: /^3/ }).click()
    await page.getByRole('button', { name: 'Suivant' }).click()
    await page.getByRole('button', { name: 'C’est noté' }).click()
    await expect(page).toHaveURL(/\/test/)
    await expect(page.getByRole('button', { name: 'Commencer' })).toBeVisible()
  })
  await ecran(page, ti, 'N04_test_question', 'Test d’entrée, une question', async () => {
    await page.getByRole('button', { name: 'Commencer' }).click()
    await expect(page.getByText(/Étape 1 sur/)).toBeVisible()
  })
  await ecran(page, ti, 'N05_test_verdict', 'Test d’entrée, verdict après une question', async () => {
    await passerQuestion(page)
    await expect(page.getByText('Pas grave, voici la réponse')).toBeVisible()
  })
  await ecran(page, ti, 'N06_test_resultat', 'Test d’entrée, résultat final', async () => {
    await page.getByRole('button', { name: /^(Question suivante|Voir mon résultat)$/ }).click()
    for (let i = 0; i < 40; i++) {
      if (!(await passerQuestion(page))) break
      await page.getByRole('button', { name: /^(Question suivante|Voir mon résultat)$/ }).click()
    }
    await expect(page.getByRole('heading', { name: /on sait par où commencer/ })).toBeVisible()
  })
  await ecran(page, ti, 'N07_accueil_cm1', 'Accueil d’un élève de CM1 après le test (/travail)', () => page.goto('/travail'))
})

test('professeur', async ({ page }, ti) => {
  await page.goto('/connexion')
  await page.getByRole('button', { name: 'Espace professeur' }).click()
  await expect(page).toHaveURL(/\/prof\//, { timeout: 30_000 })
  const ecrans = [
    ['T01_agenda', 'Professeur : mon agenda (/prof/agenda)', '/prof/agenda'],
    ['T02_creneaux', 'Professeur : mes créneaux (/prof/cours)', '/prof/cours'],
    ['T03_eleves', 'Professeur : mes élèves (/prof/eleves)', '/prof/eleves'],
    ['T04_trouver', 'Professeur : trouver des élèves (/prof/trouver)', '/prof/trouver'],
    ['T05_graphe_eleve', 'Professeur : graphe d’un élève (/prof/eleves/eleve-lea)', '/prof/eleves/eleve-lea'],
    ['T06_profil', 'Professeur : profil (/profil)', '/profil'],
  ]
  for (const [id, legende, chemin] of ecrans) {
    await ecran(page, ti, id, legende, async () => {
      await page.goto(chemin)
      await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 20_000 })
    })
  }
})

test('parent', async ({ page }, ti) => {
  const largeur = page.viewportSize().width
  await inscription(page, { prenom: 'Claire', email: `claire.r5.${largeur}@example.com`, role: 'parent' })
  if (/\/bienvenue/.test(page.url()) || (await page.getByRole('button', { name: 'Continuer' }).count())) {
    await page.getByRole('button', { name: 'Continuer' }).click()
  }
  await ecran(page, ti, 'R01_parent', 'Parent : espace parent (/parent)', () => expect(page).toHaveURL(/\/parent/, { timeout: 20_000 }))
  await ecran(page, ti, 'R02_parent_profil', 'Parent : profil (/profil)', async () => {
    await page.goto('/profil')
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 20_000 })
  })
})

// ---------------------------------------------------------------------------
// Planche
// ---------------------------------------------------------------------------

const echapper = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

function resume(m) {
  if (!m) return '<p class="vide">non capturé</p>'
  if (m.erreur) return `<p class="ko">Échec : ${echapper(m.erreur)}</p>`
  const lignes = []
  lignes.push(
    m.defilementHorizontal
      ? `<li class="ko">Défile en largeur : ${m.largeurPage} px pour ${m.largeurFenetre}</li>`
      : '<li class="ok">Pas de défilement horizontal</li>',
  )
  if (m.horsEcran.length) {
    lignes.push(
      `<li class="ko">${m.horsEcran.length} élément(s) hors de l’écran<br><small>${m.horsEcran
        .slice(0, 3)
        .map((e) => `${e.balise} « ${echapper(e.texte.slice(0, 30))} » ${e.gauche} à ${e.droite}`)
        .join('<br>')}</small></li>`,
    )
  }
  lignes.push(
    `<li class="${m.petitesCibles ? 'moyen' : 'ok'}">${m.petitesCibles} cible(s) sous 44 px${
      m.petitesCibles
        ? `<br><small>${m.petitesCiblesDetail
            .slice(0, 3)
            .map((e) => `« ${echapper(e.texte.slice(0, 26))} » ${e.hauteur} px`)
            .join('<br>')}</small>`
        : ''
    }</li>`,
  )
  lignes.push(
    `<li class="${m.petitTexteTotal ? 'moyen' : 'ok'}">${m.petitTexteTotal} texte(s) sous 14 px${
      m.petitTexte.length ? `<br><small>${m.petitTexte.map((g) => `${g.taille} px × ${g.nombre}`).join(', ')}</small>` : ''
    }</li>`,
  )
  if (m.texteDeA) lignes.push(`<li>Texte de ${m.texteDeA[0]} à ${m.texteDeA[1]} px</li>`)
  if (m.paragrapheLePlusLarge) {
    const p = m.paragrapheLePlusLarge
    lignes.push(`<li class="${p.signesParLigne > 95 ? 'moyen' : ''}">Paragraphe le plus large : ${p.largeur} px, environ ${p.signesParLigne} signes par ligne</li>`)
  }
  lignes.push(`<li>Hauteur : ${m.hauteurPage} px</li>`)
  return `<ul>${lignes.join('')}</ul>`
}

function ecrirePlanche() {
  const toutes = []
  for (const l of LARGEURS) {
    const f = path.join(DOSSIER, `mesures_${l}.json`)
    if (fs.existsSync(f)) toutes.push(...JSON.parse(fs.readFileSync(f, 'utf8')).mesures)
  }
  fs.writeFileSync(path.join(DOSSIER, 'mesures.json'), JSON.stringify(toutes, null, 2))
  const ids = [...new Map(toutes.sort((a, b) => a.id.localeCompare(b.id, 'fr', { numeric: true })).map((m) => [m.id, m.legende])).entries()]
  const lignes = ids
    .map(([id, legende]) => {
      const cellules = LARGEURS.map((l) => {
        const m = toutes.find((x) => x.id === id && x.largeur === l)
        const image = fs.existsSync(path.join(DOSSIER, `${id}_${l}.png`))
          ? `<a href="${id}_${l}.png" target="_blank"><img loading="lazy" src="${id}_${l}.png" alt="${echapper(legende)} à ${l} px"></a>`
          : ''
        return `<td><div class="titre">${l} px</div>${image}${resume(m)}</td>`
      }).join('')
      return `<tr><th colspan="${LARGEURS.length}" id="${id}">${id} · ${echapper(legende)}</th></tr><tr>${cellules}</tr>`
    })
    .join('\n')
  const sommaire = ids.map(([id]) => `<a href="#${id}">${id}</a>`).join(' ')
  const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Planche R5</title>
<style>
body{font:13px system-ui;margin:16px;background:#f5f5f4;color:#1c1917}
h1{font-size:20px}nav{margin:8px 0 16px;line-height:1.9}nav a{margin-right:6px}
table{border-collapse:separate;border-spacing:10px 4px;table-layout:fixed;width:${LARGEURS.length * 300}px}
th{text-align:left;font-size:15px;padding-top:24px;border-bottom:1px solid #ccc}
td{vertical-align:top;width:290px}
.titre{font-weight:600;margin:4px 0}
img{width:280px;border:1px solid #ccc;border-radius:6px;background:#fff;display:block}
ul{padding-left:16px;margin:6px 0}li{margin:2px 0}small{color:#57534e}
.ok{color:#166534}.ko{color:#b91c1c;font-weight:600}.moyen{color:#a16207}.vide{color:#999}
</style>
<h1>Planche des écrans, sprint R5 : 360, 390, 768, 1024, 1366 et 1920 px</h1>
<p>Générée le ${new Date().toLocaleString('fr-FR')} par <code>npm run ecrans</code>, en mode démonstration. Images en pleine page, ramenées à 280 px de large : cliquer pour la taille réelle. En pleine page, ce qui est fixe à l’écran (barre d’onglets du bas, barre d’action) reste à sa place sur le premier écran : sur une page longue, il apparaît au milieu de l’image, ce n’est pas un défaut. Mesures complètes dans <code>mesures.json</code>.</p>
<nav>${sommaire}</nav>
<table>${lignes}</table></html>`
  fs.writeFileSync(path.join(DOSSIER, 'index.html'), html)
}

test.afterAll(({}, testInfo) => {
  if (mesures.length === 0) return
  const largeur = Number(testInfo.project.name.replace(/\D/g, ''))
  fs.mkdirSync(DOSSIER, { recursive: true })
  // Un parcours en echec relance le processus : le suivant ne doit pas effacer
  // les mesures du precedent. On fusionne, la mesure la plus recente gagne.
  const fichier = path.join(DOSSIER, `mesures_${largeur}.json`)
  const avant = fs.existsSync(fichier) ? JSON.parse(fs.readFileSync(fichier, 'utf8')).mesures : []
  const neuves = new Set(mesures.map((m) => m.id))
  const fusion = [...avant.filter((m) => !neuves.has(m.id)), ...mesures]
  fs.writeFileSync(fichier, JSON.stringify({ largeur, generee: new Date().toISOString(), mesures: fusion }, null, 2))
  ecrirePlanche()
})
