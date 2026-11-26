import { Link } from 'react-router-dom'

import { cn } from '@/lib/cn'
import { jourLocal } from '@/lib/devoirs'
import { formatDateShort } from '@/lib/format'
import { planDuMentorat, regularite, type EtatJalon } from '@/lib/mentorat'
import type { Mentorat } from '@/types/domain'

// La fiche synthese du mentorat (retours du 25 novembre 2026, M1 a M7) : des
// la proposition, ce qu'on va faire ensemble pendant 9 semaines ; ensuite, ou
// on en est. Le premier contact, le graphe, les points de la semaine, les
// moyens de communication et les bilans des semaines 3, 6 et 9, dates. La
// meme fiche pour l'eleve, le mentor et le parent.

const ROND: Record<EtatJalon, string> = {
  fait: 'border-mastered bg-mastered text-on-accent',
  maintenant: 'border-accent bg-accent-50 text-accent-700 ring-2 ring-accent-200',
  a_venir: 'border-line bg-surface text-ink-soft',
  manque: 'border-progress bg-progress-50 text-progress-700',
}

const jourDe = (iso: string) => formatDateShort(`${iso}T12:00:00`)

export function FicheSynthese({ m, vue }: { m: Mentorat; vue: 'eleve' | 'mentor' | 'parent' }) {
  const plan = planDuMentorat(m, jourLocal())
  const { faits, attendus } = regularite(plan)
  const lienGraphe = vue === 'eleve' ? '/graphe' : vue === 'mentor' ? `/prof/eleves/${m.eleve_id}` : null
  const propose = m.etat === 'propose'

  return (
    <section aria-label="Le plan du mentorat" className="flex flex-col gap-3 rounded-[14px] bg-canvas px-3.5 py-3.5">
      <p className="font-display text-[16px] font-semibold italic text-accent-700">
        « Ce n’est pas de la chance, c’est de l’organisation et du travail. »
      </p>

      <ul className="flex flex-col gap-2 text-[14px] leading-relaxed text-ink">
        <li>
          <strong>Premier contact :</strong>{' '}
          {propose
            ? 'dès l’accord, la semaine 1 commence : l’élève écrit son premier point, le mentor y répond.'
            : `semaine 1, du ${jourDe(plan[0].du)} au ${jourDe(plan[0].au)}${plan[0].point ? ' : fait.' : '.'}`}
        </li>
        <li>
          <strong>Le parcours :</strong> le graphe de l’élève guide le travail, de sa racine vers les objectifs ci-dessous
          {lienGraphe && (
            <>
              {' '}
              (
              <Link to={lienGraphe} className="font-semibold text-accent-700 underline">
                voir le graphe
              </Link>
              )
            </>
          )}
          .
        </li>
        <li>
          <strong>Chaque semaine :</strong> l’élève écrit son point (ce qu’il a fait, ce qui le bloque), le mentor répond.
          {!propose && attendus > 0 && ` Régularité : ${faits} point${faits > 1 ? 's' : ''} sur ${attendus} semaine${attendus > 1 ? 's' : ''}.`}
        </li>
        <li>
          <strong>Pour se parler :</strong> les messages de Racine, à tout moment ; le parent lit tous les échanges.
        </li>
        <li>
          <strong>Les bilans :</strong> aux semaines 3, 6 et 9, le mentor fait le point sur les progrès.
        </li>
      </ul>

      <ol aria-label="Les 9 semaines" className="grid grid-cols-9 gap-1">
        {plan.map((s) => (
          <li key={s.semaine} className="flex flex-col items-center gap-1">
            <span
              className={cn(
                'grid h-8 w-8 place-items-center rounded-full border-2 text-[14px] font-bold',
                ROND[s.etat],
                s.bilan && 'outline outline-2 outline-offset-2 outline-accent-200',
              )}
              aria-label={`Semaine ${s.semaine}${s.bilan ? ', bilan' : ''} : ${
                s.etat === 'fait' ? 'faite' : s.etat === 'maintenant' ? 'en cours' : s.etat === 'manque' ? 'point manquant' : 'à venir'
              }`}
            >
              {s.semaine}
            </span>
            {s.bilan && <span className="text-[14px] font-semibold text-accent-700">bilan</span>}
          </li>
        ))}
      </ol>
      <p className="text-[14px] text-ink-subtle">
        Du {jourDe(plan[0].du)} au {jourDe(plan[8].au)}
        {propose ? ', si le mentorat est accepté aujourd’hui.' : '.'}
      </p>
    </section>
  )
}
