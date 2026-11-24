// M1 : l'onglet « Mentorat » est visible de tous (decision 8 du 23 novembre
// 2026). Sans mentorat, la page dit ce que c'est et comment y entrer pendant la
// beta, sans bouton de paiement.

const { expect, test } = require('@playwright/test')

test('eleve : sans mentorat, la page présente le mentorat, et le profil y mène', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/connexion')
  await page.getByRole('button', { name: 'Élève de démonstration (Léa, 4e)' }).click()
  await expect(page).toHaveURL(/\/travail/)
  await page.goto('/mentorat')
  const bloc = page.getByRole('region', { name: 'Le mentorat Racine' })
  await expect(bloc).toBeVisible({ timeout: 30_000 })
  await expect(bloc.getByText('Tu n’as pas encore de mentor')).toBeVisible()
  await expect(bloc.getByText(/gratuit et sur invitation/)).toBeVisible()
  await expect(page.getByRole('button', { name: /Payer|S’abonner/ })).toHaveCount(0)
  await page.goto('/profil?onglet=reglages')
  // Au telephone comme sur ordinateur, une ligne du profil mene au mentorat.
  await expect(page.locator('main a[href="/mentorat"]').first()).toBeVisible({ timeout: 20_000 })
})

test('professeur : la page Mentorat dit comment proposer un mentorat', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/connexion')
  await page.getByRole('button', { name: 'Espace professeur' }).click()
  await expect(page).toHaveURL(/\/prof\//)
  await page.goto('/mentorat')
  await expect(page.getByText('Tu n’as pas encore d’élève en mentorat')).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('link', { name: 'Voir mes élèves' })).toHaveAttribute('href', '/prof/eleves')
})
