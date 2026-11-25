/**
 * Vrai quand l'onglet a une page de l'application avant celle-ci : un retour
 * en arriere y reste. Faux pour un lien ouvert seul (email, nouvel onglet), ou
 * navigate(-1) quitterait l'application. React Router numerote l'historique
 * dans `history.state.idx`.
 */
export function avecHistorique(): boolean {
  return typeof window !== 'undefined' && (window.history.state?.idx ?? 0) > 0
}
