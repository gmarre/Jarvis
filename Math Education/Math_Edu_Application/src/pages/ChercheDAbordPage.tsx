import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { BarreSeance } from '@/components/accueil/BarreSeance'
import { BlocAutrement } from '@/components/lecon/FicheLecon'
import { ButtonLink } from '@/components/ui/Button'
import { IconChevronLeft } from '@/components/ui/icons'
import { getMindmap } from '@/content'
import { cn } from '@/lib/cn'
import { chercheDAbordDe } from '@/lib/leconEnCartes'
import { useEcranLarge } from '@/state/useEcran'
import { useSeanceEnCours } from '@/state/useSeanceEnCours'

// « Cherche d'abord » (decision 10 du plan du contenu) : avant la lecon d'une
// notion nouvelle, Go pose le probleme ouvert de la carte. L'eleve cherche,
// puis devoile la reponse. Ce n'est pas un exercice : rien n'est corrige, rien
// n'est ecrit au serveur, le niveau ne bouge pas. L'ecran le dit, et ne
// promet donc ni note ni progres.
//
// Adresse a part (/cartes/:id/cherche) : la seance compte ses etapes par
// adresse, la lecon garde /cartes/:id.

export default function ChercheDAbordPage() {
  const { mindmapId = '' } = useParams()
  const navigate = useNavigate()
  const large = useEcranLarge()
  const ici = `/cartes/${mindmapId}/cherche`
  // Null hors seance Go : la page propose alors la lecon elle-meme.
  const seance = useSeanceEnCours(ici)

  // Go passe la competence : le probleme de sa partie, jamais celui d'une autre.
  const [params] = useSearchParams()
  const carte = getMindmap(mindmapId)
  const probleme = chercheDAbordDe(carte, params.get('competence'))
  if (!carte) return <Navigate to="/cartes" replace />
  // Une carte sans « Cherche d'abord » : la lecon, jamais une page vide.
  if (!probleme) return <Navigate to={`/cartes/${carte.id}`} replace />

  return (
    <div className="flex min-h-full flex-col bg-canvas">
      <header className="sticky top-0 z-20 border-b border-divider bg-surface">
        <div className="flex items-center gap-2 px-2 py-1.5 sm:px-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Fermer"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] text-ink-muted transition hover:bg-muted"
          >
            <IconChevronLeft size={20} />
          </button>
          <p className="min-w-0 flex-1 truncate text-[15px] font-semibold text-ink">{carte.title}</p>
        </div>
      </header>

      <main className={cn('mx-auto flex w-full min-w-0 flex-1 flex-col gap-3 px-4 pb-10 pt-4', large ? 'max-w-[780px] px-8 pt-8' : 'max-w-[680px]')}>
        <h1 className={cn('font-display font-semibold text-ink', large ? 'text-[36px] leading-[44px]' : 'text-[27px] leading-[33px]')}>
          Cherche d’abord
        </h1>
        <p className="text-[16px] leading-6 text-ink-muted">
          {probleme.reponse
            ? 'Avant la leçon, essaie de trouver seul. Ce n’est pas noté : tu compares ensuite avec la réponse.'
            : 'Avant la leçon, essaie de trouver seul. Ce n’est pas noté.'}
        </p>
        <BlocAutrement a={probleme} grand={large} />
        {!seance && (
          <ButtonLink to={`/cartes/${carte.id}`} variant="secondary" className="mt-2 self-start">
            Lire la leçon
          </ButtonLink>
        )}
      </main>

      {/* Seance Go : « À suivre : La leçon ». */}
      <BarreSeance ici={ici} />
    </div>
  )
}
