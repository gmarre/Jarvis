import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'

import { getDomain, getFlashcardsForSkill, getMindmap, getSkill } from '@/content'
import { cn } from '@/lib/cn'
import { avecHistorique } from '@/lib/historique'
import { REVIEW_INTERVALS_DAYS, reviewLabel, statusOf } from '@/lib/dag'
import { relativeDays } from '@/lib/format'
import { cartesAVerifier, leconEnCartes } from '@/lib/leconEnCartes'
import { BarreSeance } from '@/components/accueil/BarreSeance'
import { CarteMentaleEnGrand, CartesDeLaLecon, JeVerifie, SommaireLecon } from '@/components/lecon/FicheLecon'
import { RecettePanel } from '@/components/recette/RecettePanel'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, SectionLabel } from '@/components/ui/Card'
import { Level } from '@/components/ui/Misc'
import { IconCheck, IconChevronLeft } from '@/components/ui/icons'
import { useRecette } from '@/state/recette'
import { useAuthenticatedSession } from '@/state/session'
import { useEcranLarge } from '@/state/useEcran'
import { useIdeeActive } from '@/state/useIdeeActive'

// La lecon (R2, 10 novembre 2026 ; maquette option 5 validee par Gauthier,
// `_travail/R1_maquettes/rapport_lecon.md`). La carte mentale, illisible sur
// ordinateur comme au telephone (retours n° 13 et 15 du 9 novembre), devient
// une fiche en cartes, une par idee ; elle reste a un bouton.
//
// Ordinateur : le sommaire a gauche, la lecture au centre. Telephone : la
// lecture seule, le sommaire en feuille du bas, une barre d'avancee.
//
// La lecon reste le support de la revision espacee : « J'ai révisé cette
// leçon » fait passer chaque competence acquise a l'echeance Leitner suivante
// (J+1, J+3, J+7, J+21).

const ANCRE_VERIFIER = 'je-verifie'

/** Part de la page deja lue, de 0 a 1, pour la barre du telephone. */
function useAvancee(): number {
  const [part, setPart] = useState(0)
  useEffect(() => {
    const suivre = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight
      setPart(h <= 0 ? 1 : Math.min(1, window.scrollY / h))
    }
    suivre()
    window.addEventListener('scroll', suivre, { passive: true })
    return () => window.removeEventListener('scroll', suivre)
  }, [])
  return part
}

export default function MindmapPage() {
  const { mindmapId = '' } = useParams()
  const navigate = useNavigate()
  const { session, reviewSkill } = useAuthenticatedSession()
  const { relecteur } = useRecette()
  const large = useEcranLarge()
  const avancee = useAvancee()

  const mindmap = getMindmap(mindmapId)
  const [reviewed, setReviewed] = useState(false)
  const [carteMentale, setCarteMentale] = useState(false)
  const [sommaireOuvert, setSommaireOuvert] = useState(false)
  const fermerCarte = useCallback(() => setCarteMentale(false), [])

  const lecon = useMemo(() => (mindmap ? leconEnCartes(mindmap.markdown, mindmap.title, mindmap.autrement) : null), [mindmap])
  const ids = useMemo(() => lecon?.parties.flatMap((p) => p.idees.map((i) => i.id)) ?? [], [lecon])
  const active = useIdeeActive(ids)

  const linkedSkills = useMemo(
    () =>
      (mindmap?.skill_ids ?? [])
        .map((id) => getSkill(id))
        .filter((skill): skill is NonNullable<typeof skill> => Boolean(skill)),
    [mindmap],
  )
  const questions = useMemo(() => cartesAVerifier(linkedSkills.map((s) => getFlashcardsForSkill(s.id))), [linkedSkills])

  if (!mindmap || !lecon) return <Navigate to="/cartes" replace />

  /** Competences de la lecon effectivement acquises : seules elles se revisent. */
  const reviewable = linkedSkills.filter((skill) => statusOf(session.progress, skill.id) === 'mastered')

  const nextBox = Math.min(
    (reviewable[0] ? session.progress[reviewable[0].id]?.review_box ?? 0 : 0) + 1,
    REVIEW_INTERVALS_DAYS.length,
  )

  const markReviewed = () => {
    for (const skill of reviewable) reviewSkill(skill.id)
    setReviewed(true)
  }

  const domaine = getDomain(mindmap.domain)
  const sommaire = (
    <SommaireLecon
      lecon={lecon}
      active={active}
      verifier={questions.length > 0 ? ANCRE_VERIFIER : null}
      onChoisir={() => setSommaireOuvert(false)}
      onCarteMentale={() => {
        setSommaireOuvert(false)
        setCarteMentale(true)
      }}
    />
  )
  const aEntrainer = linkedSkills.find((skill) => statusOf(session.progress, skill.id) === 'in_progress') ??
    linkedSkills.find((skill) => statusOf(session.progress, skill.id) === 'available') ??
    linkedSkills[0]

  return (
    <div className="flex min-h-full flex-col bg-canvas">
      <header className="sticky top-0 z-20 border-b border-divider bg-surface">
        <div className="flex items-center gap-2 px-2 py-1.5 sm:px-4">
          <button
            type="button"
            // Sans historique (lien ouvert seul), le Cartable plutot que de quitter l'application.
            onClick={() => (avecHistorique() ? navigate(-1) : navigate('/cartable', { replace: true }))}
            aria-label="Fermer la leçon"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] text-ink-muted transition hover:bg-muted"
          >
            <IconChevronLeft size={20} />
          </button>
          <p className="min-w-0 flex-1 truncate text-[15px] font-semibold text-ink">{lecon.titre}</p>
          {!large && (
            <button
              type="button"
              onClick={() => setSommaireOuvert(true)}
              className="flex h-11 shrink-0 items-center rounded-[10px] px-3 text-[14px] font-semibold text-accent-700 hover:bg-muted"
            >
              Sommaire
            </button>
          )}
          {large && (
            <Button variant="secondary" size="sm" onClick={() => setCarteMentale(true)}>
              Voir la carte mentale
            </Button>
          )}
        </div>
        {!large && (
          <div className="h-[3px] bg-divider" aria-hidden>
            <div className="h-[3px] bg-accent" style={{ width: `${Math.round(avancee * 100)}%` }} />
          </div>
        )}
      </header>

      <div className="flex flex-1">
        {large && (
          <aside className="sticky top-[57px] h-[calc(100vh-57px)] w-[300px] shrink-0 overflow-y-auto border-r border-divider bg-surface px-5 py-5">
            <p className="mb-2 text-[14px] font-bold uppercase tracking-[0.04em] text-ink-subtle">Sommaire</p>
            {sommaire}
          </aside>
        )}

        <main className={cn('mx-auto flex w-full min-w-0 flex-col gap-3 px-4 pb-10 pt-4', large ? 'max-w-[780px] px-8 pt-8' : 'max-w-[680px]')}>
          <nav aria-label="Fil d’Ariane" className="flex flex-wrap items-center gap-1 text-[14px] text-ink-subtle">
            <Link to="/cartable" className="hover:text-accent-700">
              Cartable
            </Link>
            {domaine && (
              <>
                <span aria-hidden>›</span>
                <Link to={`/cartable/${domaine.id}`} className="hover:text-accent-700">
                  {domaine.name}
                </Link>
              </>
            )}
            <span aria-hidden>›</span>
            <span>Leçon</span>
          </nav>
          <h1 className={cn('font-display font-semibold text-ink', large ? 'text-[36px] leading-[44px]' : 'text-[27px] leading-[33px]')}>
            {lecon.titre}
          </h1>
          <div className="flex flex-wrap gap-1.5 text-[14px] font-semibold">
            {mindmap.school_levels.map((c) => (
              <span key={c} className="rounded-full bg-muted px-2.5 py-0.5 text-ink-soft">
                <Level value={c} />
              </span>
            ))}
            {domaine && <span className="rounded-full bg-accent-50 px-2.5 py-0.5 text-accent-700">{domaine.name}</span>}
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-ink-soft">{lecon.nbIdees} idées</span>
          </div>

          <CartesDeLaLecon lecon={lecon} grand={large} />

          {questions.length > 0 && (
            <section id={ANCRE_VERIFIER} aria-label="Je vérifie" className="flex scroll-mt-24 flex-col gap-3">
              <h2 className="mt-3 flex flex-col gap-0.5">
                <span className="text-[14px] font-bold uppercase tracking-[0.04em] text-ink-subtle">Pour finir</span>
                <span className={cn('font-display font-semibold text-ink', large ? 'text-[24px] leading-8' : 'text-[20px] leading-[26px]')}>
                  Je vérifie
                </span>
              </h2>
              <p className="text-[14px] text-ink-muted">Cherche la réponse dans ta tête, puis regarde.</p>
              <JeVerifie cartes={questions} grand={large} />
            </section>
          )}

          <section aria-label="Et maintenant" className="mt-4 flex flex-col gap-4 rounded-panel border border-line bg-surface p-5">
            <div>
              <SectionLabel className="mb-3">Ce que couvre cette leçon</SectionLabel>
              <ul className="flex flex-col gap-2">
                {linkedSkills.map((skill) => (
                  <li key={skill.id} className="flex items-center justify-between gap-3 rounded-xl border border-divider px-3 py-2.5">
                    <span className="min-w-0">
                      <span className="block text-[14px] font-semibold text-ink">{skill.label}</span>
                      <span className="block text-[14px] text-ink-faint">
                        <Level value={skill.school_level} />
                      </span>
                    </span>
                    <StatusBadge status={statusOf(session.progress, skill.id)} />
                  </li>
                ))}
              </ul>
            </div>

            <Card tone="flat" className="p-4">
              <p className="mb-1 text-[14px] font-semibold text-ink">Revoir la leçon</p>
              <p className="mb-4 text-[14px] leading-relaxed text-ink-subtle">
                La revoir au bon moment, de plus en plus espacé, c’est ce qui la fait tenir.
              </p>
              {reviewable.length === 0 ? (
                <p className="rounded-card border border-divider bg-canvas p-3 text-[14px] leading-relaxed text-ink-subtle">
                  Aucune compétence de cette leçon n'est encore acquise. Travaille d'abord les exercices, la révision viendra
                  ensuite.
                </p>
              ) : reviewed ? (
                <div className="flex items-start gap-2.5 rounded-card border border-mastered-200 bg-mastered-50 p-3.5">
                  <IconCheck size={16} className="mt-px shrink-0 text-mastered-700" />
                  <p className="text-[14px] leading-relaxed text-mastered-900">
                    Leçon révisée. Prochaine échéance : {reviewLabel(nextBox)}, soit{' '}
                    {relativeDays(new Date(Date.now() + REVIEW_INTERVALS_DAYS[nextBox - 1] * 86_400_000).toISOString())}.
                  </p>
                </div>
              ) : (
                <Button fullWidth onClick={markReviewed}>
                  J'ai révisé cette leçon
                </Button>
              )}
            </Card>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              {aEntrainer && linkedSkills.some((skill) => statusOf(session.progress, skill.id) !== 'mastered') && (
                <ButtonLink to={`/exercice/${aEntrainer.id}`} variant="secondary" className="sm:flex-1">
                  S'entraîner sur ces notions
                </ButtonLink>
              )}
              {/* Fiche a imprimer : la lecon en plan et ses cartes defi (sprint C8). */}
              <ButtonLink to={`/cartes/${mindmap.id}/fiche`} variant="secondary" className="sm:flex-1">
                Fiche à imprimer
              </ButtonLink>
              {!large && (
                <Button variant="secondary" onClick={() => setCarteMentale(true)}>
                  Voir la carte mentale
                </Button>
              )}
            </div>

            {/* Relecteurs seulement : ne rend rien pour un eleve. */}
            <RecettePanel itemType="mindmap" itemId={mindmap.id} />
            {relecteur && mindmap.review_status !== 'valide' && (
              <p className="text-[14px] leading-relaxed text-ink-faint">
                <Badge tone="neutral" className="mr-1.5 align-middle">
                  {mindmap.review_status}
                </Badge>
                Contenu en cours de relecture, il peut encore évoluer.
              </p>
            )}
          </section>
        </main>
      </div>

      {/* Telephone : le sommaire en feuille du bas. */}
      {!large && sommaireOuvert && (
        <div className="fixed inset-0 z-40 flex flex-col justify-end" role="dialog" aria-modal="true" aria-label="Sommaire">
          <button type="button" aria-label="Fermer le sommaire" className="absolute inset-0 bg-ink/40" onClick={() => setSommaireOuvert(false)} />
          <div className="relative max-h-[80vh] overflow-y-auto rounded-t-[20px] bg-surface px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[15px] font-bold text-ink">Sommaire</span>
              <button
                type="button"
                onClick={() => setSommaireOuvert(false)}
                className="flex h-11 items-center rounded-[10px] px-3 text-[14px] font-semibold text-accent-700 hover:bg-muted"
              >
                Fermer
              </button>
            </div>
            {sommaire}
          </div>
        </div>
      )}

      {carteMentale && <CarteMentaleEnGrand markdown={mindmap.markdown} titre={mindmap.title} onFermer={fermerCarte} />}

      {/* Seance Go : la lecon est une etape, la suite est proposee en bas. */}
      <BarreSeance ici={`/cartes/${mindmapId}`} />
    </div>
  )
}
