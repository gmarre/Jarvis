import { useMemo, useState } from 'react'

import { BandeauCours, CarteTestDepart } from '@/components/accueil/Accueil'
import { BandeauDuJour, CarteMonMentor, MaSemaine } from '@/components/accueil/AccueilA'
import { BandeauMesCours } from '@/components/accueil/BandeauxR6'
import { NoterMonCours } from '@/components/accueil/NoterMonCours'
import { QuestionLendemain } from '@/components/accueil/QuestionLendemain'
import { ConsentementNotice } from '@/components/compte/ConsentementNotice'
import { AppShell, PageBody } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/Badge'
import { IconCalendar, IconClock, IconMindmap, IconPath, IconUser } from '@/components/ui/icons'
import { LigneLien } from '@/components/ui/LigneLien'
import { getDomain, getMindmap } from '@/content'
import { cn } from '@/lib/cn'
import { jourLocal } from '@/lib/devoirs'
import { addDays } from '@/lib/format'
import { MOTS } from '@/lib/mots'
import { palierDe } from '@/lib/palier'
import { controleSansRessenti } from '@/lib/revision'
import { seanceOuverte } from '@/lib/seance'
import { useAccueil } from '@/state/useAccueil'
import { useAuthenticatedSession } from '@/state/session'
import { useBookings, useSlots } from '@/state/useBookings'
import { useEcranLarge } from '@/state/useEcran'
import type { DailyPlan } from '@/state/usePlan'

// L'accueil, option A « Aujourd'hui d'abord » (audit du 1er decembre 2026,
// `_travail/design/U1_accueil/`, accepte par Gauthier le 2 decembre) : le
// bandeau du jour et son Go, la carte « Mon mentor », la semaine sur 7
// colonnes fixes, puis des raccourcis. Il remplace la mise en page R6 du
// 10 novembre (revision, planning, Ma seance, Mes 7 derniers jours).

export default function WorkspacePage() {
  const { session } = useAuthenticatedSession()
  const { plan, planning, semaines, bandeau, aDejaTravaille, seance, minutesSeance } = useAccueil()
  const { next: prochainCours } = useBookings()
  const large = useEcranLarge()
  // Le controle d'hier qui attend son ressenti, fixe a l'arrivee : la carte
  // reste apres la reponse, pour la note facultative.
  const [lendemainId] = useState(() => controleSansRessenti(session.controles, jourLocal(), jourLocal(addDays(new Date(), -7)))?.id ?? null)
  const lendemain = lendemainId ? (session.controles.find((c) => c.id === lendemainId) ?? null) : null
  // Apres un cours fini, sa note sur 5 etoiles (retours du 25 novembre, C4), avant la question du lendemain.
  const question = (
    <>
      <NoterMonCours />
      {lendemain && <QuestionLendemain controle={lendemain} nom={nomDuControle(lendemain.chapitres[0])} />}
    </>
  )
  const bandeauVisible = !(lendemain && !lendemain.ressenti)
  const primaire = palierDe(session.profile) === 'primaire'
  const ligne = plan.priority ? session.progress[plan.priority.id] : undefined

  // Places libres dans les domaines a travailler, pour Mes cours (ordinateur) :
  // pas les creneaux reserves aux eleves suivis, qu'on ne peut pas promettre.
  const domainesLacunes = useMemo(() => [...new Set(plan.rootGaps.map((s) => s.domain))], [plan.rootGaps])
  const creneaux = useSlots(domainesLacunes)
  const places = creneaux.filter((c) => c.matchesGaps && !c.isFull && !c.isBooked && !c.isStarted && !c.slot.reserve_suivi).slice(0, 3)

  const mesCours = !primaire && <BandeauMesCours prochain={prochainCours} places={places} />
  // Sur ordinateur, le cours qui commence garde sa ligne « Rejoindre » en tete.
  const rejoindre =
    !primaire && prochainCours && seanceOuverte(prochainCours.slot.start_at, prochainCours.slot.duree_min) && (
      <BandeauCours prochainCours={prochainCours} />
    )

  // Raccourcis de 64 px (option A) : le controle a ajouter, les cours au college.
  const sousCours = prochainCours
    ? `Prochain cours : ${new Intl.DateTimeFormat('fr-FR', { weekday: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(prochainCours.slot.start_at))}`
    : 'Prochains créneaux'
  const ligneControle = !plan.needsPlacement && bandeau?.mode !== 'controle' && (
    <LigneLien to="/parcours?onglet=controle&nouveau=1" icone={<IconClock size={20} />} titre="J’ai un contrôle bientôt" sous="Ajoute-le : Go le prépare" />
  )
  const jour = (ordi?: boolean) =>
    plan.needsPlacement ? (
      <CarteTestDepart adresse={plan.pas.adresse} libelle={plan.pas.libelle} />
    ) : (
      bandeauVisible &&
      bandeau && (
        <BandeauDuJour
          bandeau={bandeau}
          seance={seance}
          minutes={minutesSeance ?? 0}
          go={adresseGo(plan)}
          competence={plan.priority?.id}
          ligne={ligne}
          ordi={ordi}
        />
      )
    )

  return (
    <AppShell>
      <PageBody className="max-w-[720px] pt-3 lg:max-w-[1200px] lg:pt-8">
        <h1 className="sr-only">{MOTS.accueil}</h1>

        {large ? (
          // Ordinateur (option A) : la seance du jour et la semaine a gauche ; le
          // mentor, les cours et les raccourcis a droite.
          <div className="grid grid-cols-[minmax(0,1fr)_360px] items-start gap-6">
            <div className="flex min-w-0 flex-col gap-6">
              {rejoindre}
              {question}
              {jour(true)}
              <MaSemaine semaines={semaines} planning={planning} aDejaTravaille={aDejaTravaille} ordi />
            </div>
            <div className="flex min-w-0 flex-col gap-4">
              {!primaire && <CarteMonMentor ordi />}
              {mesCours}
              {ligneControle}
              {!plan.needsPlacement && (
                <LigneLien to="/comprendre" icone={<IconPath size={20} />} titre="Mon chemin" sous="De ta racine à ce que demande ta classe" />
              )}
              <LigneLien to="/profil" icone={<IconUser size={20} />} titre="Mes progrès" sous="Domaines, niveaux, séances tenues" />
            </div>
          </div>
        ) : (
          // Telephone (option A) : le bandeau du jour et son Go d'abord, puis le
          // mentor, la semaine et les raccourcis. « Ma seance » est dans le bandeau ;
          // « Mes 7 derniers jours » est passe dans Profil.
          <div className="flex flex-col gap-3">
            {rejoindre}
            {question}
            {jour()}
            {!primaire && <CarteMonMentor />}
            <MaSemaine semaines={semaines} planning={planning} aDejaTravaille={aDejaTravaille} />
            {ligneControle}
            {!primaire && !rejoindre && <LigneLien to="/cours" icone={<IconCalendar size={20} />} titre="Réserver un cours" sous={sousCours} />}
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

/** Petit rappel visuel des cartes mentales, utilise par la liste des cartes. */
export function MindmapGlyph({ className }: { className?: string }) {
  return <IconMindmap size={18} className={cn('text-accent', className)} />
}

/** Badge de domaine, partage avec l'ecran parcours. */
export function DomainBadge({ name }: { name: string }) {
  return <Badge tone="neutral">{name}</Badge>
}
