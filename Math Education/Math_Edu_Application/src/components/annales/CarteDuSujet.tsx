import { formatDateShort } from '@/lib/format'
import { duree, origineDuSujet } from '@/lib/annales'
import type { SujetAttempt, SujetResume } from '@/lib/sujet'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

/** Un sujet d'examen ou un devoir blanc dans une liste : duree, calculatrice, points, dernier passage. */
export function CarteDuSujet({ sujet, passages }: { sujet: SujetResume; passages: SujetAttempt[] }) {
  const derniers = passages.filter((p) => p.sujet_id === sujet.id)
  const epreuve = derniers.find((p) => p.mode === 'epreuve')
  return (
    <Card className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="text-[16px] font-semibold text-ink">{sujet.titre}</span>
        <span className="text-[14px] text-ink-subtle">{origineDuSujet(sujet)}</span>
        <span className="flex flex-wrap gap-2">
          <Badge>{duree(sujet.duree_min)}</Badge>
          <Badge>{sujet.calculatrice ? 'Calculatrice permise' : 'Sans calculatrice'}</Badge>
          <Badge>{sujet.total_points} points</Badge>
          {epreuve && (
            <Badge tone="mastered">
              Fait le {formatDateShort(epreuve.created_at)} : {epreuve.points_corriges} sur {epreuve.total_corriges}
            </Badge>
          )}
          {!epreuve && derniers.length > 0 && <Badge tone="progress">Commencé en mode guidé</Badge>}
        </span>
      </div>
      <ButtonLink to={`/sujet/${sujet.id}`} size="sm">
        Ouvrir
      </ButtonLink>
    </Card>
  )
}
