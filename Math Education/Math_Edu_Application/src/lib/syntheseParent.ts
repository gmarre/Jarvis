// La synthese de l'espace parent (retours du 25 novembre 2026, D4 et D5) :
// ce sur quoi l'enfant doit progresser, et, avant le brevet ou le bac, s'il
// est sur la bonne voie. Module pur, la date en parametre pour les tests.
//
// Regle « jamais de texte mensonger » : c'est une estimation tiree des
// notions acquises dans Racine, et l'ecran le dit. Sans travail enregistre,
// rien n'est annonce.

import { getSkill, levelRank, skills } from '@/content'
import { isCleared, type ProgressMap } from './dag'
import { lacunesRacines, rangDeClasse } from './grapheDomaine'
import type { SchoolLevel, Skill } from '@/types/content'

/** Les classes qui preparent un examen, et lequel. */
const EXAMEN: Partial<Record<SchoolLevel, string>> = {
  '3e': 'le brevet',
  '1ere': 'l’épreuve anticipée de mathématiques',
  Terminale: 'le bac',
}

export type Trajectoire = 'bonne_voie' | 'a_surveiller' | 'en_retard'

export interface SyntheseParent {
  /** Lacunes des classes passees qui bloquent sa classe, les plus utiles d'abord (3 au plus). */
  priorites: Skill[]
  nbLacunes: number
  /** Notions de sa classe acquises, sur le total de sa classe. */
  acquisesClasse: number
  totalClasse: number
  /** Avant un examen seulement. */
  examen: { nom: string; trajectoire: Trajectoire; attendu: number } | null
}

/**
 * Part de l'annee scolaire ecoulee, de septembre (0) a juin (1) ; l'ete
 * compte comme une annee finie.
 */
export function partDeLAnnee(jour: Date): number {
  const mois = jour.getMonth() // 0 = janvier
  const depuisSeptembre = (mois - 8 + 12) % 12 // septembre = 0
  if (depuisSeptembre >= 10) return 1 // juillet, aout
  return Math.min(1, (depuisSeptembre + jour.getDate() / 31) / 10)
}

export function syntheseParent(progress: ProgressMap, classe: SchoolLevel | null, jour: Date): SyntheseParent | null {
  // Rien de travaille : on ne sait rien, on ne dit rien.
  if (!classe || Object.keys(progress).length === 0) return null
  const rang = rangDeClasse(classe)
  const lacunes = lacunesRacines(progress, rang)
  // Une lacune qui bloque beaucoup de notions de sa classe passe en premier.
  const deSaClasse = skills.filter((s) => levelRank(s.school_level) === rang)
  const poids = new Map<string, number>()
  for (const id of lacunes) {
    poids.set(id, deSaClasse.filter((s) => dependDe(s.id, id)).length)
  }
  const priorites = [...lacunes]
    .map((id) => getSkill(id))
    .filter((s): s is Skill => Boolean(s))
    .sort((a, b) => (poids.get(b.id) ?? 0) - (poids.get(a.id) ?? 0) || levelRank(a.school_level) - levelRank(b.school_level))
    .slice(0, 3)
  const acquisesClasse = deSaClasse.filter((s) => isCleared(progress, s.id)).length
  const totalClasse = deSaClasse.length

  const nom = EXAMEN[classe]
  let examen: SyntheseParent['examen'] = null
  if (nom && totalClasse > 0) {
    // Le programme se boucle en juin : a mi-annee, on attend environ la moitie
    // de sa classe, moins une marge, car Racine ne voit pas tout le travail fait en classe.
    const attendu = partDeLAnnee(jour)
    const part = acquisesClasse / totalClasse
    const trajectoire: Trajectoire =
      lacunes.size <= 3 && part >= attendu - 0.15 ? 'bonne_voie' : lacunes.size <= 8 && part >= attendu - 0.35 ? 'a_surveiller' : 'en_retard'
    examen = { nom, trajectoire, attendu }
  }
  return { priorites, nbLacunes: lacunes.size, acquisesClasse, totalClasse, examen }
}

/** Vrai si `id` depend de `prerequis`, directement ou par ses propres prerequis. */
function dependDe(id: string, prerequis: string, vus = new Set<string>()): boolean {
  if (vus.has(id)) return false
  vus.add(id)
  const s = getSkill(id)
  if (!s) return false
  return s.prerequisites.some((p) => p === prerequis || dependDe(p, prerequis, vus))
}
