import { CarteMessages } from '@/components/accueil/CarteMessages'
import { NoterMonCours } from '@/components/accueil/NoterMonCours'
import { marchesDeRevision } from '@/lib/cheminRevision'
import { AppShell, PageBody } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/Badge'
import { IconMindmap } from '@/components/ui/icons'
import { ConsentementNotice } from '@/components/compte/ConsentementNotice'
import {
  BandeauCours,
  BandeauRevision,
  BarrePlanning,
  CarteTestDepart,
  CheminCompact,
  PlanningSemaines,
  type MarcheCompacte,
} from '@/components/accueil/Accueil'
import { BandeauMesCours, BandeauSeance, BandeauSemaine } from '@/components/accueil/BandeauxR6'
import { BandeauMonProf } from '@/components/accueil/BandeauMonProf'
import { BandeauDomaines } from '@/components/travail/Bandeaux'
import { cn } from '@/lib/cn'
import { MOTS } from '@/lib/mots'
import { palierDe } from '@/lib/palier'
import { seanceOuverte } from '@/lib/seance'
import { controleSansRessenti, jourDuControle } from '@/lib/revision'
import { getDomain, getMindmap } from '@/content'
import { useMemo, useState } from 'react'
import { QuestionLendemain } from '@/components/accueil/QuestionLendemain'
import { jourLocal } from '@/lib/devoirs'
import { addDays } from '@/lib/format'
import { useAccueil } from '@/state/useAccueil'
import { useAuthenticatedSession } from '@/state/session'
import { useBookings, useSlots } from '@/state/useBookings'
import { useEcranLarge, useEcranTresLarge } from '@/state/useEcran'
import type { DailyPlan } from '@/state/usePlan'

// L'accueil (refonte du 8 novembre 2026, PLAN_ACCUEIL.md §2 ; bandeaux et
// mises en page retenus en R1 le 10 novembre, maquettes
// `Management de Projet/maquettes/R1_accueil/`). Telephone (combinaison A) :
// le bandeau revision (Go) puis le planning, qui tiennent sans defiler a 360 x 640,
// puis Ma seance d'aujourd'hui, Mes 7 derniers jours et la reservation de
// cours au college. Ordinateur (ordinateur 1) : trois colonnes des 1280 px,
// aujourd'hui, la semaine, les cours et les domaines ; deux en dessous.

export default function WorkspacePage() {
  const { session } = useAuthenticatedSession()
  const { plan, planning, semaines, bandeau, aDejaTravaille, seance, minutesSeance, minutesFaites, semaine } = useAccueil()
  const { next: prochainCours } = useBookings()
  const large = useEcranLarge()
  const tresLarge = useEcranTresLarge()
  // Le controle d'hier qui attend son ressenti, fixe a l'arrivee : la carte
  // reste apres la reponse, pour la note facultative.
  const [lendemainId] = useState(() => controleSansRessenti(session.controles, jourLocal(), jourLocal(addDays(new Date(), -7)))?.id ?? null)
  const lendemain = lendemainId ? (session.controles.find((c) => c.id === lendemainId) ?? null) : null
  // Apres un cours fini, sa note sur 5 etoiles (retours du 25 novembre, C4), avant la question du lendemain.
  const question = (
    <>
      {/* Retours du 25 novembre (E1) : le message du mentor en tete, bien visible. */}
      <CarteMessages />
      <NoterMonCours />
      {lendemain && <QuestionLendemain controle={lendemain} nom={nomDuControle(lendemain.chapitres[0])} />}
    </>
  )
  const bandeauVisible = !(lendemain && !lendemain.ressenti)
  const primaire = palierDe(session.profile) === 'primaire'
  const ligne = plan.priority ? session.progress[plan.priority.id] : undefined
  const revision = (grand?: boolean) =>
    plan.needsPlacement ? (
      <CarteTestDepart adresse={plan.pas.adresse} libelle={plan.pas.libelle} />
    ) : (
      bandeauVisible && bandeau && <BandeauRevision bandeau={bandeau} go={adresseGo(plan)} competence={plan.priority?.id} ligne={ligne} grand={grand} />
    )

  // Places libres dans les domaines a travailler, pour Mes cours (ordinateur) :
  // pas les creneaux reserves aux eleves suivis, qu'on ne peut pas promettre.
  const domainesLacunes = useMemo(() => [...new Set(plan.rootGaps.map((s) => s.domain))], [plan.rootGaps])
  const creneaux = useSlots(domainesLacunes)
  const places = creneaux.filter((c) => c.matchesGaps && !c.isFull && !c.isBooked && !c.isStarted && !c.slot.reserve_suivi).slice(0, 3)

  const maSeance = !plan.needsPlacement && (
    <BandeauSeance seance={seance} minutes={minutesSeance} minutesFaites={minutesFaites} liste={large} />
  )
  const domaines = (
    <BandeauDomaines niveau={plan.niveauProgression ?? session.profile.niveau_scolaire} primaire={primaire} premierJour={session.attempts.length === 0} />
  )
  const mesCours = !primaire && <BandeauMesCours prochain={prochainCours} places={places} />
  // Sur ordinateur, le cours qui commence garde sa ligne « Rejoindre » en tete.
  const rejoindre =
    !primaire && prochainCours && seanceOuverte(prochainCours.slot.start_at, prochainCours.slot.duree_min) && (
      <BandeauCours prochainCours={prochainCours} />
    )

  return (
    <AppShell>
      <PageBody className="max-w-[720px] pt-2 lg:max-w-[1440px] lg:pt-6">
        <h1 className="sr-only">{MOTS.accueil}</h1>

        {tresLarge ? (
          // Ordinateur large (R6, ordinateur 1 des maquettes R1) : aujourd'hui a
          // gauche, la semaine au centre, les cours et les domaines a droite.
          <div className="grid grid-cols-[300px_minmax(0,1fr)_340px] items-start gap-5">
            <div className="flex min-w-0 flex-col gap-4">
              {maSeance}
              {!plan.needsPlacement && <CheminDuJour plan={plan} />}
            </div>
            <div className="flex min-w-0 flex-col gap-4">
              {rejoindre}
              {question}
              {revision(true)}
              <PlanningSemaines semaines={semaines} planning={planning} aDejaTravaille={aDejaTravaille} />
              <BandeauSemaine semaine={semaine} grand />
            </div>
            <div className="flex min-w-0 flex-col gap-4">
              {mesCours}
              <BandeauMonProf />
              {domaines}
            </div>
          </div>
        ) : large ? (
          // Ordinateur etroit (1024 a 1279 px) : deux colonnes, la seance et les cours a droite.
          <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-5">
            <div className="flex min-w-0 flex-col gap-4">
              {rejoindre}
              {question}
              {revision(true)}
              <PlanningSemaines semaines={semaines} planning={planning} aDejaTravaille={aDejaTravaille} />
              <BandeauSemaine semaine={semaine} grand />
            </div>
            <div className="flex min-w-0 flex-col gap-4">
              {maSeance}
              {!plan.needsPlacement && <CheminDuJour plan={plan} />}
              {mesCours}
              <BandeauMonProf />
              {domaines}
            </div>
          </div>
        ) : (
          // Telephone (R6, combinaison A) : la revision et son Go en tete, le planning
          // dessous (Gauthier, 23 novembre 2026 : l'enfant doit vouloir commencer tout de
          // suite) ; les deux tiennent sans defiler a 360 x 640, puis Ma seance et Ma semaine.
          <div className="flex flex-col gap-2">
            {question}
            {revision()}
            <BarrePlanning planning={planning} aDejaTravaille={aDejaTravaille} />
            {maSeance}
            <BandeauSemaine semaine={semaine} />
            {!primaire && <BandeauCours prochainCours={prochainCours} />}
          </div>
        )}

        <ConsentementNotice className={cn('mt-4')} />
      </PageBody>
    </AppShell>
  )
}

/** Go ouvre la seance (/go), sauf une fois la journee finie : on continue directement. */
const adresseGo = (plan: DailyPlan) =>
  plan.controle && !plan.controle.controle.test_fait_le ? '/controle/test' : plan.pas.journeeFinie ? plan.pas.adresse : '/go'

/** « Fractions » : le domaine du premier chapitre d'un controle. */
function nomDuControle(chapitre: string | undefined): string {
  const m = getMindmap(chapitre)
  return (m && getDomain(m.domain)?.name) ?? 'maths'
}

/** Le chemin en quelques marches : celui du controle s'il y en a un, sinon celui de la priorite. */
function CheminDuJour({ plan }: { plan: DailyPlan }) {
  const { session } = useAuthenticatedSession()
  const c = plan.controle
  if (c) {
    const chapitre = getMindmap(c.controle.chapitres[0])
    const nom = (chapitre && getDomain(chapitre.domain)?.name) ?? 'Mon contrôle'
    // Ce qu'il reste a preparer d'abord, le controle en dernier (retours du 25 novembre, H1).
    const marches: MarcheCompacte[] = [
      ...c.competences
        .filter((x) => x.etat !== 'prete')
        .slice(0, 4)
        .map(
          (x): MarcheCompacte => ({
            nom: x.skill.label,
            etat: x.etat === 'a_revoir' ? 'cours' : 'faire',
            pourquoi: x.etat === 'a_revoir' ? 'Acquise : une révision suffit.' : 'Demandée par ton contrôle.',
          }),
        ),
      { nom: `Ton contrôle : ${nom}`, etat: 'cible', pourquoi: `Le ${jourDuControle(c.controle.date_controle)}.` },
    ]
    return <CheminCompact titre="Le chemin de mon contrôle" marches={marches} />
  }
  // Une vraie chaine de prerequis, de la priorite (la racine, en haut) au but
  // qu'elle debloque, la meme que « Voir le chemin en grand » (retours du
  // 25 novembre 2026, H1 a H5). Avant, cinq notions voisines dans la liste du
  // domaine, qui ne se debloquaient pas l'une l'autre.
  if (!plan.priority || !plan.but) return null
  const toutes = marchesDeRevision(
    session.progress,
    { nature: 'objectif', skill: plan.but, controle: null },
    plan.priority.id,
  ).map(
    (m): MarcheCompacte => ({
      nom: m.skill.label,
      etat: m.estCible ? 'cible' : m.estRacine ? 'racine' : m.etat === 'acquis' ? 'acquis' : m.etat === 'cours' ? 'cours' : 'faire',
      pourquoi: m.estRacine ? `Commence ici. ${m.pourquoi}` : m.estCible ? 'Le but : une notion de ta classe.' : m.pourquoi,
    }),
  )
  // Cinq marches au plus : la racine, les deux suivantes, l'avant-derniere et le but.
  const marches =
    toutes.length <= 5
      ? toutes
      : [...toutes.slice(0, 3), { nom: `… ${toutes.length - 4} marche${toutes.length - 4 > 1 ? 's' : ''} de plus`, etat: 'faire' as const, pourquoi: 'Le détail est dans « Voir le chemin en grand ».' }, toutes[toutes.length - 1]]
  return <CheminCompact titre="Mon chemin" marches={marches} />
}

/** Petit rappel visuel des cartes mentales, utilise par la liste des cartes. */
export function MindmapGlyph({ className }: { className?: string }) {
  return <IconMindmap size={18} className={cn('text-accent', className)} />
}

/** Badge de domaine, partage avec l'ecran parcours. */
export function DomainBadge({ name }: { name: string }) {
  return <Badge tone="neutral">{name}</Badge>
}
