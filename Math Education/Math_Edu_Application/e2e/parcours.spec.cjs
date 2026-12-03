// Parcours eleve, professeur et parent, en mode demonstration.
// Chaque test part d'un navigateur vierge (stockage local vide).

const { expect, test } = require('@playwright/test')

async function connexionDemo(page, bouton) {
  await page.goto('/connexion')
  await page.getByRole('button', { name: bouton }).click()
}

/** La competence du bandeau « À débloquer » de l'accueil. */
async function competenceADebloquer(page) {
  return page.locator('[data-competence]').first().getAttribute('data-competence')
}

/** Tout l'accueil tient sans defiler : chaque bandeau finit au-dessus de la barre d'onglets. */
async function toutTient(page) {
  const ecart = await page.evaluate(() => {
    const onglets = [...document.querySelectorAll('nav[aria-label="Navigation principale"]')].find(
      (n) => n.getBoundingClientRect().height > 0 && getComputedStyle(n).position === 'fixed',
    )
    const haut = onglets ? onglets.getBoundingClientRect().top : window.innerHeight
    // Le coeur de l'accueil (le bandeau du jour et son Go, ou le test de depart) tient
    // sans defiler ; le mentor, la semaine et les raccourcis viennent dessous (option A,
    // 2 decembre 2026).
    const coeur = ['Ma révision', 'Test de départ']
      .flatMap((nom) => [...document.querySelectorAll(`main section[aria-label="${nom}"]`)])
    const bas = Math.max(...coeur.map((e) => e.getBoundingClientRect().bottom))
    return bas - haut
  })
  expect(ecart, 'un bandeau passe sous la barre d onglets').toBeLessThanOrEqual(1)
}

test('eleve : connexion, exercice corrige, parcours et cartes', async ({ page }) => {
  await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
  await expect(page).toHaveURL(/\/travail/)

  // Le bandeau revision et son bouton Go (refonte de l'accueil) ; la competence
  // a debloquer ouvre un exercice ; une reponse fausse est corrigee.
  await expect(page.getByRole('link', { name: 'Go', exact: true })).toBeVisible()
  await page.goto(`/exercice/${await competenceADebloquer(page)}`)
  // La page d'exercice se charge a la demande, et l'adresse tapee recharge le
  // contenu de demonstration (plus lourd depuis la seconde, 26 novembre) : attendre son bouton.
  await expect(page.getByRole('button', { name: 'Valider' })).toBeVisible({ timeout: 30_000 })
  const champ = page.getByPlaceholder(/Ta réponse/)
  if (await champ.count()) {
    await champ.fill('999999')
  } else {
    await page.getByRole('radiogroup').getByRole('radio').first().click()
  }
  await page.getByRole('button', { name: 'Valider' }).click()
  await expect(page.getByText(/C'est juste\.|Pas encore\. La réponse était/)).toBeVisible()

  // Chaque adresse tapee recharge le contenu de demonstration (plus lourd depuis la seconde).
  await page.goto('/parcours')
  await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 30_000 })

  await page.goto('/cartes')
  await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 30_000 })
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

  // Le bandeau revision bascule sur lui : il passe avant tout.
  await page.goto('/travail')
  await expect(page.getByText('Mon contrôle', { exact: true })).toBeVisible()
  await expect(page.getByText(/^Dans 7 jours\./)).toBeVisible()

  // Go commence par le test du controle : 15 questions au plus, puis le plan.
  await page.getByRole('link', { name: 'Go : le test' }).click()
  await page.getByRole('button', { name: /^Commencer/ }).click()
  // Apres chaque question, son verdict et la bonne reponse (retours du 9 novembre 2026, Q1).
  for (let i = 0; i < 15; i++) {
    const passer = page.getByRole('button', { name: 'Je ne sais pas encore' })
    if (!(await passer.isVisible().catch(() => false))) break
    await passer.click()
    await expect(page.getByText('Pas grave, voici la réponse')).toBeVisible()
    await expect(page.getByText('Bonne réponse :')).toBeVisible()
    await page.getByRole('button', { name: /^(Question suivante|Voir mon résultat)$/ }).click()
  }
  await expect(page.getByRole('heading', { name: /^Ton plan pour / })).toBeVisible()
  await expect(page.getByText('On commence par')).toBeVisible()
  await page.goto('/travail')
  await expect(page.getByRole('link', { name: 'Go', exact: true })).toBeVisible()
})

test('eleve : mon graphe, trois dessins et une competence touchee', async ({ page }) => {
  await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
  await expect(page).toHaveURL(/\/travail/)
  // La competence a debloquer s'ouvre dans le graphe.
  const id = await competenceADebloquer(page)
  await page.goto(`/parcours?onglet=graphe&competence=${id}`)
  await expect(page).toHaveURL(new RegExp(`onglet=graphe&competence=${id}`))

  // « Racines » est retire (PLAN_ACCUEIL.md §4, retours du 9 novembre 2026).
  for (const dessin of ['Métro', 'Constellation']) {
    await page.getByRole('radio', { name: dessin, exact: true }).click()
    await expect(page.locator('svg [data-id]').first()).toBeAttached()
  }
  await page.getByRole('radio', { name: 'Ma classe et ses racines' }).click()

  // Une competence touchee ouvre son panneau, avec ses actions.
  const noeud = page.locator('svg [data-id]').nth(3)
  const touche = await noeud.getAttribute('data-id')
  await noeud.dispatchEvent('pointerdown', { pointerId: 1, clientX: 0, clientY: 0 })
  await noeud.dispatchEvent('pointerup', { pointerId: 1, clientX: 0, clientY: 0 })
  const libelle = await noeud.locator('title').textContent()
  await expect(page.getByRole('complementary').getByRole('heading', { name: libelle })).toBeVisible()
  expect(touche).toMatch(/^[A-Q][0-9]{3}$/)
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
  // R9 : « Aujourd'hui » en tete de l'agenda, lu sans erreur (rien d'autre en demonstration).
  await page.goto('/prof/agenda')
  const aujourdhui = page.getByRole('region', { name: 'Aujourd’hui' })
  await expect(aujourdhui).toBeVisible()
  await expect(aujourdhui.getByText(/ne presse|À relancer|demande|Comptes rendus à écrire/).first()).toBeVisible({ timeout: 20_000 })
  await expect(aujourdhui.getByText('Impossible de lire tes élèves')).toHaveCount(0)
  // R9, P6 : « Mon activité » en bas de l'agenda, montant dit théorique.
  const activite = page.getByRole('region', { name: 'Mon activité' })
  await expect(activite.getByText('Ce mois-ci')).toBeVisible()
  await expect(activite.getByText(/Rien n’est encaissé pendant la bêta/)).toBeVisible()
})

test('parent : inscription, puis espace parent', async ({ page }) => {
  // Un parent n'arrive que par l'invitation de l'email d'accord (25 novembre, A2).
  await page.goto('/connexion?espace=parent')
  await expect(page.getByRole('heading', { name: 'Créer mon espace parent' })).toBeVisible()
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

test('parent de demonstration : synthese de Lea, puis son graphe en bulles (retours du 25 novembre, D2 a D7)', async ({ page }) => {
  await connexionDemo(page, 'Espace parent (Claire, mère de Léa)')
  await expect(page).toHaveURL(/\/parent/)
  await expect(page.getByRole('region', { name: 'Synthèse de Léa' })).toBeVisible({ timeout: 30_000 })
  await page.getByRole('button', { name: 'Voir le graphe de Léa' }).click()
  await expect(page.getByRole('navigation', { name: 'Domaines' })).toBeVisible()
  // Sans point choisi, une phrase courte et aucune case a cote du graphe (retour du 3/12/2026).
  await expect(page.getByText('Touchez un point pour voir sa fiche.')).toBeVisible()
  await expect(page.getByRole('region', { name: /Fiche de la compétence/ })).toHaveCount(0)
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
  // Le verdict donne la bonne reponse avant la question suivante.
  await expect(page.getByText('Pas grave, voici la réponse')).toBeVisible()
  await expect(page.getByText('Bonne réponse :')).toBeVisible()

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
    // Le verdict de la question, puis la suite (retours du 9 novembre 2026).
    await page.getByRole('button', { name: /^(Question suivante|Voir mon résultat)$/ }).click()
  }
  await expect(page.getByRole('button', { name: 'Je ne sais pas encore' })).toHaveCount(0)
  await expect(page.getByRole('heading').first()).toBeVisible()
})

test('eleve de CM1 neuf : aucun onglet ne deborde de l ecran', async ({ page }) => {
  // Parcours long : inscription, test complet (un verdict par question depuis
  // le 9 novembre 2026), puis sept ecrans.
  test.slow()
  // Releve par Gauthier sur son telephone (26 octobre 2026) : sur /parcours,
  // la carte de l'objectif depassait l'ecran et toute la page glissait a droite.
  await page.goto('/connexion?inscription')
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
  // Le profil rempli demande le rythme, puis mene au test de depart.
  await expect(page).toHaveURL(/\/rythme/)
  await page.getByRole('radio', { name: /^3/ }).click()
  await page.getByRole('button', { name: 'Suivant' }).click()
  await expect(page.getByText('3 jours choisis sur 3')).toBeVisible()
  await page.getByRole('button', { name: 'C’est noté' }).click()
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
    // Le verdict de la question, puis la suite (retours du 9 novembre 2026).
    await page.getByRole('button', { name: /^(Question suivante|Voir mon résultat)$/ }).click()
  }

  // Le resultat tient en un ecran : le bouton est visible sans defiler.
  await expect(page.getByRole('heading', { name: /on sait par où commencer/ })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Commencer', exact: true })).toBeInViewport()
  await expect(page.getByRole('link', { name: 'Retour à l’accueil' })).toBeVisible()

  // Au primaire, ni onglet Profs ni abonnement (audit UX, paliers).
  await page.goto('/travail')
  // Quatre onglets depuis la refonte : Accueil, Graphe, Cartable, Profil.
  await expect(page.getByRole('link', { name: 'Cartable' }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Graphe' }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Profs' })).toHaveCount(0)
  // Au primaire, pas de bandeau Réserver un cours.
  await expect(page.getByRole('link', { name: /Réserver un cours/ })).toHaveCount(0)
  await page.goto('/profil')
  await expect(page.getByText('Abonnement, pour mon parent')).toHaveCount(0)

  for (const chemin of ['/travail', '/graphe', '/cartable', '/comprendre', '/parcours', '/cours', '/profil']) {
    await page.goto(chemin)
    await expect(page.getByRole('heading').first()).toBeVisible()
    const deborde = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(deborde, `${chemin} deborde de ${deborde} px`).toBeLessThanOrEqual(0)
  }
})

test('eleve : l ambiance dans Profil, gardee sur le compte ; plus de reglage en haut', async ({ page }) => {
  await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
  await expect(page).toHaveURL(/\/travail/)
  // En-tete reduit au logo (audit UX, C12) : ni palette, ni tableau de bord.
  await expect(page.getByRole('link', { name: 'Go', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Apparence' })).toHaveCount(0)

  // L'ambiance est dans « Mes réglages » (C18) ; sur ordinateur, la colonne de droite.
  await page.goto('/profil?onglet=reglages')
  await page.getByRole('button', { name: /^Nuit/ }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'nuit')

  // Le choix est garde sur le compte : il revient apres un rechargement.
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'nuit')

  // La fiche a imprimer reste en clair, faite pour le papier.
  await page.goto('/cartes')
  await page.locator('a[href^="/cartes/MM-"]').first().click()
  await page.getByRole('link', { name: 'Fiche à imprimer' }).click()
  await expect(page.locator('[data-theme="clair"]').first()).toBeVisible()
})

test('eleve : la lecon en cartes, son sommaire et « Je vérifie »', async ({ page }) => {
  await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
  await expect(page).toHaveURL(/\/travail/)
  await page.goto('/cartes/MM-C-05')
  await expect(page.getByRole('heading', { level: 1, name: 'Additionner et soustraire des fractions' })).toBeVisible()
  // Une carte par idee, avec son type ; les calculs dessous.
  await expect(page.locator('article[data-idee]')).toHaveCount(13)
  await expect(page.getByText('Erreur à éviter', { exact: true }).first()).toBeVisible()
  await expect(page.getByText('Par exemple').first()).toBeVisible()
  // « Voir autrement » (A8, R8) : un bouton plein sur chaque carte, ordinateur et telephone.
  await expect(page.getByRole('button', { name: 'Voir autrement', exact: true }).first()).toBeVisible()
  // Le sommaire mene a une idee (feuille du bas au telephone, colonne sur ordinateur).
  const telephone = (page.viewportSize()?.width ?? 0) < 1024
  if (telephone) await page.getByRole('button', { name: 'Sommaire', exact: true }).click()
  await page.getByRole('navigation', { name: 'Sommaire de la leçon' }).getByRole('button', { name: 'Soustraire', exact: true }).click()
  await expect(page.locator('#idee-p1-i5')).toBeInViewport()
  // Je verifie : la reponse d'une carte defi au toucher.
  await page.getByRole('button', { name: 'Voir la réponse' }).first().click()
  await expect(page.getByText('La réponse').first()).toBeVisible()
  // La carte mentale reste a un bouton.
  await page.getByRole('button', { name: 'Voir la carte mentale' }).first().click()
  await expect(page.getByRole('dialog', { name: 'Carte mentale' })).toBeVisible()
})

test('eleve : accueil A, etapes dans le bandeau du jour, semaine sur 7 colonnes, mes 7 derniers jours dans Profil', async ({ page }) => {
  await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
  await expect(page).toHaveURL(/\/travail/)
  const jour = page.getByRole('region', { name: 'Ma révision' })
  await expect(jour).toBeVisible()
  await expect(jour.getByLabel('Les étapes de ta séance')).toBeVisible()
  await expect(jour.getByRole('link', { name: 'Pourquoi cette notion ?' })).toBeVisible()
  // Ma semaine : toujours 7 cases de meme largeur, au telephone comme sur ordinateur.
  const semaine = page.getByRole('region', { name: 'Ma semaine' })
  await expect(semaine).toBeVisible()
  const largeurs = await semaine.locator('button[aria-pressed]').evaluateAll((l) => l.map((b) => Math.round(b.getBoundingClientRect().width)))
  expect(largeurs.length % 7).toBe(0)
  expect(new Set(largeurs).size).toBe(1)
  // Une reponse hier : Mes 7 derniers jours apparait, dans Profil.
  await page.evaluate(() => {
    const s = JSON.parse(window.localStorage.getItem('racine.session.v2'))
    const hier = new Date(Date.now() - 86400000).toISOString()
    s.attempts.push({ id: 'r6-1', exercise_id: 'EX-A001-E-01', skill_id: 'A001', answer: '1', is_correct: true, duration_s: 30, created_at: hier })
    window.localStorage.setItem('racine.session.v2', JSON.stringify(s))
  })
  await page.goto('/profil')
  const sept = page.getByRole('region', { name: 'Mes 7 derniers jours' })
  await expect(sept).toBeVisible()
  await expect(sept.getByText('Tes niveaux aujourd’hui, sur ce que tu as travaillé')).toBeVisible()
  await page.goto('/travail')
  await expect(page.getByRole('region', { name: 'Mes 7 derniers jours' })).toHaveCount(0)
  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    await expect(page.getByRole('region', { name: 'Mes cours' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Mes progrès/ })).toBeVisible()
  } else {
    await expect(page.getByRole('link', { name: /Réserver un cours/ })).toBeVisible()
  }
})

test('eleve : Go ouvre la seance, son pourquoi et son plan', async ({ page }) => {
  await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
  await expect(page).toHaveURL(/\/travail/)
  await page.getByRole('link', { name: 'Go', exact: true }).click()
  await expect(page).toHaveURL(/\/go$/)
  await expect(page.getByText('Pourquoi ?')).toBeVisible()
  await expect(page.getByRole('heading', { name: /^Aujourd’hui : / })).toBeVisible()
  // Le niveau de la competence du jour, et ce qui lui reste a faire (P6), hors controle.
  if (!(await page.getByRole('heading', { name: /ton contrôle de/ }).count())) {
    await expect(page.getByText(/^Niveau \d sur 5, /)).toBeVisible()
  }
  // « C'est parti » lance la seance : la premiere etape s'ouvre, puis sa suite propose l'etape d'apres.
  await page.getByRole('button', { name: 'C’est parti' }).click()
  await expect(page).not.toHaveURL(/\/go$/)
  const seance = await page.evaluate(() => JSON.parse(window.sessionStorage.getItem('racine.seance.v1')))
  expect(seance.etapes.length).toBeGreaterThan(0)
  expect(new URL(page.url()).pathname).toBe(seance.etapes[0].adresse.split('?')[0])
})

test.describe('accueil a 360 x 640 : le coeur tient sans defiler', () => {
  test.use({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true })

  test('E1 normal', async ({ page }) => {
    await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
    await expect(page).toHaveURL(/\/travail/)
    await expect(page.getByText('J’ai un contrôle bientôt')).toBeVisible()
    await toutTient(page)
  })

  test('E2 controle avec travail aujourd hui', async ({ page }) => {
    await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
    await expect(page).toHaveURL(/\/travail/)
    // « Ajoute-le » ouvre le formulaire d'office.
    await page.getByText('J’ai un contrôle bientôt').click()
    const dans7 = new Date(Date.now() + 7 * 86400000)
    const jour = `${dans7.getFullYear()}-${String(dans7.getMonth() + 1).padStart(2, '0')}-${String(dans7.getDate()).padStart(2, '0')}`
    await page.getByLabel('Date du contrôle').fill(jour)
    await page.getByRole('button', { name: 'Ajouter' }).first().click()
    await page.getByRole('button', { name: 'Préparer ce contrôle' }).click()
    await page.goto('/travail')
    await expect(page.getByText('Mon contrôle', { exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Go : le test' })).toBeVisible()
    await toutTient(page)
  })

  test('E5 journee finie : un jeu et trois rappels faits', async ({ page }) => {
    await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
    await expect(page).toHaveURL(/\/travail/)
    const id = await competenceADebloquer(page)
    await page.evaluate((competence) => {
      const s = JSON.parse(window.localStorage.getItem('racine.session.v2'))
      const now = new Date().toISOString()
      for (let i = 0; i < 6; i++) {
        s.attempts.push({ id: `e5-${i}`, exercise_id: `${competence}-x${i}`, skill_id: competence, answer: '1', is_correct: i % 2 === 0, duration_s: 30, created_at: now })
      }
      const demain = new Date(Date.now() + 86400000).toISOString()
      ;['A001', 'A002', 'A003'].forEach((k, i) => {
        s.defis[`e5-${i}`] = { card_id: `e5-${i}`, skill_id: k, box: 2, next_review_at: demain, reviews: 1, last_knew: true, updated_at: now }
      })
      window.localStorage.setItem('racine.session.v2', JSON.stringify(s))
    }, id)
    await page.goto('/travail')
    await expect(page.getByRole('heading', { name: 'C’est fait pour aujourd’hui' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Continuer quand même' })).toBeVisible()
    await toutTient(page)
  })
})

test('eleve : annuaire des professeurs, proposition recue puis acceptee', async ({ page }) => {
  await connexionDemo(page, 'Élève de démonstration (Léa, 4e)')
  await expect(page).toHaveURL(/\/travail/)

  // Lea est visible des professeurs (accord du parent donne en demonstration).
  await page.goto('/profil?onglet=reglages')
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

  // L'accueil n'a plus de carte « Mon prof » (option A, 2 decembre 2026) : le
  // professeur se retrouve dans Mes profs ; seule la carte « Mon mentor » reste,
  // pendant un mentorat.
  await page.getByRole('link', { name: 'Accueil', exact: true }).first().click()
  await expect(page.getByRole('region', { name: 'Mon prof' })).toHaveCount(0)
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

test('eleve de terminale : specialite annoncee, test d entree, clavier de maths', async ({ page }) => {
  // Sprint L0b (lycee) : un eleve de terminale s'inscrit, lit ce que Racine
  // suit, passe le test d'entree, puis tape une racine avec le clavier de maths.
  await page.goto('/connexion?inscription')
  await page.getByLabel('Prénom').fill('Inès')
  await page.getByLabel('Nom', { exact: true }).fill('Durand')
  await page.getByLabel('Email').fill('ines.tle@example.com')
  await page.getByLabel('Mot de passe', { exact: true }).fill('motdepasse-solide-42')
  await page.getByLabel('Confirme le mot de passe').fill('motdepasse-solide-42')
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page).toHaveURL(/\/bienvenue/)
  // Voie et maths en 1re et en terminale (retours du 9 novembre 2026, Q5) :
  // obligatoires, et la phrase dit ce que Racine suit pour ce choix.
  await page.getByLabel('Niveau scolaire').selectOption({ label: 'Terminale' })
  await page.getByLabel('Date de naissance').fill('2008-05-01')
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByText('Choisis ta voie et tes maths.')).toBeVisible()
  await page.getByLabel('Ta voie et tes maths').selectOption({ label: 'Technologique' })
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByText('Choisis ta série.')).toBeVisible()
  await page.getByLabel('Ta série').selectOption('STMG')
  await expect(page.getByText(/^Les maths de la voie technologique viendront plus tard/)).toBeVisible()
  await page.getByLabel('Niveau scolaire').selectOption({ label: '1re' })
  await expect(page.getByLabel('Ta voie et tes maths').locator('option', { hasText: 'expertes' })).toHaveCount(0)
  await page.getByLabel('Niveau scolaire').selectOption({ label: 'Terminale' })
  await page.getByLabel('Ta voie et tes maths').selectOption({ label: 'Générale, spécialité maths et maths expertes' })
  await expect(page.getByText(/^Racine suit le programme de la spécialité maths ; les maths expertes viendront plus tard/)).toBeVisible()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page).toHaveURL(/\/rythme/)
  await page.getByRole('radio', { name: /^3/ }).click()
  await page.getByRole('button', { name: 'Suivant' }).click()
  await page.getByRole('button', { name: 'C’est noté' }).click()
  await expect(page).toHaveURL(/\/test/)
  await page.getByRole('button', { name: 'Commencer' }).click()
  await expect(page.getByText(/Étape 1 sur/)).toBeVisible()
  for (let i = 0; i < 40; i++) {
    await page.waitForFunction(() => {
      const bouton = [...document.querySelectorAll('button')].find((x) => x.textContent?.includes('Je ne sais pas encore'))
      return !bouton || !bouton.disabled
    })
    const passer = page.getByRole('button', { name: 'Je ne sais pas encore' })
    if (!(await passer.isVisible().catch(() => false))) break
    await passer.click()
    // Le verdict de la question, puis la suite (retours du 9 novembre 2026).
    await page.getByRole('button', { name: /^(Question suivante|Voir mon résultat)$/ }).click()
  }
  await expect(page.getByRole('heading', { name: /on sait par où commencer/ })).toBeVisible()

  // Une reponse d'algebre : le clavier de maths ecrit la racine et montre l'apercu.
  await page.goto('/exercice/F012')
  const clavier = page.getByRole('group', { name: 'Clavier de maths' })
  await expect(clavier).toBeVisible()
  await page.getByLabel('Ta réponse').fill('2')
  await clavier.getByRole('button', { name: 'racine carrée' }).click()
  await page.keyboard.type('x')
  await clavier.getByRole('button', { name: 'parenthèse fermante' }).click()
  await expect(page.getByLabel('Ta réponse')).toHaveValue('2√(x)')
  await expect(page.getByText('Tu as écrit :')).toBeVisible()
  // Exercice de 5e : pas de touche du lycee.
  await expect(clavier.getByRole('button', { name: 'infini' })).toHaveCount(0)
})
