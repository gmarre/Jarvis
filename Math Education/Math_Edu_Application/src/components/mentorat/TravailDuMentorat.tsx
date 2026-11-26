import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { getSkill } from '@/content'
import { repository } from '@/data'
import { formatDateShort } from '@/lib/format'
import type { Devoir, Mentorat } from '@/types/domain'

// L'espace partage du mentorat (retours du 25 novembre 2026, M3) : ce que le
// mentor a donne a travailler pendant le mentorat, avec son echeance. Les
// devoirs ne s'ecrivent que dans un mentorat actif (0053) ; ils se lisent par
// l'eleve, son parent et le mentor (voit_le_suivi, 0027).

export function TravailDuMentorat({ m, vue }: { m: Mentorat; vue: 'eleve' | 'mentor' | 'parent' }) {
  const [devoirs, setDevoirs] = useState<Devoir[] | null>(null)

  useEffect(() => {
    let actif = true
    repository
      .getDevoirsEleve(m.eleve_id)
      .then((l) => actif && setDevoirs(l.filter((d) => d.prof_id === m.prof_id && (!m.debut || d.cree_le.slice(0, 10) >= m.debut))))
      .catch(() => actif && setDevoirs([]))
    return () => {
      actif = false
    }
  }, [m.eleve_id, m.prof_id, m.debut])

  if (devoirs === null) return null
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="text-[15px] font-semibold text-ink">Le travail donné</h3>
      {devoirs.length === 0 ? (
        <p className="text-[14px] text-ink-subtle">
          {vue === 'mentor'
            ? 'Aucun devoir pour l’instant : donne-en depuis la fiche de l’élève.'
            : 'Aucun devoir pour l’instant.'}
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {devoirs.map((d) => (
            <li key={d.id} className="flex flex-wrap items-baseline justify-between gap-2 text-[14px]">
              <span className="text-ink">{getSkill(d.skill_id)?.label ?? d.skill_id}</span>
              <span className="flex items-center gap-2 text-ink-subtle">
                pour le {formatDateShort(`${d.echeance}T12:00:00`)}
                {vue === 'eleve' && (
                  <Link to={`/exercice/${d.skill_id}`} className="font-semibold text-accent-700">
                    S’entraîner
                  </Link>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
