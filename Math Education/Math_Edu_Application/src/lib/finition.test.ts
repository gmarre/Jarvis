/**
 * Cliquet de finition (decision du 2 decembre 2026, audit du socle
 * `_travail/design/socle_technique/rapport.md`, etape 2).
 *
 * Les defauts qui « bougent » (cases de largeur variable, boutons de sept
 * hauteurs, dix-huit tailles de texte) venaient de valeurs ecrites en dur ecran
 * par ecran. Un plugin de lint les interdirait d'un coup (1 600 avertissements) ;
 * ce test les compte et echoue si un compte MONTE. Quand un ecran est refait,
 * on abaisse le plafond au nouveau compte : il ne remonte plus jamais.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

import { describe, expect, it } from 'vitest'

const SRC = join(__dirname, '..')

function fichiers(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom)
    if (statSync(chemin).isDirectory()) return nom === 'content' ? [] : fichiers(chemin)
    if (!/\.tsx?$/.test(nom) || /\.test\.tsx?$/.test(nom)) return []
    return [chemin]
  })
}

const SOURCES = fichiers(SRC).map((chemin) => ({
  chemin: relative(SRC, chemin).split(sep).join('/'),
  texte: readFileSync(chemin, 'utf8'),
}))

function compter(motif: RegExp, filtre: (chemin: string) => boolean = () => true): number {
  return SOURCES.filter((s) => filtre(s.chemin)).reduce((n, s) => n + (s.texte.match(motif)?.length ?? 0), 0)
}

const horsUi = (chemin: string) => !chemin.startsWith('components/ui/')

/**
 * Plafonds au 2 decembre 2026. On ne les remonte jamais : on les abaisse a
 * chaque ecran refait (echelle `text-petit`, `text-corps`, `text-titre`,
 * `text-grand` ; boutons par `Button` et `ButtonLink`).
 */
const PLAFONDS = {
  tailleDeTexteEnDur: { motif: /text-\[/g, plafond: 8 }, // 1 081 le 2/12 au matin ; restent les etiquettes de graphiques (tailleTexte.test.ts) et une taille relative
  hauteurEnDur: { motif: /(?<![\w-])h-\[/g, plafond: 37 },
  hauteurMinimaleEnDur: { motif: /min-h-\[/g, plafond: 119 },
  arrondiEnDur: { motif: /rounded-\[/g, plafond: 83 },
}

describe('finition : valeurs ecrites en dur (cliquet)', () => {
  for (const [nom, { motif, plafond }] of Object.entries(PLAFONDS)) {
    it(`${nom} ne depasse pas ${plafond}`, () => {
      const n = compter(motif)
      expect(n, `${nom} : ${n} occurrences, plafond ${plafond}. Utilise l'echelle de tailwind.config.js.`).toBeLessThanOrEqual(plafond)
    })
  }

  it("l'arrondi de bouton n'est pas recopie hors de components/ui (13 fichiers au plus)", () => {
    const n = SOURCES.filter((s) => horsUi(s.chemin) && /rounded-btn\b/.test(s.texte)).length
    expect(n, 'un bouton fait main : passer par Button ou ButtonLink').toBeLessThanOrEqual(13)
  })
})

describe('finition : le systeme existe', () => {
  it('Button a trois hauteurs, 44, 48 et 56 px', () => {
    const bouton = SOURCES.find((s) => s.chemin === 'components/ui/Button.tsx')?.texte ?? ''
    expect(bouton).toContain('min-h-btn-compact')
    expect(bouton).toContain('min-h-btn-standard')
    expect(bouton).toContain('min-h-btn-principal')
  })
})
