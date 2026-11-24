// Messages types du professeur (R9, P7) : un debut de message a completer
// avant l'envoi, pour relancer plus souvent en ecrivant moins. Les trous sont
// ecrits entre crochets ; tant qu'il en reste, le message ne part pas : un
// modele envoye tel quel dirait a l'eleve quelque chose de faux ou de vide.

export interface MessageType {
  id: 'devoir' | 'encouragement' | 'bilan' | 'cours'
  titre: string
  texte: string
}

export const TROU = /\[[^\]\n]*\]/g

export function messagesTypes(prenom: string): MessageType[] {
  const bonjour = prenom.trim() ? `Bonjour ${prenom.trim()},` : 'Bonjour,'
  return [
    {
      id: 'devoir',
      titre: 'Rappel de devoir',
      texte: `${bonjour}\nPense au devoir [lequel] pour [quel jour]. Tu le retrouves dans ton parcours. Si tu bloques, écris-moi ici ce que tu as essayé.`,
    },
    {
      id: 'encouragement',
      titre: 'Encouragement',
      texte: `${bonjour}\nBravo pour [ce que tu as réussi] : c’était une vraie difficulté et tu l’as dépassée. Continue sur [la suite] cette semaine.`,
    },
    {
      id: 'bilan',
      titre: 'Bilan de la semaine',
      texte: `${bonjour}\nCette semaine, tu as travaillé [compétences]. Ce qui va bien : [à compléter]. Ce qu’il reste à revoir : [à compléter]. Pour la semaine prochaine : [objectif].`,
    },
    {
      id: 'cours',
      titre: 'Avant le cours',
      texte: `${bonjour}\nNotre prochain cours est [jour et heure]. Prépare [ce qu’il faut revoir] et note tes questions : on commencera par elles.`,
    },
  ]
}

/** Les trous qui restent dans un message (« [lequel] »…), dans l'ordre. */
export function trousRestants(texte: string): string[] {
  return texte.match(TROU) ?? []
}
