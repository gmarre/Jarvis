import { startOfDay } from './format'

// Notifications programmees par l'application sur le telephone (sprint B1,
// Capacitor). Rien ne part d'un serveur : a chaque ouverture, l'application
// recalcule les 14 prochains jours d'apres ce qu'elle sait deja (jours de
// travail, echeances des controles) et remplace tout ce qui etait programme.
//
// Garde-fous, les memes que le rappel par email (RythmeCard) :
// - au plus une notification par jour, entre 7 h 30 et 19 h, jamais la nuit ;
// - seulement un jour de travail choisi, ou un jour ou un controle tombe ;
// - rien aujourd'hui si la journee est deja faite.

export const HEURE_MIN = '07:30'
export const HEURE_MAX = '19:00'
export const HORIZON_JOURS = 14

export interface ControleAVenir {
  /** Libelle de la competence controlee. */
  competence: string
  /** Echeance du controle (ISO). Une echeance passee compte pour aujourd'hui. */
  echeance: string
}

export interface NotificationPrevue {
  /** Identifiant stable par jour (AAAAMMJJ) : reprogrammer remplace, sans doublon. */
  id: number
  quand: Date
  titre: string
  corps: string
}

export interface EntreePlanification {
  /** Jours de travail, 1 lundi a 7 dimanche (profil). */
  joursTravail: number[]
  /** « 17:00 », ramenee entre HEURE_MIN et HEURE_MAX. */
  heure: string
  controles: ControleAVenir[]
  /** Rien n'est a faire aujourd'hui (plan du jour). */
  journeeFaite: boolean
  maintenant: Date
}

const enMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** L'heure demandee, ramenee dans la plage permise ; 17:00 si elle est illisible. */
export function heureBornee(heure: string): string {
  if (!/^\d{1,2}:\d{2}$/.test(heure)) return '17:00'
  const minutes = Math.min(Math.max(enMinutes(heure), enMinutes(HEURE_MIN)), enMinutes(HEURE_MAX))
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

/** 1 lundi a 7 dimanche, comme `jours_travail`. */
const jourDeSemaine = (d: Date) => ((d.getDay() + 6) % 7) + 1

export function planifierNotifications(entree: EntreePlanification): NotificationPrevue[] {
  const minutes = enMinutes(heureBornee(entree.heure))
  const aujourdhui = startOfDay(entree.maintenant)
  const prevues: NotificationPrevue[] = []
  // Le premier jour notifiable recueille aussi les controles en retard.
  let premier = true

  for (let k = 0; k < HORIZON_JOURS; k += 1) {
    const jour = new Date(aujourdhui)
    jour.setDate(aujourdhui.getDate() + k)
    const quand = new Date(jour)
    quand.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0)
    // L'heure du jour est passee, ou la journee est deja faite : rien aujourd'hui.
    if (quand <= entree.maintenant || (k === 0 && entree.journeeFaite)) continue

    const dus = entree.controles.filter((c) => {
      const echeance = startOfDay(new Date(c.echeance)).getTime()
      return premier ? echeance <= jour.getTime() : echeance === jour.getTime()
    })
    premier = false
    const jourDeTravail = entree.joursTravail.includes(jourDeSemaine(jour))
    if (dus.length === 0 && !jourDeTravail) continue

    const id = jour.getFullYear() * 10000 + (jour.getMonth() + 1) * 100 + jour.getDate()
    if (dus.length === 1) {
      prevues.push({ id, quand, titre: 'Contrôle du jour', corps: `${dus[0].competence} : un exercice pour vérifier que c’est toujours acquis.` })
    } else if (dus.length > 1) {
      prevues.push({ id, quand, titre: `${dus.length} contrôles aujourd’hui`, corps: 'Quelques minutes pour vérifier que tes acquis tiennent.' })
    } else {
      prevues.push({ id, quand, titre: 'C’est ton jour de maths', corps: '15 minutes pour avancer ?' })
    }
  }
  return prevues
}
