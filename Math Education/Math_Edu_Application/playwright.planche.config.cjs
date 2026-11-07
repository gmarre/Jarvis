// Planche de captures de /travail (sprint C12) : npm run planche.
// Meme serveur de demonstration que les parcours e2e, un seul projet.

const base = require('./playwright.config.cjs')

module.exports = {
  ...base,
  testMatch: '**/planche.spec.cjs',
  testIgnore: [],
  projects: [{ name: 'planche' }],
}
