// R8 : apres deux erreurs de suite, l'ecran d'exercice propose de lui-meme
// l'explication « Voir autrement » de la lecon (demonstration, Lea, C006 de la
// lecon Fractions MM-C-02, qui a des explications). Les reponses sont donnees
// fausses autant que possible ; un QCM peut tomber juste, d'ou la boucle.

const { expect, test } = require('@playwright/test')

async function repondreFaux(page) {
  const champ = page.getByPlaceholder(/Ta réponse/)
  if (await champ.count()) return champ.fill('999999')
  const aPlacer = page.getByRole('list', { name: 'Étapes à placer' })
  if (await aPlacer.count()) {
    // Toujours la derniere : un ordre presque toujours faux.
    while (await aPlacer.count()) await aPlacer.getByRole('button').last().click()
    return
  }
  await page.getByRole('radiogroup').getByRole('radio').last().click()
}

test('eleve : deux erreurs de suite, « Et si tu le voyais autrement ? »', async ({ page }) => {
  test.setTimeout(180_000)
  await page.goto('/connexion')
  await page.getByRole('button', { name: 'Élève de démonstration (Léa, 4e)' }).click()
  await expect(page).toHaveURL(/\/travail/)
  await page.goto('/exercice/C006')
  const bloc = page.getByRole('region', { name: 'Et si tu le voyais autrement ?' })
  for (let i = 0; i < 10; i++) {
    await expect(page.getByRole('button', { name: 'Valider' })).toBeVisible({ timeout: 30_000 })
    await repondreFaux(page)
    await page.getByRole('button', { name: 'Valider' }).click()
    await expect(page.getByText(/C'est juste\.|Pas encore\. La réponse était/)).toBeVisible()
    if (await bloc.count()) break
    const suivant = page.getByRole('button', { name: /Exercice suivant|Continuer ici/ })
    if (!(await suivant.count())) break
    await suivant.click()
  }
  await expect(bloc).toBeVisible()
  await expect(bloc.getByText('Voir autrement', { exact: true })).toBeVisible()
  await expect(bloc.getByRole('link', { name: /Toute la leçon/ })).toHaveAttribute('href', '/cartes/MM-C-02')
})
