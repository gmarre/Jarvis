import { butDeLaRacine } from '@/lib/cheminRevision'
import { avanceeDuPlan, type AvanceeDuPlan } from '@/lib/syntheseSujet'
import type { PlanRevision } from '@/types/domain'
import { useMemo } from 'react'

import { domains, getExercisesForSkill, getMindmap, getSkill, getSuperForSkill, requireSkill, skills } from '@/content'
import {
  buildPathToTarget,
  domainProgress,
  emptyProgress,
  findPrimaryRootGap,
  findRootGaps,
  isCleared,
  overallProgress,
  reviewLabel,
  statusOf,
  unlockCount,
  type PathStep,
  type ProgressMap,
} from '@/lib/dag'
import { startOfDay } from '@/lib/format'
import { cheminActifParmi, proposerChemins, type Chemin } from '@/lib/chemins'
import { defiDu, type DefiProgressMap } from '@/lib/defis'
import { devoirsOuverts } from '@/lib/devoirs'
import { attendEpreuve, epreuveDe, prochainPassage } from '@/lib/maitrise'
import { superAProposer } from '@/lib/super'
import { supposeeAVerifier } from '@/lib/verification'
import {
  jeuFiniAujourdhui,
  prochainPas,
  rappelsFaitsAujourdhui,
  type EntreePas,
  type ProchainPas,
} from '@/lib/prochainPas'
import { lireSauvegarde } from '@/lib/sauvegardeTest'
import { dureeDesEtapes, planDuControle, prochainControle, type PlanControle } from '@/lib/revisionCiblee'
import { useSession } from './session'
import type { Mindmap, SchoolLevel, Skill } from '@/types/content'
import type { Devoir, SkillProgress } from '@/types/domain'

export interface ReviewItem {
  /**
   * « controle » : un exercice de la competence acquise est du (niveau sur 5,
   * lib/maitrise.ts) ; « defi » : des cartes defi sont a retrouver de tete
   * (lib/defis.ts) ; « carte » : la carte mentale est a relire (Leitner).
   */
  kind: 'controle' | 'defi' | 'carte'
  skill: Skill
  mindmap: Mindmap | undefined
  progress: SkillProgress
  /** "J+3" pour une carte, "Rappel" pour un exercice (lib/mots.ts). */
  label: string
  /** En retard sur son echeance : a traiter en premier. */
  overdue: boolean
  /** Nombre de cartes defi a revoir (kind « defi » seulement). */
  cartesDefi?: number
  /** Controle d'une competence seulement supposee au test d'entree (audit R4, D4). */
  verification?: boolean
}

export interface DailyPlan {
  /** Competence a travailler aujourd'hui : la lacune racine la plus ancienne. */
  priority: Skill | null
  priorityExerciseCount: number
  priorityDurationS: number
  /** Nombre de competences que la priorite debloque en cascade. */
  priorityUnlocks: number
  reviews: ReviewItem[]
  objectif: Skill | null
  path: PathStep[]
  rootGaps: Skill[]
  overall: ReturnType<typeof overallProgress>
  /**
   * Progression sur la seule classe de l'eleve (« Ma progression »), et la
   * classe mesuree ; null si sa classe n'a pas encore de contenu (lycee).
   */
  overallClasse: ReturnType<typeof overallProgress>
  niveauProgression: SchoolLevel | null
  perDomain: ReturnType<typeof domainProgress>[]
  /** La journee est finie (lib/prochainPas.ts) : controle, rappels de la seance et un jeu faits. */
  isDayDone: boolean
  /** Ce que fait le bouton de /travail, et la suite apres chaque exercice. */
  pas: ProchainPas
  /**
   * Vrai quand l'eleve a bien des lacunes a reparer, mais qu'aucune n'a encore
   * d'exercice dans le contenu. On ne lui dit alors pas que tout est a jour :
   * c'est le contenu qui manque, pas son travail.
   */
  blockedOnMissingContent: boolean
  /** Vrai tant que le test de positionnement n'a pas ete passe. */
  needsPlacement: boolean
  totalMinutes: number
  /** Chemins proposes pour la classe de l'eleve (lib/chemins.ts). */
  chemins: Chemin[]
  /**
   * Le chemin actif, qui porte la priorite du jour (un seul a la fois), ou
   * null : sans choix, la priorite vient de l'objectif du test d'entree.
   */
  cheminActif: Chemin | null
  /**
   * Devoirs non faits (competence pas encore acquise), le plus proche de son
   * echeance d'abord. Le premier fixe la priorite du jour (sprint C2).
   */
  devoirs: Devoir[]
  /**
   * Controle de classe le plus proche et son travail du jour (migration 0036).
   * Il passe avant tout le reste (decision de Gauthier du 2 novembre 2026).
   */
  controle: PlanControle | null
  /**
   * Le but que la priorite du jour debloque (retours du 25 novembre 2026,
   * H1 a H5) : « Mon chemin » et « Comprendre » montrent la meme chaine, de
   * la priorite a lui. Null avant le test d'entree.
   */
  but: Skill | null
  /** Plan de revision accepte apres un sujet (0052, B4), et ou il en est ; null sans plan. */
  planRevision: (AvanceeDuPlan & { plan: PlanRevision }) | null
}

const PAS_VIDE: EntreePas = {
  testAFaire: true,
  testEnPause: false,
  controle: [],
  rappels: [],
  rappelsFaits: 0,
  priorite: null,
  devoir: false,
  exercices: 0,
  superAPasser: null,
  superBloque: false,
  jeuFini: false,
  contenuManquant: false,
  leconEnAttente: null,
}

const ORDRE_DES_REVISIONS: Record<ReviewItem['kind'], number> = { controle: 0, defi: 1, carte: 2 }

function collectReviews(progress: ProgressMap, defis: DefiProgressMap, now: Date): ReviewItem[] {
  const today = startOfDay(now).getTime()
  const du = (iso: string | null) => iso !== null && startOfDay(new Date(iso)).getTime() <= today
  const enRetard = (iso: string) => startOfDay(new Date(iso)).getTime() < today
  const items: ReviewItem[] = []

  for (const entry of Object.values(progress)) {
    const skill = getSkill(entry.skill_id)
    if (!skill) continue
    const mindmap = getMindmap(skill.mindmap_id)
    // Controle d'une competence acquise : un exercice, jamais une simple lecture.
    if (entry.niveau === 4 && du(entry.prochain_controle)) {
      items.push({
        kind: 'controle',
        skill,
        mindmap,
        progress: entry,
        label: 'Rappel',
        overdue: enRetard(entry.prochain_controle as string),
      })
    }
    if (entry.status === 'mastered' && du(entry.next_review_at)) {
      items.push({
        kind: 'carte',
        skill,
        mindmap,
        progress: entry,
        label: reviewLabel(entry.review_box),
        overdue: enRetard(entry.next_review_at as string),
      })
    }
  }

  // Cartes defi dues, regroupees par competence : une seule ligne par seance.
  const parCompetence = new Map<string, { nombre: number; plusAncienne: number }>()
  for (const p of Object.values(defis)) {
    if (!defiDu(p, now)) continue
    const echeance = new Date(p.next_review_at).getTime()
    const deja = parCompetence.get(p.skill_id)
    parCompetence.set(p.skill_id, {
      nombre: (deja?.nombre ?? 0) + 1,
      plusAncienne: Math.min(deja?.plusAncienne ?? echeance, echeance),
    })
  }
  for (const [skillId, { nombre, plusAncienne }] of parCompetence) {
    const skill = getSkill(skillId)
    if (!skill) continue
    items.push({
      kind: 'defi',
      skill,
      mindmap: getMindmap(skill.mindmap_id),
      progress: progress[skillId] ?? emptyProgress(skillId),
      label: nombre === 1 ? '1 carte défi' : `${nombre} cartes défi`,
      overdue: startOfDay(new Date(plusAncienne)).getTime() < today,
      cartesDefi: nombre,
    })
  }

  // Les controles d'abord (audit R4, D1, Gauthier le 10 novembre 2026 ; revient
  // sur le 2 novembre) : derriere les cartes defi, ils ne passaient presque
  // jamais et le niveau 5 n'arrivait pas. Puis les cartes defi, puis les
  // cartes mentales. Dans chaque groupe, les retards, puis les moins avancees.
  return items.sort((a, b) => {
    if (a.kind !== b.kind) return ORDRE_DES_REVISIONS[a.kind] - ORDRE_DES_REVISIONS[b.kind]
    if (a.overdue !== b.overdue) return a.overdue ? -1 : 1
    return a.progress.review_box - b.progress.review_box
  })
}

/**
 * Le plan du jour : ce que l'application decide de faire travailler a l'eleve.
 * Tout part du DAG et des echeances de revision, jamais d'une liste figee.
 */
export function useDailyPlan(): DailyPlan {
  const { session } = useSession()

  return useMemo<DailyPlan>(() => {
    const empty: DailyPlan = {
      priority: null,
      priorityExerciseCount: 0,
      priorityDurationS: 0,
      priorityUnlocks: 0,
      reviews: [],
      objectif: null,
      path: [],
      rootGaps: [],
      overall: overallProgress({}, []),
      overallClasse: overallProgress({}, []),
      niveauProgression: null,
      perDomain: [],
      isDayDone: false,
      pas: prochainPas(PAS_VIDE),
      blockedOnMissingContent: false,
      needsPlacement: true,
      totalMinutes: 0,
      chemins: [],
      cheminActif: null,
      devoirs: [],
      controle: null,
      but: null,
      planRevision: null,
    }

    if (!session) return empty

    const { progress, objectifSkillId } = session
    const now = new Date()
    const reviews = collectReviews(progress, session.defis, now)
    const domainIds = domains.map((d) => d.id)
    const overall = overallProgress(progress, domainIds)
    const niveauEleve = session.profile.niveau_scolaire
    const surLaClasse = niveauEleve ? overallProgress(progress, domainIds, niveauEleve) : null
    const niveauProgression = surLaClasse && surLaClasse.total > 0 ? niveauEleve : null
    const overallClasse = niveauProgression && surLaClasse ? surLaClasse : overall
    const perDomain = domainIds
      .map((id) => domainProgress(progress, id))
      .sort((a, b) => a.ratio - b.ratio)

    // Le controle ne depend pas du test d'entree : on le prepare des l'annonce.
    const prochain = prochainControle(session.controles ?? [], now)
    const controle = prochain
      ? planDuControle(
          prochain,
          { progress, defis: session.defis, attempts: session.attempts, superAttempts: session.superAttempts },
          now,
        )
      : null
    const controleSeconds = controle ? dureeDesEtapes(controle.aujourdhui) : 0

    const needsPlacement = !session.placement || !objectifSkillId

    if (needsPlacement) {
      const enPause = lireSauvegarde(session.profile.id, session.profile.niveau_scolaire) !== null
      const pas = prochainPas({ ...PAS_VIDE, testEnPause: enPause })
      return { ...empty, overall, overallClasse, niveauProgression, perDomain, reviews, needsPlacement: true, controle, pas }
    }

    // Chemins proposes pour la classe declaree ; a defaut, celle de l'objectif.
    const classe = session.profile.niveau_scolaire ?? getSkill(objectifSkillId as string)?.school_level
    const chemins = classe ? proposerChemins(progress, classe) : []
    const choisis = session.profile.chemins_choisis ?? []
    const cheminActif = cheminActifParmi(chemins, choisis)
    const prioriteChemin = cheminActif?.priorite ?? null

    // L'objectif devient le bout du chemin actif, s'il y en a un.
    const objectifId = cheminActif
      ? cheminActif.etapes[cheminActif.etapes.length - 1].skill.id
      : (objectifSkillId as string)
    // Un devoir passe avant tout : on commence par ce qui lui manque.
    const devoirs = devoirsOuverts(session.devoirs ?? [], (id) => isCleared(progress, id))
    const prioriteDevoir = devoirs.length > 0 ? findPrimaryRootGap(progress, devoirs[0].skill_id) : null
    // Puis le plan accepte apres un devoir blanc ou un brevet blanc (B4) : il
    // passe avant le chemin choisi, que l'eleve retrouve une fois le plan fini.
    const plan = session.planRevision ? { ...avanceeDuPlan(session.planRevision, progress), plan: session.planRevision } : null
    const prioritePlan = plan?.priorite ?? null
    const priorityId = prioriteDevoir ?? prioritePlan ?? prioriteChemin ?? findPrimaryRootGap(progress, objectifId)
    const priority = priorityId ? requireSkill(priorityId) : null
    // Le but du chemin : ce que la priorite debloque, dans l'ordre : le devoir
    // ou le plan qui l'a choisie, les objectifs du chemin actif, une notion de
    // sa classe ; a defaut, la priorite elle-meme (rien au-dessus a montrer).
    const butId = !priorityId
      ? null
      : prioriteDevoir && priorityId === prioriteDevoir
        ? devoirs[0].skill_id
        : (butDeLaRacine(progress, priorityId, [
            ...(plan ? plan.plan.etapes : []),
            ...(cheminActif ? cheminActif.objectifs : []),
          ]) ??
          (classe ? butDeLaRacine(progress, priorityId, skills.filter((s) => s.school_level === classe).map((s) => s.id)) : null) ??
          priorityId)
    const allRootGaps = findRootGaps(progress, objectifId)
    const priorityExercises = priorityId ? getExercisesForSkill(priorityId) : []
    const priorityDurationS = priorityExercises.reduce(
      (sum, exercise) => sum + exercise.estimated_duration_s,
      0,
    )

    // Un prerequis seulement suppose au test, verifie avant la priorite (D4).
    const aVerifier = priority
      ? supposeeAVerifier(
          priority.prerequisites,
          progress,
          session.attempts,
          (id) => getExercisesForSkill(id).length > 0,
          now,
        )
      : null
    const verification: ReviewItem | null = aVerifier
      ? {
          kind: 'controle',
          skill: requireSkill(aVerifier),
          mindmap: getMindmap(requireSkill(aVerifier).mindmap_id),
          progress: progress[aVerifier] as SkillProgress,
          label: 'Vérification',
          overdue: false,
          verification: true,
        }
      : null
    const rappelsDuJour = verification ? [verification, ...reviews] : reviews

    // Une carte mentale se relit en 2 minutes environ, un controle se fait en 2
    // a 3 minutes, une carte defi en 20 secondes : de quoi annoncer une duree
    // honnete sans sur-promettre.
    const reviewSeconds = rappelsDuJour.reduce(
      (t, r) => t + (r.kind === 'controle' ? 150 : r.kind === 'defi' ? 20 * (r.cartesDefi ?? 1) : 120),
      0,
    )

    // Le grand probleme, derniere marche : exercices faits, pas encore reussi.
    const superIds = priorityId ? getSuperForSkill(priorityId).map((sx) => sx.id) : []
    const superAPasser =
      priorityId && superIds.length > 0 &&
      attendEpreuve(progress[priorityId] ?? emptyProgress(priorityId), epreuveDe(superIds, session.superAttempts))
        ? superAProposer(superIds, session.superAttempts)
        : null
    const blockedOnMissingContent = priority === null && allRootGaps.length > 0
    const enAttente = blockedOnMissingContent ? getSkill(allRootGaps[0]) : undefined
    const pas = prochainPas({
      testAFaire: false,
      testEnPause: false,
      controle: controle?.aujourdhui ?? [],
      rappels: rappelsDuJour,
      rappelsFaits: rappelsFaitsAujourdhui(session.attempts, session.defis, progress, now),
      priorite: priority,
      devoir: prioriteDevoir !== null && priorityId === prioriteDevoir,
      exercices: priorityExercises.length,
      superAPasser,
      superBloque: superAPasser !== null && prochainPassage(superAPasser, session.superAttempts, now) !== null,
      jeuFini: jeuFiniAujourdhui(session.attempts, progress, (id) => getExercisesForSkill(id).length, now),
      contenuManquant: blockedOnMissingContent,
      leconEnAttente: enAttente?.mindmap_id ?? null,
    })

    return {
      priority,
      priorityExerciseCount: priorityExercises.length,
      priorityDurationS,
      priorityUnlocks: priorityId ? unlockCount(priorityId) : 0,
      reviews: rappelsDuJour,
      objectif: getSkill(objectifId) ?? null,
      path: cheminActif ? cheminActif.etapes : buildPathToTarget(progress, objectifId),
      rootGaps: allRootGaps.map((id) => getSkill(id)).filter((s): s is Skill => Boolean(s)),
      overall,
      overallClasse,
      niveauProgression,
      perDomain,
      isDayDone: pas.journeeFinie,
      pas,
      blockedOnMissingContent,
      needsPlacement: false,
      totalMinutes: Math.max(1, Math.round((priorityDurationS + reviewSeconds + controleSeconds) / 60)),
      chemins,
      cheminActif,
      devoirs,
      controle,
      but: butId ? (getSkill(butId) ?? null) : null,
      planRevision: plan,
    }
  }, [session])
}

/** Statut effectif d'une competence pour l'eleve connecte. */
export function useSkillStatus(skillId: string) {
  const { session } = useSession()
  return useMemo(
    () => (session ? statusOf(session.progress, skillId) : 'locked'),
    [session, skillId],
  )
}
