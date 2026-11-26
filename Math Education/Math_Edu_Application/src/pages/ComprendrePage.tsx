import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { AppShell, PageBody } from '@/components/layout/AppShell'
import { ButtonLink } from '@/components/ui/Button'
import { IconChevronLeft } from '@/components/ui/icons'
import { EmptyState } from '@/components/ui/Misc'
import { NiveauMaitrise } from '@/components/ui/NiveauMaitrise'
import { cn } from '@/lib/cn'
import {
  cibleDeRevision,
  jourDuControle,
  LIBELLE_MARCHE,
  marchesDeRevision,
  resumeDuTravail,
  type CibleRevision,
  type EtatMarche,
  type Marche,
} from '@/lib/cheminRevision'
import { nomCourt, nomCourtDomaine } from '@/lib/grapheDomaine'
import type { Niveau } from '@/lib/maitrise'
import { MOTS } from '@/lib/mots'
import type { EtapeDuJour, EtatRevision } from '@/lib/revisionCiblee'
import { useEcranLarge } from '@/state/useEcran'
import { useDailyPlan } from '@/state/usePlan'
import { useAuthenticatedSession } from '@/state/session'

// « Comprendre ma révision » (sprint C17) : le chemin de la racine a la cible,
// qui s'allume marche par marche (~700 ms), puis Go. Lecture seule, comme le
// graphe : seules les actions des marches et Go menent au travail.

const PAS_MS = 700

/** L'allumage du chemin, de la racine vers la cible ; « Rejouer » le relance. */
function useAllumage(n: number) {
  const [tour, setTour] = useState(0)
  const [allume, setAllume] = useState(0)
  useEffect(() => {
    setAllume(0)
    if (n === 0) return
    let i = 0
    const minuteur = window.setInterval(() => {
      i += 1
      setAllume(i)
      if (i >= n) window.clearInterval(minuteur)
    }, PAS_MS)
    return () => window.clearInterval(minuteur)
  }, [n, tour])
  return { allume, rejouer: () => setTour((t) => t + 1) }
}

const ROND_MARCHE: Record<EtatMarche | 'cible', string> = {
  cible: 'border-2 border-accent bg-accent',
  racine: 'border-2 border-racine bg-racine',
  cours: 'border-2 border-progress bg-progress',
  acquis: 'border-2 border-mastered bg-mastered',
  faire: 'border-[3px] border-locked bg-surface',
}

const PASTILLE_MARCHE: Record<EtatMarche, string> = {
  racine: 'bg-racine-50 text-ink ring-1 ring-racine',
  cours: 'bg-progress-50 text-progress-900',
  acquis: 'bg-mastered-50 text-mastered-700',
  faire: 'bg-muted text-ink-soft',
}

/** La pastille de la cible : ce qu'elle est pour l'eleve. */
function libelleCible(cible: CibleRevision): string {
  if (cible.nature === 'controle' && cible.controle) return `ton contrôle, ${jourDuControle(cible.controle.date_controle)}`
  if (cible.nature === 'objectif') return 'le but'
  return 'ta priorité'
}

function introduction(cible: CibleRevision, marches: Marche[]): string {
  if (marches.length === 1) {
    return marches[0].etat === 'acquis'
      ? 'C’est acquis : il n’y a plus de marche à monter.'
      : 'Rien ne te bloque en dessous : tu peux y aller directement.'
  }
  const but = cible.nature === 'controle' ? 'réussir ton contrôle' : cible.nature === 'objectif' ? 'atteindre ton objectif' : 'avancer'
  return `Pour ${but}, on part de ta racine (en haut) et on avance marche par marche : chacune débloque la suivante.`
}

/** Les actions reelles d'une marche : seulement ce qui existe et s'ouvre. */
function actionsDe(m: Marche) {
  const actions: { libelle: string; adresse: string }[] = []
  if (m.travail.mindmapId) actions.push({ libelle: 'Leçon', adresse: `/cartes/${m.travail.mindmapId}` })
  if (m.travail.ouverte && m.travail.exercices > 0) actions.push({ libelle: 'Exercices', adresse: `/exercice/${m.skill.id}` })
  if (m.travail.ouverte && m.travail.defis > 0) actions.push({ libelle: 'Défis', adresse: `/defi/${m.skill.id}` })
  return actions
}

function TravailDeLaMarche({ m, large }: { m: Marche; large: boolean }) {
  const resume = resumeDuTravail(m.travail)
  const actions = actionsDe(m)
  return (
    <>
      <span className={cn('text-ink', large ? 'text-[14px] leading-[18px] text-ink-muted' : 'text-[14px] font-medium leading-[17px]')}>
        {resume
          ? `Ce que tu y feras : ${resume}.`
          : m.travail.ouverte
            ? 'Pas encore d’exercice ici : cette marche ne te bloque pas.'
            : 'Elle s’ouvre quand ses prérequis sont acquis.'}
      </span>
      {actions.length > 0 && (
        <span className="mt-0.5 flex gap-1.5">
          {actions.map((a) => (
            <Link
              key={a.libelle}
              to={a.adresse}
              className="flex min-h-[44px] flex-1 items-center justify-center rounded-[10px] bg-accent-50 text-[14px] font-semibold text-accent-700 hover:bg-accent-100"
            >
              {a.libelle}
            </Link>
          ))}
        </span>
      )}
    </>
  )
}

/** « en Calcul » : la marche est dans un autre domaine que la cible. */
function AutreDomaine({ m, cible }: { m: Marche; cible: CibleRevision }) {
  if (m.skill.domain === cible.skill.domain) return null
  return (
    <span className="rounded-full bg-lien-50 px-[7px] py-px text-[14px] font-bold text-lien">en {nomCourtDomaine(m.skill.domain)}</span>
  )
}

function PastilleMarche({ m, cible }: { m: Marche; cible: CibleRevision }) {
  if (m.estCible) {
    return (
      <span className="rounded-full bg-accent px-[7px] py-px text-[14px] font-bold text-on-accent">{libelleCible(cible)}</span>
    )
  }
  return <span className={cn('rounded-full px-[7px] py-px text-[14px] font-bold', PASTILLE_MARCHE[m.etat])}>{LIBELLE_MARCHE[m.etat]}</span>
}

const ETAT_NOTION: Record<EtatRevision, { texte: string; rond: string }> = {
  prete: { texte: 'prête', rond: 'border-2 border-mastered bg-mastered' },
  a_revoir: { texte: 'à revoir', rond: 'border-2 border-progress bg-progress' },
  a_travailler: { texte: 'à travailler', rond: 'border-2 border-locked bg-surface' },
}

function libelleEtape(e: EtapeDuJour): string {
  if (e.kind === 'defis') return `${e.cartes > 1 ? `${e.cartes} cartes défi` : '1 carte défi'} : ${nomCourt(e.skill.label)}`
  if (e.kind === 'super') return `${MOTS.GrandProbleme} : ${nomCourt(e.skill.label)}`
  return `Exercices : ${nomCourt(e.skill.label)}`
}

export default function ComprendrePage() {
  const { session } = useAuthenticatedSession()
  const plan = useDailyPlan()
  const large = useEcranLarge()
  const cible = useMemo(
    () =>
      cibleDeRevision(session.progress, {
        controle: plan.controle?.controle ?? null,
        // Le meme but que la carte « Mon chemin » (retours du 25 novembre, H3) :
        // celui que la priorite debloque, plus un objectif sans lien avec elle.
        objectif: plan.but ?? plan.objectif,
        priorite: plan.priority,
      }),
    [session.progress, plan.controle, plan.but, plan.objectif, plan.priority],
  )
  const marches = useMemo(
    () => (cible ? marchesDeRevision(session.progress, cible, cible.nature === 'controle' ? null : plan.priority?.id) : []),
    [cible, session.progress, plan.priority],
  )
  const { allume, rejouer } = useAllumage(marches.length)
  const [ouverte, setOuverte] = useState<number | null>(null)
  const go = plan.pas.adresse

  if (!cible || marches.length === 0) {
    return (
      <AppShell>
        <PageBody>
          <EmptyState
            title="Pas encore de chemin"
            description={
              plan.needsPlacement
                ? 'Le test de départ trouve ta racine : ton chemin partira de là.'
                : 'Ni contrôle prévu, ni objectif pour l’instant : rien à expliquer ici.'
            }
            action={<ButtonLink to={go}>{plan.pas.libelle}</ButtonLink>}
          />
        </PageBody>
      </AppShell>
    )
  }

  const rejouerEtFermer = () => {
    setOuverte(null)
    rejouer()
  }

  if (!large) {
    // La racine en haut, puis les marches, puis le but (retours du 25 novembre, H1).
    const deHautEnBas = [...marches].map((m, i) => ({ m, i }))
    return (
      <AppShell pleinEcranMobile>
        <div className="flex min-h-screen flex-col">
          <header className="sticky top-0 z-20 flex h-[52px] items-center gap-0.5 border-b border-divider bg-surface pl-1 pr-2">
            <Link to="/travail" aria-label="Retour à l’accueil" className="flex h-11 w-11 items-center justify-center rounded-xl text-ink">
              <IconChevronLeft size={22} strokeWidth={2} />
            </Link>
            <h1 className="min-w-0 flex-1 truncate text-[16px] font-semibold text-ink">Comprendre ma révision</h1>
            <button
              type="button"
              onClick={rejouerEtFermer}
              className="min-h-[44px] rounded-full border border-line bg-surface px-3 text-[14px] font-semibold text-ink-soft"
            >
              Rejouer
            </button>
          </header>

          <main className="flex flex-1 flex-col gap-2.5 px-4 pb-[100px] pt-3">
            <p className="text-[14px] leading-5 text-ink-soft">{introduction(cible, marches)}</p>
            <ol className="flex flex-col">
              {deHautEnBas.map(({ m, i }) => {
                const lit = i < allume
                const suivanteLit = i + 1 < allume
                const estOuverte = ouverte === i
                return (
                  <li
                    key={m.skill.id}
                    data-marche={i}
                    data-allumee={lit}
                    className={cn(
                      'flex gap-3 transition-[opacity,transform] duration-[450ms] ease-out motion-reduce:transition-none',
                      lit ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-20',
                    )}
                  >
                    <div aria-hidden className="flex w-[30px] shrink-0 flex-col items-center">
                      <span className={cn('h-2 w-[3px]', i === 0 ? 'bg-transparent' : lit ? 'bg-racine' : 'bg-line')} />
                      <span className={cn('h-[30px] w-[30px] shrink-0 rounded-full', ROND_MARCHE[m.estCible ? 'cible' : m.etat])} />
                      <span className={cn('min-h-[10px] w-[3px] flex-1', m.estCible ? 'bg-transparent' : suivanteLit ? 'bg-racine' : 'bg-line')} />
                    </div>
                    <div
                      className={cn(
                        'mb-1.5 mt-1 flex min-w-0 flex-1 flex-col gap-1 rounded-[14px] bg-surface px-3 py-2',
                        estOuverte ? 'border-2 border-accent' : m.etat === 'cours' ? 'border-2 border-progress' : 'border border-line',
                      )}
                    >
                      <button
                        type="button"
                        aria-expanded={estOuverte}
                        onClick={() => setOuverte(estOuverte ? null : i)}
                        className="flex min-h-[44px] flex-col gap-1 text-left"
                      >
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[14px] font-semibold leading-[18px] text-ink">{m.skill.label}</span>
                          <PastilleMarche m={m} cible={cible} />
                          <AutreDomaine m={m} cible={cible} />
                          <NiveauMaitrise niveau={(session.progress[m.skill.id]?.niveau ?? 0) as Niveau} />
                        </span>
                        <span className="text-[14px] leading-[17px] text-ink-muted">{m.pourquoi}</span>
                      </button>
                      {estOuverte && <TravailDeLaMarche m={m} large={false} />}
                    </div>
                  </li>
                )
              })}
            </ol>
          </main>

          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-divider bg-surface px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-2.5">
            <ButtonLink to={go} size="lg" fullWidth className="text-[18px] font-bold">
              Go
            </ButtonLink>
          </div>
        </div>
      </AppShell>
    )
  }

  const controle = cible.nature === 'controle' ? plan.controle : null
  return (
    <AppShell>
      <PageBody className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <Link to="/travail" className="text-[14px] font-semibold text-accent-700 hover:text-accent">
              Retour à l’accueil
            </Link>
            <h1 className="font-display text-[28px] font-semibold leading-[34px] text-ink">Comprendre ma révision</h1>
            <p className="text-[15px] text-ink-muted">
              {cible.nature === 'controle' && cible.controle
                ? `Contrôle du ${jourDuControle(cible.controle.date_controle)}. De ta racine jusqu’à ce que demande ton contrôle.`
                : introduction(cible, marches)}
            </p>
          </div>
          <button
            type="button"
            onClick={rejouer}
            className="min-h-[44px] rounded-full border border-line bg-surface px-4 text-[14px] font-semibold text-ink-soft hover:bg-muted"
          >
            Rejouer le chemin
          </button>
        </div>

        <ol className="flex flex-wrap items-stretch gap-3">
          {marches.map((m, i) => {
            const lit = i < allume
            const titre = m.estCible
              ? cible.nature === 'controle'
                ? 'Ton contrôle'
                : cible.nature === 'objectif'
                  ? 'Le but'
                  : 'Ta priorité'
              : `Marche ${i + 1}${m.estRacine ? ' · ta racine' : ''}`
            return (
              <li
                key={m.skill.id}
                data-marche={i}
                data-allumee={lit}
                className={cn(
                  'flex min-w-0 flex-[1_1_200px] flex-col gap-2 transition-[opacity,transform] duration-[450ms] ease-out motion-reduce:transition-none',
                  lit ? 'translate-y-0 opacity-100' : 'translate-y-2.5 opacity-[0.15]',
                )}
              >
                <div aria-hidden className="flex items-center gap-2">
                  <span className={cn('h-[30px] w-[30px] shrink-0 rounded-full', ROND_MARCHE[m.estCible ? 'cible' : m.etat])} />
                  <span className={cn('h-[3px] flex-1 rounded', m.estCible ? 'bg-transparent' : i + 1 < allume ? 'bg-racine' : 'bg-line')} />
                </div>
                <div
                  className={cn(
                    'flex flex-1 flex-col gap-2 rounded-card bg-surface p-3.5',
                    m.estCible ? 'border-2 border-accent' : m.etat === 'racine' ? 'border-2 border-racine' : m.etat === 'cours' ? 'border-2 border-progress' : 'border border-line',
                  )}
                >
                  <span className="text-[14px] font-bold uppercase tracking-[0.04em] text-ink-muted">{titre}</span>
                  <span className="text-[15px] font-semibold leading-5 text-ink">{m.skill.label}</span>
                  <span className="flex flex-wrap gap-1.5">
                    <PastilleMarche m={m} cible={cible} />
                    <AutreDomaine m={m} cible={cible} />
                    <NiveauMaitrise niveau={(session.progress[m.skill.id]?.niveau ?? 0) as Niveau} />
                  </span>
                  <span className="text-[14px] leading-[18px] text-ink-soft">
                    <strong>Pourquoi :</strong> {m.pourquoi}
                  </span>
                  <span className="flex-1" />
                  <TravailDeLaMarche m={m} large />
                </div>
              </li>
            )
          })}
        </ol>

        <div className="flex flex-wrap gap-4">
          {controle && controle.competences.length > 0 && (
            <section aria-label="Ton contrôle, notion par notion" className="flex min-w-0 flex-[1_1_320px] flex-col gap-2.5 rounded-card border border-line bg-surface px-[18px] py-4">
              <h2 className="text-[16px] font-semibold text-ink">Ton contrôle, notion par notion</h2>
              {controle.competences.map((c) => (
                <div key={c.skill.id} className="flex items-center gap-2.5 text-[14px]">
                  <span aria-hidden className={cn('h-3 w-3 shrink-0 rounded-full', ETAT_NOTION[c.etat].rond)} />
                  <span className="flex-1 text-ink">{nomCourt(c.skill.label)}</span>
                  <span className="text-[14px] text-ink-muted">{ETAT_NOTION[c.etat].texte}</span>
                </div>
              ))}
              <p className="text-[14px] leading-[18px] text-ink-muted">
                {controle.pretes} sur {controle.competences.length} prête{controle.pretes > 1 ? 's' : ''}.
              </p>
            </section>
          )}
          <section aria-label="La suite" className="flex min-w-0 flex-[1_1_320px] flex-col gap-2.5 rounded-card border border-line bg-surface px-[18px] py-4">
            {controle && controle.aujourdhui.length > 0 && (
              <>
                <h2 className="text-[16px] font-semibold text-ink">Aujourd’hui pour ton contrôle</h2>
                {controle.aujourdhui.map((e, k) => (
                  <div key={k} className="rounded-[10px] bg-muted px-2.5 py-2 text-[14px] text-ink">
                    {libelleEtape(e)}
                  </div>
                ))}
              </>
            )}
            <div className="mt-1 flex flex-wrap gap-2">
              <ButtonLink
                to={`/graphe/${cible.skill.domain}?point=${cible.skill.id}`}
                variant="secondary"
                size="lg"
                className="flex-[1_1_160px] border-accent-100 bg-accent-50 text-accent-700 hover:bg-accent-100"
              >
                Voir dans le graphe
              </ButtonLink>
              <ButtonLink to={go} size="lg" className="flex-[1_1_160px] text-[18px] font-bold">
                Go
              </ButtonLink>
            </div>
          </section>
        </div>
      </PageBody>
    </AppShell>
  )
}
