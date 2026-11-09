// Les domaines du DAG, source unique de l'application (sprint L0b, lycee).
//
// Avant le lycee, trois listes en dur (graphe, Cartable, couleurs) portaient
// les 11 domaines du CP a la 3e ; une lettre nouvelle aurait ete oubliee dans
// l'une d'elles. Les 16 lettres sont ici, celles du lycee comprises (H, I, M,
// N, O). Un domaine sans competence publiee n'apparait nulle part : chaque
// ecran filtre sur les domaines presents dans le contenu.

/** Nom court ecrit sous un point du graphe, sur une barre, dans « Voir en … ». */
export const NOM_COURT: Record<string, string> = {
  A: 'Numération',
  B: 'Calcul',
  C: 'Fractions',
  D: 'Décimaux',
  E: 'Proportionnalité',
  F: 'Algèbre',
  G: 'Géométrie',
  H: 'Géométrie repérée',
  I: 'Trigonométrie',
  J: 'Fonctions',
  K: 'Statistiques',
  L: 'Probabilités',
  M: 'Suites',
  N: 'Analyse',
  O: 'Espace et vecteurs',
  P: 'Grandeurs',
}

/**
 * Ordre des listes (Cartable, graphe, Profil) : les nombres, puis l'algebre,
 * les fonctions et l'analyse, puis la geometrie et les mesures, enfin les
 * donnees. Une lettre inconnue se range a la fin.
 */
export const ORDRE_LISTE = ['A', 'B', 'C', 'D', 'E', 'F', 'J', 'M', 'N', 'I', 'G', 'H', 'O', 'P', 'K', 'L'] as const

/**
 * Ordre autour du disque du graphe : les domaines qui se parlent le plus sont
 * voisins (calcul et grandeurs, geometrie et trigonometrie, fonctions et
 * analyse ; l'algebre referme le tour pres de la numeration).
 */
export const ORDRE_DISQUE = ['A', 'B', 'D', 'C', 'E', 'P', 'G', 'O', 'H', 'I', 'K', 'L', 'J', 'N', 'M', 'F'] as const

/** Les lettres connues : celles qui ont une couleur dans styles/themes.css. */
export const LETTRES_DOMAINES = [...ORDRE_LISTE].sort()

/** Rang d'un domaine dans les listes ; une lettre inconnue passe apres. */
export function rangDansLaListe(id: string): number {
  const i = (ORDRE_LISTE as readonly string[]).indexOf(id)
  return i === -1 ? ORDRE_LISTE.length : i
}
