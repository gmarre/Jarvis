// Le Cartable (sprint C18), en mode demonstration, au telephone et sur
// ordinateur : domaines, chapitres, chapitre en quatre onglets, recherche,
// raccourci du controle prevu.

const { expect, test } = require('@playwright/test')

async function connexionLea(page) {
  await page.goto('/connexion')
  await page.getByRole('button', { name: 'Élève de démonstration (Léa, 4e)' }).click()
  await expect(page).toHaveURL(/\/travail/)
}

/** Ordinateur : trois colonnes et libelles entiers ; telephone : une pile d'ecrans. */
function surOrdinateur(page) {
  return (page.viewportSize()?.width ?? 0) >= 1024
}

/** Annonce un controle dans la session de demonstration, dans `jours` jours. */
async function prevoirControle(page, jours, chapitres, competences) {
  await page.evaluate(
    ({ jours, chapitres, competences }) => {
      const s = JSON.parse(window.localStorage.getItem('racine.session.v2'))
      const d = new Date(Date.now() + jours * 86400000)
      const jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      s.controles = [{ id: 'c-e2e', eleve_id: s.profile.id, date_controle: jour, chapitres, competences, cree_le: new Date().toISOString() }]
      window.localStorage.setItem('racine.session.v2', JSON.stringify(s))
    },
    { jours, chapitres, competences },
  )
}

test('eleve : le cartable, du domaine au chapitre et ses quatre onglets', async ({ page }) => {
  await connexionLea(page)
  await page.goto('/cartable')
  const ordinateur = surOrdinateur(page)
  // Premier ecran du Cartable : charge a la demande, le premier passage compile la page.
  await expect(page.getByRole('link', { name: /^Fractions/ })).toBeVisible({ timeout: 30_000 })
  if (!ordinateur) await expect(page.getByRole('heading', { name: 'Mon cartable' })).toBeVisible()

  // Les douze domaines, avec leur nombre de chapitres jusqu'a la 4e.
  for (const nom of ['Numération', 'Calcul', 'Fractions', 'Espace et géométrie', 'Probabilités', 'Programmation']) {
    await expect(page.getByRole('link', { name: new RegExp(`^${nom}`) })).toBeVisible()
  }
  await page.getByRole('link', { name: /^Fractions/ }).click()
  await expect(page).toHaveURL(/\/cartable\/C$/)

  // Les chapitres, sans la classe entre parentheses, avec les notions acquises.
  const chapitre = page.getByRole('link', { name: /^Nombres rationnels : produit, inverse, quotient, problèmes/ })
  await expect(chapitre).toBeVisible()
  await expect(page.getByText(/\(4e\)/)).toHaveCount(0)
  await chapitre.click()
  await expect(page).toHaveURL(/\/cartable\/chapitre\/MM-C-06/)

  // Le chapitre s'ouvre sur Exercices : une ligne par notion.
  await expect(page.getByRole('tab', { name: 'Exercices' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByText("Inverse d'un nombre").first()).toBeVisible()
  await expect(page.getByRole('img', { name: /sur 12 faits/ }).first()).toBeVisible()

  // Lecon : les cartes de la lecon (R2), la carte mentale au bouton et la fiche a imprimer ;
  await page.getByRole('tab', { name: 'Leçon' }).click()
  await expect(page).toHaveURL(/onglet=lecon/)
  await expect(page.locator('article[data-idee]').first()).toBeVisible()
  await page.getByRole('button', { name: 'Voir la carte mentale' }).click()
  await expect(page.getByRole('dialog', { name: 'Carte mentale' })).toBeVisible()
  await page.getByRole('button', { name: 'Fermer la carte mentale' }).click()
  await expect(page.getByRole('link', { name: 'Fiche à imprimer' })).toBeVisible()
  // « Voir autrement » (A8, pilote Fractions) : bouton sur ordinateur, onglet au telephone.
  if ((page.viewportSize()?.width ?? 0) >= 1024) await expect(page.getByRole('button', { name: 'Voir autrement' }).first()).toBeVisible()
  else await expect(page.getByRole('tab', { name: 'Autrement' }).first()).toBeVisible()

  // Cartes defi : le compte du chapitre, et « Réviser » ouvre les cartes.
  await page.getByRole('tab', { name: ordinateur ? 'Cartes défi' : 'Défis' }).click()
  await expect(page.getByText('40 cartes défi dans ce chapitre')).toBeVisible()
  await page.getByRole('link', { name: /^Réviser « / }).click()
  await expect(page).toHaveURL(/\/defi\/C/)
  await page.goBack()

  // Grands problemes : duree, etat, et le lien vers l'epreuve.
  await page.getByRole('tab', { name: ordinateur ? 'Grands problèmes' : 'Problèmes' }).click()
  const memo = page.getByRole('link', { name: /Le mémo des inverses/ })
  await expect(memo).toContainText('15 min environ')
  await expect(memo).toContainText('Pas encore')
  await memo.click()
  await expect(page).toHaveURL(/\/super\/SX-C018-01/)
})

test('eleve : la recherche du cartable range les resultats par type', async ({ page }) => {
  await connexionLea(page)
  await page.goto('/cartable')
  if (surOrdinateur(page)) {
    await page.getByRole('searchbox', { name: 'Chercher dans le cartable' }).fill('inverse')
  } else {
    await page.getByRole('link', { name: /Chercher une leçon/ }).click()
    await expect(page).toHaveURL(/\/cartable\/recherche/)
    await page.getByRole('searchbox', { name: 'Chercher dans le cartable' }).fill('inverse')
  }
  await expect(page).toHaveURL(/q=inverse/)
  await expect(page.getByRole('heading', { name: 'Exercices' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Grands problèmes' })).toBeVisible()
  await page.getByRole('link', { name: /Le mémo des inverses/ }).click()
  await expect(page).toHaveURL(/\/super\/SX-C018-01/)
})

test('eleve : le raccourci du controle prevu et son etiquette', async ({ page }) => {
  await connexionLea(page)
  await prevoirControle(page, 3, ['MM-C-06'], ['C018', 'C017'])
  await page.goto('/cartable')
  await expect(page.getByRole('heading', { name: /^Pour ton contrôle d/ })).toBeVisible()
  await page.getByRole('region', { name: /^Pour ton contrôle d/ }).getByRole('link').first().click()
  await expect(page).toHaveURL(/\/cartable\/chapitre\/MM-C-06/)
  if (!surOrdinateur(page)) await page.goto('/cartable/C')
  await expect(page.getByText('contrôle', { exact: true })).toBeVisible()
})

test.describe('cartable a 360 x 640', () => {
  test.use({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true })

  test('aucun ecran ne deborde', async ({ page }) => {
    // Sept rechargements complets de l'application : plus long que la minute par defaut.
    test.setTimeout(150_000)
    await connexionLea(page)
    for (const chemin of [
      '/cartable',
      '/cartable/C',
      '/cartable/chapitre/MM-C-06',
      '/cartable/chapitre/MM-C-06?onglet=lecon',
      '/cartable/chapitre/MM-C-06?onglet=defis',
      '/cartable/chapitre/MM-C-06?onglet=problemes',
      '/cartable/recherche?q=fraction',
    ]) {
      await page.goto(chemin)
      // Chaque adresse recharge toute l'application (serveur de developpement) : 15 s au plus.
      await expect(page.getByRole('heading').first(), chemin).toBeVisible({ timeout: 15_000 })
      const deborde = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(deborde, `${chemin} deborde de ${deborde} px`).toBeLessThanOrEqual(0)
    }
    // Quatre onglets de 44 px au moins.
    await page.goto('/cartable/chapitre/MM-C-06')
    for (const nom of ['Leçon', 'Exercices', 'Défis', 'Problèmes']) {
      const boite = await page.getByRole('tab', { name: nom }).boundingBox()
      expect(boite.height).toBeGreaterThanOrEqual(44)
    }
  })

  test('une adresse inconnue revient a l accueil du cartable', async ({ page }) => {
    await connexionLea(page)
    await page.goto('/cartable/chapitre/MM-INCONNU')
    await expect(page).toHaveURL(/\/cartable$/)
    await page.goto('/cartable/Z')
    await expect(page).toHaveURL(/\/cartable$/)
  })
})
