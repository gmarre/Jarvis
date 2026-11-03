import { useEffect, useId, useRef, useState } from 'react'

import { cn } from '@/lib/cn'
import { TABLEAUX, THEMES, tableauDe, themeDe } from '@/lib/themes'
import { IconCheck, IconPalette } from '@/components/ui/icons'
import { useSession } from '@/state/session'

// Reglage de l'apparence, en haut a droite de chaque ecran (sprint C9,
// Gauthier le 3 novembre 2026 : « qu'on puisse les regler en haut a droite de
// l'application »). L'ambiance vaut pour tous les roles ; le tableau de bord
// ne concerne que l'espace de travail de l'eleve. Le choix part sur le compte
// (migration 0037) : le meme sur le telephone et l'ordinateur.

export function ReglageApparence({ avecLibelle = false, surNav = false }: { avecLibelle?: boolean; surNav?: boolean }) {
  const { session, updateProfile } = useSession()
  const [ouvert, setOuvert] = useState(false)
  const zone = useRef<HTMLDivElement>(null)
  const idPanneau = useId()

  useEffect(() => {
    if (!ouvert) return
    const fermerAuClic = (event: PointerEvent) => {
      if (zone.current && !zone.current.contains(event.target as Node)) setOuvert(false)
    }
    const fermerAuClavier = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOuvert(false)
    }
    document.addEventListener('pointerdown', fermerAuClic)
    document.addEventListener('keydown', fermerAuClavier)
    return () => {
      document.removeEventListener('pointerdown', fermerAuClic)
      document.removeEventListener('keydown', fermerAuClavier)
    }
  }, [ouvert])

  if (!session) return null
  const profile = session.profile
  const theme = themeDe(profile)
  const tableau = tableauDe(profile)

  return (
    <div ref={zone} className="relative">
      <button
        type="button"
        aria-expanded={ouvert}
        aria-controls={idPanneau}
        aria-label={avecLibelle ? undefined : 'Apparence'}
        onClick={() => setOuvert((o) => !o)}
        className={cn(
          'flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl transition-colors',
          // Dans l'en-tete du telephone, la navigation porte la couleur de l'ambiance.
          surNav ? 'text-nav-ink-soft hover:bg-nav-active hover:text-nav-active-ink' : 'text-ink-muted hover:bg-muted',
          avecLibelle && 'border border-line bg-surface px-3.5 text-[13px] font-semibold',
          ouvert && (surNav ? 'bg-nav-active text-nav-active-ink' : 'bg-muted'),
        )}
      >
        <IconPalette size={avecLibelle ? 18 : 21} />
        {avecLibelle && 'Apparence'}
      </button>

      {ouvert && (
        <div
          id={idPanneau}
          role="dialog"
          aria-label="Apparence"
          // Telephone : sous l'en-tete, toute la largeur (le bouton n'est pas au
          // bord de l'ecran, un panneau accroche a lui sortirait a gauche).
          className="fixed inset-x-3 top-[68px] z-40 max-h-[calc(100dvh-160px)] animate-fade-in overflow-y-auto rounded-panel border border-line bg-surface p-4 text-left shadow-panel lg:absolute lg:inset-x-auto lg:right-0 lg:top-full lg:mt-2 lg:max-h-none lg:w-[340px]"
        >
          <h2 className="text-[13px] font-semibold text-ink">Ambiance</h2>
          <p className="mb-3 mt-0.5 text-[12px] text-ink-subtle">La même sur ton téléphone et ton ordinateur.</p>
          <ul className="grid grid-cols-2 gap-2.5">
            {THEMES.map((t) => {
              const actif = t.id === theme
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    aria-pressed={actif}
                    onClick={() => updateProfile({ theme: t.id })}
                    className={cn(
                      'w-full rounded-[14px] border-2 p-1.5 text-left transition',
                      actif ? 'border-accent shadow-focus' : 'border-line hover:border-accent-200',
                    )}
                  >
                    {/* L'apercu porte sa propre ambiance : ce sont les vraies couleurs du theme. */}
                    <span
                      data-theme={t.id}
                      aria-hidden
                      className="flex h-[58px] flex-col justify-between rounded-[10px] border border-line bg-canvas p-2"
                    >
                      <span className="block h-[18px] rounded-md bg-hero" />
                      <span className="flex gap-1">
                        <span className="h-3 w-3 rounded-full bg-accent" />
                        <span className="h-3 w-3 rounded-full bg-mastered" />
                        <span className="h-3 w-3 rounded-full bg-flamme" />
                      </span>
                    </span>
                    <span className="mt-1.5 flex items-center gap-1 px-0.5 text-[12.5px] font-semibold text-ink">
                      {t.nom}
                      {actif && <IconCheck size={14} className="text-accent" />}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>

          {profile.role === 'eleve' && (
            <fieldset className="mt-4 border-t border-divider pt-3">
              <legend className="text-[13px] font-semibold text-ink">Mon espace de travail</legend>
              <ul className="mt-1.5 flex flex-col">
                {TABLEAUX.map((t) => {
                  const actif = t.id === tableau
                  return (
                    <li key={t.id}>
                      <button
                        type="button"
                        aria-pressed={actif}
                        onClick={() => updateProfile({ tableau: t.id })}
                        className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-1.5 text-left transition hover:bg-muted"
                      >
                        <span
                          aria-hidden
                          className={cn(
                            'h-[18px] w-[18px] shrink-0 rounded-full',
                            actif ? 'border-[5px] border-accent' : 'border-2 border-ink-subtle',
                          )}
                        />
                        <span>
                          <span className="block text-[13px] font-semibold text-ink">{t.nom}</span>
                          <span className="block text-[11.5px] text-ink-subtle">{t.description}</span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </fieldset>
          )}
        </div>
      )}
    </div>
  )
}
