import { addDays, startOfDay } from './format'
import { serieDeJours } from './serie'

// Notifications programmees par l'application sur le telephone (sprint B1,
// Capacitor). Rien ne part d'un serveur : a chaque ouverture, l'application
// recalcule les 14 prochains jours d'apres ce qu'elle sait deja (jours de
// travail, echeances des controles) et remplace tout ce qui etait programme.
//
// Garde-fous, les memes que le rappel par email (RythmeCard) :
// - au plus une notification par jour, entre 7 h 30 et 19 h, jamais la nuit ;
// - seulement un jour de travail choisi, ou un jour ou un controle tombe ;
// - rien aujourd'hui si la journee est deja faite.
//
// La serie (sprint C9, decisions de Gauthier des 2 et 3 novembre 2026) : la
// serie pardonne un jour manque (lib/serie.ts) ; le second jour manque est le
// dernier pour la sauver. Ce jour-la, des 3 jours de serie et meme un jour de
// repos, « ta flamme s'eteint ce soir » remplace le rappel ; le lendemain,
// « relance ta flamme ». Le premier exercice fait rouvrir l'application, qui
// reprogramme tout : l'alerte ne part jamais a quelqu'un qui a travaille.

export const HEURE_MIN = '07:30'
export const HEURE_MAX = '19:00'
export const HORIZON_JOURS = 14
/** Une serie plus courte ne vaut pas une alerte. */
export const SERIE_MIN_ALERTE = 3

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
  /** Horodatages des reponses d'exercice (la serie) ; sans eux, pas d'alerte de serie. */
  datesTravail?: string[]
  /**
   * Eleve de moins de 15 ans (ou age inconnu) : pas de message de perte
   * (« ta flamme s'éteint », « ta série s'est arrêtée »), seulement la semaine
   * a tenir. Recommandation Q7 de l'audit UX, acceptee le 7 novembre 2026 :
   * l'etude d'engagement interdit la perte punitive pour les mineurs.
   */
  sansPerte?: boolean
}

export interface EcheancesDeLaSerie {
  /** Jours de la serie qui s'arrete au dernier jour travaille. */
  longueur: number
  /** Second jour manque : le dernier pour la sauver. */
  enJeu: Date
  /** Le lendemain : la serie est perdue. */
  perdue: Date
}

/** Ou en est la serie qui finit au dernier jour travaille ; null si elle est trop courte. */
export function echeancesDeLaSerie(dates: string[]): EcheancesDeLaSerie | null {
  if (dates.length === 0) return null
  const dernier = new Date(Math.max(...dates.map((d) => new Date(d).getTime())))
  const { jours } = serieDeJours(dates, dernier)
  if (jours < SERIE_MIN_ALERTE) return null
  const jour = startOfDay(dernier)
  return { longueur: jours, enJeu: addDays(jour, 2), perdue: addDays(jour, 3) }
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
  const serie = entree.sansPerte ? null : echeancesDeLaSerie(entree.datesTravail ?? [])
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
    const id = jour.getFullYear() * 10000 + (jour.getMonth() + 1) * 100 + jour.getDate()

    if (serie && jour.getTime() === serie.enJeu.getTime()) {
      prevues.push({
        id,
        quand,
        titre: `🔥 Ta flamme de ${serie.longueur} jours s’éteint ce soir`,
        corps: dus.length > 0 ? 'Ton contrôle du jour suffit pour la garder allumée.' : 'Un seul exercice suffit pour la garder allumée.',
      })
      continue
    }
    if (serie && jour.getTime() === serie.perdue.getTime()) {
      prevues.push({
        id,
        quand,
        titre: 'Relance ta flamme',
        corps: `Ta série de ${serie.longueur} jours s’est arrêtée hier. Un exercice aujourd’hui en allume une nouvelle.`,
      })
      continue
    }

    const jourDeTravail = entree.joursTravail.includes(jourDeSemaine(jour))
    if (dus.length === 0 && !jourDeTravail) continue

    if (dus.length === 1) {
      prevues.push({ id, quand, titre: 'Contrôle du jour', corps: `${dus[0].competence} : un exercice pour vérifier que c’est toujours acquis.` })
    } else if (dus.length > 1) {
      prevues.push({ id, quand, titre: `${dus.length} contrôles aujourd’hui`, corps: 'Quelques minutes pour vérifier que tes acquis tiennent.' })
    } else {
      // Avant le jour ou elle est en jeu, la serie encore vivante donne envie.
      const flamme = serie && jour < serie.enJeu
      prevues.push({
        id,
        quand,
        titre: 'C’est ton jour de maths',
        corps: flamme
          ? `Ta flamme de ${serie.longueur} jours t’attend : 15 minutes pour la prolonger.`
          : entree.sansPerte
            ? 'Une séance aujourd’hui et ta semaine est tenue.'
            : '15 minutes pour avancer sur ton parcours.',
      })
    }
  }
  return prevues
}
