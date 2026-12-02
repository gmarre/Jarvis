// La seance Go du jour, une seule fois pour tous les ecrans (R6, 10 novembre
// 2026). /go l'annonce et la lance ; l'accueil la montre dans « Ma séance
// d'aujourd'hui » (combinaison A et ordinateur 1 des maquettes R1, validees
// par Gauthier le 10 novembre). Les deux lisent la meme liste : l'accueil ne
// peut pas annoncer une etape que Go ne ferait pas.
//
// L'avancement vient de la seance lancee (lib/seanceEnCours.ts, stockage de
// session du jour). Sans elle (autre appareil, onglet neuf), rien n'est coche :
// on ne coche pas ce qu'on ignore. Seule la journee finie, que le serveur
// connait, dit « Séance faite ».

import { getDomain, getExercisesForSkill, getFlashcardsForSkill, getMindmap, getSuperForSkill, levelRank } from '@/content'
import { chercheDAbordDe } from './leconEnCartes'
import { adresseEtapeControle, adresseRappel, REPONSES_D_UN_JEU, type RappelDuJour } from './prochainPas'
import { jourDuControle } from './revision'
import type { EntreeSeanceGo } from './seanceGo'
import type { EtapeSeance, SeanceEnCours } from './seanceEnCours'
import type { Session } from '@/data/repository'
import type { DailyPlan } from '@/state/usePlan'

const minuscule = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)

/** « Rappel : Fractions égales » ; une carte mentale donne son titre. */
export function quoiDuRappel(r: RappelDuJour): string {
  const notion = r.kind === 'carte' && r.mindmap ? r.mindmap.title : r.skill.label
  return `Rappel : ${notion}`
}

/**
 * Les etapes concretes de la seance, dans l'ordre annonce : rappels, « Cherche
 * d'abord » puis lecon si la notion est nouvelle, cartes defi, exercices (ou
 * grand probleme). Avec un controle, son travail du jour.
 */
export function etapesDe(plan: DailyPlan, e: EntreeSeanceGo): EtapeSeance[] {
  const c = plan.controle
  if (c && c.aujourdhui.length > 0) {
    return c.aujourdhui.map((x) => ({
      quoi: x.kind === 'defis' ? `Cartes défi : ${x.skill.label}` : x.kind === 'super' ? 'Le grand problème' : `Exercices : ${x.skill.label}`,
      adresse: adresseEtapeControle(x),
    }))
  }
  const p = plan.priority
  // Le rappel dit sa notion (retours du 25 novembre 2026, S1) : « Un rappel »
  // seul ne disait pas, d'un coup d'oeil, ce qu'on allait revoir.
  const etapes: EtapeSeance[] = plan.pas.rappels.map((r) => ({ quoi: quoiDuRappel(r), adresse: adresseRappel(r) }))
  // Une adresse a part : sur /cartes/:id, marquerFaite confondrait les deux etapes.
  // La competence voyage dans l'adresse : la page sert le probleme de sa partie.
  // Les etapes se comparent sans le « ?… » (chemin), le compte reste juste.
  if (p && e.lecon && e.chercheDAbord && p.mindmap_id) etapes.push({ quoi: 'Cherche d’abord', adresse: `/cartes/${p.mindmap_id}/cherche?competence=${p.id}` })
  if (p && e.lecon && p.mindmap_id) etapes.push({ quoi: 'La leçon', adresse: `/cartes/${p.mindmap_id}` })
  if (p && e.cartesDefi > 0) etapes.push({ quoi: 'Les cartes défi', adresse: `/defi/${p.id}` })
  if (p && e.grandProbleme && plan.pas.etat === 'super') etapes.push({ quoi: 'Le grand problème', adresse: plan.pas.adresse })
  else if (p && e.exercices > 0) etapes.push({ quoi: 'Les exercices', adresse: `/exercice/${p.id}` })
  return etapes
}

/** Ce que /go annonce : theme, pourquoi, nombre d'etapes et durees. */
export function entreeDe(plan: DailyPlan, session: Session): EntreeSeanceGo {
  const c = plan.controle
  const p = plan.priority
  const iP = p ? plan.path.findIndex((s) => s.skill.id === p.id) : -1
  const suivante = iP >= 0 ? plan.path[iP + 1]?.skill : undefined

  if (c && c.aujourdhui.length > 0) {
    const chapitre = getMindmap(c.controle.chapitres[0])
    let cartes = 0
    let exercices = 0
    let duree = 0
    let grand: { duree_min: number } | null = null
    for (const e of c.aujourdhui) {
      if (e.kind === 'defis') cartes += e.cartes
      if (e.kind === 'exercices') {
        const liste = getExercisesForSkill(e.skill.id).slice(0, REPONSES_D_UN_JEU)
        exercices += liste.length
        duree += liste.reduce((t, x) => t + x.estimated_duration_s, 0)
      }
      if (e.kind === 'super') grand = { duree_min: e.superExercise.duree_estimee_min }
    }
    return {
      controle: {
        nom: (chapitre && getDomain(chapitre.domain)?.name) ?? 'ton contrôle',
        jour: jourDuControle(c.controle.date_controle),
        competence: c.aujourdhui[0]?.skill.label ?? null,
      },
      devoir: null,
      competence: c.aujourdhui[0]?.skill.label ?? null,
      besoinPour: null,
      rappels: 0,
      lecon: false,
      chercheDAbord: false,
      cartesDefi: cartes,
      exercices,
      dureeExercices_s: duree,
      grandProbleme: grand,
    }
  }

  const exos = p ? getExercisesForSkill(p.id).slice(0, REPONSES_D_UN_JEU) : []
  const super_ = plan.pas.etat === 'super' && p ? getSuperForSkill(p.id)[0] : undefined
  const jamaisTravaillee = p ? !session.attempts.some((a) => a.skill_id === p.id) : false
  const carte = p ? getMindmap(p.mindmap_id) : undefined
  const lecon = Boolean(p && jamaisTravaillee && carte)
  return {
    controle: null,
    devoir: plan.pas.etat === 'devoir' && plan.devoirs[0] ? jourDuControle(plan.devoirs[0].echeance) : null,
    competence: p?.label ?? null,
    besoinPour: suivante ? minuscule(suivante.label) : null,
    rappels: plan.pas.rappels.length,
    lecon,
    // La charte A7 reserve « Cherche d'abord » a la 6e et au-dela : en primaire,
    // la lecon vient seule.
    chercheDAbord: Boolean(lecon && p && levelRank(p.school_level) >= levelRank('6e') && chercheDAbordDe(carte, p.id)),
    cartesDefi: p && plan.pas.travailAFaire ? Math.min(3, getFlashcardsForSkill(p.id).length) : 0,
    exercices: plan.pas.travailAFaire && !super_ ? exos.length : 0,
    dureeExercices_s: plan.pas.travailAFaire && !super_ ? exos.reduce((t, x) => t + x.estimated_duration_s, 0) : 0,
    grandProbleme: super_ ? { duree_min: super_.duree_estimee_min } : null,
  }
}

// --- Ma seance d'aujourd'hui (accueil) ------------------------------------

export type EtatEtapeSeance = 'faite' | 'prochaine' | 'a_faire'

export interface EtapeAffichee {
  /** « Rappel », « Cherche », « Leçon », « Défis », « Exercices » : sous le rond, au telephone. */
  court: string
  /** « Rappel : Fractions égales », « Cartes défi : Fractions égales » : la ligne complete. */
  quoi: string
  adresse: string
  etat: EtatEtapeSeance
}

export interface MaSeance {
  etapes: EtapeAffichee[]
  /** Toutes les etapes sont faites, ou la journee est finie. */
  faite: boolean
  /** La liste vient de la seance lancee aujourd'hui (sinon : celle que Go lancerait). */
  lancee: boolean
}

/** Le mot sous le rond : le debut de l'etape, sans article. */
export function motCourt(quoi: string): string {
  if (/^(Un rappel|Rappel)/.test(quoi)) return 'Rappel'
  if (/^Cherche/.test(quoi)) return 'Cherche'
  if (/^La leçon/.test(quoi)) return 'Leçon'
  if (/cartes défi/i.test(quoi)) return 'Défis'
  if (/^(Les )?[Ee]xercices/.test(quoi)) return 'Exercices'
  if (/grand problème/i.test(quoi)) return 'Problème'
  return quoi
}

const chemin = (adresse: string) => adresse.split('?')[0]

/**
 * Les etapes a montrer et leur etat. La seance lancee aujourd'hui fait foi ;
 * sinon, celle que Go lancerait, rien de coche. La journee finie (serveur)
 * coche tout ce qui est montre.
 */
export function maSeance(prevues: EtapeSeance[], lancee: SeanceEnCours | null, journeeFinie: boolean): MaSeance {
  const memes =
    lancee !== null &&
    lancee.etapes.length > 0 &&
    // Une seance lancee puis finie garde sa liste ; une autre liste prevue
    // (nouveau jour de controle, par exemple) ne la remplace qu'avant le depart.
    (lancee.faites > 0 || lancee.etapes.every((e, i) => prevues[i] && chemin(prevues[i].adresse) === chemin(e.adresse)))
  const liste = memes ? lancee.etapes : prevues
  const faites = memes ? lancee.faites : 0
  const toutFait = journeeFinie || (memes && faites >= liste.length)
  return {
    etapes: liste.map((e, i) => ({
      court: motCourt(e.quoi),
      quoi: e.quoi,
      adresse: e.adresse,
      etat: toutFait || i < faites ? 'faite' : i === faites ? 'prochaine' : 'a_faire',
    })),
    faite: toutFait,
    lancee: memes,
  }
}

/**
 * « Rappel, Rappel, Rappel, Leçon » devient « 3 rappels, leçon » : les etapes
 * identiques qui se suivent sont comptees, pour tenir sur une ligne a 360 px.
 */
export function etapesEnClair(courts: string[]): string {
  const groupes: { mot: string; n: number }[] = []
  for (const c of courts) {
    const dernier = groupes[groupes.length - 1]
    if (dernier && dernier.mot === c) dernier.n += 1
    else groupes.push({ mot: c, n: 1 })
  }
  const texte = groupes
    .map(({ mot, n }) => {
      const m = mot.toLowerCase()
      return n > 1 ? `${n} ${m.endsWith('s') ? m : `${m}s`}` : m
    })
    .join(', ')
  return texte.charAt(0).toUpperCase() + texte.slice(1)
}
