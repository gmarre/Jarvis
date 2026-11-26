// Profil (sprint C18), en mode demonstration : « Mes progrès » et « Mes
// réglages » au telephone, progres et reglages cote a cote sur ordinateur.

const { expect, test } = require('@playwright/test')

async function connexionDemo(page, bouton) {
  await page.goto('/connexion')
  await page.getByRole('button', { name: bouton }).click()
}

function surOrdinateur(page) {
  return (page.viewportSize()?.width ?? 0) >= 1024
}

/** Des reponses aujourd'hui, il y a une semaine et il y a deux semaines, dans la session de demonstration. */
async function ajouterDesSeances(page) {
  await page.evaluate(() => {
    const s = JSON.parse(window.localStorage.getItem('racine.session.v2'))
    ;[0, 7, 14].forEach((jours, i) => {
      const d = new Date(Date.now() - jours * 86400000).toISOString()
      s.attempts.push({ id: `p-${i}`, exercise_id: `C018-x${i}`, skill_id: 'C018', answer: '1', is_correct: i % 2 === 0, duration_s: 30, created_at: d })
    })
    window.localStorage.setItem('racine.session.v2', JSON.stringify(s))
  })
}

test('eleve : mes progres, chiffres cles et semaines ; mes reglages en lignes', async ({ page }) => {
  await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
  await expect(page).toHaveURL(/\/travail/)
  await ajouterDesSeances(page)
  await page.goto('/profil')
  const ordinateur = surOrdinateur(page)

  if (!ordinateur) {
    await expect(page.getByRole('heading', { name: 'Léa' })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Mes progrès' })).toHaveAttribute('aria-selected', 'true')
  } else {
    await expect(page.getByRole('heading', { name: 'Mes progrès' })).toBeVisible()
    // Sur ordinateur, pas d'onglets : les reglages sont dans la colonne de droite.
    await expect(page.getByRole('tab')).toHaveCount(0)
  }

  // Les quatre chiffres cles.
  for (const nom of ['Séances tenues', 'Semaines tenues', /Justes du (1er|premier) coup/, 'Notions acquises']) {
    await expect(page.getByText(nom).first()).toBeVisible()
  }
  await expect(page.getByText(/^\d+ sur \d+$/).first()).toBeVisible()

  // 8 semaines au telephone, 12 sur ordinateur.
  await expect(page.getByRole('img', { name: /^Semaine du / })).toHaveCount(ordinateur ? 12 : 8)
  await expect(page.getByRole('heading', { name: ordinateur ? 'Mes 12 dernières semaines' : 'Mes semaines' })).toBeVisible()

  // Ce qui marche : selon le travail seulement, rien sur l'explication ni sur les dessins.
  await expect(page.getByRole('heading', { name: 'Ce qui marche pour toi' })).toBeVisible()
  await expect(page.getByRole('img', { name: /^Exercices : \d+ justes du premier coup/ })).toBeVisible()
  await expect(page.getByText('Selon l’explication')).toHaveCount(0)
  await expect(page.getByText(/Les dessins t'aident/)).toHaveCount(0)

  await expect(page.getByRole('heading', { name: 'Mes domaines jusqu’à la 4e' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Mes contrôles' })).toBeVisible()
  // Mes niveaux (P6) : cinq barres, de « Solide » a « Premier pas », dites en mots.
  await expect(page.getByRole('heading', { name: 'Mes niveaux' })).toBeVisible()
  await expect(page.getByRole('img', { name: /^Niveau \d sur 5, .+ : \d+ notions?/ })).toHaveCount(5)
  await expect(page.getByRole('heading', { name: /^Mon mois d/ })).toBeVisible()

  // Mes reglages : chaque ligne ouvre la carte d'avant.
  if (!ordinateur) {
    await page.getByRole('tab', { name: 'Mes réglages' }).click()
    await expect(page).toHaveURL(/onglet=reglages/)
  }
  const reglages = ordinateur ? page.getByRole('complementary', { name: 'Mes réglages' }) : page.getByRole('tabpanel')
  for (const titre of ['Mon compte', 'Mon rythme et mes rappels', 'Mes profs', 'Mon parent', 'Visible des professeurs', 'Connexion', 'Abonnement', 'Mes données', 'Ambiance']) {
    await expect(reglages.getByRole('region', { name: titre })).toBeVisible()
  }
  // Retours du 25 novembre (R1) : chaque reglage s'ouvre dans une fenetre, que Echap ou « Fermer » referme.
  await reglages.getByRole('region', { name: 'Mon rythme et mes rappels' }).getByRole('button', { name: 'Changer' }).click()
  await expect(page.getByRole('dialog', { name: 'Mon rythme et mes rappels' }).getByRole('radiogroup', { name: 'Séances visées par semaine' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await reglages.getByRole('region', { name: 'Abonnement' }).getByRole('button', { name: 'Voir' }).click()
  await expect(page.getByRole('dialog', { name: 'Abonnement' }).getByText('Abonnement, pour mon parent')).toBeVisible()
  await page.getByRole('button', { name: 'Fermer : Abonnement' }).click()
  await reglages.getByRole('region', { name: 'Mes données' }).getByRole('button', { name: 'Gérer' }).click()
  await expect(page.getByRole('button', { name: 'Exporter mes données' })).toBeVisible()
  await page.keyboard.press('Escape')
  await reglages.getByRole('region', { name: 'Mon compte' }).getByRole('button', { name: 'Modifier' }).click()
  await page.getByRole('dialog', { name: 'Mon compte' }).getByRole('button', { name: 'Modifier' }).click()
  await expect(page.getByLabel('Prénom')).toHaveValue('Léa')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Se déconnecter' })).toBeVisible()
})

test('professeur : le profil n a que les reglages', async ({ page }) => {
  await connexionDemo(page, 'Espace professeur')
  await expect(page).toHaveURL(/\/prof\//)
  await page.goto('/profil')
  await expect(page.getByRole('heading', { name: 'Mon profil' })).toBeVisible()
  await expect(page.getByText('Séances tenues')).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Ma fiche de professeur' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Se déconnecter' })).toBeVisible()
})

test.describe('profil a 360 x 640', () => {
  test.use({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true })

  test('les deux onglets tiennent en largeur', async ({ page }) => {
    await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
    await expect(page).toHaveURL(/\/travail/)
    for (const chemin of ['/profil', '/profil?onglet=reglages']) {
      await page.goto(chemin)
      await expect(page.getByRole('heading').first()).toBeVisible()
      const deborde = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(deborde, `${chemin} deborde de ${deborde} px`).toBeLessThanOrEqual(0)
    }
  })
})
