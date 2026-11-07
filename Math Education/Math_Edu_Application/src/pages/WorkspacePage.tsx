import { AppShell, PageBody } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/Misc'
import { IconMindmap } from '@/components/ui/icons'
import { ConsentementNotice } from '@/components/compte/ConsentementNotice'
import {
  BandeauADebloquer,
  BandeauControle,
  BandeauDomaines,
  BandeauFlammes,
  BarreAction,
  EnsuiteCard,
  SeanceDuJour,
  SeptJoursCard,
} from '@/components/travail/Bandeaux'
import { cn } from '@/lib/cn'
import { MOTS } from '@/lib/mots'
import { palierDe } from '@/lib/palier'
import { useAuthenticatedSession } from '@/state/session'
import { useBookings } from '@/state/useBookings'
import { useDailyPlan, type DailyPlan } from '@/state/usePlan'

// /travail en quatre bandeaux et un bouton (sprint C12, audit UX, AUDIT_UX.md
// §3 ; etats dans _travail/audit_ux/09_arbitrage.md §3.3) : flammes, controle,
// a debloquer, domaines. Le bouton fait le prochain pas (lib/prochainPas.ts) :
// la journee est decidee pour l'eleve, il n'a pas a choisir quoi travailler.
// Plus de « Bonjour », de minutes, de tableaux de bord au choix : un bon ecran
// vaut mieux que quatre reglages. Tout tient sans defiler a 360 x 640.

export default function WorkspacePage() {
  const { session } = useAuthenticatedSession()
  const plan = useDailyPlan()
  const { next: prochainCours } = useBookings()
  const { profile } = session
  const primaire = palierDe(profile) === 'primaire'

  return (
    <AppShell>
      {/* La barre d'action fixe du telephone ne doit rien cacher : place en bas. */}
      <PageBody className="max-w-[720px] pb-[104px] pt-3 lg:max-w-[1180px] lg:pb-8 lg:pt-8">
        {/* Titre pour les lecteurs d'ecran : le « Bonjour » visible est retire. */}
        <h1 className="sr-only">{MOTS.travail}</h1>

        {plan.needsPlacement ? (
          <div className="flex flex-col gap-2">
            {/* Un controle deja annonce reste visible avant le test. */}
            {plan.controle && <BandeauControle plan={plan} prochainCours={prochainCours} primaire={primaire} />}
            <PremierPas />
            <BarreAction pas={plan.pas} lecon={null} />
          </div>
        ) : (
          // Telephone : une colonne, dans l'ordre des bandeaux. Ordinateur : la
          // meme colonne a gauche, suivie de la seance du jour ; a droite, les
          // domaines nommes, la suite et les sept jours (Gauthier, 7 novembre).
          <div className="flex flex-col gap-2 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-5">
            <div className="flex flex-col gap-2 lg:gap-3">
              <BandeauFlammes />
              <BandeauControle plan={plan} prochainCours={prochainCours} primaire={primaire} />
              <BandeauADebloquer plan={plan} />
              {/* Sur ordinateur, la barre se place ici, sous le bandeau 3. */}
              <div className="lg:my-1">
                <BarreAction pas={plan.pas} lecon={leconDuPas(plan)} />
              </div>
              <SeanceDuJour plan={plan} className="hidden lg:block" />
            </div>
            <div className="flex flex-col gap-2 lg:gap-3">
              <BandeauDomaines
                niveau={plan.niveauProgression ?? profile.niveau_scolaire}
                primaire={primaire}
                premierJour={session.attempts.length === 0}
              />
              <EnsuiteCard plan={plan} className="hidden lg:block" />
              <SeptJoursCard primaire={primaire} className="hidden lg:block" />
            </div>
          </div>
        )}

        {/* E12 : l'accord du parent attendu, en une ligne neutre tout en bas. */}
        <ConsentementNotice className={cn('mt-4')} />
      </PageBody>
    </AppShell>
  )
}

/** La carte mentale de l'etape que fera le bouton, ou null. */
function leconDuPas(plan: DailyPlan): string | null {
  const { pas } = plan
  if (pas.etat === 'controle') return plan.controle?.aujourdhui[0]?.skill.mindmap_id ?? null
  if (pas.etat === 'rappel') return pas.rappels[0]?.skill.mindmap_id ?? null
  return plan.priority?.mindmap_id ?? null
}

/** E0 : compte neuf, une seule carte avant le test. */
function PremierPas() {
  return (
    <Card tone="dashed" className="py-8">
      <EmptyState
        title="On fait le point ?"
        description={`10 à 15 minutes. Rien n'est noté. ${MOTS.promesse}`}
      />
    </Card>
  )
}

/** Petit rappel visuel des cartes mentales, utilise par la liste des cartes. */
export function MindmapGlyph({ className }: { className?: string }) {
  return <IconMindmap size={18} className={cn('text-accent', className)} />
}

/** Badge de domaine, partage avec l'ecran parcours. */
export function DomainBadge({ name }: { name: string }) {
  return <Badge tone="neutral">{name}</Badge>
}
