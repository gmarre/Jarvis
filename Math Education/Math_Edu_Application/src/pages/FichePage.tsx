import { useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import type { IPureNode } from 'markmap-common'

import { getFlashcardsForSkill, getMindmap, getSkill } from '@/content'
import { cn } from '@/lib/cn'
import { avecHistorique } from '@/lib/historique'
import { impressionPossible, imprimer } from '@/lib/impression'
import { parseMindmap } from '@/lib/mindmapTree'
import { Button } from '@/components/ui/Button'
import { Level } from '@/components/ui/Misc'
import { RichText } from '@/components/ui/RichText'
import { IconArrowLeft } from '@/components/ui/icons'
import type { Skill } from '@/types/content'

// Fiche de revision d'un chapitre, a imprimer (sprint C8, retour n° 4 de
// Gauthier) : la carte mentale en plan, puis les cartes defi de ses
// competences, question et reponse cote a cote (decision du 3 novembre 2026).
// Mise en page A4 ; la barre d'outils disparait a l'impression.

const DATE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

export default function FichePage() {
  const { mindmapId = '' } = useParams()
  const navigate = useNavigate()
  const carte = getMindmap(mindmapId)
  const arbre = useMemo(() => (carte ? parseMindmap(carte.markdown, carte.title) : null), [carte])
  const [erreur, setErreur] = useState<string | null>(null)

  if (!carte || !arbre) return <Navigate to="/cartes" replace />

  const competences = carte.skill_ids.map((id) => getSkill(id)).filter((s): s is Skill => Boolean(s))
  const avecDefis = competences.filter((s) => getFlashcardsForSkill(s.id).length > 0)

  const lancer = async () => {
    setErreur(null)
    try {
      await imprimer(`Racine · ${carte.title}`)
    } catch (cause) {
      setErreur(cause instanceof Error ? cause.message : String(cause))
    }
  }

  return (
    // Toujours en clair, quelle que soit l'ambiance : la fiche est faite pour le papier.
    <div data-theme="clair" className="min-h-full bg-canvas text-ink print:bg-white">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-divider bg-surface px-4 py-3 print:hidden sm:px-6">
        {/* Retour en arriere, pas un lien vers la lecon : le lien empilait
            fiche, lecon, fiche, lecon... et la fleche de la lecon ramenait a la
            fiche sans fin, sans jamais revenir au Cartable (retours du
            25 novembre 2026, K1). Sans historique (lien ouvert seul) : la lecon. */}
        <button
          type="button"
          onClick={() => (avecHistorique() ? navigate(-1) : navigate(`/cartes/${carte.id}`, { replace: true }))}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] px-2 text-[14px] font-semibold text-ink-muted hover:bg-muted"
        >
          <IconArrowLeft size={16} />
          Retour
        </button>
        <div className="flex-1" />
        {impressionPossible() && <Button onClick={() => void lancer()}>Imprimer ou enregistrer en PDF</Button>}
        {erreur && (
          <p role="alert" className="w-full text-[14px] font-semibold text-wrong-600">
            {erreur}
          </p>
        )}
      </div>

      <article className="fiche mx-auto max-w-[800px] bg-surface px-6 py-8 text-ink sm:my-6 sm:rounded-panel sm:border sm:border-line sm:px-10 print:my-0 print:max-w-none print:border-0 print:p-0">
        <header className="mb-6 border-b-2 border-ink pb-4">
          <p className="text-[14px] font-semibold uppercase tracking-[0.08em] text-accent">Racine · fiche de révision</p>
          <h1 className="mt-1 font-display text-[26px] font-medium leading-tight">{carte.title}</h1>
          <p className="mt-1 text-[14px] text-ink-subtle">
            {carte.school_levels.map((niveau, i) => (
              <span key={niveau}>
                {i > 0 && ' · '}
                <Level value={niveau} />
              </span>
            ))}{' '}
            · {competences.length} compétence{competences.length > 1 ? 's' : ''}
          </p>
        </header>

        <section className="mb-8">
          <h2 className="mb-3 font-display text-[19px] font-medium">L'essentiel</h2>
          <Plan noeuds={arbre.children ?? []} profondeur={0} />
        </section>

        {avecDefis.length > 0 && (
          <section>
            <h2 className="mb-1 font-display text-[19px] font-medium">Cartes défi</h2>
            <p className="mb-4 text-[14px] text-ink-subtle">
              Cache la colonne de droite avec la main, réponds de tête, puis vérifie.
            </p>
            {avecDefis.map((s) => (
              <div key={s.id} className="mb-5 break-inside-avoid-page">
                <h3 className="mb-2 text-[14px] font-semibold">{s.label}</h3>
                <table className="w-full border-collapse text-[14px] leading-relaxed">
                  <thead>
                    <tr className="text-left text-[14px] uppercase tracking-[0.06em] text-ink-faint">
                      <th className="w-1/2 border-b border-line pb-1.5 pr-3 font-semibold">Question</th>
                      <th className="w-1/2 border-b border-line pb-1.5 pl-3 font-semibold">Réponse</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getFlashcardsForSkill(s.id).map((c) => (
                      <tr key={c.id} className="break-inside-avoid align-top">
                        <td className="border-b border-divider py-2 pr-3">
                          <RichText>{c.recto}</RichText>
                        </td>
                        <td className="border-b border-l border-divider py-2 pl-3 text-ink-soft">
                          <RichText>{c.verso}</RichText>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </section>
        )}

        <footer className="mt-8 border-t border-line pt-3 text-[14px] text-ink-faint">
          Fiche Racine du {DATE.format(new Date())} · {carte.id}
        </footer>
      </article>
    </div>
  )
}

/**
 * La carte mentale en plan : les branches en titres, les feuilles en liste.
 * Le contenu est deja echappe et ses formules rendues par parseMindmap.
 */
function Plan({ noeuds, profondeur }: { noeuds: IPureNode[]; profondeur: number }) {
  if (noeuds.length === 0) return null
  return (
    <ul className={cn('flex flex-col', profondeur === 0 ? 'gap-3' : 'mt-1 gap-0.5 pl-4')}>
      {noeuds.map((n, i) => (
        <li key={i} className={cn(profondeur === 0 && 'break-inside-avoid')}>
          <span
            className={cn(
              'block',
              profondeur === 0 ? 'text-[14px] font-semibold' : 'text-[14px] leading-relaxed text-ink-soft',
              profondeur > 0 && "before:mr-1.5 before:text-ink-faint before:content-['•']",
            )}
            // Echappe par renderInlineHtml : aucune balise du contenu n'est interpretee.
            dangerouslySetInnerHTML={{ __html: n.content }}
          />
          <Plan noeuds={n.children ?? []} profondeur={profondeur + 1} />
        </li>
      ))}
    </ul>
  )
}
