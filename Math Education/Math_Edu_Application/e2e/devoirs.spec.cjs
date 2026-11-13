// Devoirs blancs (A11), en mode demonstration : raccourci du Cartable, la
// classe de l'eleve d'abord puis les classes d'avant, jamais une classe
// d'apres ; un devoir n'apparait pas dans les annales ; quitter un devoir
// ramene a la liste des devoirs.

const { expect, test } = require('@playwright/test')

async function connexion(page, classe) {
  await page.goto('/connexion')
  await page.getByRole('button', { name: 'Élève de démonstration (Léa, 4e)' }).click()
  await expect(page).toHaveURL(/\/travail/)
  if (classe) {
    await page.evaluate((c) => {
      const s = JSON.parse(window.localStorage.getItem('racine.session.v2'))
      s.profile.niveau_scolaire = c
      window.localStorage.setItem('racine.session.v2', JSON.stringify(s))
    }, classe)
  }
}

test('eleve de 4e : sa classe, puis la 5e et la 6e pour revoir, jamais la 3e, puis retour a la liste', async ({ page }) => {
  test.setTimeout(120_000)
  await connexion(page, null)
  await page.goto('/cartable')
  await page.getByRole('link', { name: /Devoirs blancs/ }).first().click({ timeout: 30_000 })
  await expect(page).toHaveURL(/\/devoirs-blancs$/)
  await expect(page.getByRole('heading', { name: 'Devoirs blancs' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Ta classe : 4e' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Pour revoir : 5e' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Pour revoir : 6e' })).toBeVisible()
  await expect(page.getByText('Devoir blanc de 5e', { exact: false }).first()).toBeVisible()
  await expect(page.getByText('Devoir blanc de 3e', { exact: false })).toHaveCount(0)
  await expect(page.getByText(/Chapitre géométrie, écrit par Racine/).first()).toBeVisible()

  await page.getByRole('link', { name: 'Ouvrir' }).first().click()
  await expect(page.getByRole('button', { name: /Comme en classe/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Plus facile qu’en classe/ })).toBeVisible()
  await page.getByRole('button', { name: /Exercice par exercice/ }).click()
  await expect(page.getByText('Exercice 1 sur 4')).toBeVisible()
  await page.getByRole('button', { name: /pas encore rendue/ }).click()
  await expect(page).toHaveURL(/\/devoirs-blancs$/)
})

test('eleve de 3e : sa classe d abord, et les annales sans devoir', async ({ page }) => {
  test.setTimeout(120_000)
  await connexion(page, '3e')
  await page.goto('/devoirs-blancs')
  await expect(page.getByRole('heading', { name: 'Ta classe : 3e' })).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('heading', { name: 'Pour revoir : 6e' })).toBeVisible()
  await page.goto('/annales')
  await expect(page.getByRole('heading', { name: 'Annales' })).toBeVisible({ timeout: 30_000 })
  await expect(page.getByText('Devoir blanc', { exact: false })).toHaveCount(0)
})
