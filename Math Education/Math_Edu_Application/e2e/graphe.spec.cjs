// Graphe par domaine et « Comprendre ma révision » (sprint C17), en mode
// demonstration, sur un telephone et sur un ordinateur.
// Chaque test part d'un navigateur vierge (stockage local vide).

const { expect, test } = require('@playwright/test')

// Dossier des captures de controle, hors depot (variable CAPTURES_C17).
const CAPTURES = process.env.CAPTURES_C17

// Le parcours du graphe traverse quatre ecrans charges a la demande : la
// minute par defaut est juste sur une machine lente.
test.setTimeout(120_000)

async function lea(page) {
  await page.goto('/connexion')
  await page.getByRole('button', { name: 'Élève de démonstration (Léa, 4e)' }).click()
  await expect(page).toHaveURL(/\/travail/)
}

async function capture(page, testInfo, nom) {
  if (!CAPTURES) return
  await page.screenshot({ path: `${CAPTURES}/${testInfo.project.name}-${nom}.png`, fullPage: false })
}

test('graphe : les domaines, un graphe plein ecran, un point touche', async ({ page }, testInfo) => {
  const telephone = testInfo.project.name === 'telephone'
  await lea(page)
  // La liste des domaines vit sous ?liste=1 : « Graphe » ouvre un domaine d'office.
  await page.goto('/graphe?liste=1')
  await expect(page.getByRole('heading', { name: 'Mon graphe' })).toBeVisible({ timeout: 20_000 })
  // Les douze domaines (Q « Programmation » depuis A12), avec leur barre « acquises jusqu'à ma classe ».
  const domaines = page.locator('a[href^="/graphe/"]')
  await expect(domaines).toHaveCount(12)
  await expect(domaines.first()).toContainText(/\d+ sur \d+/)
  await capture(page, testInfo, '1-domaines')

  await page.locator('a[href="/graphe/G"]').click()
  await expect(page).toHaveURL(/\/graphe\/G$/)
  await expect(page.getByRole('heading', { name: 'Espace et géométrie' })).toBeVisible()
  // Au telephone, plein ecran : plus de barre d'onglets, un retour aux domaines.
  if (telephone) {
    await expect(page.getByRole('link', { name: 'Retour aux domaines' })).toBeVisible()
    await expect(page.locator('nav[aria-label="Navigation principale"]:visible')).toHaveCount(0)
  }
  await expect(page.getByText('4e · ta classe')).toBeVisible()
  await expect(page.getByText('3e', { exact: true })).toHaveCount(0)
  await capture(page, testInfo, '2-graphe')

  // Chaque point est une cible d'au moins 44 px.
  const taille = await page.locator('[data-point]').first().boundingBox()
  expect(taille.width).toBeGreaterThanOrEqual(44)
  expect(taille.height).toBeGreaterThanOrEqual(44)

  // Le filtre bascule vers tout le domaine.
  await page.getByRole('button', { name: /Jusqu’à ma classe/ }).click()
  await expect(page.getByText('3e', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /Jusqu’à la 3e/ }).click()

  // Pythagore : ses prerequis dans d'autres domaines (+N) et la fiche.
  await page.locator('[data-point="G040"]').click()
  await expect(page).toHaveURL(/point=G040/)
  const fiche = page.getByRole('region', { name: 'Fiche de la compétence' })
  await expect(fiche.getByRole('heading', { name: /Pythagore/ })).toBeVisible()
  await expect(fiche.getByText('Il faut aussi, dans d’autres domaines')).toBeVisible()
  await capture(page, testInfo, '3-point')

  // « Voir en Calcul » ouvre l'autre domaine sur le prerequis.
  const voir = fiche.getByRole('link', { name: /^Voir en / }).first()
  const cible = await voir.getAttribute('href')
  await voir.click()
  await expect(page).toHaveURL(new RegExp(cible.replace(/[?]/g, '\\?') + '$'))
  const id = new URL(cible, 'http://x').searchParams.get('point')
  await expect(page.locator(`[data-point="${id}"]`)).toHaveAttribute('aria-pressed', 'true')
  await capture(page, testInfo, '4-autre-domaine')

  // Fermer la fiche, puis un « Il faut d'abord » du meme domaine se touche.
  await page.goto('/graphe/G?point=G040')
  await page.getByRole('region', { name: 'Fiche de la compétence' }).getByRole('button', { name: /Triangles/ }).first().click()
  await expect(page).toHaveURL(/point=G017/)
  await page.getByRole('button', { name: 'Fermer la fiche' }).click()
  await expect(page).toHaveURL(/\/graphe\/G$/)
})

test('graphe : un domaine inconnu ramene au graphe', async ({ page }) => {
  await lea(page)
  await page.goto('/graphe/Z')
  await expect(page).toHaveURL(/\/graphe\/[A-Z]/, { timeout: 20_000 })
})

// Retours de Gauthier du 9 novembre 2026.
test('graphe : « Graphe » ouvre un domaine, niveaux et dessin complet', async ({ page }, testInfo) => {
  const telephone = testInfo.project.name === 'telephone'
  await lea(page)
  await page.goto('/graphe')
  await expect(page).toHaveURL(/\/graphe\/[A-Z]/, { timeout: 20_000 })
  await expect(page.locator('[data-point]').first()).toBeVisible()
  if (telephone) {
    // Le retour du telephone mene a la liste, pas a une nouvelle ouverture d'office.
    await page.getByRole('link', { name: 'Retour aux domaines' }).click()
    await expect(page.getByRole('heading', { name: 'Mon graphe' })).toBeVisible()
    return
  }
  await page.goto('/graphe/G?point=G040')
  const fiche = page.getByRole('region', { name: 'Fiche de la compétence' })
  await expect(fiche.getByText(/Niveau \d sur 5/)).toBeVisible()
  await expect(fiche.getByText(/Il faut aussi, dans d’autres domaines \(\d+ sur \d+ acquis\)/)).toBeVisible()
  await page.getByRole('link', { name: 'Voir le dessin complet' }).click()
  await expect(page).toHaveURL(/\/graphe\/dessin\?depuis=G$/)
  await expect(page.getByRole('heading', { name: 'Tout le programme' })).toBeVisible({ timeout: 20_000 })
  // Plus les anciens onglets du parcours, ni « Racines ».
  await expect(page.getByRole('tab', { name: 'Ma classe' })).toHaveCount(0)
  await expect(page.getByRole('tab', { name: "J'ai un contrôle" })).toHaveCount(0)
  await expect(page.getByRole('radio', { name: 'Racines', exact: true })).toHaveCount(0)
  await page.getByRole('link', { name: 'Retour au domaine' }).click()
  await expect(page).toHaveURL(/\/graphe\/G$/)
})

/** Toutes les marches allumees, l'une apres l'autre (environ 700 ms chacune). */
async function toutAllume(page) {
  await expect(page.locator('[data-marche]').first()).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('[data-allumee="false"]')).toHaveCount(0, { timeout: 20_000 })
}

test('comprendre : le chemin s allume marche par marche, une marche s ouvre, Go', async ({ page }, testInfo) => {
  const telephone = testInfo.project.name === 'telephone'
  await lea(page)
  await page.goto('/comprendre')
  await expect(page.getByRole('heading', { name: 'Comprendre ma révision' })).toBeVisible({ timeout: 20_000 })
  if (telephone) await expect(page.locator('nav[aria-label="Navigation principale"]:visible')).toHaveCount(0)
  await toutAllume(page)
  const n = await page.locator('[data-marche]').count()
  // Sans controle, la cible est l'objectif du test de depart.
  await expect(page.getByText(/ton objectif|ta priorité/).first()).toBeVisible()
  await capture(page, testInfo, '5-comprendre')

  // Rejouer eteint le chemin et le rallume.
  await page.getByRole('button', { name: /^Rejouer/ }).click()
  if (n > 1) await expect(page.locator(`[data-marche="${n - 1}"]`)).toHaveAttribute('data-allumee', 'false')
  await toutAllume(page)

  // Une marche touchee dit ce qu'on y fera (telephone) ; a l'ordinateur, c'est ecrit d'office.
  if (telephone) {
    await page.locator('[data-marche="0"]').getByRole('button').first().click()
    await expect(page.locator('[data-marche="0"]').getByRole('button').first()).toHaveAttribute('aria-expanded', 'true')
  }
  await expect(page.locator('[data-marche="0"]').getByText(/Ce que tu y feras|Elle s’ouvre|Pas encore d’exercice/)).toBeVisible()

  // Go mene au prochain pas du plan.
  const go = page.getByRole('link', { name: 'Go', exact: true })
  await expect(go).toBeVisible()
  expect(await go.getAttribute('href')).toBeTruthy()
})

test('comprendre : avec un controle prevu, le chemin monte jusqu au controle', async ({ page }, testInfo) => {
  await lea(page)
  const dans7 = new Date(Date.now() + 7 * 86400000)
  const jour = `${dans7.getFullYear()}-${String(dans7.getMonth() + 1).padStart(2, '0')}-${String(dans7.getDate()).padStart(2, '0')}`
  await page.evaluate((date) => {
    const s = JSON.parse(window.localStorage.getItem('racine.session.v2'))
    s.controles = [
      { id: 'c17', eleve_id: s.profile.id, date_controle: date, chapitres: [], competences: ['G017', 'G040'], cree_le: new Date().toISOString() },
    ]
    window.localStorage.setItem('racine.session.v2', JSON.stringify(s))
  }, jour)
  await page.goto('/comprendre')
  await toutAllume(page)
  await expect(page.getByText(/^ton contrôle, /).first()).toBeVisible()
  await expect(page.getByText(/Pythagore/).first()).toBeVisible()
  if (testInfo.project.name === 'ordinateur') {
    await expect(page.getByRole('heading', { name: 'Ton contrôle, notion par notion' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Voir dans le graphe' })).toHaveAttribute('href', '/graphe/G?point=G040')
  }
  await capture(page, testInfo, '6-comprendre-controle')
})
