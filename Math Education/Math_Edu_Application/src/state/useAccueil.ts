import { useMemo } from 'react'

import { getDomain, getExercisesForSkill, getMindmap } from '@/content'
import { arrondiCinq, deuxSemaines, planning, type EntreePlanning, type JourDeSemaine, type Planning, type Travail } from '@/lib/planning'
import { bandeauRevision, jourDuControle, type Bandeau, type EtatEtape } from '@/lib/revision'
import { dureeDesEtapes, prochainControle } from '@/lib/revisionCiblee'
import { RAPPELS_PAR_SEANCE, REPONSES_D_UN_JEU } from '@/lib/prochainPas'
import { useAuthenticatedSession } from './session'
import { useDailyPlan, type DailyPlan } from './usePlan'

// L'accueil de la refonte (8 novembre 2026, PLAN_ACCUEIL.md §2) : le planning
// et le bandeau revision, calcules a partir de la session et du plan du jour.
// Les modules purs (lib/planning.ts, lib/revision.ts) portent les regles ; ce
// crochet ne fait que leur passer les donnees.

/** Un rappel prend environ une minute et demie (exercice ou cartes defi). */
const SECONDES_PAR_RAPPEL = 90

export interface Accueil {
  plan: DailyPlan
  planning: Planning
  /** Sur ordinateur : la semaine en cours et la suivante. */
  semaines: { titre: string; jours: JourDeSemaine[] }[]
  bandeau: Bandeau | null
  /** L'eleve a deja travaille au moins une fois. */
  aDejaTravaille: boolean
}

/** Duree d'une seance Go, en minutes : les rappels, puis le controle ou un jeu d'exercices. */
export function minutesDeSeance(plan: DailyPlan): number | null {
  const rappels = Math.min(RAPPELS_PAR_SEANCE, plan.reviews.length) * SECONDES_PAR_RAPPEL
  let travail = 0
  if (plan.controle && plan.controle.aujourdhui.length > 0) {
    travail = dureeDesEtapes(plan.controle.aujourdhui)
  } else if (plan.priority) {
    travail = getExercisesForSkill(plan.priority.id)
      .slice(0, REPONSES_D_UN_JEU)
      .reduce((t, x) => t + x.estimated_duration_s, 0)
  }
  if (rappels + travail === 0) return null
  return arrondiCinq((rappels + travail) / 60)
}

function etatsDesChapitres(plan: DailyPlan): EtatEtape[] {
  const c = plan.controle
  if (!c) return []
  return c.controle.chapitres.map((chapitre) => {
    const siennes = c.competences.filter((x) => x.skill.mindmap_id === chapitre)
    if (siennes.length === 0 || siennes.every((x) => x.etat === 'prete')) return 'pret'
    if (siennes.some((x) => x.etat !== 'a_travailler')) return 'cours'
    return 'faire'
  })
}

export function useAccueil(): Accueil {
  const { session } = useAuthenticatedSession()
  const plan = useDailyPlan()

  return useMemo(() => {
    const maintenant = new Date()
    const travaux: Travail[] = [
      ...session.attempts.map((a) => ({ date: a.created_at, genre: 'exercice' as const, duree_s: a.duration_s })),
      ...Object.values(session.defis)
        .filter((d) => Boolean(d.updated_at))
        .map((d) => ({ date: d.updated_at as string, genre: 'defi' as const })),
      ...session.superAttempts.map((s) => ({ date: s.created_at, genre: 'super' as const, duree_s: s.duree_s })),
    ]
    const minutes = plan.needsPlacement ? null : minutesDeSeance(plan)
    const entree: EntreePlanning = {
      travaux,
      joursTravail: session.profile.jours_travail,
      rythme: session.profile.rythme_jours,
      dateControle: plan.controle?.controle.date_controle ?? null,
      minutesSeance: minutes,
      minutesAujourdhui: minutes,
      maintenant,
    }
    const p = planning(entree)

    const c = plan.controle
    const premierChapitre = c ? getMindmap(c.controle.chapitres[0]) : undefined
    const aVenir = prochainControle(session.controles, maintenant)
    const autres = aVenir ? session.controles.filter((x) => x.id !== aVenir.id && x.date_controle >= aVenir.date_controle).length : 0
    const prochaine = p.seances.find((s) => s.type === 'avenir')
    const iPriorite = plan.priority ? plan.path.findIndex((s) => s.skill.id === plan.priority?.id) : -1
    const suivante = iPriorite >= 0 ? plan.path[iPriorite + 1]?.skill : undefined
    const devoir = plan.pas.etat === 'devoir' ? plan.devoirs[0] : undefined

    const bandeau = plan.needsPlacement
      ? null
      : bandeauRevision({
          controle: c
            ? {
                nom: (premierChapitre && getDomain(premierChapitre.domain)?.name) ?? 'Mon contrôle',
                jour: jourDuControle(c.controle.date_controle),
                joursRestants: c.joursRestants,
                aTravailler: c.competences.filter((x) => x.etat === 'a_travailler').length,
                chapitres: etatsDesChapitres(plan),
                controleBlanc: c.aujourdhui.some((e) => e.kind === 'super'),
                autres,
                testFait: Boolean(c.controle.test_fait_le),
              }
            : null,
          pas: { etat: plan.pas.etat, journeeFinie: plan.pas.journeeFinie },
          priorite: plan.priority?.label ?? null,
          besoinPour: suivante ? minuscule(suivante.label) : null,
          chemin: iPriorite >= 0 && plan.path.length > 1 ? { rang: iPriorite + 1, total: plan.path.length } : null,
          autresLacunes: Math.max(0, plan.rootGaps.length - 1),
          prochaineSeance: prochaine
            ? `${jourComplet(prochaine.date)}${prochaine.minutes ? `, environ ${prochaine.minutes} min` : ''}`
            : null,
          devoir: devoir ? `pour ${jourDuControle(devoir.echeance)}` : null,
        })

    return { plan, planning: p, semaines: deuxSemaines(entree), bandeau, aDejaTravaille: travaux.length > 0 }
  }, [session, plan])
}

const minuscule = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)
const NOMS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
const jourComplet = (d: Date) => `${NOMS[d.getDay()]} ${d.getDate()}`
