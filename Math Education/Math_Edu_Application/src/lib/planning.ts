// La barre « Mon planning » de l'accueil (refonte du 8 novembre 2026,
// PLAN_ACCUEIL.md §2, maquette Main.dc.html) : les deux ou trois dernieres
// seances (jours travailles, ou jours prevus et manques) et les deux ou trois
// suivantes (jours du rythme), avec le controle a sa date.
//
// « Environ N min » pour une seance a venir : une estimation calculee sur ce
// que la seance contiendra (decision de Gauthier du 8 novembre). Une seance
// passee affiche ce qui a vraiment ete fait, jamais une estimation.
//
// Module pur : la date et les donnees arrivent en parametre.

import { addDays, startOfDay } from './format'

export type TypeSeance = 'faite' | 'manquee' | 'aujourdhui' | 'aujourdhui_faite' | 'avenir' | 'controle'

export interface SeancePlanning {
  /** Cle stable (le jour, « 2026-11-09 »). */
  cle: string
  date: Date
  /** « lun. », ou « auj. » pour aujourd'hui. */
  jourCourt: string
  /** Numero du jour dans le mois. */
  numero: number
  type: TypeSeance
  /** Estimation pour une seance a venir ou celle d'aujourd'hui pas encore faite. */
  minutes: number | null
  /** Ligne sous la barre quand la seance est touchee. */
  detail: string
}

/** Un travail date : une reponse d'exercice, une carte defi retournee, un grand probleme rendu. */
export interface Travail {
  date: string
  genre: 'exercice' | 'defi' | 'super'
  /** Duree de l'exercice, en secondes, quand on la connait. */
  duree_s?: number
}

export interface EntreePlanning {
  travaux: Travail[]
  /** Jours choisis, 1 = lundi … 7 = dimanche ; vide si l'eleve n'a pas choisi. */
  joursTravail: number[]
  /** Seances visees par semaine (2 a 5). */
  rythme: number
  /** « 2026-11-13 », ou null. */
  dateControle: string | null
  /** Estimation d'une seance a venir, en minutes, ou null si on ne sait pas encore. */
  minutesSeance: number | null
  /** Estimation de la seance d'aujourd'hui (son contenu est connu). */
  minutesAujourdhui: number | null
  maintenant: Date
}

export interface Planning {
  seances: SeancePlanning[]
  /** Seances faites cette semaine (lundi a aujourd'hui). */
  faitesSemaine: number
  visees: number
  /** Les jours affiches viennent du rythme, pas d'un choix de l'eleve. */
  joursSupposes: boolean
}

/** Jours proposes quand l'eleve n'en a pas choisi : repartis dans la semaine. */
export const JOURS_PAR_DEFAUT: Record<number, number[]> = {
  2: [2, 5],
  3: [1, 3, 6],
  4: [1, 2, 4, 6],
  5: [1, 2, 3, 4, 5],
}

const COURTS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.']
const LONGS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
const PASSEES = 3
const A_VENIR = 3
/** On ne remonte pas plus loin pour trouver les seances passees. */
const FENETRE_PASSEE = 28
const FENETRE_A_VENIR = 14
/** Ce que la barre affiche au plus sur un telephone de 360 px. */
const MAX_CASES = 6

/** 1 = lundi … 7 = dimanche, comme `profiles.jours_travail`. */
export const numeroDuJour = (d: Date) => ((d.getDay() + 6) % 7) + 1

export function joursDuRythme(joursTravail: number[], rythme: number): { jours: number[]; supposes: boolean } {
  if (joursTravail.length > 0) return { jours: joursTravail, supposes: false }
  return { jours: JOURS_PAR_DEFAUT[rythme] ?? JOURS_PAR_DEFAUT[3], supposes: true }
}

/** « 2026-11-09 », en heure locale. */
export function cleDuJour(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const j = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${j}`
}

/** Arrondi aux 5 minutes, jamais moins de 5 : une estimation, pas un chronometre. */
export function arrondiCinq(minutes: number): number {
  return Math.max(5, Math.round(minutes / 5) * 5)
}

interface Bilan {
  exercices: number
  defis: number
  supers: number
  duree_s: number
}

function bilansParJour(travaux: Travail[]): Map<string, Bilan> {
  const parJour = new Map<string, Bilan>()
  for (const t of travaux) {
    const cle = cleDuJour(new Date(t.date))
    const b = parJour.get(cle) ?? { exercices: 0, defis: 0, supers: 0, duree_s: 0 }
    if (t.genre === 'exercice') b.exercices += 1
    if (t.genre === 'defi') b.defis += 1
    if (t.genre === 'super') b.supers += 1
    b.duree_s += t.duree_s ?? 0
    parJour.set(cle, b)
  }
  return parJour
}

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`

/** « 22 min, 6 exercices, 3 défis » : seulement ce qui a ete fait. */
export function resumeDuJour(b: Bilan): string {
  const morceaux: string[] = []
  const minutes = Math.round(b.duree_s / 60)
  if (minutes >= 1) morceaux.push(`${minutes} min`)
  if (b.exercices > 0) morceaux.push(pluriel(b.exercices, 'exercice'))
  if (b.defis > 0) morceaux.push(b.defis > 1 ? `${b.defis} cartes défi` : '1 carte défi')
  if (b.supers > 0) morceaux.push(pluriel(b.supers, 'grand problème'))
  return morceaux.join(', ')
}

const nomDuJour = (d: Date) => `${LONGS[d.getDay()]} ${d.getDate()}`

export function planning(e: EntreePlanning): Planning {
  const auj = startOfDay(e.maintenant)
  const { jours, supposes } = joursDuRythme(e.joursTravail, e.rythme)
  const prevu = (d: Date) => jours.includes(numeroDuJour(d))
  const bilans = bilansParJour(e.travaux)
  const travaille = (d: Date) => bilans.has(cleDuJour(d))
  const premierTravail = e.travaux.reduce<number | null>((p, t) => {
    const x = startOfDay(new Date(t.date)).getTime()
    return p === null || x < p ? x : p
  }, null)

  const seance = (date: Date, type: TypeSeance, minutes: number | null, detail: string): SeancePlanning => ({
    cle: cleDuJour(date),
    date,
    jourCourt: type === 'aujourdhui' || type === 'aujourdhui_faite' ? 'auj.' : COURTS[date.getDay()],
    numero: date.getDate(),
    type,
    minutes,
    detail,
  })

  // Passe : les jours travailles, et les jours prevus manques depuis le premier
  // travail (avant, l'eleve n'avait rien a manquer).
  const passees: SeancePlanning[] = []
  for (let i = 1; i <= FENETRE_PASSEE && passees.length < PASSEES; i++) {
    const d = addDays(auj, -i)
    const b = bilans.get(cleDuJour(d))
    if (b) {
      passees.push(seance(d, 'faite', null, `${nomDuJour(d)} : ${resumeDuJour(b) || 'séance faite'}.`))
    } else if (prevu(d) && premierTravail !== null && d.getTime() > premierTravail) {
      passees.push(seance(d, 'manquee', null, `${nomDuJour(d)} : pas de séance.`))
    }
  }
  passees.reverse()

  const controleCle = e.dateControle
  const seances: SeancePlanning[] = [...passees]

  // Aujourd'hui : s'il a travaille, s'il est prevu, ou si c'est le jour du controle.
  const bAuj = bilans.get(cleDuJour(auj))
  if (controleCle === cleDuJour(auj)) {
    seances.push(seance(auj, 'controle', null, 'Aujourd’hui : ton contrôle.'))
  } else if (bAuj) {
    seances.push(seance(auj, 'aujourdhui_faite', null, `Aujourd’hui : ${resumeDuJour(bAuj) || 'séance faite'}.`))
  } else if (prevu(auj)) {
    const m = e.minutesAujourdhui
    seances.push(seance(auj, 'aujourdhui', m, m ? `Aujourd’hui : environ ${m} min.` : 'Aujourd’hui : ta séance.'))
  }

  // A venir : les jours prevus, et le controle a sa date.
  let aVenir = 0
  let controleVu = false
  for (let i = 1; i <= FENETRE_A_VENIR; i++) {
    const d = addDays(auj, i)
    const cle = cleDuJour(d)
    if (cle === controleCle) {
      seances.push(seance(d, 'controle', null, `${nomDuJour(d)} : ton contrôle.`))
      controleVu = true
      if (aVenir >= A_VENIR) break
      continue
    }
    if (aVenir >= A_VENIR) {
      // Les trois seances sont la ; on continue seulement pour placer le controle proche.
      if (controleCle === null || controleVu) break
      continue
    }
    if (prevu(d)) {
      const m = e.minutesSeance
      seances.push(seance(d, 'avenir', m, m ? `${nomDuJour(d)} : environ ${m} min.` : `${nomDuJour(d)} : ta séance.`))
      aVenir += 1
    }
  }

  // Six cases au plus (360 px de large) : on retire les plus anciennes du passe.
  while (seances.length > MAX_CASES && seances[0].type !== 'aujourdhui' && seances[0].date.getTime() < auj.getTime()) {
    seances.shift()
  }

  // Semaine en cours, du lundi a aujourd'hui.
  const lundi = addDays(auj, -((auj.getDay() + 6) % 7))
  let faitesSemaine = 0
  for (let d = lundi; d.getTime() <= auj.getTime(); d = addDays(d, 1)) if (travaille(d)) faitesSemaine += 1

  return { seances, faitesSemaine, visees: e.rythme, joursSupposes: supposes }
}

export type TypeJour = TypeSeance | 'repos'

export interface JourDeSemaine {
  cle: string
  date: Date
  jourCourt: string
  numero: number
  type: TypeJour
  minutes: number | null
  detail: string
}

/**
 * Sur ordinateur, le planning sur deux semaines entieres, lundi a dimanche :
 * celle en cours et la suivante (maquette Ordinateur.dc.html). Les jours sans
 * seance prevue sont du repos.
 */
export function deuxSemaines(e: EntreePlanning): { titre: string; jours: JourDeSemaine[] }[] {
  const auj = startOfDay(e.maintenant)
  const { jours } = joursDuRythme(e.joursTravail, e.rythme)
  const bilans = bilansParJour(e.travaux)
  const lundi = addDays(auj, -((auj.getDay() + 6) % 7))
  const semaine = (debut: Date, titre: string) => ({
    titre,
    jours: Array.from({ length: 7 }, (_, i): JourDeSemaine => {
      const d = addDays(debut, i)
      const cle = cleDuJour(d)
      const estAuj = d.getTime() === auj.getTime()
      const b = bilans.get(cle)
      const prevu = jours.includes(numeroDuJour(d))
      const base = { cle, date: d, jourCourt: estAuj ? 'auj.' : COURTS[d.getDay()], numero: d.getDate(), minutes: null }
      if (cle === e.dateControle) return { ...base, type: 'controle', detail: `${nomDuJour(d)} : ton contrôle.` }
      if (b) {
        return { ...base, type: estAuj ? 'aujourdhui_faite' : 'faite', detail: `${nomDuJour(d)} : ${resumeDuJour(b) || 'séance faite'}.` }
      }
      if (d.getTime() < auj.getTime()) {
        return { ...base, type: prevu ? 'manquee' : 'repos', detail: `${nomDuJour(d)} : ${prevu ? 'pas de séance' : 'repos'}.` }
      }
      if (!prevu) return { ...base, type: 'repos', detail: `${nomDuJour(d)} : repos.` }
      const m = estAuj ? e.minutesAujourdhui : e.minutesSeance
      return {
        ...base,
        type: estAuj ? 'aujourdhui' : 'avenir',
        minutes: m,
        detail: m ? `${nomDuJour(d)} : environ ${m} min.` : `${nomDuJour(d)} : ta séance.`,
      }
    }),
  })
  return [semaine(lundi, 'Cette semaine'), semaine(addDays(lundi, 7), 'Semaine prochaine')]
}

/** Texte au bout de la barre : la semaine tenue, ou sa premiere flamme. */
export function texteSemainePlanning(p: Planning, aDejaTravaille: boolean): string {
  if (!aDejaTravaille) return 'Ta première flamme t’attend'
  return `${p.faitesSemaine} sur ${p.visees} cette semaine`
}
