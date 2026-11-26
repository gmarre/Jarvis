import { SujetsEtPlanDeLEleve } from '@/components/annales/PlanDeRevision'
import { EleveDansLeTemps } from '@/components/prof/EleveDansLeTemps'
import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'

import { repository, RepositoryError } from '@/data'
import { type ProgressMap } from '@/lib/dag'
import { GrapheEnBulles } from '@/components/graphe/GrapheEnBulles'
import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, LoadingScreen, Notice } from '@/components/ui/Misc'
import { SuiviEleveCard } from '@/components/prof/SuiviEleveCard'
import { MentoratDeLEleve } from '@/components/mentorat/MentoratDeLEleve'
import type { SchoolLevel } from '@/types/content'
import type { Devoir, ExerciseAttempt, SuiviProf } from '@/types/domain'
import { BilanMoisCard } from '@/components/suivi/BilanMoisCard'
import { ControlesDeLEleve } from '@/components/parcours/RevisionCiblee'

// Graphe d'un eleve inscrit a un cours, vu par son professeur (sprint 3,
// point 4). Lecture seule. La base ne rend la progression que si l'eleve est
// inscrit a un creneau de ce professeur ET partage sa progression
// (est_prof_de) : sinon, l'ecran le dit, sans rien montrer.

export default function StudentGraphPage() {
  const { eleveId = '' } = useParams()
  const [params] = useSearchParams()
  const prenom = params.get('prenom') ?? 'l’élève'
  const [progress, setProgress] = useState<ProgressMap | null | undefined>(undefined)
  const [erreur, setErreur] = useState<string | null>(null)
  const [suivi, setSuivi] = useState<SuiviProf | null>(null)
  // Devoirs, objectifs, note et messages : seulement dans un mentorat actif (0053).
  const [mentore, setMentore] = useState(false)
  const [tentatives, setTentatives] = useState<ExerciseAttempt[]>([])
  const [devoirs, setDevoirs] = useState<Devoir[]>([])

  useEffect(() => {
    let annule = false
    // Bilan du mois (C3) : la RLS ne rend tentatives et devoirs qu'a un prof
    // autorise ; sinon, listes vides.
    repository.getTentativesEleve(eleveId).then((t) => !annule && setTentatives(t)).catch(() => undefined)
    repository.getDevoirsEleve(eleveId).then((d) => !annule && setDevoirs(d)).catch(() => undefined)
    repository
      .getMentorats()
      .then((l) => !annule && setMentore(l.some((m) => m.eleve_id === eleveId && m.etat === 'actif')))
      .catch(() => undefined)
    // Devoirs, objectif et note n'existent que dans un suivi (sprint C2), et depuis 0053 dans un mentorat.
    repository
      .getSuivisProf()
      .then((s) => !annule && setSuivi(s.find((x) => x.eleve_id === eleveId && (x.etat === 'actif' || x.etat === 'termine')) ?? null))
      .catch(() => undefined)
    repository
      .getProgressionEleve(eleveId)
      .then((p) => !annule && setProgress(p))
      .catch((cause) => {
        if (annule) return
        setProgress(null)
        setErreur(cause instanceof RepositoryError ? cause.message : 'La progression n’a pas pu être lue.')
      })
    return () => {
      annule = true
    }
  }, [eleveId])

  if (progress === undefined) return <LoadingScreen label="Lecture de la progression…" />


  return (
    <AppShell>
      <PageBody>
        <PageHeader
          title={`Le graphe de ${prenom}`}
          subtitle="Lecture seule : ce que l'élève a acquis, ce qu'il travaille et ce qui lui manque."
          actions={
            <ButtonLink to="/prof/agenda" variant="secondary" size="sm">
              Retour à l'agenda
            </ButtonLink>
          }
        />
        {erreur && (
          <Notice tone="progress" className="mb-4">
            {erreur}
          </Notice>
        )}
        {progress === null ? (
          <Card tone="dashed" className="py-10">
            <EmptyState
              title="Progression non partagée"
              description="L'élève n'a pas autorisé le partage de sa progression, ou n'est inscrit à aucun de tes cours."
            />
          </Card>
        ) : (
          // Les bulles rondes de l'eleve, plus l'ancien dessin (retours du 25 novembre 2026, G2).
          <Card>
            <GrapheEnBulles progress={progress} classe={suivi?.niveau_scolaire ?? null} prenom={suivi?.prenom || prenom} />
          </Card>
        )}
        <ControlesDeLEleve className="mt-5" eleveId={eleveId} prenom={suivi?.prenom || prenom} />
        {/* Retours du 25 novembre 2026 (P4) : ses brevets et devoirs blancs, et son plan. */}
        {progress && <SujetsEtPlanDeLEleve className="mt-5" eleveId={eleveId} prenom={suivi?.prenom || prenom} progress={progress} />}
        {/* R9, P2 : l'eleve dans le temps, avant le bilan du mois (meme condition : progression partagee). */}
        {progress && <EleveDansLeTemps className="mt-5" tentatives={tentatives} prenom={suivi?.prenom || prenom} />}
        {progress && (
          <BilanMoisCard
            className="mt-5"
            titre={`Le mois de ${prenom}`}
            tentatives={tentatives}
            passagesSuper={null}
            progress={progress}
            devoirs={devoirs}
          />
        )}
        {suivi && (
          <SuiviEleveCard
            eleveId={eleveId}
            prenom={suivi.prenom || prenom}
            niveau={suivi.niveau_scolaire as SchoolLevel | null}
            actif={suivi.etat === 'actif' && mentore}
            sansMentorat={suivi.etat === 'actif' && !mentore}
            progress={progress}
          />
        )}
        {suivi && suivi.etat === 'actif' && <MentoratDeLEleve className="mt-5" suiviId={suivi.suivi_id} eleveId={eleveId} prenom={suivi.prenom || prenom} />}
      </PageBody>
    </AppShell>
  )
}
