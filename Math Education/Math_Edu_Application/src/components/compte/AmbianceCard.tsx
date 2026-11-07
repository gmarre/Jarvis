import { THEMES, themeDe } from '@/lib/themes'
import { cn } from '@/lib/cn'
import { Card, CardTitle } from '@/components/ui/Card'
import { IconCheck } from '@/components/ui/icons'
import { useAuthenticatedSession } from '@/state/session'

// L'ambiance, dans Profil (audit UX, Q3) : en haut a droite de chaque ecran,
// la palette prenait la place du logo et attirait le doigt d'un enfant. Le
// choix part sur le compte (migration 0037) : le meme sur le telephone et
// l'ordinateur. Elle vaut pour tous les roles.

export function AmbianceCard() {
  const { session, updateProfile } = useAuthenticatedSession()
  const theme = themeDe(session.profile)

  return (
    <Card>
      <CardTitle>Ambiance</CardTitle>
      <p className="-mt-2 mb-3 text-[12px] text-ink-subtle">La même sur ton téléphone et ton ordinateur.</p>
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {THEMES.map((t) => {
          const actif = t.id === theme
          return (
            <li key={t.id}>
              <button
                type="button"
                aria-pressed={actif}
                onClick={() => void updateProfile({ theme: t.id })}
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
    </Card>
  )
}
