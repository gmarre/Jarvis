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
  await page.goto('/graphe')
  await expect(page.getByRole('heading', { name: 'Mon graphe' })).toBeVisible({ timeout: 20_000 })
  // Les onze domaines, avec leur barre « acquises jusqu'à ma classe ».
  const domaines = page.locator('a[href^="/graphe/"]')
  await expect(domaines).toHaveCount(11)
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

test('graphe : un domaine inconnu ramene a la liste', async ({ page }) => {
  await lea(page)
  await page.goto('/graphe/Z')
  await expect(page).toHaveURL(/\/graphe$/)
})
