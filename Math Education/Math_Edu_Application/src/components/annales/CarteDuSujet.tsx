import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { repository, RepositoryError } from '@/data'
import { formatDateShort } from '@/lib/format'
import { duree, origineDuSujet, tirerVersion, titreDuModele, versionDeBase } from '@/lib/annales'
import type { SujetAttempt, SujetResume } from '@/lib/sujet'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

/**
 * Un sujet d'examen ou un devoir blanc dans une liste : duree, calculatrice,
 * points, dernier passage. Avec `versions` (au moins deux sujets freres,
 * decision D5), la carte represente tout le modele : ses passages comptent
 * tous, et un second bouton ouvre un sujet assemble au hasard.
 */
export function CarteDuSujet({
  sujet,
  passages,
  versions,
}: {
  sujet: SujetResume
  passages: SujetAttempt[]
  /** Les freres du modele, tries par identifiant ; `sujet` est le premier. */
  versions?: SujetResume[]
}) {
  const navigate = useNavigate()
  const [tirage, setTirage] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const modele = versions && versions.length >= 2 ? versions : null
  const ids = new Set((modele ?? [sujet]).map((s) => s.id))
  const derniers = passages.filter((p) => ids.has(p.sujet_id))
  const epreuve = derniers.find((p) => p.mode === 'epreuve')

  // Le nombre d'exercices n'est pas dans la liste (sujets sans leurs
  // exercices) : on lit la base avant de tirer une version.
  async function autreSujet() {
    if (!modele) return
    setTirage(true)
    setErreur(null)
    try {
      const base = await repository.getSujet(sujet.id)
      if (!base) throw new RepositoryError('Ce sujet n’existe plus.', undefined, true)
      const nbEx = base.exercices.length
      navigate(`/sujet/${sujet.id}?v=${tirerVersion(nbEx, modele.length, versionDeBase(nbEx))}`)
    } catch (cause) {
      setErreur(cause instanceof RepositoryError && cause.refus ? cause.message : 'Le sujet n’a pas pu être lu. Vérifie ta connexion, puis réessaie.')
      setTirage(false)
    }
  }

  return (
    <Card className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="text-[16px] font-semibold text-ink">{modele ? titreDuModele(sujet) : sujet.titre}</span>
        <span className="text-[14px] text-ink-subtle">{origineDuSujet(sujet)}</span>
        <span className="flex flex-wrap gap-2">
          {modele && <Badge tone="accent">{modele.length} versions</Badge>}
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
        {erreur && (
          <p role="alert" className="text-[14px] text-progress-900">
            {erreur}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {modele && (
          <Button variant="secondary" size="sm" disabled={tirage} onClick={() => void autreSujet()}>
            {tirage ? 'Préparation…' : 'Un autre sujet du même modèle'}
          </Button>
        )}
        <ButtonLink to={`/sujet/${sujet.id}`} size="sm">
          Ouvrir
        </ButtonLink>
      </div>
    </Card>
  )
}
