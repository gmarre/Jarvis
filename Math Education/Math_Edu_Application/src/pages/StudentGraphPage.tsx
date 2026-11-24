import { EleveDansLeTemps } from '@/components/prof/EleveDansLeTemps'
import { useEffect, useState } from 'react'
import { estSupposee } from '@/lib/placement'
import { useParams, useSearchParams } from 'react-router-dom'

import { domains, getSkill } from '@/content'
import { repository, RepositoryError } from '@/data'
import { domainProgress, statusOf, type ProgressMap } from '@/lib/dag'
import { libelleNiveau, type Niveau } from '@/lib/maitrise'
import { classeEnClair } from '@/lib/format'
import { DagGraph } from '@/components/dag/DagGraph'
import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Select } from '@/components/ui/Field'
import { EmptyState, LoadingScreen, Notice } from '@/components/ui/Misc'
import { NiveauMaitrise } from '@/components/ui/NiveauMaitrise'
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
  const [domaine, setDomaine] = useState(domains[0]?.id ?? 'A')
  const [choisie, setChoisie] = useState<string | null>(null)
  const [suivi, setSuivi] = useState<SuiviProf | null>(null)
  const [tentatives, setTentatives] = useState<ExerciseAttempt[]>([])
  const [devoirs, setDevoirs] = useState<Devoir[]>([])

  useEffect(() => {
    let annule = false
    // Bilan du mois (C3) : la RLS ne rend tentatives et devoirs qu'a un prof
    // autorise ; sinon, listes vides.
    repository.getTentativesEleve(eleveId).then((t) => !annule && setTentatives(t)).catch(() => undefined)
    repository.getDevoirsEleve(eleveId).then((d) => !annule && setDevoirs(d)).catch(() => undefined)
    // Devoirs, objectif et note n'existent que dans un suivi (sprint C2).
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

  const domain = domains.find((d) => d.id === domaine)
  const skill = choisie ? getSkill(choisie) : null
  const entree = choisie && progress ? progress[choisie] : undefined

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
          <>
            <div className="mb-4 max-w-[320px]">
              <Select aria-label="Domaine" value={domaine} onChange={(e) => setDomaine(e.target.value)}>
                {domains.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} · {domainProgress(progress, d.id).mastered} / {d.skills.length} acquises
                    {domainProgress(progress, d.id).supposees > 0 &&
                      `, dont ${domainProgress(progress, d.id).supposees} supposées au test`}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
              <div className="h-[440px] sm:h-[560px]">
                {domain && (
                  <DagGraph
                    skills={domain.skills}
                    progress={progress}
                    rootGapIds={[]}
                    targetId={null}
                    selectedId={choisie}
                    onSelect={setChoisie}
                  />
                )}
              </div>
              <Card>
                {skill ? (
                  <>
                    <p className="text-[14px] font-semibold text-ink">{skill.label}</p>
                    <p className="mt-1 text-[14px] text-ink-faint">{classeEnClair(skill.school_level)}</p>
                    <div className="mt-3 flex items-center gap-2 text-[14px] text-ink-soft">
                      <NiveauMaitrise niveau={(entree?.niveau ?? 0) as Niveau} />
                      {libelleNiveau((entree?.niveau ?? 0) as Niveau)}
                      {estSupposee(entree) && ' (supposée au test de départ, pas encore vérifiée)'}
                    </div>
                    <p className="mt-2 text-[14px] text-ink-subtle">
                      {statusOf(progress, skill.id) === 'locked'
                        ? 'Ses prérequis ne sont pas encore acquis.'
                        : `${entree?.attempts ?? 0} réponse${(entree?.attempts ?? 0) > 1 ? 's' : ''} récente${(entree?.attempts ?? 0) > 1 ? 's' : ''}.`}
                    </p>
                  </>
                ) : (
                  <p className="text-[14px] text-ink-subtle">Choisis une compétence pour voir son niveau.</p>
                )}
              </Card>
            </div>
          </>
        )}
        <ControlesDeLEleve className="mt-5" eleveId={eleveId} prenom={suivi?.prenom || prenom} />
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
            actif={suivi.etat === 'actif'}
            progress={progress}
          />
        )}
        {suivi && suivi.etat === 'actif' && <MentoratDeLEleve className="mt-5" suiviId={suivi.suivi_id} eleveId={eleveId} prenom={suivi.prenom || prenom} />}
      </PageBody>
    </AppShell>
  )
}
