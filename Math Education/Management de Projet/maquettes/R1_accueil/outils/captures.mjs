// Captures PNG des maquettes R1 de l'accueil, avec le Chromium de Playwright
// installe dans Math_Edu_Application. Pages ouvertes en file:// (aucun serveur,
// aucun port). Les PNG sont ecrits a cote des maquettes.
//
//   node "Management de Projet/maquettes/R1_accueil/outils/captures.mjs"

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ici = dirname(fileURLToPath(import.meta.url))
const dossier = join(ici, '..')
const app = join(ici, '..', '..', '..', '..', 'Math_Edu_Application')
const { chromium } = createRequire(join(app, 'package.json'))('playwright')
const pages = JSON.parse(readFileSync(join(ici, 'pages.json'), 'utf8'))

// Quelques etats en plus, la ou le bandeau change vraiment.
const EN_PLUS = { 'tel-1-seance': ['fait'], 'tel-2-semaine': ['nouveau'], 'tel-4-prof': ['nouveau'], 'tel-3-cours': ['nouveau'] }

const nav = await chromium.launch()
const faits = []

async function prendre(url, largeur, hauteur, fichier, pleinePage = false) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: largeur < 500 ? 2 : 1 })
  const page = await ctx.newPage()
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(150)
  await page.screenshot({ path: join(dossier, fichier), fullPage: pleinePage })
  const mesure = await page.evaluate(() => {
    const m = document.querySelector('.tel-main')
    return m ? { deborde: m.scrollHeight > m.clientHeight + 1, haut: m.scrollHeight } : { deborde: document.documentElement.scrollHeight > innerHeight + 1, haut: document.documentElement.scrollHeight }
  })
  await ctx.close()
  faits.push(fichier)
  return mesure
}

for (const p of pages) {
  const base = pathToFileURL(join(dossier, `${p.id}.html`)).href
  if (p.type === 'tel') {
    const m = await prendre(`${base}?capture=1`, 390, 844, `${p.id}.png`)
    if (m.deborde) await prendre(`${base}?capture=1&long=1`, 390, 844, `${p.id}-long.png`, true)
    for (const etat of EN_PLUS[p.id] ?? []) await prendre(`${base}?capture=1&etat=${etat}`, 390, 844, `${p.id}-${etat}.png`)
  } else {
    const m = await prendre(`${base}?capture=1`, 1366, 768, `${p.id}-1366.png`)
    if (m.deborde) await prendre(`${base}?capture=1`, 1366, 768, `${p.id}-1366-long.png`, true)
    const g = await prendre(`${base}?capture=1`, 1920, 1080, `${p.id}-1920.png`)
    if (g.deborde) await prendre(`${base}?capture=1`, 1920, 1080, `${p.id}-1920-long.png`, true)
  }
}
// La page d'index elle-meme, pour verifier sa mise en page.
await prendre(pathToFileURL(join(dossier, 'index.html')).href, 1366, 900, 'index.png', true)
await nav.close()
console.log(`${faits.length} captures :\n${faits.join('\n')}`)
