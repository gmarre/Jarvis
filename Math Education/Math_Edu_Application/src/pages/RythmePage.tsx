import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { Wordmark } from '@/components/layout/AppShell'
import { cn } from '@/lib/cn'
import { JOURS_PAR_DEFAUT } from '@/lib/planning'
import { useAuthenticatedSession } from '@/state/session'

// Le rythme demande a l'arrivee (refonte du 8 novembre 2026, maquette
// Rythme.dc.html ; reporte depuis C11) : combien de seances par semaine, puis
// quels jours. Il nourrit la barre « Mon planning » de l'accueil et les
// rappels. Sans controle, ces seances font remonter les competences a
// debloquer ; avec un controle, elles le preparent (decision de Gauthier).
// Toujours modifiable dans Profil.

const NOMS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
const COURTS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

export default function RythmePage() {
  const { session, updateProfile } = useAuthenticatedSession()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  // Apres /bienvenue, on enchaine sur le test de depart ; depuis l'accueil, on y revient.
  const suite = params.get('retour') ?? '/test'
  const [etape, setEtape] = useState<'combien' | 'jours'>('combien')
  const [nb, setNb] = useState(() => Math.min(5, Math.max(2, session.profile.rythme_jours || 3)))
  const [jours, setJours] = useState<number[]>(() =>
    session.profile.jours_travail.length > 0 ? session.profile.jours_travail : (JOURS_PAR_DEFAUT[3] ?? []),
  )

  const choisirNb = (n: number) => {
    setNb(n)
    // Les jours proposes suivent le nombre, tant que l'eleve n'a rien choisi lui-meme.
    if (session.profile.jours_travail.length === 0) setJours(JOURS_PAR_DEFAUT[n] ?? [])
  }
  const basculer = (j: number) =>
    setJours((d) => (d.includes(j) ? d.filter((x) => x !== j) : [...d, j].sort((a, b) => a - b)))

  const enregistrer = () => {
    updateProfile({ rythme_jours: nb, jours_travail: jours })
    navigate(suite, { replace: true })
  }

  const juste = jours.length === nb
  const noms = jours.map((j) => NOMS[j - 1])

  return (
    <div className="flex min-h-full justify-center bg-canvas px-4 py-6">
      <div className="flex w-full max-w-[460px] flex-col gap-4">
        <div className="flex items-center justify-between">
          <Wordmark className="text-base" />
          <span className="text-[12px] text-ink-muted">Étape {etape === 'combien' ? 1 : 2} sur 2</span>
        </div>

        {etape === 'combien' ? (
          <>
            <h1 className="font-display text-[24px] font-semibold leading-[30px] text-ink">
              Combien de fois par semaine veux-tu travailler ?
            </h1>
            <p className="text-[14px] leading-5 text-ink-muted">
              Une séance dure 15 à 25 minutes. Quand tu auras un contrôle, ces séances serviront à le préparer.
            </p>
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Séances par semaine">
              {[2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={nb === n}
                  onClick={() => choisirNb(n)}
                  className={cn(
                    'flex h-[72px] flex-col items-center justify-center gap-0.5 rounded-[14px] border',
                    nb === n ? 'border-2 border-accent bg-accent text-on-accent' : 'border-line bg-surface text-ink',
                  )}
                >
                  <span className="text-[24px] font-bold">{n}</span>
                  <span className="text-[11px] font-medium">{n === 3 ? 'conseillé' : 'fois'}</span>
                </button>
              ))}
            </div>
            <p className="text-[13px] text-ink-muted">Tu pourras changer dans ton profil.</p>
            <button
              type="button"
              onClick={() => setEtape('jours')}
              className="mt-2 h-[52px] rounded-btn bg-accent text-[17px] font-bold text-on-accent"
            >
              Suivant
            </button>
          </>
        ) : (
          <>
            <h1 className="font-display text-[24px] font-semibold leading-[30px] text-ink">Quels jours ?</h1>
            <p className="text-[14px] leading-5 text-ink-muted">
              Choisis {nb} jours. Ces jours-là, on te rappelle ta séance.
            </p>
            <div className="grid grid-cols-7 gap-1.5">
              {COURTS.map((c, i) => {
                const j = i + 1
                const pris = jours.includes(j)
                return (
                  <button
                    key={j}
                    type="button"
                    aria-pressed={pris}
                    aria-label={NOMS[i]}
                    onClick={() => basculer(j)}
                    className={cn(
                      'h-14 rounded-xl border text-[14px] font-bold',
                      pris ? 'border-2 border-accent bg-accent text-on-accent' : 'border-line bg-surface text-ink',
                    )}
                  >
                    {c}
                  </button>
                )
              })}
            </div>
            <span className={cn('text-[13px] font-semibold', juste ? 'text-mastered-700' : 'text-progress-700')}>
              {jours.length} jour{jours.length > 1 ? 's' : ''} choisi{jours.length > 1 ? 's' : ''} sur {nb}
            </span>
            {noms.length > 0 && (
              <div className="flex flex-col gap-1 rounded-panel border border-line bg-surface px-3.5 py-3">
                <span className="text-[12px] font-semibold text-ink-muted">Ton planning</span>
                <span className="text-[14px] leading-5 text-ink">Chaque {noms.join(', ')}.</span>
              </div>
            )}
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setEtape('combien')}
                className="h-[52px] flex-1 rounded-btn border border-line bg-surface text-[15px] font-semibold text-ink-soft"
              >
                Retour
              </button>
              <button
                type="button"
                onClick={enregistrer}
                disabled={jours.length === 0}
                className="h-[52px] flex-[2] rounded-btn bg-accent text-[17px] font-bold text-on-accent disabled:opacity-50"
              >
                C’est noté
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
