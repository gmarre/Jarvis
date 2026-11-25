// Planche de captures de /travail, un etat par image, a 360 x 640 (sprint C12,
// audit UX : « pour que tu les regardes en une page »).
//
//   npm run planche
//
// Hors de `npm run test:e2e` (playwright.planche.config.cjs). Les images et la page qui les
// assemble vont dans « Management de Projet/captures/c12/ » (non suivi par
// git) : ouvrir index.html dans un navigateur.
//
// Les etats sont poses en mode demonstration : soit par l'ecran (controle
// annonce), soit en retouchant la session gardee dans le stockage local
// (reponses du jour, devoir, absence), comme le ferait l'historique reel.

const fs = require('fs')
const path = require('path')
const { expect, test } = require('@playwright/test')

const DOSSIER = path.join(__dirname, '..', '..', 'Management de Projet', 'captures', 'c12')
const CLE = 'racine.session.v2'
const faites = []

test.use({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })

async function lea(page) {
  await page.goto('/connexion')
  await page.getByRole('button', { name: 'Élève de démonstration (Léa, 4e)' }).click()
  await expect(page).toHaveURL(/\/travail/)
}

/** Retouche la session de demonstration, puis recharge /travail. */
async function retoucher(page, fn, arg) {
  await page.evaluate(
    ([cle, source, a]) => {
      const s = JSON.parse(window.localStorage.getItem(cle))
      // eslint-disable-next-line no-new-func
      new Function('s', 'a', source)(s, a)
      window.localStorage.setItem(cle, JSON.stringify(s))
    },
    [CLE, fn, arg],
  )
  await page.goto('/travail')
}

async function priorite(page) {
  const lien = page.locator('a[href*="competence="]').first()
  const href = await lien.getAttribute('href')
  return new URL(href, 'http://x').searchParams.get('competence')
}

async function capturer(page, nom, legende) {
  // Attendre l'ecran, pas le chargement : le bouton du prochain pas est la.
  await page.locator('[data-prochain-pas]').waitFor({ state: 'attached', timeout: 15_000 })
  await page.waitForTimeout(400)
  fs.mkdirSync(DOSSIER, { recursive: true })
  await page.screenshot({ path: path.join(DOSSIER, `${nom}.png`) })
  // Tout tient-il sans defiler : chaque bandeau finit au-dessus de la barre d'action ?
  const visible = await page.evaluate(() => {
    const bouton = document.querySelector('[data-prochain-pas]')
    if (!bouton) return false
    const barre = bouton.parentElement.getBoundingClientRect()
    const fixe = getComputedStyle(bouton.parentElement).position === 'fixed'
    const bas = Math.max(...[...document.querySelectorAll('main .rounded-panel')].map((e) => e.getBoundingClientRect().bottom))
    return fixe ? bas <= barre.top + 1 : barre.bottom <= window.innerHeight
  })
  faites.push({ nom, legende, visible })
}

test('E1 normal (Léa, 4e)', async ({ page }) => {
  await lea(page)
  await capturer(page, 'E1_normal', 'E1. Normal : Léa, 4e, démonstration')
})

test('E2 contrôle avec travail aujourd’hui', async ({ page }) => {
  await lea(page)
  await page.goto('/parcours?onglet=controle&nouveau=1')
  const dans7 = new Date(Date.now() + 7 * 86400000)
  const jour = `${dans7.getFullYear()}-${String(dans7.getMonth() + 1).padStart(2, '0')}-${String(dans7.getDate()).padStart(2, '0')}`
  await page.getByLabel('Date du contrôle').fill(jour)
  await page.getByRole('button', { name: 'Ajouter' }).first().click()
  await page.getByRole('button', { name: 'Préparer ce contrôle' }).click()
  await page.goto('/travail')
  await capturer(page, 'E2_controle', 'E2. Contrôle dans 7 jours, travail du jour')
})

test('E5 journée finie', async ({ page }) => {
  await lea(page)
  const id = await priorite(page)
  await retoucher(
    page,
    `const now = new Date().toISOString()
     for (let i = 0; i < 6; i++) s.attempts.push({ id: 'p' + i, exercise_id: a + '-x' + i, skill_id: a, answer: '1', is_correct: i % 2 === 0, duration_s: 30, created_at: now })
     const demain = new Date(Date.now() + 86400000).toISOString()
     ;['A001', 'A002', 'A003'].forEach((k, i) => { s.defis['planche-' + i] = { card_id: 'planche-' + i, skill_id: k, box: 2, next_review_at: demain, reviews: 1, last_knew: true, updated_at: now } })`,
    id,
  )
  await capturer(page, 'E5_journee_finie', 'E5. Journée finie : un jeu et trois rappels faits')
})

test('E7 retour après une semaine', async ({ page }) => {
  await lea(page)
  await retoucher(page, `s.attempts.forEach((t) => { t.created_at = new Date(new Date(t.created_at).getTime() - 9 * 86400000).toISOString() })`)
  await capturer(page, 'E7_retour', 'E7. Retour après plus de cinq jours')
})

test('E10 devoir du professeur', async ({ page }) => {
  await lea(page)
  const id = await priorite(page)
  await retoucher(
    page,
    `const d = new Date(Date.now() + 3 * 86400000)
     const jour = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
     s.devoirs = [{ id: 'devoir-planche', prof_id: 'prof-marc', eleve_id: s.profile.id, skill_id: a, echeance: jour, cree_le: new Date().toISOString() }]`,
    id,
  )
  await capturer(page, 'E10_devoir', 'E10. Devoir du professeur')
})

test('E0 et E6 : CM1 neuf, avant puis après le test', async ({ page }) => {
  await page.goto('/connexion?inscription')
  await page.getByLabel('Prénom').fill('Jules')
  await page.getByLabel('Nom', { exact: true }).fill('Martin')
  await page.getByLabel('Email').fill('jules.planche@example.com')
  await page.getByLabel('Mot de passe', { exact: true }).fill('motdepasse-solide-42')
  await page.getByLabel('Confirme le mot de passe').fill('motdepasse-solide-42')
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await page.getByLabel('Niveau scolaire').selectOption({ label: 'CM1' })
  await page.getByLabel('Date de naissance').fill('2016-03-01')
  await page.getByLabel('Email du parent').fill('parent.jules@example.com')
  await page.getByText('Mon parent autorise').click()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page).toHaveURL(/\/test/)
  await page.goto('/travail')
  await capturer(page, 'E0_test_pas_fait', 'E0. CM1 neuf, test pas fait (accord du parent attendu)')

  await page.goto('/test')
  await page.getByRole('button', { name: 'Commencer' }).click()
  await expect(page.getByText(/Étape 1 sur/)).toBeVisible()
  for (let i = 0; i < 30; i++) {
    await page.waitForFunction(() => {
      const b = [...document.querySelectorAll('button')].find((x) => x.textContent?.includes('Je ne sais pas encore'))
      return !b || !b.disabled
    })
    const passer = page.getByRole('button', { name: 'Je ne sais pas encore' })
    if (!(await passer.isVisible().catch(() => false))) break
    await passer.click()
    // Le verdict de la question, puis la suite (retours du 9 novembre 2026).
    await page.getByRole('button', { name: /^(Question suivante|Voir mon résultat)$/ }).click()
  }
  await expect(page.getByRole('heading', { name: /on sait par où commencer/ })).toBeVisible()
  await page.goto('/travail')
  await capturer(page, 'E6_lendemain_du_test', 'E6. Après le test, aucune séance encore')
})

test('Fin de séance : la suite unique', async ({ page }) => {
  await lea(page)
  await page.locator('[data-prochain-pas]').click()
  await expect(page).toHaveURL(/\/(defi|exercice)\//)
  // Un rappel : un exercice, repondu faux expres, jusqu'au bilan.
  for (let i = 0; i < 8 && /\/exercice\//.test(page.url()); i++) {
    if (await page.getByText('Terminer pour aujourd’hui').isVisible().catch(() => false)) break
    await expect(page.getByRole('button', { name: 'Valider' })).toBeVisible()
    const champ = page.getByPlaceholder(/Ta réponse/)
    if (await champ.count()) await champ.fill('999999')
    else await page.getByRole('radiogroup').getByRole('radio').first().click()
    await page.getByRole('button', { name: 'Valider' }).click()
    await page.getByRole('button', { name: /Voir le bilan|Exercice suivant/ }).click()
  }
  for (let i = 0; i < 40; i++) {
    const retourner = page.getByRole('button', { name: 'Retourner la carte' })
    if (!(await retourner.isVisible().catch(() => false))) break
    await retourner.click()
    await page.getByRole('button', { name: 'Je savais' }).click()
  }
  await expect(page.getByText('Terminer pour aujourd’hui')).toBeVisible()
  await page.waitForTimeout(400)
  fs.mkdirSync(DOSSIER, { recursive: true })
  await page.screenshot({ path: path.join(DOSSIER, 'S_fin_de_seance.png') })
  faites.push({ nom: 'S_fin_de_seance', legende: 'Fin d’un défi : « Continuer (n sur m) » et « Terminer »', visible: true })
})

test('E1 sur ordinateur', async ({ browser }) => {
  const contexte = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const page = await contexte.newPage()
  await lea(page)
  await capturer(page, 'E1_ordinateur', 'E1. Normal, sur ordinateur')
  await contexte.close()
})

test.afterAll(() => {
  if (faites.length === 0) return
  const cartes = faites
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { numeric: true }))
    .map(
      (c) => `<figure><img src="${c.nom}.png" alt="${c.legende}"><figcaption>${c.legende}<br><small>${
        c.visible ? 'Tout tient sans défiler' : 'Il faut défiler'
      }</small></figcaption></figure>`,
    )
    .join('\n')
  const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Planche C12</title>
<style>body{font:14px system-ui;margin:24px;background:#f5f5f4}main{display:flex;flex-wrap:wrap;gap:20px}
figure{margin:0;width:360px}img{width:360px;border:1px solid #ccc;border-radius:8px;background:#fff}
figcaption{margin-top:6px}small{color:#666}</style>
<h1>/travail, sprint C12 : les états à 360 x 640</h1>
<p>Générée le ${new Date().toLocaleString('fr-FR')} par <code>npm run planche</code>, en mode démonstration.</p>
<main>${cartes}</main></html>`
  fs.writeFileSync(path.join(DOSSIER, 'index.html'), html)
})
