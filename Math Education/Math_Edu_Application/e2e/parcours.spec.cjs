// Parcours eleve, professeur et parent, en mode demonstration.
// Chaque test part d'un navigateur vierge (stockage local vide).

const { expect, test } = require('@playwright/test')

async function connexionDemo(page, bouton) {
  await page.goto('/connexion')
  await page.getByRole('button', { name: bouton }).click()
}

test('eleve : connexion, exercice corrige, parcours et cartes', async ({ page }) => {
  await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
  await expect(page).toHaveURL(/\/travail/)

  // La priorite du jour ouvre un exercice ; une reponse vide n'est pas envoyee,
  // une reponse fausse est corrigee avec la bonne reponse.
  await page.getByRole('button', { name: 'Commencer' }).first().click()
  await expect(page).toHaveURL(/\/exercice\//)
  // La page d'exercice se charge a la demande : attendre son bouton.
  await expect(page.getByRole('button', { name: 'Valider' })).toBeVisible()
  const champ = page.getByPlaceholder(/Ta réponse/)
  if (await champ.count()) {
    await champ.fill('999999')
  } else {
    await page.getByRole('radiogroup').getByRole('radio').first().click()
  }
  await page.getByRole('button', { name: 'Valider' }).click()
  await expect(page.getByText(/C'est juste\.|Pas encore\. La réponse était/)).toBeVisible()

  await page.goto('/parcours')
  await expect(page.getByRole('heading').first()).toBeVisible()

  await page.goto('/cartes')
  await expect(page.getByRole('heading').first()).toBeVisible()
})

test('eleve : parcours en trois onglets, chemin actif et controle prevu', async ({ page }) => {
  await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
  await expect(page).toHaveURL(/\/travail/)
  await page.goto('/parcours')

  // Mon chemin : prendre un chemin le rend actif (un seul a la fois).
  await page.getByRole('button', { name: /Prendre ce chemin/ }).first().click()
  await expect(page.getByText('Mon chemin actif')).toBeVisible()

  // Ma classe : les domaines de la classe, acquis ou a travailler.
  await page.getByRole('tab', { name: 'Ma classe' }).click()
  await expect(page.getByRole('button', { name: 'Voir le graphe' }).first()).toBeVisible()

  // J'ai un controle : un chapitre, une date dans une semaine.
  await page.getByRole('tab', { name: "J'ai un contrôle" }).click()
  await page.getByRole('button', { name: "J'ai un contrôle" }).click()
  const dans7 = new Date(Date.now() + 7 * 86400000)
  const jour = `${dans7.getFullYear()}-${String(dans7.getMonth() + 1).padStart(2, '0')}-${String(dans7.getDate()).padStart(2, '0')}`
  await page.getByLabel('Date du contrôle').fill(jour)
  await page.getByRole('button', { name: 'Ajouter' }).first().click()
  await page.getByRole('button', { name: 'Préparer ce contrôle' }).click()
  await expect(page.getByText(/^Contrôle du /)).toBeVisible()

  // Le travail du jour commence par lui.
  await page.goto('/travail')
  await expect(page.getByText(/Contrôle dans 7 jours/)).toBeVisible()
})

test('eleve : mon graphe, trois dessins et une competence touchee', async ({ page }) => {
  await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
  await expect(page).toHaveURL(/\/travail/)
  await page.getByRole('link', { name: 'Voir mon graphe' }).click()
  await expect(page).toHaveURL(/onglet=graphe/)

  for (const dessin of ['Métro', 'Racines', 'Constellation']) {
    await page.getByRole('radio', { name: dessin, exact: true }).click()
    await expect(page.locator('svg [data-id]').first()).toBeAttached()
  }
  await page.getByRole('radio', { name: 'Ma classe et ses racines' }).click()

  // Une competence touchee ouvre son panneau, avec ses actions.
  const noeud = page.locator('svg [data-id]').nth(3)
  const id = await noeud.getAttribute('data-id')
  await noeud.dispatchEvent('pointerdown', { pointerId: 1, clientX: 0, clientY: 0 })
  await noeud.dispatchEvent('pointerup', { pointerId: 1, clientX: 0, clientY: 0 })
  const libelle = await noeud.locator('title').textContent()
  await expect(page.getByRole('complementary').getByRole('heading', { name: libelle })).toBeVisible()
  expect(id).toMatch(/^[A-P][0-9]{3}$/)
})

test('eleve : recherche, filtres des cartes et fiche a imprimer', async ({ page }) => {
  await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
  await expect(page).toHaveURL(/\/travail/)

  // La recherche part de l'onglet Lecons depuis l'audit UX (plus de loupe dans l'en-tete).
  await page.goto('/cartes')
  await page.getByRole('link', { name: 'Tout rechercher' }).click()
  await page.getByLabel('Rechercher dans le cours').fill('fraction')
  const competences = page.getByRole('region', { name: 'Compétences' })
  await expect(competences).toBeVisible()
  await competences.getByRole('link', { name: 'Carte mentale' }).first().click()
  await expect(page).toHaveURL(/\/cartes\/MM-/)

  // La fiche : la carte en plan, les cartes defi cote a cote, le bouton d'impression.
  await page.getByRole('link', { name: 'Fiche à imprimer' }).click()
  await expect(page.getByText("L'essentiel")).toBeVisible()
  await expect(page.getByRole('button', { name: 'Imprimer ou enregistrer en PDF' })).toBeVisible()

  // /cartes : un domaine, puis un mot.
  await page.goto('/cartes')
  await page.getByRole('button', { name: 'Fractions' }).click()
  await page.getByLabel('Chercher une leçon').fill('zzzz')
  await expect(page.getByText('Aucune leçon ne correspond.', { exact: false })).toBeVisible()
})

test('eleve : super exercice rendu d un bloc, score et passage', async ({ page }) => {
  await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
  await expect(page).toHaveURL(/\/travail/)

  // Copie rendue sans reponse : chaque question est corrigee et comptee fausse.
  await page.goto('/super/SX-C012-01')
  await page.getByRole('button', { name: 'Commencer' }).click()
  const suivante = page.getByRole('button', { name: 'Question suivante' })
  while (await suivante.isVisible()) await suivante.click()
  await page.getByRole('button', { name: 'Rendre ma copie' }).click()

  await expect(page.getByText('Pas encore', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: /^0 \/ \d+ points$/ })).toBeVisible()
})

test('professeur : agenda, creneaux et eleves', async ({ page }) => {
  await connexionDemo(page, 'Espace professeur')
  await expect(page).toHaveURL(/\/prof\//)

  for (const chemin of ['/prof/agenda', '/prof/cours', '/prof/eleves']) {
    await page.goto(chemin)
    await expect(page).toHaveURL(new RegExp(chemin))
    await expect(page.getByRole('heading').first()).toBeVisible()
  }
})

test('parent : inscription, puis espace parent', async ({ page }) => {
  await page.goto('/connexion')
  await page.getByRole('radio', { name: 'Parent' }).click()
  await page.getByLabel('Prénom').fill('Claire')
  await page.getByLabel('Nom', { exact: true }).fill('Durand')
  await page.getByLabel('Email').fill('claire.parent@example.com')
  await page.getByLabel('Mot de passe', { exact: true }).fill('motdepasse-solide-42')
  await page.getByLabel('Confirme le mot de passe').fill('motdepasse-solide-42')
  await page.getByRole('button', { name: 'Créer mon compte' }).click()

  // Selon l'etat du profil, l'inscription passe par /bienvenue.
  if (/\/bienvenue/.test(page.url()) || (await page.getByRole('button', { name: 'Continuer' }).count())) {
    await page.getByRole('button', { name: 'Continuer' }).click()
  }
  await expect(page).toHaveURL(/\/parent/)
  await expect(page.getByText('Aucun enfant rattaché')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Se déconnecter' })).toBeVisible()
})

test('eleve : test d entree par domaine, pause puis reprise', async ({ page }) => {
  await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
  await expect(page).toHaveURL(/\/travail/)
  await page.goto('/test')

  // Accueil : la classe est confirmee avant la premiere question.
  await expect(page.getByText('Ta classe', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Commencer' }).click()
  await expect(page.getByText(/Étape 1 sur/)).toBeVisible()
  await page.getByRole('button', { name: 'Je ne sais pas encore' }).click()

  // Pause : en revenant, le test reprend ou il en etait.
  await page.goto('/travail')
  await page.goto('/test')
  await page.getByRole('button', { name: 'Reprendre le test' }).click()

  // Jusqu'au bout, en passant chaque question : deux au plus par domaine.
  for (let i = 0; i < 30; i++) {
    // Pendant la correction, le bouton est desactive : on attend la suite.
    await page.waitForFunction(() => {
      const bouton = [...document.querySelectorAll('button')].find((x) => x.textContent?.includes('Je ne sais pas encore'))
      return !bouton || !bouton.disabled
    })
    const passer = page.getByRole('button', { name: 'Je ne sais pas encore' })
    if (!(await passer.isVisible().catch(() => false))) break
    await passer.click()
  }
  await expect(page.getByRole('button', { name: 'Je ne sais pas encore' })).toHaveCount(0)
  await expect(page.getByRole('heading').first()).toBeVisible()
})

test('eleve de CM1 neuf : aucun onglet ne deborde de l ecran', async ({ page }) => {
  // Releve par Gauthier sur son telephone (26 octobre 2026) : sur /parcours,
  // la carte de l'objectif depassait l'ecran et toute la page glissait a droite.
  await page.goto('/connexion')
  await page.getByLabel('Prénom').fill('Jules')
  await page.getByLabel('Nom', { exact: true }).fill('Martin')
  await page.getByLabel('Email').fill('jules.cm1@example.com')
  await page.getByLabel('Mot de passe', { exact: true }).fill('motdepasse-solide-42')
  await page.getByLabel('Confirme le mot de passe').fill('motdepasse-solide-42')
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page).toHaveURL(/\/bienvenue/)
  await page.getByLabel('Niveau scolaire').selectOption({ label: 'CM1' })
  await page.getByLabel('Date de naissance').fill('2016-03-01')
  await page.getByLabel('Email du parent').fill('parent.jules@example.com')
  await page.getByText('Mon parent autorise').click()
  await page.getByRole('button', { name: 'Continuer' }).click()
  // Le profil rempli mene droit au test de depart (audit UX).
  await expect(page).toHaveURL(/\/test/)

  await page.getByRole('button', { name: 'Commencer' }).click()
  await expect(page.getByText(/Étape 1 sur/)).toBeVisible()
  for (let i = 0; i < 30; i++) {
    // Pendant la correction, le bouton est desactive : on attend la suite.
    await page.waitForFunction(() => {
      const bouton = [...document.querySelectorAll('button')].find((x) => x.textContent?.includes('Je ne sais pas encore'))
      return !bouton || !bouton.disabled
    })
    const passer = page.getByRole('button', { name: 'Je ne sais pas encore' })
    if (!(await passer.isVisible().catch(() => false))) break
    await passer.click()
  }

  // Le resultat tient en un ecran : le bouton est visible sans defiler.
  await expect(page.getByRole('heading', { name: /on sait par où commencer/ })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Commencer', exact: true })).toBeInViewport()

  // Au primaire, ni onglet Profs ni abonnement (audit UX, paliers).
  await page.goto('/travail')
  await expect(page.getByRole('link', { name: 'Leçons' }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Profs' })).toHaveCount(0)
  await page.goto('/profil')
  await expect(page.getByText('Abonnement, pour mon parent')).toHaveCount(0)

  for (const chemin of ['/travail', '/parcours', '/cartes', '/cours', '/profil']) {
    await page.goto(chemin)
    await expect(page.getByRole('heading').first()).toBeVisible()
    const deborde = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(deborde, `${chemin} deborde de ${deborde} px`).toBeLessThanOrEqual(0)
  }
})

test('eleve : apparence en haut a droite, ambiance et tableau de bord gardes', async ({ page }) => {
  await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
  await expect(page).toHaveURL(/\/travail/)

  await page.getByRole('button', { name: 'Apparence' }).click()
  const panneau = page.getByRole('dialog', { name: 'Apparence' })
  await panneau.getByRole('button', { name: /^Nuit/ }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'nuit')
  await panneau.getByRole('button', { name: /^Semaine/ }).click()
  await page.keyboard.press('Escape')
  await expect(panneau).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Ma semaine' })).toBeVisible()

  // Le choix est garde sur le compte : il revient apres un rechargement.
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Ma semaine' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'nuit')

  // La fiche a imprimer reste en clair, faite pour le papier.
  await page.goto('/cartes')
  await page.locator('a[href^="/cartes/MM-"]').first().click()
  await page.getByRole('link', { name: 'Fiche à imprimer' }).click()
  await expect(page.locator('[data-theme="clair"]').first()).toBeVisible()
})


test('eleve : annuaire des professeurs, proposition recue puis acceptee', async ({ page }) => {
  await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
  await expect(page).toHaveURL(/\/travail/)

  // Lea est visible des professeurs (accord du parent donne en demonstration).
  await page.goto('/profil')
  await expect(page.getByRole('switch', { name: 'Visible des professeurs' })).toHaveAttribute('aria-checked', 'true')

  // Un professeur lui propose un suivi : elle l'accepte.
  await page.goto('/mes-profs')
  await expect(page.getByText('Te propose un suivi')).toBeVisible()
  await page.getByRole('button', { name: 'Accepter' }).click()
  await expect(page.getByText('Suivi en cours')).toBeVisible()

  // L'annuaire : les professeurs de 4e seulement, la demande part d'ici.
  await page.getByRole('link', { name: 'Trouver un professeur' }).first().click()
  await expect(page.getByRole('heading', { name: 'Trouver un professeur' })).toBeVisible()
  await expect(page.getByText(/ouverte à tous/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Marc B.' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Sarah K.' })).toHaveCount(0)
  await expect(page.getByText('Te suit déjà')).toBeVisible()
  await page.getByRole('button', { name: 'Demander un suivi' }).first().click()
  await expect(page.getByText('Demande envoyée')).toBeVisible()
})

test('professeur : trouver des eleves et proposer un suivi', async ({ page }) => {
  await connexionDemo(page, 'Espace professeur')
  await expect(page).toHaveURL(/\/prof\//)

  await page.goto('/prof/trouver')
  await expect(page.getByRole('heading', { name: 'Trouver des élèves' })).toBeVisible()
  // Ni nom ni photo : un prenom et une classe.
  await expect(page.getByText('Inès', { exact: false }).first()).toBeVisible()
  await page.getByLabel('Classe').selectOption('3e')
  await expect(page.getByText('Nora')).toBeVisible()
  await expect(page.getByText('Hugo')).toHaveCount(0)
  await page.getByRole('button', { name: 'Proposer un suivi' }).click()
  await expect(page.getByText('Proposition envoyée, en attente de sa réponse')).toBeVisible()

  await page.getByRole('link', { name: 'Mes élèves' }).first().click()
  await expect(page.getByRole('heading', { name: 'Propositions envoyées' })).toBeVisible()
})
