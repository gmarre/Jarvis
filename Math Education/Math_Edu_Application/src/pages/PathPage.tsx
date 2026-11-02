import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { domains, getSkill, skills } from '@/content'
import type { Chemin } from '@/lib/chemins'
import { cn } from '@/lib/cn'
import { domainProgress, statusOf } from '@/lib/dag'
import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { DagGraph } from '@/components/dag/DagGraph'
import { MaClasse } from '@/components/parcours/MaClasse'
import { JaiUnControle } from '@/components/parcours/RevisionCiblee'
import { DagPath, GraphHint } from '@/components/dag/DagPath'
import { SkillDetailPanel } from '@/components/dag/SkillDetailPanel'
import { StatusLegend } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, Level } from '@/components/ui/Misc'
import { ProgressBar } from '@/components/ui/Progress'
import { useAuthenticatedSession } from '@/state/session'
import { useBookings } from '@/state/useBookings'
import { useDailyPlan } from '@/state/usePlan'

// Ecran « Mon parcours », en trois onglets (sprint C6, decision de Gauthier
// du 2 novembre 2026) :
//  - Mon chemin : un seul chemin actif, qui pilote le travail du jour ; les
//    autres restent en reserve, repris d'un clic ;
//  - J'ai un controle : la revision ciblee avant un controle de classe ;
//  - Ma classe : domaine par domaine, ce qui est acquis dans la classe, et le
//    graphe complet d'un domaine.
// La revision du jour, elle, reste dans /travail.

type Onglet = 'chemin' | 'controle' | 'classe'

const ONGLETS: [Onglet, string][] = [
  ['chemin', 'Mon chemin'],
  ['controle', "J'ai un contrôle"],
  ['classe', 'Ma classe'],
]

export default function PathPage() {
  const { session, updateProfile } = useAuthenticatedSession()
  const plan = useDailyPlan()
  const { next: nextBooking } = useBookings()
  const navigate = useNavigate()
  const [parametres, setParametres] = useSearchParams()
  const demande = parametres.get('onglet')
  const onglet: Onglet = demande === 'controle' || demande === 'classe' ? demande : 'chemin'

  const [grapheDe, setGrapheDe] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const domain = grapheDe ? domains.find((d) => d.id === grapheDe) ?? null : null
  const rootGapIds = useMemo(() => plan.rootGaps.map((s) => s.id), [plan.rootGaps])
  const classe = session.profile.niveau_scolaire ?? plan.objectif?.school_level ?? null

  const changerOnglet = (suivant: Onglet) => {
    setGrapheDe(null)
    setParametres(suivant === 'chemin' ? {} : { onglet: suivant }, { replace: true })
  }

  // Un seul chemin actif : en prendre un remplace le precedent.
  const prendreChemin = (id: string) => updateProfile({ chemins_choisis: [id] })

  const selectedSkill =
    (selectedId ? getSkill(selectedId) : null) ??
    (plan.priority?.domain === grapheDe ? plan.priority : null) ??
    domain?.skills[0] ??
    null

  const startSkill = (skillId: string) => {
    const status = statusOf(session.progress, skillId)
    if (status === 'locked') {
      setSelectedId(skillId)
      return
    }
    navigate(`/exercice/${skillId}`)
  }

  const ouvrirGraphe = (domainId: string) => {
    setSelectedId(null)
    setGrapheDe(domainId)
  }

  return (
    <AppShell>
      <PageBody>
        <PageHeader
          title="Mon parcours"
          subtitle={
            onglet === 'chemin'
              ? 'Un chemin à la fois : ton travail du jour le suit.'
              : onglet === 'controle'
                ? 'Prépare un contrôle de classe, jour après jour.'
                : 'Ce que tu sais déjà dans ta classe, et ce qui reste.'
          }
        />
        <OngletsParcours onglet={onglet} onChange={changerOnglet} />

        {onglet === 'controle' ? (
          <JaiUnControle />
        ) : plan.needsPlacement ? (
          <Card tone="dashed" className="py-12">
            <EmptyState
              title="Ton graphe n'existe pas encore"
              description="Le test d'entrée place ta frontière de maîtrise dans le graphe des compétences. C'est lui qui construit ce parcours."
              action={
                <ButtonLink to="/test" size="lg">
                  Faire le test
                </ButtonLink>
              }
            />
          </Card>
        ) : onglet === 'chemin' ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div>
              <MonChemin chemins={plan.chemins} actif={plan.cheminActif} onPrendre={prendreChemin} />
              <h2 className="mb-1 mt-7 font-display text-[19px] font-medium text-ink">
                Les étapes de ton chemin
              </h2>
              <p className="mb-4 text-[13px] leading-relaxed text-ink-subtle">
                {plan.cheminActif ? (
                  <>Ce qui manque sur « {plan.cheminActif.titre} », dans l'ordre.</>
                ) : plan.objectif ? (
                  <>
                    Vers l'objectif de ton test (<Level value={plan.objectif.school_level} /> :{' '}
                    {plan.objectif.label.toLowerCase()}), dans l'ordre.
                  </>
                ) : (
                  'Aucun objectif défini.'
                )}
              </p>
              <DagPath path={plan.path} onStart={startSkill} />
              <GraphHint onOpen={() => changerOnglet('classe')} />
            </div>
            <DomainSummary />
          </div>
        ) : domain ? (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="secondary" size="sm" onClick={() => setGrapheDe(null)}>
                  Retour à ma classe
                </Button>
                <h2 className="font-display text-[19px] font-medium text-ink">{domain.name}</h2>
              </div>
              <StatusLegend />
            </div>
            <DomainChips current={domain.id} onChange={ouvrirGraphe} />
            <p className="mb-4 mt-3 text-[12.5px] leading-relaxed text-ink-subtle">
              {domain.skills.length} compétences · {domainProgress(session.progress, domain.id).mastered} maîtrisées.
              Rangées par niveau scolaire.
            </p>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="h-[440px] sm:h-[560px] lg:h-[620px]">
                <DagGraph
                  skills={domain.skills}
                  progress={session.progress}
                  rootGapIds={rootGapIds}
                  targetId={plan.objectif?.id ?? null}
                  selectedId={selectedSkill?.id ?? null}
                  onSelect={setSelectedId}
                />
              </div>

              {selectedSkill && (
                <SkillDetailPanel
                  skill={selectedSkill}
                  progress={session.progress}
                  passagesSuper={session.superAttempts}
                  isRootGap={rootGapIds.includes(selectedSkill.id)}
                  onStart={startSkill}
                  teacherName={nextBooking?.teacher.nom_court ?? null}
                />
              )}
            </div>
          </>
        ) : classe ? (
          <MaClasse progress={session.progress} classe={classe} onOuvrirGraphe={ouvrirGraphe} />
        ) : (
          <Card tone="flat">
            <p className="text-[13px] leading-relaxed text-ink-subtle">
              Indique ta classe dans ton profil pour voir où tu en es.
            </p>
          </Card>
        )}
      </PageBody>
    </AppShell>
  )
}

function OngletsParcours({ onglet, onChange }: { onglet: Onglet; onChange: (onglet: Onglet) => void }) {
  return (
    <div
      role="tablist"
      aria-label="Espaces du parcours"
      className="mb-5 flex overflow-x-auto rounded-[12px] border border-line bg-surface p-1"
    >
      {ONGLETS.map(([valeur, libelle]) => (
        <button
          key={valeur}
          type="button"
          role="tab"
          aria-selected={onglet === valeur}
          onClick={() => onChange(valeur)}
          className={cn(
            'min-h-[44px] flex-1 whitespace-nowrap rounded-[9px] px-4 text-[13px] font-semibold transition',
            onglet === valeur ? 'bg-ink text-white' : 'text-ink-muted hover:bg-muted',
          )}
        >
          {libelle}
        </button>
      ))}
    </div>
  )
}

function DomainChips({
  current,
  onChange,
}: {
  current: string
  onChange: (id: string) => void
}) {
  const { session } = useAuthenticatedSession()

  return (
    <div className="flex flex-wrap gap-2">
      {domains.map((domain) => {
        const stats = domainProgress(session.progress, domain.id)
        const tone =
          stats.ratio >= 0.8 ? 'bg-mastered' : stats.mastered > 0 ? 'bg-progress' : 'bg-locked'
        const active = domain.id === current

        return (
          <button
            key={domain.id}
            type="button"
            onClick={() => onChange(domain.id)}
            className={cn(
              'inline-flex min-h-[40px] items-center gap-2 rounded-[10px] border px-3.5 text-[12.5px] font-medium transition',
              active
                ? 'border-transparent bg-muted font-semibold text-ink'
                : 'border-line bg-surface text-ink-muted hover:bg-muted',
            )}
          >
            {domain.name}
            <span className={cn('h-2 w-2 rounded-full', tone)} aria-hidden />
          </button>
        )
      })}
    </div>
  )
}

/** Avancement par domaine, colonne de droite de la vue chemin. */
function DomainSummary() {
  const plan = useDailyPlan()

  return (
    <Card>
      <h2 className="mb-4 font-display text-[17px] font-medium text-ink">Par domaine</h2>
      <div className="flex flex-col gap-4">
        {plan.perDomain.map((domain) => (
          <div key={domain.id}>
            <div className="mb-1.5 flex items-baseline justify-between text-[12.5px] font-medium text-ink-soft">
              <span>{domain.name}</span>
              <span className="text-ink-faint">
                {domain.mastered} / {domain.total}
              </span>
            </div>
            <ProgressBar
              value={domain.mastered}
              max={domain.total}
              label={`${domain.name} : ${domain.mastered} sur ${domain.total}`}
            />
          </div>
        ))}
      </div>
      <p className="mt-5 border-t border-divider pt-4 text-[11.5px] leading-relaxed text-ink-faint">
        Le contenu couvre aujourd'hui {skills.length} compétences, du CP au début du collège. Le
        reste du collège arrive au fil des livraisons de contenu.
      </p>
    </Card>
  )
}

/**
 * Le chemin actif en tete, les autres en reserve. Prendre un chemin remplace
 * l'actif (decision de Gauthier du 2 novembre 2026) ; le choix est garde dans
 * le profil (migration 0012).
 */
function MonChemin({
  chemins,
  actif,
  onPrendre,
}: {
  chemins: Chemin[]
  actif: Chemin | null
  onPrendre: (id: string) => void
}) {
  const [tous, setTous] = useState(false)
  if (chemins.length === 0) {
    return (
      <Card tone="flat">
        <p className="text-[13px] leading-relaxed text-ink-subtle">
          Tout est acquis jusqu'à ta classe dans le contenu disponible. Bravo !
        </p>
      </Card>
    )
  }
  const autres = chemins.filter((c) => c.id !== actif?.id)
  // Les plus urgents d'abord (proposerChemins) ; onze chemins d'un coup noyaient l'ecran.
  const visibles = tous ? autres : autres.slice(0, 4)
  return (
    <section aria-label="Chemins">
      {actif ? (
        <Card tone="accent" className="mb-5">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-accent-700">Mon chemin actif</p>
          <p className="font-display text-[19px] font-medium leading-snug text-ink">{actif.titre}</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-subtle">{actif.description}</p>
        </Card>
      ) : (
        <Card tone="flat" className="mb-5">
          <p className="text-[13px] leading-relaxed text-ink-subtle">
            Choisis un chemin ci-dessous. En attendant, ton travail du jour suit l'objectif de ton test d'entrée.
          </p>
        </Card>
      )}
      {autres.length > 0 && (
        <>
          <h2 id="chemins-titre" className="mb-3 font-display text-[17px] font-medium text-ink">
            {actif ? 'Autres chemins' : 'Chemins proposés'}
          </h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {visibles.map((chemin) => (
              <li key={chemin.id}>
                <button
                  type="button"
                  onClick={() => onPrendre(chemin.id)}
                  className="flex h-full min-h-[44px] w-full flex-col items-start gap-1.5 rounded-card border border-line bg-surface p-4 text-left transition hover:border-accent-200"
                >
                  <span className="flex w-full items-start justify-between gap-3">
                    <span className="text-[14px] font-semibold leading-snug text-ink">{chemin.titre}</span>
                    <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-ink-muted">
                      Prendre ce chemin
                    </span>
                  </span>
                  <span className="text-[12.5px] leading-relaxed text-ink-subtle">{chemin.description}</span>
                </button>
              </li>
            ))}
          </ul>
          {autres.length > visibles.length && (
            <button
              type="button"
              onClick={() => setTous(true)}
              className="mt-2 min-h-[44px] text-[12.5px] font-semibold text-accent hover:text-accent-600"
            >
              Voir les {autres.length - visibles.length} autres chemins
            </button>
          )}
        </>
      )}
    </section>
  )
}
