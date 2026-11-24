// R9, P2 : « Les 4 dernières semaines » ne s'affiche que si l'eleve partage sa
// progression. En demonstration, Lea ne la partage pas : la fiche le dit et ne
// montre aucun chiffre (le calcul lui-meme est teste dans eleveDansLeTemps.test.ts).

const { expect, test } = require('@playwright/test')

test('professeur : sans partage, ni semaines ni chiffres sur la fiche d’un élève', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/connexion')
  await page.getByRole('button', { name: 'Espace professeur' }).click()
  await expect(page).toHaveURL(/\/prof\//)
  await page.goto('/prof/eleves/eleve-lea?prenom=Léa')
  await expect(page.getByText('Progression non partagée')).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('region', { name: /Les 4 dernières semaines de/ })).toHaveCount(0)
})
