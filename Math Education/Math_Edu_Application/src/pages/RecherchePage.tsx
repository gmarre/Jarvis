import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { flashcards, getExercisesForSkill, getFlashcardsForSkill, getMindmap, getSkill, mindmaps, skills } from '@/content'
import { statusOf } from '@/lib/dag'
import { construireIndex, rechercher } from '@/lib/recherche'
import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { StatusBadge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { Level } from '@/components/ui/Misc'
import { RichText } from '@/components/ui/RichText'
import { IconChevronRight, IconSearch } from '@/components/ui/icons'
import { useAuthenticatedSession } from '@/state/session'
import type { Skill } from '@/types/content'

// Recherche dans tout le contenu (sprint C8) : une competence, une carte
// mentale, une carte defi. Pour chaque competence trouvee, l'ecran dit tout de
// suite quoi reviser : ses cartes defi d'abord, sa carte mentale, ses
// exercices. La requete vit dans l'adresse (?q=) : le retour arriere la garde.

const EXEMPLES = ['Pythagore', 'fractions', 'pourcentage', 'aire du disque', 'équation']

export default function RecherchePage() {
  const [parametres, setParametres] = useSearchParams()
  const requete = parametres.get('q') ?? ''
  // L'index se construit une fois par visite : 331 competences, 80 cartes, 1 800 defis.
  const index = useMemo(() => construireIndex({ skills, mindmaps, flashcards }), [])
  const resultats = useMemo(() => rechercher(requete, index), [requete, index])
  const total = resultats.competences.length + resultats.cartes.length + resultats.defis.length
  const chercher = (q: string) => setParametres(q ? { q } : {}, { replace: true })

  return (
    <AppShell>
      <PageBody>
        <PageHeader title="Rechercher" subtitle="Une compétence, un chapitre, une formule : ce qu'il faut réviser." />

        <label htmlFor="recherche" className="sr-only">
          Rechercher dans le cours
        </label>
        <div className="relative mb-6">
          <IconSearch size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint" />
          <input
            id="recherche"
            type="search"
            autoFocus
            autoComplete="off"
            value={requete}
            onChange={(event) => chercher(event.target.value)}
            placeholder="Pythagore, fractions, 3/4…"
            className="min-h-[52px] w-full rounded-card border border-line bg-surface pl-11 pr-4 text-[15px] text-ink outline-none transition placeholder:text-ink-faint focus:border-accent focus:ring-2 focus:ring-accent-100"
          />
        </div>

        {requete.trim().length < 2 ? (
          <div>
            <p className="mb-3 text-[13px] text-ink-subtle">Par exemple :</p>
            <ul className="flex flex-wrap gap-2">
              {EXEMPLES.map((e) => (
                <li key={e}>
                  <button
                    type="button"
                    onClick={() => chercher(e)}
                    className="min-h-[44px] rounded-full border border-line bg-surface px-4 text-[13px] font-semibold text-ink-muted hover:bg-muted"
                  >
                    {e}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : total === 0 ? (
          <Card tone="flat">
            <p className="text-[13px] leading-relaxed text-ink-subtle">
              Rien trouvé pour « {requete} ». Essaie un seul mot, ou le nom du chapitre.
            </p>
          </Card>
        ) : (
          <div className="flex flex-col gap-7">
            {resultats.competences.length > 0 && (
              <Section titre="Compétences" nombre={resultats.competences.length}>
                {resultats.competences.map(({ objet }) => (
                  <LigneCompetence key={objet.id} skill={objet} />
                ))}
              </Section>
            )}
            {resultats.cartes.length > 0 && (
              <Section titre="Cartes mentales" nombre={resultats.cartes.length}>
                {resultats.cartes.map(({ objet }) => (
                  <li key={objet.id}>
                    <Link
                      to={`/cartes/${objet.id}`}
                      className="flex min-h-[56px] items-center gap-3 rounded-xl border border-divider bg-surface px-4 py-3 transition hover:border-line hover:bg-canvas"
                    >
                      <span className="min-w-0 flex-1 text-[14px] font-semibold leading-snug text-ink">{objet.title}</span>
                      <IconChevronRight size={16} className="shrink-0 text-locked-200" />
                    </Link>
                  </li>
                ))}
              </Section>
            )}
            {resultats.defis.length > 0 && (
              <Section titre="Cartes défi" nombre={resultats.defis.length}>
                {resultats.defis.map(({ objet }) => {
                  const skill = getSkill(objet.skill_id)
                  return (
                    <li key={objet.id}>
                      <Link
                        to={`/defi/${objet.skill_id}?controle=1`}
                        className="flex min-h-[56px] items-center gap-3 rounded-xl border border-divider bg-surface px-4 py-3 transition hover:border-line hover:bg-canvas"
                      >
                        <span className="min-w-0 flex-1">
                          <RichText className="text-[13.5px] leading-snug text-ink">{objet.recto}</RichText>
                          {skill && <span className="mt-1 block text-[11.5px] text-ink-faint">{skill.label}</span>}
                        </span>
                        <IconChevronRight size={16} className="shrink-0 text-locked-200" />
                      </Link>
                    </li>
                  )
                })}
              </Section>
            )}
          </div>
        )}
      </PageBody>
    </AppShell>
  )
}

function Section({ titre, nombre, children }: { titre: string; nombre: number; children: React.ReactNode }) {
  return (
    <section aria-label={titre}>
      <h2 className="mb-3 font-display text-[17px] font-medium text-ink">
        {titre} <span className="text-[13px] font-normal text-ink-faint">({nombre})</span>
      </h2>
      <ul className="flex flex-col gap-2.5">{children}</ul>
    </section>
  )
}

/** Une competence trouvee et ce qu'il faut reviser pour elle : cartes defi, carte mentale, exercices. */
function LigneCompetence({ skill }: { skill: Skill }) {
  const { session } = useAuthenticatedSession()
  const statut = statusOf(session.progress, skill.id)
  const defis = getFlashcardsForSkill(skill.id).length
  const carte = getMindmap(skill.mindmap_id)
  const exercices = getExercisesForSkill(skill.id).length
  const action = 'inline-flex min-h-[44px] items-center rounded-[10px] px-3.5 text-[12.5px] font-semibold transition'

  return (
    <li className="rounded-xl border border-divider bg-surface px-4 py-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 text-[14px] font-semibold leading-snug text-ink">{skill.label}</p>
        <StatusBadge status={statut} />
      </div>
      <p className="mt-0.5 text-[11.5px] text-ink-faint">
        {skill.domain_name} · <Level value={skill.school_level} />
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {defis > 0 && (
          <Link to={`/defi/${skill.id}?controle=1`} className={`${action} bg-accent text-on-accent hover:bg-accent-600`}>
            {defis} carte{defis > 1 ? 's' : ''} défi
          </Link>
        )}
        {carte && (
          <Link to={`/cartes/${carte.id}`} className={`${action} border border-line text-ink-muted hover:bg-muted`}>
            Carte mentale
          </Link>
        )}
        {exercices > 0 && statut !== 'locked' && (
          <Link to={`/exercice/${skill.id}`} className={`${action} border border-line text-ink-muted hover:bg-muted`}>
            Exercices
          </Link>
        )}
        {exercices > 0 && statut === 'locked' && (
          <span className="inline-flex min-h-[44px] items-center text-[12px] text-ink-faint">Exercices après ses prérequis</span>
        )}
      </div>
    </li>
  )
}
