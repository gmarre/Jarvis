import { Link } from 'react-router-dom'

import { useSeanceEnCours } from '@/state/useSeanceEnCours'

// Sur un ecran d'etape qui n'a pas de bilan (la lecon), la barre du bas de la
// seance Go : « Continuer (2 sur 4) » vers l'etape suivante. Rien hors seance.

export function BarreSeance({ ici }: { ici: string }) {
  const seance = useSeanceEnCours(ici)
  if (!seance) return null
  const { suite } = seance
  return (
    <div className="sticky bottom-0 z-10 border-t border-line bg-surface px-4 py-3 sm:px-8">
      <div className="mx-auto flex max-w-[720px] items-center gap-3">
        <span className="min-w-0 flex-1 truncate text-[14px] text-ink-muted">
          {suite ? `À suivre : ${suite.etape.quoi}` : 'C’est la dernière étape de ta séance.'}
        </span>
        <Link
          to={suite ? suite.etape.adresse : '/travail'}
          replace
          className="flex h-12 shrink-0 items-center rounded-btn bg-accent px-5 text-[15px] font-bold text-on-accent"
        >
          {suite ? `Continuer (${suite.rang} sur ${suite.total})` : 'Terminer'}
        </Link>
      </div>
    </div>
  )
}
