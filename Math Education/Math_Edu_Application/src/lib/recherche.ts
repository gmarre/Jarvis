// Recherche dans le contenu (sprint C8, retours de Gauthier du 2 novembre
// 2026 : « quel cours ou quel defi reviser pour cette competence »).
//
// Tout le contenu est deja sur l'appareil (installerContenu) : la recherche se
// fait sans serveur, meme hors ligne. Un eleve tape comme il parle :
// « pythagore », « fractions egales », « 3/4 ». On compare donc des textes
// sans accents ni majuscules, ou les formules LaTeX sont lues comme on les
// ecrit a la main (\frac{3}{4} devient 3/4).
//
// Module pur : l'index se construit a partir du contenu passe en argument.

import type { Flashcard, Mindmap, Skill, SuperExercise } from '@/types/content'

/** Lettres sans accents, en minuscules, formules a plat, ponctuation en espaces. */
export function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, ' $1/$2 ')
    .replace(/\\[a-z]+/g, ' ')
    .replace(/[$*_#`>|{}()[\]^~"'«»:;!?]/g, ' ')
    .replace(/[,.](?!\d)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

interface Champ {
  texte: string
  poids: number
}

interface Entree<T> {
  objet: T
  champs: Champ[]
}

export interface IndexRecherche {
  competences: Entree<Skill>[]
  cartes: Entree<Mindmap>[]
  defis: Entree<Flashcard>[]
  /** Grands problemes (Cartable, sprint C18) ; vide quand l'appelant ne les donne pas. */
  grands: Entree<SuperExercise>[]
}

/** Le texte d'une carte mentale sans sa syntaxe Markdown. */
function texteDeLaCarte(markdown: string): string {
  return markdown.replace(/^\s*(#+|[-*+]|\d+\.)\s+/gm, ' ')
}

export function construireIndex(contenu: {
  skills: Skill[]
  mindmaps: Mindmap[]
  flashcards: Flashcard[]
  superExercises?: SuperExercise[]
}): IndexRecherche {
  return {
    competences: contenu.skills.map((s) => ({
      objet: s,
      champs: [
        { texte: normaliser(s.label), poids: 10 },
        { texte: normaliser(s.description ?? ''), poids: 3 },
        { texte: normaliser(`${s.domain_name} ${s.school_level}`), poids: 1 },
      ],
    })),
    cartes: contenu.mindmaps.map((m) => ({
      objet: m,
      champs: [
        { texte: normaliser(m.title), poids: 8 },
        { texte: normaliser(texteDeLaCarte(m.markdown)), poids: 2 },
      ],
    })),
    defis: contenu.flashcards.map((f) => ({
      objet: f,
      champs: [
        { texte: normaliser(f.recto), poids: 4 },
        { texte: normaliser(f.verso), poids: 2 },
      ],
    })),
    // Le titre d'abord ; l'enonce commun ensuite, pour « le memo des inverses »
    // comme pour « inverse ».
    grands: (contenu.superExercises ?? []).map((sx) => ({
      objet: sx,
      champs: [
        { texte: normaliser(sx.title), poids: 6 },
        { texte: normaliser(sx.contexte), poids: 1 },
      ],
    })),
  }
}

export interface Trouve<T> {
  objet: T
  score: number
}

export interface Resultats {
  competences: Trouve<Skill>[]
  cartes: Trouve<Mindmap>[]
  defis: Trouve<Flashcard>[]
  grands: Trouve<SuperExercise>[]
}

/** Le terme commence un mot du texte (« frac » trouve « fraction », pas « refraction »). */
function enDebutDeMot(texte: string, terme: string): boolean {
  let i = texte.indexOf(terme)
  while (i !== -1) {
    if (i === 0 || texte[i - 1] === ' ') return true
    i = texte.indexOf(terme, i + 1)
  }
  return false
}

/**
 * Note d'une entree : chaque terme de la requete doit apparaitre dans au moins
 * un de ses champs, en debut de mot ; sinon 0. Un champ lourd (le libelle)
 * compte plus qu'un champ leger (le texte de la carte).
 */
function noter(champs: Champ[], termes: string[]): number {
  let total = 0
  for (const terme of termes) {
    let meilleur = 0
    for (const champ of champs) {
      if (!enDebutDeMot(champ.texte, terme)) continue
      // Un libelle qui commence par le terme passe devant.
      const bonus = champ.texte.startsWith(terme) ? 1.5 : 1
      meilleur = Math.max(meilleur, champ.poids * bonus)
    }
    if (meilleur === 0) return 0
    total += meilleur
  }
  return total
}

function trier<T>(entrees: Entree<T>[], termes: string[], limite: number): Trouve<T>[] {
  const trouves: Trouve<T>[] = []
  for (const e of entrees) {
    const score = noter(e.champs, termes)
    if (score > 0) trouves.push({ objet: e.objet, score })
  }
  return trouves.sort((a, b) => b.score - a.score).slice(0, limite)
}

/** Deux caracteres au moins ; sinon, rien (une lettre trouverait tout le programme). */
export function rechercher(requete: string, index: IndexRecherche): Resultats {
  const termes = normaliser(requete)
    .split(' ')
    .filter((t) => t.length > 0)
  if (termes.join('').length < 2) return { competences: [], cartes: [], defis: [], grands: [] }
  return {
    competences: trier(index.competences, termes, 20),
    cartes: trier(index.cartes, termes, 8),
    defis: trier(index.defis, termes, 12),
    grands: trier(index.grands, termes, 8),
  }
}
