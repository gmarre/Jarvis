// Preparer un cours (R9, P5) : pour une lacune commune des inscrits, un
// deroule de 4 exercices a envoyer pendant la seance en direct, du plus simple
// au plus exigeant (une decouverte, deux entrainements, une maitrise). Les
// exercices manquants a un niveau sont pris au niveau voisin, pour que le
// professeur ait toujours 4 exercices quand la competence en a 4.

export interface ExerciceNiveau {
  id: string
  level: 'decouverte' | 'entrainement' | 'maitrise'
}

const GABARIT: ExerciceNiveau['level'][] = ['decouverte', 'entrainement', 'entrainement', 'maitrise']

export function planDeCours<E extends ExerciceNiveau>(exercices: E[]): E[] {
  const restants = [...exercices]
  const plan: E[] = []
  const prendre = (niveau: ExerciceNiveau['level']) => {
    const i = restants.findIndex((e) => e.level === niveau)
    return i < 0 ? undefined : restants.splice(i, 1)[0]
  }
  for (const niveau of GABARIT) {
    const e = prendre(niveau)
    if (e) plan.push(e)
  }
  // Niveaux trop courts : on complete avec ce qui reste, dans l'ordre de la competence.
  while (plan.length < GABARIT.length && restants.length > 0) plan.push(restants.shift() as E)
  const rang = { decouverte: 0, entrainement: 1, maitrise: 2 }
  return plan.sort((a, b) => rang[a.level] - rang[b.level])
}

// La competence preparee est gardee sur l'appareil du professeur, par creneau :
// la seance en direct s'ouvre dessus, meme si l'agenda a ete ferme entre-temps.
// Le stockage peut manquer (navigation privee) : on ne garde alors rien.
const CLE = (slotId: string) => `racine.preparation.${slotId}`

export function lirePreparation(slotId: string): string | null {
  try {
    return window.localStorage.getItem(CLE(slotId))
  } catch {
    return null
  }
}

export function ecrirePreparation(slotId: string, skillId: string | null): void {
  try {
    if (skillId) window.localStorage.setItem(CLE(slotId), skillId)
    else window.localStorage.removeItem(CLE(slotId))
  } catch {
    // Rien a faire : la preparation reste visible dans l'agenda le temps de la page.
  }
}
