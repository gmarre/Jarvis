import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { getSkill, skills } from '@/content'
import type { Chemin } from '@/lib/chemins'
import { cn } from '@/lib/cn'
import { isCleared, statusOf } from '@/lib/dag'
import { palierDe } from '@/lib/palier'
import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { DessinComplet } from '@/components/graphe/DessinComplet'
import { MaClasse } from '@/components/parcours/MaClasse'
import { JaiUnControle } from '@/components/parcours/RevisionCiblee'
import { DagPath, GraphHint } from '@/components/dag/DagPath'
import { BilanMoisCard } from '@/components/suivi/BilanMoisCard'
import { DevoirsEntrainement } from '@/components/suivi/DevoirsEntrainement'
import { DevoirsEtObjectif } from '@/components/suivi/DevoirsEtObjectif'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, Level } from '@/components/ui/Misc'
import { ProgressBar } from '@/components/ui/Progress'
import { useAuthenticatedSession } from '@/state/session'
import { useDailyPlan } from '@/state/usePlan'

// Ecran « Mon parcours », en quatre onglets :
//  - Mon chemin : un seul chemin actif, qui pilote le travail du jour ; les
//    autres restent en reserve, repris d'un clic (C6) ;
//  - J'ai un controle : la revision ciblee avant un controle de classe (C6) ;
//  - Ma classe : domaine par domaine, ce qui est acquis dans la classe (C6) ;
//  - Mon graphe : tout le programme, dessine en constellation, en metro ou en
//    arbre a racines, au choix de l'eleve (C7, decision de Gauthier du
//    3 novembre 2026).
// La revision du jour, elle, reste dans /travail ; « Mon mois », les devoirs et
// l'objectif du professeur sont en bas de Mon chemin depuis C12.

type Onglet = 'chemin' | 'controle' | 'classe' | 'graphe'

// Libelle long, et court pour un telephone (quatre onglets sur 360 px).
const ONGLETS: [Onglet, string, string][] = [
  ['chemin', 'Mon chemin', 'Chemin'],
  ['controle', "J'ai un contrôle", 'Contrôle'],
  ['classe', 'Ma classe', 'Classe'],
  ['graphe', 'Mon graphe', 'Graphe'],
]

const SOUS_TITRES: Record<Onglet, string> = {
  chemin: 'Un chemin à la fois : ton travail du jour le suit.',
  controle: 'Prépare un contrôle de classe, jour après jour.',
  classe: 'Ce que tu sais déjà dans ta classe, et ce qui reste.',
  graphe: 'Tout le programme, et comment tes compétences se tiennent.',
}

export default function PathPage() {
  const { session, updateProfile } = useAuthenticatedSession()
  const plan = useDailyPlan()
  const navigate = useNavigate()
  const [parametres, setParametres] = useSearchParams()
  const demande = parametres.get('onglet')
  const onglet: Onglet = ONGLETS.some(([o]) => o === demande) ? (demande as Onglet) : 'chemin'
  const classe = session.profile.niveau_scolaire ?? plan.objectif?.school_level ?? null
  const primaire = palierDe(session.profile) === 'primaire'

  // Competence touchee dans le graphe ; au depart, celle demandee par le
  // bandeau « À débloquer » de /travail, sinon la priorite du jour.
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const demandee = parametres.get('competence')
    return demandee && getSkill(demandee) ? demandee : (plan.priority?.id ?? null)
  })

  const changerOnglet = (suivant: Onglet) =>
    setParametres(suivant === 'chemin' ? {} : { onglet: suivant }, { replace: true })

  // Un seul chemin actif : en prendre un remplace le precedent.
  const prendreChemin = (id: string) => updateProfile({ chemins_choisis: [id] })

  const startSkill = (skillId: string) => {
    if (statusOf(session.progress, skillId) === 'locked') {
      setSelectedId(skillId)
      changerOnglet('graphe')
      return
    }
    navigate(`/exercice/${skillId}`)
  }

  // Depuis « Ma classe » : le graphe, sur la premiere competence a travailler du domaine.
  const ouvrirGraphe = (domainId: string) => {
    const duDomaine = skills.filter((s) => s.domain === domainId && s.school_level === classe)
    const premiere = duDomaine.find((s) => statusOf(session.progress, s.id) !== 'mastered') ?? duDomaine[0]
    if (premiere) setSelectedId(premiere.id)
    changerOnglet('graphe')
  }

  return (
    <AppShell>
      <PageBody>
        <PageHeader title="Mon parcours" subtitle={SOUS_TITRES[onglet]} />
        <OngletsParcours onglet={onglet} onChange={changerOnglet} />

        {onglet === 'controle' ? (
          <JaiUnControle />
        ) : plan.needsPlacement ? (
          <Card tone="dashed" className="py-12">
            <EmptyState
              title="Ton graphe n'existe pas encore"
              description="Fais le test de départ (10 à 15 minutes, rien n'est noté) : Racine saura par où commencer, et ton parcours se construira."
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
              {/* Au primaire, pas de chemins a choisir (audit UX, AUDIT_UX.md §5) :
                  un CM2 n'a pas a arbitrer entre des objectifs. */}
              {!primaire && <MonChemin chemins={plan.chemins} actif={plan.cheminActif} onPrendre={prendreChemin} />}
              <h2 className={cn('mb-1 font-display text-[19px] font-medium text-ink', !primaire && 'mt-7')}>
                Les étapes de ton chemin
              </h2>
              <p className="mb-4 text-[14px] leading-relaxed text-ink-subtle">
                {plan.cheminActif ? (
                  <>Ce qui manque sur « {plan.cheminActif.titre} », dans l'ordre.</>
                ) : plan.objectif ? (
                  <>
                    Vers ton objectif (<Level value={plan.objectif.school_level} /> :{' '}
                    {plan.objectif.label.toLowerCase()}), dans l'ordre.
                  </>
                ) : (
                  'Aucun objectif défini.'
                )}
              </p>
              <DagPath path={plan.path} progress={session.progress} onStart={startSkill} />
              <GraphHint onOpen={() => changerOnglet('graphe')} />
            </div>
            <DomainSummary />
            {/* Quittent /travail (audit UX, C12) : les devoirs et l'objectif du
                professeur, et « Mon mois », en bas du chemin. */}
            <div className="flex flex-col gap-5 lg:col-span-2">
              <DevoirsEtObjectif
                devoirs={session.devoirs ?? []}
                objectifs={session.objectifs ?? []}
                estAcquise={(id) => isCleared(session.progress, id)}
                pour="eleve"
              />
              <DevoirsEntrainement eleveId={session.profile.id} pour="eleve" />
              <BilanMoisCard
                titre="Mon mois"
                tentatives={session.attempts}
                passagesSuper={session.superAttempts}
                progress={session.progress}
                devoirs={session.devoirs ?? []}
              />
            </div>
          </div>
        ) : onglet === 'graphe' ? (
          <DessinComplet selectedId={selectedId} onSelect={setSelectedId} onStart={startSkill} />
        ) : classe ? (
          <MaClasse progress={session.progress} classe={classe} onOuvrirGraphe={ouvrirGraphe} />
        ) : (
          <Card tone="flat">
            <p className="text-[14px] leading-relaxed text-ink-subtle">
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
      {ONGLETS.map(([valeur, libelle, court]) => (
        <button
          key={valeur}
          type="button"
          role="tab"
          aria-selected={onglet === valeur}
          aria-label={libelle}
          onClick={() => onChange(valeur)}
          className={cn(
            'min-h-[44px] flex-1 whitespace-nowrap rounded-[9px] px-3 text-[14px] font-semibold transition sm:px-4',
            onglet === valeur ? 'bg-ink text-on-ink' : 'text-ink-muted hover:bg-muted',
          )}
        >
          <span className="sm:hidden">{court}</span>
          <span className="hidden sm:inline">{libelle}</span>
        </button>
      ))}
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
            <div className="mb-1.5 flex items-baseline justify-between text-[14px] font-medium text-ink-soft">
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
      <p className="mt-5 border-t border-divider pt-4 text-[14px] leading-relaxed text-ink-faint">
        Le contenu couvre aujourd'hui {skills.length} compétences, du CP à la 3e.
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
        <p className="text-[14px] leading-relaxed text-ink-subtle">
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
          <p className="mb-1.5 text-[14px] font-semibold uppercase tracking-wide text-accent-700">Mon chemin actif</p>
          <p className="font-display text-[19px] font-medium leading-snug text-ink">{actif.titre}</p>
          <p className="mt-1 text-[14px] leading-relaxed text-ink-subtle">{actif.description}</p>
        </Card>
      ) : (
        <Card tone="flat" className="mb-5">
          <p className="text-[14px] leading-relaxed text-ink-subtle">
            Choisis un chemin ci-dessous. En attendant, ton travail du jour suit l'objectif de ton test de départ.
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
                    <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-[14px] font-semibold text-ink-muted">
                      Prendre ce chemin
                    </span>
                  </span>
                  <span className="text-[14px] leading-relaxed text-ink-subtle">{chemin.description}</span>
                </button>
              </li>
            ))}
          </ul>
          {autres.length > visibles.length && (
            <button
              type="button"
              onClick={() => setTous(true)}
              className="mt-2 min-h-[44px] text-[14px] font-semibold text-accent hover:text-accent-600"
            >
              Voir les {autres.length - visibles.length} autres chemins
            </button>
          )}
        </>
      )}
    </section>
  )
}
