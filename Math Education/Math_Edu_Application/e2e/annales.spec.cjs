// Annales (A12), en mode demonstration : raccourci du Cartable en 3e, liste des
// sujets, mode guide (un exercice corrige), mode epreuve (copie rendue,
// auto-evaluation face au corrige, note qui dit ce qui est auto-evalue).

const { expect, test } = require('@playwright/test')

async function connexionEnTroisieme(page) {
  await page.goto('/connexion')
  await page.getByRole('button', { name: 'Élève de démonstration (Léa, 4e)' }).click()
  await expect(page).toHaveURL(/\/travail/)
  await page.evaluate(() => {
    const s = JSON.parse(window.localStorage.getItem('racine.session.v2'))
    s.profile.niveau_scolaire = '3e'
    window.localStorage.setItem('racine.session.v2', JSON.stringify(s))
  })
}

test('eleve de 3e : un sujet type brevet, exercice par exercice', async ({ page }) => {
  test.setTimeout(120_000)
  await connexionEnTroisieme(page)
  await page.goto('/cartable')
  await page.getByRole('link', { name: /Annales du brevet/ }).click({ timeout: 30_000 })
  await expect(page).toHaveURL(/\/annales$/)
  await expect(page.getByRole('heading', { name: 'Annales' })).toBeVisible()
  // Jamais presente comme un sujet officiel.
  await expect(page.getByText(/Sujet type, écrit par Racine d’après le sujet de 2018/).first()).toBeVisible()

  await page.getByRole('link', { name: 'Ouvrir' }).first().click()
  await page.getByRole('button', { name: /Exercice par exercice/ }).click()
  await expect(page.getByText('Exercice 1 sur 7')).toBeVisible()
  await expect(page.getByRole('button', { name: /pas encore rendue/ })).toBeVisible()

  // Exercice 1, question 1 : hemispheres, latitude et longitude de Rio.
  await page.getByRole('radio', { name: /Sud et Ouest/ }).click()
  const champs = page.locator('input[type="text"], input[inputmode]')
  await champs.nth(0).fill('23')
  await champs.nth(1).fill('43')
  await page.getByRole('button', { name: 'Corriger cet exercice' }).click()

  await expect(page.getByText('Exercice corrigé')).toBeVisible()
  await expect(page.getByText(/corrigés par Racine/).first()).toBeVisible()
  await expect(page.getByText('La rédaction n’est pas notée.', { exact: false }).first()).toBeVisible()
  await expect(page.getByText('Corrigé', { exact: true }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: /Exercice suivant/ })).toBeVisible()
})

test('eleve de 3e : le sujet comme le jour de l examen, puis l auto-evaluation', async ({ page }) => {
  test.setTimeout(120_000)
  await connexionEnTroisieme(page)
  await page.goto('/annales')
  await page.getByRole('link', { name: 'Ouvrir' }).first().click()
  await page.getByRole('button', { name: /Comme le jour de l’examen/ }).click()
  await expect(page.getByText(/^Reste /)).toBeVisible()
  await page.getByRole('button', { name: 'J’ai fini, je saisis mes résultats' }).click()
  await page.getByRole('button', { name: 'Rendre ma copie' }).click()

  await expect(page.getByText('Ta copie est corrigée')).toBeVisible({ timeout: 30_000 })
  // Copie blanche : tout est a revoir, rien n'est juste.
  await expect(page.getByText('À revoir')).toBeVisible()
  const grille = page.getByRole('checkbox')
  await expect(grille.first()).toBeVisible()
  await grille.first().check()
  await page.getByRole('button', { name: 'Enregistrer mon auto-évaluation' }).click()
  await expect(page.getByText(/que tu t’es donnés face au corrigé/)).toBeVisible()
  await expect(grille.first()).toBeDisabled()
})

test('eleve de 3e : un sujet au format 2027, automatismes puis problemes', async ({ page }) => {
  test.setTimeout(120_000)
  await connexionEnTroisieme(page)
  await page.goto('/sujet/TB-DNB-2027-01')
  await expect(page.getByText('Automatismes : 20 min, sans calculatrice')).toBeVisible({ timeout: 30_000 })
  await expect(page.getByText('Problèmes : 1 h 40, avec calculatrice')).toBeVisible()
  await page.getByRole('button', { name: /Comme le jour de l’examen/ }).click()
  await expect(page.getByText('Partie 1 sur 2 : Automatismes')).toBeVisible()
  await expect(page.getByText(/^Reste (19|20):/)).toBeVisible()
  await page.getByRole('button', { name: 'Partie suivante : Problèmes' }).click()
  await expect(page.getByText('Partie 2 sur 2 : Problèmes')).toBeVisible()
  await expect(page.getByText(/^Reste 1:(39|40):/)).toBeVisible()
  await page.getByRole('button', { name: 'J’ai fini, je saisis mes résultats' }).click()
  await expect(page.getByRole('button', { name: 'Rendre ma copie' })).toBeVisible()
})
