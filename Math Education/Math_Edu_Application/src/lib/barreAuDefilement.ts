// Barre d'onglets du telephone qui s'efface au defilement (retour de Gauthier
// du 1er decembre 2026) : elle laisse la place au contenu quand on descend et
// revient des qu'on remonte, comme dans les applications du telephone.

/** En dessous, on est « en haut de page » : la barre reste toujours visible. */
export const HAUT_DE_PAGE_PX = 64
/** Un petit tremblement du doigt ne doit pas faire clignoter la barre. */
export const SEUIL_PX = 8

/**
 * Visibilite de la barre apres un defilement de `yAvant` a `y`. Sans
 * mouvement franc (moins de SEUIL_PX), rien ne change.
 */
export function barreVisible(visible: boolean, yAvant: number, y: number): boolean {
  if (y <= HAUT_DE_PAGE_PX) return true
  const delta = y - yAvant
  if (delta > SEUIL_PX) return false
  if (delta < -SEUIL_PX) return true
  return visible
}
