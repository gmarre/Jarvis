// Annales (A12), en mode demonstration : raccourci du Cartable en 3e, liste des
// sujets, mode guide (un exercice corrige), mode epreuve (copie rendue,
// auto-evaluation face au corrige, note qui dit ce qui est auto-evalue),
// sujets assembles d'un modele (decision D5, adresse en `?v=`), et problemes
// du brevet par theme ouverts seuls en mode guide (etape T0, `?exercice=`).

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

test('eleve de 3e : le modele de 2018 sur une carte, et un autre sujet du meme modele', async ({ page }) => {
  test.setTimeout(120_000)
  await connexionEnTroisieme(page)
  await page.goto('/annales')
  // Les quatre sujets freres de 2018 tiennent sur une seule carte, comme
  // chaque modele 2027 a 4 versions (n° 03 a 10) ; un sujet sans frere
  // (2027 n° 1 et 2) n'a pas le bouton (jamais de bouton inerte).
  await expect(page.getByText('Sujet comme celui de 2018', { exact: true })).toHaveCount(1, { timeout: 30_000 })
  await expect(page.getByText('4 versions')).toHaveCount(9)
  await expect(page.getByText(/Sujet type brevet n/)).toHaveCount(0)
  // Dans la section des cartes : la liste par theme cite aussi ce titre comme origine d'un probleme.
  await expect(page.getByRole('region', { name: 'Brevet', exact: true }).getByText('Examen blanc 2027 n° 1', { exact: true })).toBeVisible()
  const autres = page.getByRole('button', { name: 'Un autre sujet du même modèle' })
  await expect(autres).toHaveCount(9)
  // La carte du modele de 2018 : celle qui porte son titre.
  const carte2018 = page.locator('div').filter({ has: page.getByText('Sujet comme celui de 2018', { exact: true }) }).filter({ has: autres }).last()
  await carte2018.getByRole('button', { name: 'Un autre sujet du même modèle' }).click()

  // Un chiffre par exercice (7), chacun de 1 a 4 ; jamais le premier sujet tel quel.
  await expect(page).toHaveURL(/\/sujet\/TB-DNB-2018-MET-06-1\?v=[1-4]{7}$/, { timeout: 30_000 })
  const v = new URL(page.url()).searchParams.get('v')
  expect(v).not.toBe('1111111')
  const titre = `Sujet comme celui de 2018, version ${v}`
  await expect(page.getByRole('heading', { name: titre })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: titre })).toBeVisible({ timeout: 30_000 })
})

test('eleve de 3e : une version stable au rechargement, rendue sur 100', async ({ page }) => {
  test.setTimeout(120_000)
  await connexionEnTroisieme(page)
  // Exercice 5 pris dans le 3e frere (programme « multiplier par 3 »), le reste dans le 1er.
  await page.goto('/sujet/TB-DNB-2018-MET-06-1?v=1111311')
  await expect(page.getByRole('heading', { name: 'Sujet comme celui de 2018, version 1111311' })).toBeVisible({ timeout: 30_000 })
  await page.getByRole('button', { name: /Comme le jour de l’examen/ }).click()
  await expect(page.getByText(/Multiplier ce nombre par 3[^0-9]/)).toBeVisible()
  await expect(page.getByText(/Multiplier ce nombre par 6[^0-9]/)).toHaveCount(0)

  // Le contexte ne change pas au rechargement : la version tient dans l'adresse.
  await page.reload()
  await page.getByRole('button', { name: /Comme le jour de l’examen/ }).click({ timeout: 30_000 })
  await expect(page.getByText(/Multiplier ce nombre par 3[^0-9]/)).toBeVisible()

  await page.getByRole('button', { name: 'J’ai fini, je saisis mes résultats' }).click()
  await page.getByRole('button', { name: 'Rendre ma copie' }).click()
  await expect(page.getByText('Ta copie est corrigée')).toBeVisible({ timeout: 30_000 })
  // 98 points corriges par Racine et 2 a se donner face au corrige : la copie est sur 100.
  await expect(page.getByText(/^0 sur 98 corrigés par Racine/)).toBeVisible()
  await expect(page.getByText('Encore 2 points à te donner face au corrigé, plus bas.')).toBeVisible()
  // L'exercice 5 de la version 3 a son propre corrige (6x + 9).
  await expect(page.getByText(/6x \+ 9/).first()).toBeVisible()

  await page.getByRole('button', { name: 'Un autre sujet du même modèle' }).click()
  await expect(page).toHaveURL(/\?v=[1-4]{7}$/)
  expect(new URL(page.url()).searchParams.get('v')).not.toBe('1111311')
  await expect(page.getByRole('heading', { name: /^Sujet comme celui de 2018, version [1-4]{7}$/ })).toBeVisible({ timeout: 30_000 })
})

test('eleve de 3e : une version invalide est ignoree, le sujet est servi tel quel', async ({ page }) => {
  test.setTimeout(120_000)
  await connexionEnTroisieme(page)
  await page.goto('/sujet/TB-DNB-2018-MET-06-1?v=19')
  await expect(page.getByRole('heading', { name: /^Sujet type brevet n° 1/ })).toBeVisible({ timeout: 30_000 })
  await expect(page.getByText(/version 19/)).toHaveCount(0)
})

test('eleve de 3e : les problemes du brevet par theme, un probleme ouvert en mode guide', async ({ page }) => {
  test.setTimeout(120_000)
  await connexionEnTroisieme(page)
  await page.goto('/annales')
  const section = page.getByRole('region', { name: 'Problèmes du brevet par thème' })
  await expect(section.getByRole('heading', { name: 'Problèmes du brevet par thème' })).toBeVisible({ timeout: 30_000 })
  // Les themes du college dans l'ordre des listes : l'algebre avant la geometrie.
  const themes = section.locator('summary')
  const noms = await themes.allTextContents()
  expect(noms.findIndex((n) => n.startsWith('Algèbre'))).toBeLessThan(noms.findIndex((n) => n.startsWith('Géométrie')))

  await section.locator('summary', { hasText: /^Géométrie ·/ }).click()
  // Un modele D5 de 4 versions ne donne qu'une entree par probleme : celle de sa base.
  const decor = section.getByRole('link', { name: /Le décor de théâtre/ })
  await expect(decor).toHaveCount(1)
  await expect(decor).toContainText('D’après le brevet de juin 2019, Métropole')
  await expect(decor).toContainText('18 points')
  await decor.click()

  await expect(page).toHaveURL(/\/sujet\/TB-DNB-2027-03\?exercice=ex1$/)
  // Directement en mode guide, sur ce probleme (l'exercice 1 du sujet vient apres les automatismes).
  await expect(page.getByText('Exercice 2 sur 5')).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('heading', { name: /le décor de théâtre/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Comme le jour de l’examen/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Corriger cet exercice' }).click()
  await expect(page.getByText('Exercice corrigé')).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('button', { name: /Exercice suivant/ })).toBeVisible()
})

test('eleve de 3e : un exercice inconnu dans l adresse est ignore', async ({ page }) => {
  test.setTimeout(120_000)
  await connexionEnTroisieme(page)
  await page.goto('/sujet/TB-DNB-2027-03?exercice=ex9')
  await expect(page.getByRole('button', { name: /Comme le jour de l’examen/ })).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('button', { name: /Exercice par exercice/ })).toBeVisible()
})

test('eleve de 3e : apres le sujet, sa synthese et un plan a accepter, retrouve dans Mes progres (retours du 25 novembre, B1 a B4)', async ({ page }) => {
  test.setTimeout(120_000)
  await connexionEnTroisieme(page)
  await page.goto('/annales')
  await page.getByRole('link', { name: 'Ouvrir' }).first().click()
  await page.getByRole('button', { name: /Comme le jour de l’examen/ }).click()
  await page.getByRole('button', { name: 'J’ai fini, je saisis mes résultats' }).click()
  await page.getByRole('button', { name: 'Rendre ma copie' }).click()
  await expect(page.getByText('Ta copie est corrigée')).toBeVisible({ timeout: 30_000 })

  // Copie blanche : tout est a reprendre, le plan commence par une notion.
  await expect(page.getByRole('heading', { name: 'Ta synthèse' })).toBeVisible()
  await expect(page.getByText(/^Commence par /)).toBeVisible()
  await expect(page.getByText(/^Semaine 1/)).toBeVisible()
  await page.getByRole('button', { name: 'D’accord, je le mets dans mon planning' }).click()
  await expect(page.getByText(/C’est dans ton planning/)).toBeVisible()

  await page.goto('/profil')
  await expect(page.getByText('Mon plan de révision').first()).toBeVisible({ timeout: 30_000 })
})
