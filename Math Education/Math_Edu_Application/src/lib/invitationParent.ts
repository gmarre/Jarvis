// Un compte parent ne nait que d'une invitation (retours du 25 novembre 2026,
// A2) : le lien de l'email d'accord ouvre /connexion?espace=parent. Le choix
// du role se fait parfois plus tard, sur /bienvenue (compte Google) : la
// marque traverse la redirection de Google dans le stockage de l'onglet.
//
// Ce n'est qu'une affaire d'ecran : un compte parent sans enfant ne lit rien
// (rattacher_mes_enfants, 0019, ne rattache que par l'adresse qui a confirme).

const CLE = 'racine.invitationParent'

export function marquerInvitationParent(): void {
  try {
    sessionStorage.setItem(CLE, '1')
  } catch {
    // Stockage refuse (navigation privee stricte) : le choix « Parent » ne
    // s'affichera pas sur /bienvenue, l'inscription par email reste possible.
  }
}

export function estInvitationParent(): boolean {
  try {
    return sessionStorage.getItem(CLE) === '1'
  } catch {
    return false
  }
}
