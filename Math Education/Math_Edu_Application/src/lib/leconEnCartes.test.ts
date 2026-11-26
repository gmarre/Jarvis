import { describe, expect, it } from 'vitest'

import { mindmaps } from '@/content'
import { cartesAVerifier, chercheDAbordDe, couperTitre, leconEnCartes } from './leconEnCartes'
import type { Autrement, Flashcard } from '@/types/content'

const MD = `# Additionner des fractions

## Dénominateurs différents (5e)
### Même dénominateur : on additionne les **numérateurs**
### Pour changer de dénominateur, on multiplie par le **même** nombre
#### $\\frac{2}{3} + \\frac{1}{7} = \\frac{17}{21}$
#### deuxième calcul
### Contrôle : une somme est plus grande que chacun de ses termes
### Erreur à éviter : additionner les dénominateurs ; c'est **faux**

## Problèmes
### Méthode : relire la question
`

describe('la lecon en cartes (R2)', () => {
  const l = leconEnCartes(MD)

  it('titre, parties et classe', () => {
    expect(l.titre).toBe('Additionner des fractions')
    expect(l.parties.map((p) => [p.titre, p.classe])).toEqual([
      ['Dénominateurs différents', '5e'],
      ['Problèmes', null],
    ])
    expect(l.nbIdees).toBe(5)
  })

  it('une idee par ###, ses calculs sous elle', () => {
    const [a, b, c, d] = l.parties[0].idees
    expect(a).toMatchObject({ type: 'regle', titre: 'Même dénominateur', texte: 'On additionne les **numérateurs**.' })
    expect(b.titre).toBeNull()
    expect(b.calculs).toHaveLength(2)
    expect(b.calculs[1]).toBe('Deuxième calcul')
    expect(c).toMatchObject({ type: 'controle', titre: null, texte: 'Une somme est plus grande que chacun de ses termes.' })
    expect(d).toMatchObject({ type: 'piege', texte: 'Additionner les dénominateurs ; c\'est **faux**.' })
    expect(l.parties[1].idees[0].type).toBe('methode')
  })

  it('ne coupe ni dans une formule, ni une phrase longue', () => {
    expect(couperTitre('$a : b$ vaut c').titre).toBeNull()
    expect(couperTitre('Une phrase bien trop longue pour servir de titre à une carte : suite').titre).toBeNull()
    expect(couperTitre('$\\times 10$ : on décale').titre).toBe('$\\times 10$')
  })

  it('sur les 79 lecons : aucune ligne perdue, aucune idee vide', () => {
    expect(mindmaps.length).toBeGreaterThanOrEqual(79)
    for (const m of mindmaps) {
      const lecon = leconEnCartes(m.markdown, m.title)
      const lignes = m.markdown.split(/\r?\n/).filter((x) => /^#{2,6}\s/.test(x.trim()))
      const parties = lignes.filter((x) => /^##\s/.test(x.trim())).length
      const rendues = lecon.parties.length + lecon.parties.reduce((n, p) => n + p.idees.reduce((k, i) => k + 1 + i.calculs.length, 0), 0)
      expect(rendues, m.id).toBe(lignes.length - (parties - lecon.parties.length))
      for (const p of lecon.parties) for (const i of p.idees) expect(i.texte.length, `${m.id} ${i.id}`).toBeGreaterThan(0)
    }
  })
})

describe('je verifie : les cartes defi de la lecon', () => {
  const carte = (id: string) => ({ id, skill_id: id.slice(0, 4), recto: 'q', verso: 'r', review_status: 'relu_agent' }) as Flashcard
  it('une par competence, puis les suivantes, trois au plus', () => {
    expect(cartesAVerifier([[carte('A001a'), carte('A001b')], [carte('A002a')]]).map((c) => c.id)).toEqual(['A001a', 'A002a', 'A001b'])
    expect(cartesAVerifier([[carte('A001a')], [carte('A002a')], [carte('A003a')], [carte('A004a')]])).toHaveLength(3)
    expect(cartesAVerifier([[], []])).toEqual([])
  })
})

function autre(p: Partial<Autrement>): Autrement {
  return { id: 'MM-C-05-A01', idee: '', methode: 'mots', titre: 'T', texte: 'x', review_status: 'brouillon', ...p }
}

describe('voir autrement : chaque explication sur son idee (A7)', () => {
  it('rattache par le debut exact de la ligne ###, une seule par idee', () => {
    const l = leconEnCartes(MD, 'Leçon', [
      autre({ id: 'MM-C-05-A01', idee: 'Pour changer de dénominateur', methode: 'barres' }),
      autre({ id: 'MM-C-05-A02', idee: 'Pour changer de dénominateur', methode: 'mots' }),
      autre({ id: 'MM-C-05-A03', idee: 'Même dénominateur : on additionne les **numérateurs**' }),
    ])
    const [a, b] = l.parties[0].idees
    expect(a.autrement?.id).toBe('MM-C-05-A03')
    expect(b.autrement?.methode).toBe('barres')
    expect(l.nbAutrement).toBe(2)
  })

  it('une ancre qui ne touche rien est ignoree, sans casser la lecon', () => {
    const l = leconEnCartes(MD, 'Leçon', [autre({ idee: 'Une idée réécrite depuis' })])
    expect(l.nbAutrement).toBe(0)
    expect(l.nbIdees).toBe(5)
  })

  it('« Cherche d’abord » se pose en tete de sa partie ##', () => {
    const l = leconEnCartes(MD, 'Leçon', [autre({ idee: 'Problèmes', methode: 'probleme_ouvert', reponse: 'r' })])
    expect(l.parties[1].chercheDAbord?.reponse).toBe('r')
    expect(l.parties[0].chercheDAbord).toBeUndefined()
    expect(l.nbAutrement).toBe(0)
  })

  it('sans explication, aucune idee n’a de verso', () => {
    const l = leconEnCartes(MD)
    expect(l.parties.flatMap((p) => p.idees).some((i) => i.autrement)).toBe(false)
  })
})

describe('« Cherche d’abord » d’une carte (décision 10)', () => {
  const ouvert = (id: string, titre: string): Autrement => ({
    id,
    idee: 'Partie',
    methode: 'probleme_ouvert',
    titre,
    texte: 'Cherche.',
    reponse: 'La réponse.',
    image: null,
    review_status: 'relu_agent',
  })
  const image: Autrement = { ...ouvert('X-A01', 'Une image'), methode: 'image', reponse: null }

  it('la première explication « probleme_ouvert », jamais une autre méthode', () => {
    expect(chercheDAbordDe({ autrement: [image, ouvert('X-A02', 'Premier'), ouvert('X-A03', 'Second')] })?.titre).toBe('Premier')
  })

  it('rien sans explication, ni pour une carte absente', () => {
    expect(chercheDAbordDe({ autrement: [image] })).toBeNull()
    expect(chercheDAbordDe({})).toBeNull()
    expect(chercheDAbordDe(undefined)).toBeNull()
  })

  it('avec une compétence : celui de sa partie (i-ème ligne ##, i-ème compétence), sinon rien', () => {
    const carte = {
      markdown: '# Titre\n## Partie un (6e)\n### Idée\n## Partie deux (6e)\n### Idée\n## Erreurs à éviter\n### Piège',
      skill_ids: ['S1', 'S2'],
      autrement: [image, { ...ouvert('X-A02', 'Du deux'), idee: 'Partie deux' }],
    }
    expect(chercheDAbordDe(carte, 'S2')?.titre).toBe('Du deux')
    expect(chercheDAbordDe(carte, 'S1')).toBeNull()
    expect(chercheDAbordDe(carte, 'S3')).toBeNull()
    // Hors de Go, sans compétence : le premier de la carte.
    expect(chercheDAbordDe(carte)?.titre).toBe('Du deux')
  })

  it('sur le contenu : MM-Q-03 sert le sien à Q007 seulement, plus à Q008 ni Q010', () => {
    const q03 = mindmaps.find((m) => m.id === 'MM-Q-03')
    expect(chercheDAbordDe(q03, 'Q007')?.id).toBe('MM-Q-03-A01')
    expect(chercheDAbordDe(q03, 'Q008')).toBeNull()
    expect(chercheDAbordDe(q03, 'Q010')).toBeNull()
  })

  it('sur le contenu : chaque « Cherche d’abord » est servi à une compétence de sa carte, jamais à deux', () => {
    for (const m of mindmaps) {
      const ouverts = (m.autrement ?? []).filter((a) => a.methode === 'probleme_ouvert')
      const servis = m.skill_ids.map((s) => chercheDAbordDe(m, s)).filter((a): a is Autrement => a !== null)
      // Un probleme ancre sur une partie sans competence (« Erreurs à éviter ») ne serait jamais servi.
      expect(new Set(servis.map((a) => a.id)), m.id).toEqual(new Set(ouverts.map((a) => a.id)))
    }
  })

  it('sur le contenu : 49 cartes en ont un (les 43 d’A8, les 3 du domaine Q et 3 de la seconde, L1), et chacun a sa réponse', () => {
    const avec = mindmaps.map((m) => chercheDAbordDe(m)).filter((a): a is Autrement => a !== null)
    expect(avec).toHaveLength(49)
    expect(avec.every((a) => Boolean(a.reponse))).toBe(true)
  })
})
