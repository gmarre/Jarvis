// « Voir autrement » (A7, A8), en demonstration, sur une lecon du pilote
// Fractions : sur ordinateur la carte s'ouvre en deux, au telephone deux faces.

const { expect, test } = require('@playwright/test')

test('eleve : une autre explication sous une idee de la lecon', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/connexion')
  await page.getByRole('button', { name: 'Élève de démonstration (Léa, 4e)' }).click()
  await expect(page).toHaveURL(/\/travail/)
  await page.goto('/cartes/MM-C-02')
  // R8 : un bouton plein « Voir autrement » sur chaque carte (ordinateur et telephone),
  // un bandeau en tete de lecon qui ouvre toutes les explications.
  const bouton = page.getByRole('button', { name: 'Voir autrement', exact: true }).first()
  await expect(bouton).toBeVisible({ timeout: 30_000 })
  await bouton.click()
  await expect(page.getByRole('button', { name: 'Masquer l’autre explication' }).first()).toBeVisible()
  const bandeau = page.getByRole('region', { name: 'Voir autrement dans cette leçon' })
  await expect(bandeau.getByText(/idées? s’expliquen?t? aussi autrement/)).toBeVisible()
  await expect(bandeau.getByRole('button')).toHaveText('Tout voir autrement')
  await bandeau.getByRole('button').click()
  await expect(bandeau.getByRole('button')).toHaveText('Revenir aux règles')
  await expect(page.getByRole('button', { name: 'Voir autrement', exact: true })).toHaveCount(0)
  await bandeau.getByRole('button').click()
  await expect(page.getByRole('button', { name: 'Voir autrement', exact: true }).first()).toBeVisible()
  // Le libelle de la methode, jamais son origine (decision 7 du 10 novembre).
  await expect(page.getByText(/Avec des barres|En image|Avec des mots|Dans la vie|Pas à pas|Un cran à la fois|Deux chemins|Je vérifie seul/).first()).toBeVisible()
  await expect(page.getByText(/Singapour|Montessori|Japon/)).toHaveCount(0)
})

// « Cherche d'abord » (decision 10) : le probleme ouvert de la carte, servi par
// Go avant la lecon d'une notion nouvelle de 6e ou au-dela. Lea (demonstration)
// a pour priorites A010 (CE2) et C003 (CE1) : du primaire, sa seance Go n'en a
// donc pas. La page s'essaie ici sur MM-C-04 (C032, 6e), ouverte directement
// puis dans une seance injectee comme dans parcours.spec.cjs.

async function connexionLea(page) {
  await page.goto('/connexion')
  await page.getByRole('button', { name: 'Élève de démonstration (Léa, 4e)' }).click()
  await expect(page).toHaveURL(/\/travail/)
}

test('eleve : « Cherche d’abord » ouvert directement, la réponse au toucher', async ({ page }) => {
  test.setTimeout(120_000)
  await connexionLea(page)
  await page.goto('/cartes/MM-C-04/cherche')
  await expect(page.getByRole('heading', { name: 'Cherche d’abord' })).toBeVisible({ timeout: 30_000 })
  await expect(page.getByText('Avant la leçon, essaie de trouver seul. Ce n’est pas noté : tu compares ensuite avec la réponse.')).toBeVisible()
  await expect(page.getByText('Six tablettes, sept enfants')).toBeVisible()
  await expect(page.getByText(/6 septièmes/)).toHaveCount(0)
  await page.getByRole('button', { name: 'Voir la réponse' }).click()
  await expect(page.getByText(/6 septièmes/)).toBeVisible()
  // Hors seance, pas de barre de seance : la page mene elle-meme a la lecon.
  await expect(page.getByText(/^À suivre :/)).toHaveCount(0)
  await page.getByRole('link', { name: 'Lire la leçon' }).click()
  await expect(page).toHaveURL(/\/cartes\/MM-C-04$/)
})

test('eleve : une carte sans « Cherche d’abord » mène à sa leçon, jamais à une page vide', async ({ page }) => {
  test.setTimeout(120_000)
  await connexionLea(page)
  await page.goto('/cartes/MM-A-06/cherche')
  await expect(page).toHaveURL(/\/cartes\/MM-A-06$/)
})

test('eleve : dans la séance Go, « Cherche d’abord » enchaîne vers la leçon', async ({ page }) => {
  test.setTimeout(120_000)
  await connexionLea(page)
  await page.evaluate(() => {
    const d = new Date()
    const jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const etapes = [
      { quoi: 'Cherche d’abord', adresse: '/cartes/MM-C-04/cherche' },
      { quoi: 'La leçon', adresse: '/cartes/MM-C-04' },
    ]
    window.sessionStorage.setItem('racine.seance.v1', JSON.stringify({ jour, etapes, faites: 0 }))
  })
  await page.goto('/cartes/MM-C-04/cherche')
  await expect(page.getByText('À suivre : La leçon')).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('link', { name: 'Lire la leçon' })).toHaveCount(0)
  // Rien n'est corrige : la page compte comme faite des qu'elle est ouverte.
  const faites = await page.evaluate(() => JSON.parse(window.sessionStorage.getItem('racine.seance.v1')).faites)
  expect(faites).toBe(1)
  await page.getByRole('link', { name: 'Continuer (2 sur 2)' }).click()
  await expect(page).toHaveURL(/\/cartes\/MM-C-04$/)
  await expect(page.getByText('C’est la dernière étape de ta séance.')).toBeVisible()
})
