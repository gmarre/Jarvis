import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { repository, RepositoryError } from '@/data'
import { EXAMENS, modeles, problemesParTheme, sujetsDesAnnales, sujetsEnCartes, type ThemeDeProblemes } from '@/lib/annales'
import type { SujetAttempt, SujetResume } from '@/lib/sujet'
import { CarteDuSujet } from '@/components/annales/CarteDuSujet'
import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { EmptyState, LoadingScreen, Notice } from '@/components/ui/Misc'

// Annales (etape A12, decisions de Gauthier du 10 novembre 2026,
// `pilotage/PLAN_CONTENU.md`) : les sujets du brevet, puis de l'epreuve
// anticipee et du bac. Un sujet « type » est ecrit par Racine d'apres un sujet
// officiel ; un sujet officiel n'apparait qu'avec l'accord ecrit du ministere.
// Les sujets freres (meme examen, meme `inspire_de`, decision D5) forment un
// modele : une seule carte, qui ouvre le premier ou un sujet assemble.
//
// Problemes par theme (etape T0) : tous les problemes des sujets du brevet,
// banque comprise (`serie = "banque"`, sans carte : ce n'est pas un sujet
// complet), ranges par domaine ; chacun ouvre le mode guide sur lui seul.

export default function AnnalesPage() {
  const [sujets, setSujets] = useState<SujetResume[] | null>(null)
  const [passages, setPassages] = useState<SujetAttempt[]>([])
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([repository.getSujets(), repository.getMesPassagesSujets()])
      .then(([s, p]) => {
        // Les devoirs blancs (A11) ont leur page : /devoirs-blancs.
        setSujets(sujetsDesAnnales(s))
        setPassages(p)
      })
      .catch((cause) => {
        setSujets([])
        setErreur(cause instanceof RepositoryError ? cause.message : 'Les sujets n’ont pas pu être lus.')
      })
  }, [])

  if (sujets === null) return <LoadingScreen label="Lecture des sujets…" />

  const cartes = sujetsEnCartes(sujets)
  const examens = (Object.keys(EXAMENS) as SujetResume['examen'][]).filter((e) => cartes.some((s) => s.examen === e))

  return (
    <AppShell>
      <PageBody className="max-w-[860px]">
        <PageHeader
          title="Annales"
          subtitle="Des sujets d’examen complets, que Racine corrige. Un sujet ne change pas tes niveaux : il te dit ce qui est à revoir."
        />
        {erreur && (
          <Notice tone="progress" className="mb-4">
            {erreur}
          </Notice>
        )}
        {sujets.length === 0 && !erreur && (
          <Card tone="dashed" className="py-10">
            <EmptyState title="Aucun sujet pour l’instant" description="Les premiers sujets du brevet arrivent bientôt." />
          </Card>
        )}
        {examens.map((examen) => (
          <section key={examen} aria-label={EXAMENS[examen]} className="mb-8 flex flex-col gap-3">
            <h2 className="font-display text-[20px] font-medium text-ink">{EXAMENS[examen]}</h2>
            {modeles(cartes.filter((s) => s.examen === examen)).map((m) => (
              <CarteDuSujet key={m.base.id} sujet={m.base} versions={m.versions} passages={passages} />
            ))}
          </section>
        ))}
        <ProblemesParTheme sujets={sujets} />
      </PageBody>
    </AppShell>
  )
}

/**
 * La liste ne porte pas les exercices : on lit ceux des seules bases (une par
 * modele, la banque, les sujets seuls), deja coupes de tout enonce. Rien ne
 * s'affiche tant qu'il n'y a pas de probleme (jamais de lien vers une page vide).
 */
function ProblemesParTheme({ sujets }: { sujets: SujetResume[] }) {
  const [themes, setThemes] = useState<ThemeDeProblemes[] | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    let actif = true
    const bases = modeles(sujets.filter((s) => s.examen === 'dnb')).map((m) => m.base)
    repository
      .getExercicesDesSujets(bases.map((b) => b.id))
      .then((lus) => {
        if (!actif) return
        const parId = new Map(lus.map((l) => [l.id, l.exercices]))
        setThemes(problemesParTheme(bases.flatMap((b) => (parId.has(b.id) ? [{ ...b, exercices: parId.get(b.id) ?? [] }] : []))))
      })
      .catch(() => {
        if (actif) setErreur('Les problèmes par thème n’ont pas pu être lus. Vérifie ta connexion, puis recharge la page.')
      })
    return () => {
      actif = false
    }
  }, [sujets])

  if (erreur) {
    return (
      <Notice tone="progress" className="mb-4">
        {erreur}
      </Notice>
    )
  }
  if (!themes || themes.length === 0) return null

  return (
    <section aria-label="Problèmes du brevet par thème" className="mb-8 flex flex-col gap-3">
      <h2 className="font-display text-[20px] font-medium text-ink">Problèmes du brevet par thème</h2>
      <p className="text-[14px] leading-relaxed text-ink-subtle">
        Un problème à la fois, corrigé tout de suite avec les étapes pour te guider. Il ne change pas tes niveaux.
      </p>
      {themes.map((t) => (
        <details key={t.domaine ?? 'autres'} className="group rounded-card border border-divider bg-surface">
          <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 px-4 text-[15px] font-semibold text-ink">
            <span>
              {t.nom}{' '}
              <span className="font-normal text-ink-subtle">
                · {t.problemes.length} problème{t.problemes.length > 1 ? 's' : ''}
              </span>
            </span>
            <span aria-hidden className="text-ink-faint transition group-open:rotate-90">
              ›
            </span>
          </summary>
          <ul className="flex flex-col gap-2 border-t border-divider p-3">
            {t.problemes.map((p) => (
              <li key={`${p.sujetId}#${p.exercice}`}>
                <Link
                  to={p.lien}
                  className="flex min-h-[44px] flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-btn border border-line px-3.5 py-2.5 text-ink hover:border-accent"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-[15px] font-semibold">{p.titre}</span>
                    <span className="text-[14px] text-ink-subtle">{p.origine}</span>
                  </span>
                  <Badge>{p.points} points</Badge>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </section>
  )
}
