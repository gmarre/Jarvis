import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'

import { domains, getSkill, levelRank } from '@/content'
import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { DessinDomaine, FicheDuPoint, LegendeDomaine } from '@/components/graphe/GrapheDomaine'
import { IconChevronLeft } from '@/components/ui/icons'
import { Notice } from '@/components/ui/Misc'
import { cn } from '@/lib/cn'
import {
  domaineAOuvrir,
  ficheDe,
  GRILLE_ORDINATEUR,
  GRILLE_TELEPHONE,
  lacunesRacines,
  nomDeClasse,
  placerDomaine,
  rangDeClasse,
  resumeDesDomaines,
  surbrillanceDe,
  type Grille,
  type ResumeDomaine,
} from '@/lib/grapheDomaine'
import { MOTS } from '@/lib/mots'
import { useEcranLarge, useLargeur } from '@/state/useEcran'
import { useDailyPlan } from '@/state/usePlan'
import { useAuthenticatedSession } from '@/state/session'

// Graphe par domaine (sprint C17) : /graphe pour choisir un domaine,
// /graphe/:domaine pour son graphe en plein ecran. Lecture seule : rien ici
// n'ecrit dans la session, les actions menent aux ecrans qui travaillent.

/** Ce que les deux ecrans partagent : la classe et les lacunes de l'eleve. */
function useContexteGraphe() {
  const { session } = useAuthenticatedSession()
  const plan = useDailyPlan()
  const classe = session.profile.niveau_scolaire ?? plan.objectif?.school_level ?? null
  const rangClasse = rangDeClasse(classe)
  // Avant le test de depart, on ne sait pas ce qui bloque : rien n'est annonce.
  const connu = !plan.needsPlacement
  const lacunes = useMemo(
    () => lacunesRacines(session.progress, rangClasse, connu),
    [session.progress, rangClasse, connu],
  )
  return { progress: session.progress, rangClasse, lacunes, plan }
}

export default function GraphePage() {
  const { domaine } = useParams()
  const [parametres] = useSearchParams()
  // « Graphe » ouvre un domaine d'office ; la liste reste sous /graphe?liste=1
  // (le retour du telephone, et le lien « Tous les domaines »).
  if (!domaine) return parametres.has('liste') ? <ChoixDuDomaine /> : <OuvertureDuGraphe />
  if (!domains.some((d) => d.id === domaine)) return <Navigate to="/graphe" replace />
  // La cle remet l'ecran a zero d'un domaine a l'autre (« Voir en Calcul »).
  return <GrapheDuDomaine key={domaine} domaineId={domaine} />
}

/**
 * Arrivee sur « Graphe » : le domaine de la priorite du jour s'ouvre. Sur
 * ordinateur, la fiche montre deja ce point (ce qui le bloque, ce qu'il ouvre) ;
 * au telephone, la fiche couvrirait le graphe : on la laisse fermee.
 */
function OuvertureDuGraphe() {
  const { progress, rangClasse, lacunes, plan } = useContexteGraphe()
  const large = useEcranLarge()
  const id = domaineAOuvrir(resumeDesDomaines(progress, rangClasse, lacunes), plan.priority?.id ?? null)
  if (!id) return <ChoixDuDomaine />
  const point = large && plan.priority && plan.priority.domain === id ? `?point=${plan.priority.id}` : ''
  return <Navigate to={`/graphe/${id}${point}`} replace />
}

/** La barre « acquises jusqu'à ma classe » d'un domaine. */
function BarreDomaine({ d, fine = false }: { d: ResumeDomaine; fine?: boolean }) {
  const ratio = d.total === 0 ? 0 : d.acquises / d.total
  return (
    <span aria-hidden className={cn('block w-full overflow-hidden rounded bg-divider', fine ? 'h-1' : 'h-1.5')}>
      <span className="block h-full bg-mastered" style={{ width: `${Math.round(ratio * 100)}%` }} />
    </span>
  )
}

function NoticeTest({ adresse }: { adresse: string }) {
  return (
    <Notice tone="accent" className="mb-1">
      Le test de départ trouve ce qui te bloque.{' '}
      <Link to={adresse} className="font-semibold underline">
        Faire le test
      </Link>
    </Notice>
  )
}

function ChoixDuDomaine() {
  const { progress, rangClasse, lacunes, plan } = useContexteGraphe()
  const liste = resumeDesDomaines(progress, rangClasse, lacunes).filter((d) => d.total > 0)
  return (
    <AppShell>
      <PageBody className="max-w-[920px]">
        <PageHeader
          title="Mon graphe"
          subtitle={`Choisis un domaine. Tout ce qui mène jusqu’à la ${nomDeClasse(rangClasse)}.`}
          className="mb-4"
        />
        {plan.needsPlacement && <NoticeTest adresse={plan.pas.adresse} />}
        <ul className="grid gap-2 lg:grid-cols-2">
          {liste.map((d) => (
            <li key={d.id}>
              <Link
                to={`/graphe/${d.id}`}
                aria-label={`${d.nom}, ${d.acquises} sur ${d.total} acquises${d.aDebloquer ? ', à débloquer' : ''}`}
                className="flex min-h-[56px] flex-col gap-[5px] rounded-card border border-line bg-surface px-3 py-2 hover:bg-muted"
              >
                {/* Un nom de domaine sur deux lignes ne doit pas casser « à débloquer »
                    (retours du 9 novembre 2026) : c'est le nom qui passe a la ligne. */}
                <span className="flex w-full items-center justify-between gap-2">
                  <span className="min-w-0 text-[14px] font-semibold text-ink">{d.nom}</span>
                  <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
                    {d.aDebloquer && (
                      <span className="whitespace-nowrap rounded-full bg-racine-50 px-[7px] py-0.5 text-[14px] font-semibold text-ink ring-1 ring-racine">
                        {MOTS.aDebloquer.toLowerCase()}
                      </span>
                    )}
                    <span className="text-[14px] text-ink-muted">
                      {d.acquises} sur {d.total}
                    </span>
                  </span>
                </span>
                <BarreDomaine d={d} />
              </Link>
            </li>
          ))}
        </ul>
      </PageBody>
    </AppShell>
  )
}

/**
 * Grille a la largeur reelle. Telephone : 4 points par ligne, cellules
 * etirees. Ordinateur : 9 par ligne quand la place le permet ; a cote du rail
 * et de la fiche (1366 px), il en tient moins, et on prefere des noms lisibles
 * (cellules de 96 px au moins) a un defilement de cote.
 */
function grillePour(large: boolean, largeur: number | null): Grille {
  if (!large) {
    if (!largeur) return GRILLE_TELEPHONE
    return { ...GRILLE_TELEPHONE, cellule: Math.max(76, Math.min(100, Math.floor(largeur / GRILLE_TELEPHONE.parLigne))) }
  }
  if (!largeur) return GRILLE_ORDINATEUR
  const parLigne = Math.max(5, Math.min(GRILLE_ORDINATEUR.parLigne, Math.floor(largeur / 96)))
  return { ...GRILLE_ORDINATEUR, parLigne, cellule: Math.min(120, Math.floor(largeur / parLigne)) }
}

function GrapheDuDomaine({ domaineId }: { domaineId: string }) {
  const { progress, rangClasse, lacunes, plan } = useContexteGraphe()
  const large = useEcranLarge()
  const [parametres, setParametres] = useSearchParams()
  const domaine = domains.find((d) => d.id === domaineId)
  const demande = parametres.get('point')
  const choix = demande && getSkill(demande)?.domain === domaineId ? demande : null

  // Par defaut « Jusqu'à ma classe » ; un point demande au-dessus ouvre tout le domaine.
  const [tout, setTout] = useState(() => (choix ? levelRank(getSkill(choix)!.school_level) > rangClasse : false))

  const zone = useRef<HTMLDivElement>(null)
  const largeur = useLargeur(zone, large)
  const { parLigne, cellule } = grillePour(large, largeur)
  const grille = useMemo(
    () => ({ ...(large ? GRILLE_ORDINATEUR : GRILLE_TELEPHONE), parLigne, cellule }),
    [large, parLigne, cellule],
  )
  const graphe = useMemo(
    () => placerDomaine(domaineId, progress, { rangClasse, tout, grille, lacunes }),
    [domaineId, progress, rangClasse, tout, grille, lacunes],
  )
  const surbrillance = useMemo(() => (choix ? surbrillanceDe(choix) : null), [choix])
  const fiche = useMemo(() => (choix ? ficheDe(choix, progress, lacunes) : null), [choix, progress, lacunes])

  const choisir = (id: string) => {
    const skill = getSkill(id)
    if (!skill) return
    if (skill.domain !== domaineId) return
    if (levelRank(skill.school_level) > graphe.plafond) setTout(true)
    setParametres({ point: id }, { replace: true })
  }
  const fermer = () => setParametres({}, { replace: true })

  // Arrivee depuis « Voir en Calcul » ou « Commencer par » : le point demande se montre.
  useEffect(() => {
    if (!choix) return
    document.querySelector(`[data-point="${choix}"]`)?.scrollIntoView({ block: 'center' })
    // Une seule fois a l'arrivee : ensuite, c'est l'eleve qui fait defiler.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const filtre = (
    <button
      type="button"
      onClick={() => setTout((t) => !t)}
      aria-pressed={tout}
      className="min-h-[44px] shrink-0 rounded-full border border-accent-200 bg-accent-50 px-3 text-[14px] font-semibold text-accent-700 lg:px-3.5"
    >
      {tout ? `Jusqu’à la ${nomDeClasse(graphe.plafond)}` : `Jusqu’à ma classe${large ? ` (${nomDeClasse(rangClasse)})` : ''}`}
    </button>
  )

  if (!domaine) return null

  if (!large) {
    return (
      <AppShell pleinEcranMobile>
        <header className="sticky top-0 z-20 border-b border-divider bg-surface">
          <div className="flex h-[52px] items-center gap-0.5 pl-1 pr-2">
            <Link to="/graphe?liste=1" aria-label="Retour aux domaines" className="flex h-11 w-11 items-center justify-center rounded-xl text-ink">
              <IconChevronLeft size={22} strokeWidth={2} />
            </Link>
            {/* Sur deux lignes plutot que coupe : le filtre a 14 px (decision 22) laisse moins de place au nom. */}
            <h1 className="min-w-0 flex-1 text-[16px] font-semibold leading-tight text-ink">{domaine.name}</h1>
            {filtre}
          </div>
          <LegendeDomaine className="px-4 pb-2" />
        </header>
        <div className="px-4 pt-1">
          {plan.needsPlacement && <NoticeTest adresse={plan.pas.adresse} />}
          <div ref={zone} className="w-full">
            <DessinDomaine
              graphe={graphe}
              grille={grille}
              taillePoint={36}
              choix={choix}
              surbrillance={surbrillance}
              onChoisir={choisir}
              margeBas={fiche ? 440 : 16}
            />
          </div>
        </div>
        {fiche && (
          <section
            aria-label="Fiche de la compétence"
            className="fixed inset-x-0 bottom-0 z-30 max-h-[78vh] overflow-y-auto rounded-t-[20px] bg-surface px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3.5 shadow-panel"
          >
            <FicheDuPoint fiche={fiche} progress={progress} rangClasse={rangClasse} onChoisir={choisir} onFermer={fermer} large={false} />
          </section>
        )}
      </AppShell>
    )
  }

  const liste = resumeDesDomaines(progress, rangClasse, lacunes).filter((d) => d.total > 0)
  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-[1360px] items-start gap-5 px-6 pb-10 pt-5">
        <div className="flex w-[330px] shrink-0 flex-col gap-4">
          <section aria-label="Fiche de la compétence" className="rounded-card border border-line bg-surface px-[18px] py-4">
            {fiche ? (
              <FicheDuPoint fiche={fiche} progress={progress} rangClasse={rangClasse} onChoisir={choisir} onFermer={fermer} large />
            ) : (
              <div className="flex flex-col gap-2">
                <h2 className="text-[16px] font-semibold text-ink">Choisis un point</h2>
                <p className="text-[14px] leading-5 text-ink-muted">
                  Sa fiche s’affiche ici : ce qu’il faut savoir avant, dans ce domaine et dans les autres, ce que ça ouvre, et de quoi travailler.
                </p>
              </div>
            )}
          </section>
          <nav aria-label="Domaines" className="flex flex-col gap-1.5 rounded-card border border-line bg-surface px-4 py-3.5">
            <h2 className="mb-1 text-[14px] font-bold text-ink-muted">Domaines jusqu’à la {nomDeClasse(rangClasse)}</h2>
            {liste.map((d) => (
              <Link
                key={d.id}
                to={`/graphe/${d.id}`}
                aria-current={d.id === domaineId ? 'page' : undefined}
                className={cn(
                  'flex min-h-[44px] flex-col justify-center gap-1 rounded-[10px] px-2.5 py-1.5',
                  d.id === domaineId ? 'border-2 border-accent bg-accent-50' : 'border border-divider bg-surface hover:bg-muted',
                )}
              >
                <span className="flex w-full justify-between gap-1.5 text-[14px]">
                  <span className="font-semibold text-ink">{d.nom}</span>
                  <span className="text-ink-muted">
                    {d.acquises}/{d.total}
                  </span>
                </span>
                <BarreDomaine d={d} fine />
              </Link>
            ))}
          </nav>
        </div>

        <section aria-label="Graphe du domaine" className="flex min-w-0 flex-1 flex-col gap-2.5 rounded-card border border-line bg-surface px-[18px] py-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <h1 className="font-display text-[24px] font-semibold text-ink">{domaine.name}</h1>
            <div className="flex flex-wrap items-center gap-2">
              {filtre}
              <Link to={`/graphe/dessin?depuis=${domaineId}`} className="flex min-h-[44px] items-center px-1 text-[14px] font-semibold text-accent-700 hover:text-accent">
                Voir le dessin complet
              </Link>
            </div>
          </div>
          <LegendeDomaine longue />
          {plan.needsPlacement && <NoticeTest adresse={plan.pas.adresse} />}
          <div ref={zone} className="w-full overflow-x-auto">
            <DessinDomaine graphe={graphe} grille={grille} taillePoint={40} choix={choix} surbrillance={surbrillance} onChoisir={choisir} />
          </div>
        </section>
      </div>
    </AppShell>
  )
}
