// Planche des ecrans en six largeurs (sprint R5, retours du 9 novembre 2026) :
//
//   npm run ecrans
//   npm run ecrans -- --project=l768      (une seule largeur)
//
// Chaque ecran de l'eleve, du professeur et du parent, capture en pleine page a
// 360, 390, 768, 1024, 1366 et 1920 px, avec ses mesures (defilement
// horizontal, elements hors de l'ecran, cibles de moins de 44 px, texte de
// moins de 14 px). Sortie : « Management de Projet/captures/R5/ » (non suivi
// par git), index.html a ouvrir dans un navigateur.
//
// Hors de `npm run test:e2e` : le fichier s'appelle ecrans.captures.cjs, pas
// *.spec.cjs. Son propre serveur Vite, sur le port 5288 (le 5199 sert aux
// parcours e2e, qui peuvent tourner en meme temps), avec son propre cache de
// dependances pour ne pas reecrire celui de l'autre serveur.

const path = require('path')
const { defineConfig } = require('@playwright/test')

const PORT = 5288

// Hauteur de fenetre plausible pour chaque largeur ; la capture est en pleine
// page, la hauteur ne compte que pour ce qui est fixe (barre du bas).
const LARGEURS = [
  { largeur: 360, hauteur: 780, tactile: true },
  { largeur: 390, hauteur: 844, tactile: true },
  { largeur: 768, hauteur: 1024, tactile: true },
  { largeur: 1024, hauteur: 768, tactile: true },
  { largeur: 1366, hauteur: 768, tactile: false },
  { largeur: 1920, hauteur: 1080, tactile: false },
]

// `node playwright.ecrans.config.cjs --serveur` : le serveur de la planche.
// La ligne de commande de Vite n'a pas d'option pour le cache, d'ou l'API.
if (require.main === module && process.argv.includes('--serveur')) {
  import('vite').then(async ({ createServer }) => {
    const serveur = await createServer({
      root: __dirname,
      cacheDir: path.join(__dirname, 'node_modules', '.vite-ecrans'),
      server: { port: PORT, strictPort: true },
      clearScreen: false,
    })
    await serveur.listen()
    serveur.printUrls()
  })
} else {
  module.exports = defineConfig({
    testDir: './e2e',
    testMatch: '**/ecrans.captures.cjs',
    fullyParallel: false,
    workers: 1,
    retries: 0,
    reporter: 'list',
    // Un test parcourt une vingtaine d'ecrans d'affilee.
    timeout: 20 * 60_000,
    use: {
      baseURL: `http://localhost:${PORT}`,
      browserName: 'chromium',
      trace: 'off',
      deviceScaleFactor: 1,
      // Une action qui ne trouve pas sa cible echoue vite : l'ecran est note en echec, la suite continue.
      actionTimeout: 15_000,
      navigationTimeout: 30_000,
    },
    projects: LARGEURS.map(({ largeur, hauteur, tactile }) => ({
      name: `l${largeur}`,
      use: {
        viewport: { width: largeur, height: hauteur },
        isMobile: tactile,
        hasTouch: tactile,
      },
    })),
    webServer: {
      command: 'node playwright.ecrans.config.cjs --serveur',
      url: `http://localhost:${PORT}`,
      reuseExistingServer: false,
      timeout: 180_000,
      env: { VITE_USE_MOCK: 'true' },
    },
  })
}
