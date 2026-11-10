// « Voir autrement » (A7, A8), en demonstration, sur une lecon du pilote
// Fractions : sur ordinateur la carte s'ouvre en deux, au telephone deux faces.

const { expect, test } = require('@playwright/test')

test('eleve : une autre explication sous une idee de la lecon', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/connexion')
  await page.getByRole('button', { name: 'Élève de démonstration (Léa, 4e)' }).click()
  await expect(page).toHaveURL(/\/travail/)
  await page.goto('/cartes/MM-C-02')
  const ordinateur = (page.viewportSize()?.width ?? 0) >= 1024
  if (ordinateur) {
    const bouton = page.getByRole('button', { name: 'Voir autrement' }).first()
    await expect(bouton).toBeVisible({ timeout: 30_000 })
    await bouton.click()
    await expect(page.getByRole('button', { name: 'Masquer l’autre explication' })).toBeVisible()
  } else {
    const face = page.getByRole('tab', { name: 'Autrement' }).first()
    await expect(face).toBeVisible({ timeout: 30_000 })
    await face.click()
    await expect(face).toHaveAttribute('aria-selected', 'true')
  }
  // Le libelle de la methode, jamais son origine (decision 7 du 10 novembre).
  await expect(page.getByText(/Avec des barres|En image|Avec des mots|Dans la vie|Pas à pas|Un cran à la fois|Deux chemins|Je vérifie seul/).first()).toBeVisible()
  await expect(page.getByText(/Singapour|Montessori|Japon/)).toHaveCount(0)
})
