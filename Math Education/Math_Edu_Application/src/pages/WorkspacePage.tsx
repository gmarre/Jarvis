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
import { BandeauDomaines } from '@/components/travail/Bandeaux'
import { cn } from '@/lib/cn'
import { MOTS } from '@/lib/mots'
import { palierDe } from '@/lib/palier'
import { controleSansRessenti, jourDuControle } from '@/lib/revision'
import { getDomain, getMindmap } from '@/content'
import { useState } from 'react'
import { QuestionLendemain } from '@/components/accueil/QuestionLendemain'
import { jourLocal } from '@/lib/devoirs'
import { addDays } from '@/lib/format'
import { useAccueil } from '@/state/useAccueil'
import { useAuthenticatedSession } from '@/state/session'
import { useBookings } from '@/state/useBookings'
import { useEcranLarge } from '@/state/useEcran'
import type { DailyPlan } from '@/state/usePlan'

// L'accueil (refonte du 8 novembre 2026, PLAN_ACCUEIL.md §2 ; maquettes
// Main.dc.html et Ordinateur.dc.html validees par Gauthier). Telephone : le
// planning, le bandeau revision (le controle s'il y en a un, sinon la
// competence a debloquer) et la reservation de cours au college, sans defiler
// a 360 x 640. Ordinateur : la semaine complete, et a droite le chemin et les
// domaines. Les statistiques vivent dans Profil.

export default function WorkspacePage() {
  const { session } = useAuthenticatedSession()
  const { plan, planning, semaines, bandeau, aDejaTravaille } = useAccueil()
  const { next: prochainCours } = useBookings()
  const large = useEcranLarge()
  // Le controle d'hier qui attend son ressenti, fixe a l'arrivee : la carte
  // reste apres la reponse, pour la note facultative.
  const [lendemainId] = useState(() => controleSansRessenti(session.controles, jourLocal(), jourLocal(addDays(new Date(), -7)))?.id ?? null)
  const lendemain = lendemainId ? (session.controles.find((c) => c.id === lendemainId) ?? null) : null
  const question = lendemain && <QuestionLendemain controle={lendemain} nom={nomDuControle(lendemain.chapitres[0])} />
  const bandeauVisible = !(lendemain && !lendemain.ressenti)
  const primaire = palierDe(session.profile) === 'primaire'
  const cours = !primaire && <BandeauCours prochainCours={prochainCours} />
  const principal = plan.needsPlacement ? (
    <CarteTestDepart adresse={plan.pas.adresse} libelle={plan.pas.libelle} />
  ) : (
    bandeau && <BandeauRevision bandeau={bandeau} go={adresseGo(plan)} competence={plan.priority?.id} ligne={plan.priority ? session.progress[plan.priority.id] : undefined} />
  )

  return (
    <AppShell>
      <PageBody className="max-w-[720px] pt-2 lg:max-w-[1240px] lg:pt-6">
        <h1 className="sr-only">{MOTS.accueil}</h1>

        {large ? (
          // Ordinateur : la semaine complete, puis le chemin et les domaines a droite.
          <div className="flex flex-wrap items-start gap-6">
            <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
              <PlanningSemaines semaines={semaines} planning={planning} aDejaTravaille={aDejaTravaille} />
              {question}
            {plan.needsPlacement ? principal : bandeauVisible && bandeau && <BandeauRevision bandeau={bandeau} go={adresseGo(plan)} competence={plan.priority?.id} ligne={plan.priority ? session.progress[plan.priority.id] : undefined} grand />}
              {cours}
            </div>
            <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-4">
              {!plan.needsPlacement && <CheminDuJour plan={plan} />}
              <BandeauDomaines
                niveau={plan.niveauProgression ?? session.profile.niveau_scolaire}
                primaire={primaire}
                premierJour={session.attempts.length === 0}
              />
            </div>
          </div>
        ) : (
          // Telephone : une colonne, sans defiler a 360 x 640.
          <div className="flex flex-col gap-2">
            <BarrePlanning planning={planning} aDejaTravaille={aDejaTravaille} />
            {question}
            {bandeauVisible && principal}
            {cours}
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

const minuscule = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)

/** Le chemin en quelques marches : celui du controle s'il y en a un, sinon celui de la priorite. */
function CheminDuJour({ plan }: { plan: DailyPlan }) {
  const c = plan.controle
  if (c) {
    const chapitre = getMindmap(c.controle.chapitres[0])
    const nom = (chapitre && getDomain(chapitre.domain)?.name) ?? 'Mon contrôle'
    const marches: MarcheCompacte[] = [
      { nom: `Ton contrôle : ${nom}`, etat: 'cible', pourquoi: `Le ${jourDuControle(c.controle.date_controle)}.` },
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
    ]
    return <CheminCompact titre="Le chemin de mon contrôle" marches={marches} />
  }
  const i = plan.priority ? plan.path.findIndex((s) => s.skill.id === plan.priority?.id) : -1
  if (i < 0) return null
  const etapes = plan.path.slice(i, i + 5)
  const marches = etapes
    .map((s, k): MarcheCompacte => {
      const suivante = etapes[k + 1]?.skill
      return {
        nom: s.skill.label,
        etat: s.isTarget ? 'cible' : k === 0 ? 'racine' : s.status === 'mastered' ? 'acquis' : 'faire',
        pourquoi: suivante ? `Pour ${minuscule(suivante.label)}, il faut d’abord celle-ci.` : 'Ce que demande ta classe.',
      }
    })
    .reverse()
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
