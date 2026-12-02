import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// Decision 22 du plan du contenu (sprint R7) : aucun texte sous 14 px, sauf les
// petites etiquettes des graphiques. Ce test parcourt le code de l'application
// et echoue si une taille sous 14 px reapparait hors de la liste ci-dessous.
//
// Ce qu'il cherche :
// - les classes Tailwind `text-xs` (12 px) et `text-[Npx]` ou `text-[Nrem]` sous 14 px ;
// - `fontSize={N}` ou `fontSize: N` sous 14 (SVG, styles en ligne) ;
// - `font-size: Npx` sous 14 px dans le CSS.
// Les tailles relatives (`text-[0.9em]`, exposant `.sup` en 0.6em, KaTeX)
// suivent le texte qui les porte et ne sont pas comptees.

const SRC = resolve(__dirname, '..')

/**
 * Les seules tailles sous 14 px permises : etiquettes posees sur un graphique,
 * dont la place est comptee par le dessin. Le nombre est exact : une etiquette
 * en plus dans un de ces fichiers fait echouer le test et doit etre justifiee ici.
 */
const EXCEPTIONS: { fichier: string; nombre: number; pourquoi: string }[] = [
  {
    fichier: 'components/graphe/GrapheRacine.tsx',
    nombre: 6,
    pourquoi:
      'Dessin complet du programme (SVG que l’élève zoome) : nom de la compétence choisie au-dessus de son point, noms des classes sur les anneaux et les rangées, noms des domaines au pied des colonnes.',
  },
  {
    fichier: 'components/graphe/GrapheDomaine.tsx',
    nombre: 3,
    pourquoi:
      'Graphe d’un domaine : nom court sous chaque point (cellule de 82 px, trois lignes au plus), pastille « 1/2 » collée au point, et sa copie dans la légende.',
  },
  {
    fichier: 'components/profil/MesProgres.tsx',
    nombre: 1,
    pourquoi:
      'Petit graphique « Mes semaines » : date sous chaque colonne (huit colonnes de 33 px au téléphone, douze sur ordinateur).',
  },
  {
    fichier: 'components/dag/DagGraph.tsx',
    nombre: 3,
    pourquoi:
      'Graphe d’un élève vu par le professeur (React Flow) : nom et état dans un nœud de taille fixe, repères de classe le long des rangées.',
  },
]

const MOTIFS: {
  nom: string
  motif: RegExp
  taille: (m: RegExpMatchArray) => number
}[] = [
  { nom: 'text-xs', motif: /(?<![\w-])text-xs(?![\w-])/g, taille: () => 12 },
  {
    nom: 'text-[Npx]',
    motif: /text-\[(\d+(?:\.\d+)?)px\]/g,
    taille: (m) => Number(m[1]),
  },
  {
    nom: 'text-[Nrem]',
    motif: /text-\[(\d*\.?\d+)rem\]/g,
    taille: (m) => Number(m[1]) * 16,
  },
  {
    nom: 'fontSize',
    motif: /fontSize[=:]\s*\{?\s*['"]?(\d+(?:\.\d+)?)(?:px)?['"]?/g,
    taille: (m) => Number(m[1]),
  },
  {
    nom: 'font-size',
    motif: /font-size:\s*(\d+(?:\.\d+)?)px/g,
    taille: (m) => Number(m[1]),
  },
]

function fichiers(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom)
    if (statSync(chemin).isDirectory()) return fichiers(chemin)
    return /\.(tsx?|css)$/.test(nom) && !/\.test\.tsx?$/.test(nom)
      ? [chemin]
      : []
  })
}

/** Les tailles sous 14 px de chaque fichier, avec leur ligne. */
function petitesTailles(): Map<string, string[]> {
  const trouvees = new Map<string, string[]>()
  for (const chemin of fichiers(SRC)) {
    const fichier = relative(SRC, chemin).split('\\').join('/')
    readFileSync(chemin, 'utf8')
      .split('\n')
      .forEach((ligne, i) => {
        for (const { nom, motif, taille } of MOTIFS) {
          for (const m of ligne.matchAll(motif)) {
            if (taille(m) >= 14) continue
            const liste = trouvees.get(fichier) ?? []
            liste.push(`ligne ${i + 1} : ${nom} (${m[0]})`)
            trouvees.set(fichier, liste)
          }
        }
      })
  }
  return trouvees
}

describe('taille du texte (decision 22)', () => {
  const trouvees = petitesTailles()

  it('aucun texte sous 14 px hors des etiquettes de graphiques listees', () => {
    const permis = new Set(EXCEPTIONS.map((e) => e.fichier))
    const horsListe = [...trouvees]
      .filter(([f]) => !permis.has(f))
      .flatMap(([f, l]) => l.map((x) => `${f}, ${x}`))
    expect(horsListe).toEqual([])
  })

  it.each(EXCEPTIONS)(
    '$fichier : exactement les etiquettes justifiees',
    ({ fichier, nombre }) => {
      expect(
        trouvees.get(fichier) ?? [],
        `mettre a jour la liste des exceptions de ${fichier}`,
      ).toHaveLength(nombre)
    },
  )

  it("l'echelle de texte de tailwind.config.js ne descend pas sous 14 px", () => {
    // Une taille nommee echappe aux motifs ci-dessus : on lit l'echelle elle-meme
    // (decision du 2 decembre 2026 : text-petit, text-corps, text-titre, text-grand, text-enorme).
    const config = readFileSync(resolve(SRC, '../tailwind.config.js'), 'utf8')
    const bloc = config.match(/fontSize:\s*\{([^}]*)\}/)?.[1] ?? ''
    const tailles = [...bloc.matchAll(/(\w+):\s*\[\s*'([^']+)'/g)].map((m) => ({ nom: m[1], taille: m[2] }))
    expect(tailles.length).toBeGreaterThan(0)
    // Un seul bloc fontSize, et chaque entree de la forme nom: ['Npx', 'Npx'].
    expect(config.match(/fontSize/g)).toHaveLength(1)
    expect(bloc.match(/\w+:/g)).toHaveLength(tailles.length)
    for (const { nom, taille } of tailles) {
      expect(taille, nom).toMatch(/^\d+px$/)
      expect(parseFloat(taille), nom).toBeGreaterThanOrEqual(14)
    }
    // Les tailles de Tailwind ne sont pas redefinies (text-xs reste 12 px, donc interdit par le motif).
    expect(tailles.map((t) => t.nom)).not.toContain('xs')
    expect(tailles.map((t) => t.nom)).not.toContain('sm')
  })

  it('le motif reconnait bien les tailles interdites', () => {
    // Garde-fou du garde-fou : un motif casse rendrait le test toujours vert.
    const exemples = [
      'text-xs',
      'text-[12px]',
      'text-[13.5px]',
      'text-[0.75rem]',
      'fontSize={12}',
      'fontSize: 11',
      'font-size: 13px',
    ]
    for (const exemple of exemples) {
      const vu = MOTIFS.some(({ motif, taille }) =>
        [...exemple.matchAll(motif)].some((m) => taille(m) < 14),
      )
      expect(vu, exemple).toBe(true)
    }
    const permis = [
      'text-[14px]',
      'text-sm',
      'sm:text-[16px]',
      'fontSize={14}',
      'font-size: 1.05em',
      'text-xs-like',
    ]
    for (const exemple of permis) {
      const vu = MOTIFS.some(({ motif, taille }) =>
        [...exemple.matchAll(motif)].some((m) => taille(m) < 14),
      )
      expect(vu, exemple).toBe(false)
    }
  })
})
