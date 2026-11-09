// Lexique unique de l'eleve (audit UX du 7 novembre 2026, AUDIT_UX.md §5).
//
// Un seul vocabulaire, du CE2 a la 3e, ecrit pour un CM2 sans etre enfantin.
// Chaque mot a un seul sens dans toute l'application :
// - « contrôle » ne designe plus que le controle de l'ecole, annonce par
//   l'eleve ; le rappel espace (verifier qu'une competence acquise le reste)
//   s'appelle « rappel » ;
// - l'onglet des cartes mentales s'appelle « Leçons » (« Cours » aurait ete un
//   faux ami : c'est l'onglet des cours particuliers, qui devient « Profs ») ;
// - « lacune racine » reste le mot du parent et du professeur ; l'eleve lit
//   « à débloquer », sans la classe de la competence (« de CP » chez une 4e
//   fait honte, et ne l'aide pas a agir).
//
// Marius relit ce fichier : un mot change ici change partout. Le test avec
// cinq enfants (AUDIT_UX.md §9, T4) dira quels mots remplacer.

export const MOTS = {
  // Onglets
  travail: 'Travail',
  // Les onglets de la refonte (8 novembre 2026) : Accueil, Graphe, Cartable, Profil.
  accueil: 'Accueil',
  graphe: 'Graphe',
  cartable: 'Cartable',
  parcours: 'Parcours',
  monParcours: 'Mon parcours',
  lecons: 'Leçons',
  profs: 'Profs',
  profil: 'Profil',
  monProfil: 'Mon profil',
  // Onglet des cours avec un professeur (nom choisi par Gauthier le 9 novembre 2026).
  calendrier: 'Calendrier',

  // Le travail du jour
  aDebloquer: 'À débloquer',
  tuEnAsBesoinPour: 'Tu en as besoin pour',
  rappel: 'rappel',
  rappels: 'rappels',
  carteDefi: 'carte défi',
  cartesDefi: 'cartes défi',
  carteMentale: 'carte mentale',
  grandProbleme: 'grand problème',
  GrandProbleme: 'Grand problème',
  testDepart: 'test de départ',
  TestDepart: 'Test de départ',
  controle: 'contrôle',

  // La promesse, la meme partout ou elle est dite (plancher du test :
  // deux classes sous celle de l'eleve, decision du 26 octobre 2026).
  promesse:
    'Racine trouve ce qui te bloque en maths, jusqu’à deux classes en arrière, et te fait travailler seulement ça.',
} as const

/** « 1 rappel », « 3 rappels » : un nombre et son nom, accordé. */
export function compte(n: number, singulier: string, pluriel = `${singulier}s`): string {
  return `${n} ${n > 1 ? pluriel : singulier}`
}
