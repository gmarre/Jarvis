import { getSkill } from '@/content'
import { Card, CardTitle } from '@/components/ui/Card'
import { etatDevoir, jourLocal } from '@/lib/devoirs'
import { formatDateLong } from '@/lib/format'
import { cn } from '@/lib/cn'
import type { Devoir, ObjectifPeriode } from '@/types/domain'

// Devoirs et objectif de periode donnes par un professeur (sprint C2,
// migration 0027), vus par l'eleve sur /travail et par son parent. Un devoir
// est fait quand sa competence est acquise : rien a cocher a la main.

interface Props {
  devoirs: Devoir[]
  objectifs: ObjectifPeriode[]
  /** La competence est-elle acquise (niveau 4 ou plus) ? */
  estAcquise: (skillId: string) => boolean
  /** Formulation a la deuxieme personne (eleve) ou a la troisieme (parent). */
  pour: 'eleve' | 'parent'
  className?: string
}

const dateDe = (jour: string) => formatDateLong(`${jour}T12:00:00`)

export function DevoirsEtObjectif({ devoirs, objectifs, estAcquise, pour, className }: Props) {
  if (devoirs.length === 0 && objectifs.length === 0) return null
  const aujourdhui = jourLocal()

  return (
    <Card className={className}>
      <CardTitle>{pour === 'eleve' ? 'De la part de ton professeur' : 'Donné par le professeur'}</CardTitle>

      {objectifs.map((o) => (
        <p key={o.id} className="mb-3 text-[13.5px] leading-relaxed text-ink">
          <span className="font-semibold">Objectif d'ici le {dateDe(o.echeance)} :</span> {o.texte}
        </p>
      ))}

      {devoirs.length > 0 && (
        <ul className="flex flex-col gap-2">
          {devoirs.map((d) => {
            const etat = etatDevoir(d, estAcquise(d.skill_id), aujourdhui)
            return (
              <li key={d.id} className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
                <span className="font-medium text-ink">{getSkill(d.skill_id)?.label ?? d.skill_id}</span>
                <span
                  className={cn(
                    'text-[12px] font-semibold',
                    etat === 'fait' ? 'text-mastered-700' : etat === 'en_retard' ? 'text-progress-700' : 'text-ink-subtle',
                  )}
                >
                  {etat === 'fait' ? 'Fait' : etat === 'en_retard' ? `En retard (pour le ${dateDe(d.echeance)})` : `Pour le ${dateDe(d.echeance)}`}
                </span>
              </li>
            )
          })}
        </ul>
      )}
      {pour === 'eleve' && devoirs.some((d) => !estAcquise(d.skill_id)) && (
        <p className="mt-3 text-[11.5px] leading-relaxed text-ink-faint">
          Ton travail du jour commence par ce devoir. Il est fait quand la compétence est acquise.
        </p>
      )}
    </Card>
  )
}
