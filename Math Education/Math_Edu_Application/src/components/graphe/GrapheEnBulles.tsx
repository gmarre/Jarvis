import { useMemo, useRef, useState } from 'react'

import { getSkill, levelRank } from '@/content'
import { DessinDomaine, FicheDuPoint, LegendeDomaine } from '@/components/graphe/GrapheDomaine'
import { cn } from '@/lib/cn'
import type { ProgressMap } from '@/lib/dag'
import {
  domaineAOuvrir,
  ficheDe,
  GRILLE_ORDINATEUR,
  GRILLE_TELEPHONE,
  grillePour,
  lacunesRacines,
  nomDeClasse,
  placerDomaine,
  rangDeClasse,
  resumeDesDomaines,
  surbrillanceDe,
} from '@/lib/grapheDomaine'
import { useEcranLarge, useLargeur } from '@/state/useEcran'

// Le graphe en bulles d'un eleve, vu par quelqu'un d'autre : son professeur
// (fiche de l'eleve suivi) ou son parent (espace parent). Retours du
// 25 novembre 2026 (G2, D2) : « les bulles rondes, maintenant c'est notre
// reference », plus l'ancien dessin. Meme placement, memes couleurs, meme
// fiche que le graphe de l'eleve (GraphePage), en lecture seule : aucun
// bouton n'ouvre de travail, un autre domaine s'ouvre sur place.

export function GrapheEnBulles({
  progress,
  classe,
  prenom,
  connu = true,
}: {
  progress: ProgressMap
  classe: string | null
  /** Pour les phrases : « Choisis un point du graphe de Léa ». */
  prenom: string
  /** Faux avant le test de depart : on ne sait pas encore ce qui bloque. */
  connu?: boolean
}) {
  const large = useEcranLarge()
  const rangClasse = rangDeClasse(classe)
  const lacunes = useMemo(() => lacunesRacines(progress, rangClasse, connu), [progress, rangClasse, connu])
  const liste = useMemo(
    () => resumeDesDomaines(progress, rangClasse, lacunes).filter((d) => d.total > 0),
    [progress, rangClasse, lacunes],
  )
  const [domaineId, setDomaineId] = useState(() => domaineAOuvrir(liste, null) ?? liste[0]?.id ?? 'A')
  const [choix, setChoix] = useState<string | null>(null)
  const [tout, setTout] = useState(false)

  const zone = useRef<HTMLDivElement>(null)
  const largeur = useLargeur(zone, large)
  const { parLigne, cellule } = grillePour(large, largeur)
  const grille = useMemo(() => ({ ...(large ? GRILLE_ORDINATEUR : GRILLE_TELEPHONE), parLigne, cellule }), [large, parLigne, cellule])
  const graphe = useMemo(
    () => placerDomaine(domaineId, progress, { rangClasse, tout, grille, lacunes }),
    [domaineId, progress, rangClasse, tout, grille, lacunes],
  )
  const surbrillance = useMemo(() => (choix ? surbrillanceDe(choix) : null), [choix])
  const fiche = useMemo(() => (choix ? ficheDe(choix, progress, lacunes) : null), [choix, progress, lacunes])

  const choisir = (id: string) => {
    const skill = getSkill(id)
    if (!skill) return
    if (skill.domain !== domaineId) {
      allerA(skill.domain, id)
      return
    }
    if (levelRank(skill.school_level) > graphe.plafond) setTout(true)
    setChoix(id)
  }
  const allerA = (domaine: string, id: string) => {
    const skill = getSkill(id)
    setDomaineId(domaine)
    setTout(skill ? levelRank(skill.school_level) > rangClasse : false)
    setChoix(id)
  }

  return (
    <div className="flex flex-col gap-3">
      <nav aria-label="Domaines" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {liste.map((d) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={d.id === domaineId}
            onClick={() => {
              setDomaineId(d.id)
              setChoix(null)
              setTout(false)
            }}
            className={cn(
              'flex min-h-[44px] shrink-0 flex-col justify-center rounded-[10px] border px-3 py-1 text-left text-petit',
              d.id === domaineId ? 'border-2 border-accent bg-accent-50 text-accent-700' : 'border-divider bg-surface text-ink hover:bg-muted',
            )}
          >
            <span className="font-semibold">{d.nom}</span>
            <span className="text-ink-muted">
              {d.acquises}/{d.total} acquis
            </span>
          </button>
        ))}
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <LegendeDomaine longue={large} />
          {!fiche && <p className="text-petit text-ink-muted">Touchez un point pour voir sa fiche.</p>}
        </div>
        <button
          type="button"
          onClick={() => setTout((t) => !t)}
          aria-pressed={tout}
          className="min-h-[44px] shrink-0 rounded-full border border-accent-200 bg-accent-50 px-3 text-petit font-semibold text-accent-700"
        >
          {tout ? `Jusqu’à la ${nomDeClasse(graphe.plafond)}` : `Jusqu’à sa classe (${nomDeClasse(rangClasse)})`}
        </button>
      </div>

      <div className={cn('flex gap-4', large ? 'flex-row items-start' : 'flex-col')}>
        <div ref={zone} className="min-w-0 flex-1 overflow-x-auto">
          <DessinDomaine
            graphe={graphe}
            grille={grille}
            taillePoint={large ? 40 : 36}
            choix={choix}
            surbrillance={surbrillance}
            onChoisir={choisir}
          />
        </div>
        {/* Retour de Gauthier du 3 decembre 2026 : sans point choisi, aucune case a cote
            (elle prenait la moitie de la largeur) ; le graphe a toute la place. La fiche
            s'ouvre a droite sur ordinateur, dessous au telephone, quand on touche un point. */}
        {fiche && (
          <section
            aria-label={`Fiche de la compétence, graphe de ${prenom}`}
            className={cn('rounded-card border border-line bg-surface px-4 py-3.5', large && 'sticky top-4 w-[320px] shrink-0')}
          >
            <FicheDuPoint
              fiche={fiche}
              progress={progress}
              rangClasse={rangClasse}
              onChoisir={choisir}
              onFermer={() => setChoix(null)}
              large={large}
              lectureSeule={{ onAllerA: allerA }}
            />
          </section>
        )}
      </div>
    </div>
  )
}
