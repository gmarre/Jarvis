// Calendrier des cours (retours de Gauthier du 9 novembre 2026, R0 et R3) :
// onglet « Calendrier » en haut sur ordinateur, tous les professeurs, et leurs
// filtres (ville, classe enseignee, notion a debloquer, professeur sans
// creneau), en mode demonstration.

const { expect, test } = require('@playwright/test')

test('eleve : le calendrier, ses professeurs et leurs filtres', async ({ page }) => {
  await page.goto('/connexion')
  await page.getByRole('button', { name: 'Élève de démonstration (Léa, 4e)' }).click()
  await expect(page).toHaveURL(/\/travail/)
  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    await page.getByRole('link', { name: 'Calendrier' }).first().click()
  } else {
    await page.goto('/cours')
  }
  await expect(page.getByRole('heading', { name: 'Calendrier des cours' })).toBeVisible()

  const barre = page.getByRole('group', { name: 'Professeurs' })
  await expect(barre.getByRole('button', { name: /Sarah K\./ })).toBeVisible()

  // La ville du professeur (0042).
  await page.getByLabel('Ville du professeur').selectOption('Bordeaux')
  await expect(barre.getByRole('button', { name: /Sarah K\./ })).toBeVisible()
  await expect(barre.getByRole('button', { name: /Marc B\./ })).toHaveCount(0)
  await page.getByLabel('Ville du professeur').selectOption('')

  // La classe : Sarah enseigne du CM1 a la 6e, pas en 4e.
  await page.getByText('Qui enseigne en 4e').click()
  await expect(barre.getByRole('button', { name: /Sarah K\./ })).toHaveCount(0)
  await expect(barre.getByRole('button', { name: /Marc B\./ })).toBeVisible()
  await page.getByText('Qui enseigne en 4e').click()

  // Un professeur choisi sans creneau dans la semaine : on le dit, avec sa page.
  await barre.getByRole('button', { name: /Sarah K\./ }).click()
  await page.getByRole('button', { name: 'Semaine suivante', exact: true }).click()
  await page.getByRole('button', { name: 'Semaine suivante', exact: true }).click()
  await expect(page.getByText('Sarah K. n’a pas de créneau cette semaine.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Voir son profil' })).toHaveAttribute('href', '/profs/prof-sarah')
  // Le calendrier reste la, meme vide.
  await expect(page.getByText(/Aucun créneau cette semaine avec ces filtres/)).toBeVisible()
})
