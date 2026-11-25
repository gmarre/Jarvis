import { Link } from 'react-router-dom'

import { cn } from '@/lib/cn'
import type { ProgressMap } from '@/lib/dag'
import { classeEnClair } from '@/lib/format'
import { syntheseParent, type Trajectoire } from '@/lib/syntheseParent'
import type { SchoolLevel } from '@/types/content'

// En tete de la carte d'un enfant, dans l'espace parent (retours du
// 25 novembre 2026, D4 et D5) : ou il en est dans sa classe, ce qui le bloque
// des classes passees, et avant un examen s'il est sur la bonne voie.

const TRAJECTOIRE: Record<Trajectoire, { titre: string; ton: string }> = {
  bonne_voie: { titre: 'Sur la bonne voie', ton: 'border-mastered/40 bg-mastered-50 text-mastered-700' },
  a_surveiller: { titre: 'À surveiller', ton: 'border-progress/40 bg-progress-50 text-progress-700' },
  en_retard: { titre: 'En retard', ton: 'border-wrong/40 bg-wrong-50 text-wrong-600' },
}

export function SyntheseParentCard({
  progress,
  classe,
  prenom,
  className,
}: {
  progress: ProgressMap
  classe: SchoolLevel | null
  prenom: string
  className?: string
}) {
  const s = syntheseParent(progress, classe, new Date())
  if (!s || !classe) {
    return (
      <p className={cn('text-[14px] text-ink-subtle', className)}>
        La synthèse de {prenom} apparaîtra après son test de départ et ses premiers exercices.
      </p>
    )
  }
  const t = s.examen ? TRAJECTOIRE[s.examen.trajectoire] : null
  return (
    <section aria-label={`Synthèse de ${prenom}`} className={cn('flex flex-col gap-3 rounded-card border border-line bg-canvas p-4', className)}>
      {s.examen && t && (
        <div className={cn('flex flex-col gap-1 rounded-[10px] border px-3 py-2.5', t.ton)}>
          <span className="text-[15px] font-bold">
            {t.titre} pour {s.examen.nom}
          </span>
          <span className="text-[14px] leading-relaxed">
            {s.acquisesClasse} notion{s.acquisesClasse > 1 ? 's' : ''} de {classeEnClair(classe)} acquise
            {s.acquisesClasse > 1 ? 's' : ''} sur {s.totalClasse}, à {Math.round(s.examen.attendu * 100)} % de
            l’année
            {s.nbLacunes > 0 ? `, et ${s.nbLacunes} notion${s.nbLacunes > 1 ? 's' : ''} des classes passées à reprendre` : ''}.
          </span>
        </div>
      )}
      {!s.examen && (
        <p className="text-[14px] text-ink">
          <strong>
            {s.acquisesClasse} notion{s.acquisesClasse > 1 ? 's' : ''} de {classeEnClair(classe)} sur {s.totalClasse}
          </strong>{' '}
          acquise{s.acquisesClasse > 1 ? 's' : ''} dans Racine.
        </p>
      )}
      {s.priorites.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <span className="text-[14px] font-bold text-racine">À reprendre en priorité</span>
          <ol className="flex flex-col gap-1">
            {s.priorites.map((p, i) => (
              <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-2 text-[14px]">
                <span className="text-ink">
                  {i + 1}. {p.label} <span className="text-ink-muted">({classeEnClair(p.school_level)})</span>
                </span>
                <Link to={`/parent/revision/${p.id}`} className="font-semibold text-accent hover:text-accent-600">
                  Exercices et corrigés
                </Link>
              </li>
            ))}
          </ol>
          <span className="text-[14px] text-ink-subtle">
            Ce sont des notions des classes passées qui bloquent la suite : Racine les propose d’abord à {prenom}.
          </span>
        </div>
      ) : (
        <p className="text-[14px] text-ink-subtle">Aucune notion des classes passées ne bloque {prenom} pour l’instant.</p>
      )}
      <p className="text-[14px] text-ink-faint">Estimation d’après le travail fait dans Racine, pas une note.</p>
    </section>
  )
}
