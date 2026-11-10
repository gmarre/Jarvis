import { useMemo, useState } from 'react'

import { getSkill } from '@/content'
import { GrapheRacine, LegendeGraphe } from '@/components/graphe/GrapheRacine'
import { SkillDetailPanel } from '@/components/dag/SkillDetailPanel'
import { Card } from '@/components/ui/Card'
import { Segmented } from '@/components/ui/Field'
import { rangDeLaClasse, type FiltreGraphe, type VueGraphe } from '@/lib/grapheVues'
import { useAuthenticatedSession } from '@/state/session'
import { useBookings } from '@/state/useBookings'
import { useDailyPlan } from '@/state/usePlan'

// Le dessin de tout le programme (constellation ou metro, sprint C7), sorti de
// /parcours le 9 novembre 2026 : « Voir le dessin complet » du graphe par
// domaine y menait, et l'eleve retrouvait les anciens onglets du parcours
// (Ma classe, J'ai un contrôle). Il vit maintenant sur /graphe/dessin.

const VUES: { value: VueGraphe; label: string }[] = [
  { value: 'constellation', label: 'Constellation' },
  { value: 'metro', label: 'Métro' },
]

const CLE_VUE = 'racine.graphe.vue'

/** Le dessin choisi est un confort d'affichage : garde sur l'appareil (arbitrage du 3 novembre 2026). */
function lireVue(): VueGraphe {
  try {
    const v = window.localStorage.getItem(CLE_VUE)
    // « Racines » est retire (PLAN_ACCUEIL.md §4) : un ancien choix revient a la constellation.
    return v === 'metro' ? v : 'constellation'
  } catch {
    return 'constellation'
  }
}

export function DessinComplet({
  selectedId,
  onSelect,
  onStart,
}: {
  selectedId: string | null
  onSelect: (id: string | null) => void
  onStart: (skillId: string) => void
}) {
  const { session } = useAuthenticatedSession()
  const plan = useDailyPlan()
  const { next: nextBooking } = useBookings()
  const [vue, setVue] = useState<VueGraphe>(lireVue)
  // Tout le programme par defaut (decision de Gauthier du 3 novembre 2026).
  const [filtre, setFiltre] = useState<FiltreGraphe>('tout')
  const rangClasse = rangDeLaClasse(session.profile.niveau_scolaire ?? plan.objectif?.school_level ?? null)
  const rootGapIds = useMemo(() => new Set(plan.rootGaps.map((s) => s.id)), [plan.rootGaps])
  const choisie = selectedId ? getSkill(selectedId) : undefined

  const choisirVue = (v: VueGraphe) => {
    setVue(v)
    try {
      window.localStorage.setItem(CLE_VUE, v)
    } catch {
      // Navigation privee : le choix vaut pour cette visite.
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented size="sm" ariaLabel="Dessin du graphe" value={vue} onChange={choisirVue} options={VUES} className="min-w-[280px] flex-1 sm:flex-none" />
        <Segmented
          size="sm"
          ariaLabel="Ce que montre le graphe"
          value={filtre}
          onChange={setFiltre}
          options={[
            { value: 'tout', label: 'Tout le programme' },
            { value: 'classe', label: 'Ma classe et ses racines' },
          ]}
          className="min-w-[280px] flex-1 sm:min-w-[400px] sm:flex-none"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <GrapheRacine
          vue={vue}
          filtre={filtre}
          progress={session.progress}
          rangClasse={rangClasse}
          selectedId={selectedId}
          onSelect={onSelect}
          className="h-[460px] sm:h-[560px] lg:h-[640px]"
        />
        {choisie ? (
          <SkillDetailPanel
            skill={choisie}
            progress={session.progress}
            passagesSuper={session.superAttempts}
            isRootGap={rootGapIds.has(choisie.id)}
            onStart={onStart}
            teacherName={nextBooking?.teacher.nom_court ?? null}
          />
        ) : (
          <Card tone="flat">
            <p className="text-[14px] leading-relaxed text-ink-subtle">
              Choisis une compétence : ce qu’il faut savoir avant, et ce qu’elle ouvre ensuite, s’allument
              sur le dessin.
            </p>
          </Card>
        )}
      </div>
      <LegendeGraphe />
    </div>
  )
}
