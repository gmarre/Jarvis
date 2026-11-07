// Bouton retour d'Android (audit UX, AUDIT_UX.md §2.3) : sans ecouteur, la
// vue web le laissait fermer l'application depuis n'importe quel ecran. Un
// reflexe d'enfant, et tout disparaissait.
//
// Regle : on revient a l'ecran precedent tant qu'il y en a un ; sur l'accueil
// d'un role, on reduit l'application (comme le bouton d'accueil du telephone)
// au lieu de la fermer ; ailleurs sans historique (lien ouvert depuis une
// notification), on rejoint l'accueil.
//
// Les sorties d'exercice, de defi et de grand probleme naviguent avec
// `replace` : le retour ne rouvre pas un exercice fini.

export type ActionRetour = 'reduire' | 'revenir' | 'accueil'

/** Ecrans d'accueil : rien avant eux dans l'application. */
const ACCUEILS = new Set(['/', '/travail', '/prof/agenda', '/prof/cours', '/parent', '/connexion'])

export function actionRetour(chemin: string, peutRevenir: boolean): ActionRetour {
  if (ACCUEILS.has(chemin)) return 'reduire'
  return peutRevenir ? 'revenir' : 'accueil'
}
