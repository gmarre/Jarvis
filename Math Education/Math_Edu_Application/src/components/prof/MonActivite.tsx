import { useEffect, useMemo, useState } from 'react'

import { repository } from '@/data'
import { activiteCours, debutDuMois, PART_MENTOR_MOIS, PART_PROF_COURS, type Activite } from '@/lib/activiteProf'
import { dureeLisible } from '@/lib/schedule'
import { Card } from '@/components/ui/Card'
import type { AvailabilitySlot } from '@/types/domain'

// « Mon activite » (R9, P6) : cours donnes, heures, eleves, et ce que Racine
// lui verserait. Pendant la beta rien n'est encaisse : le montant est dit
// theorique, jamais « gagne ». Suivis et mentorats sont lus a part ; si la
// lecture echoue, la ligne ne s'affiche pas plutot que de montrer un faux zero.

const euros = (x: number) => x.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })

export function MonActivite({ profId, creneaux }: { profId: string; creneaux: AvailabilitySlot[] }) {
  const [suivis, setSuivis] = useState<number | null>(null)
  const [mentorats, setMentorats] = useState<number | null>(null)

  useEffect(() => {
    let annule = false
    repository
      .getSuivisProf()
      .then((l) => !annule && setSuivis(l.filter((s) => s.etat === 'actif').length))
      .catch(() => {})
    repository
      .getMentorats()
      .then((l) => !annule && setMentorats(l.filter((m) => m.prof_id === profId && m.etat === 'actif').length))
      .catch(() => {})
    return () => {
      annule = true
    }
  }, [profId])

  const { mois, total } = useMemo(() => {
    const maintenant = new Date()
    return {
      mois: activiteCours(creneaux, profId, debutDuMois(maintenant), maintenant, maintenant),
      total: activiteCours(creneaux, profId, new Date(0), maintenant, maintenant),
    }
  }, [creneaux, profId])

  const montantMentorat = (mentorats ?? 0) * PART_MENTOR_MOIS

  return (
    <section aria-label="Mon activité" className="mt-8">
      <h2 className="mb-2.5 text-[16px] font-semibold text-ink">Mon activité</h2>
      <Card>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Bloc titre="Ce mois-ci" a={mois} />
          <Bloc titre="Depuis le début" a={total} />
        </div>
        <ul className="mt-4 flex flex-col gap-1 border-t border-divider pt-3 text-[14px] text-ink-soft">
          {suivis !== null && (
            <li>
              {suivis} élève{suivis > 1 ? 's' : ''} suivi{suivis > 1 ? 's' : ''}
            </li>
          )}
          {mentorats !== null && (
            <li>
              {mentorats} mentorat{mentorats > 1 ? 's' : ''} en cours
              {mentorats > 0 && <> · {euros(montantMentorat)} par mois en théorie</>}
            </li>
          )}
        </ul>
        <p className="mt-3 text-[14px] text-ink-subtle">
          Montants théoriques : {Math.round(PART_PROF_COURS * 100)} % du prix de chaque cours par élève inscrit,{' '}
          {euros(PART_MENTOR_MOIS)} par élève et par mois de mentorat. Rien n’est encaissé pendant la bêta.
        </p>
      </Card>
    </section>
  )
}

function Bloc({ titre, a }: { titre: string; a: Activite }) {
  return (
    <div>
      <p className="text-[14px] font-semibold text-ink-soft">{titre}</p>
      <p className="mt-1 font-display text-[22px] leading-tight text-ink">{euros(a.montantCours)}</p>
      <p className="text-[14px] text-ink-subtle">
        {a.cours} cours donné{a.cours > 1 ? 's' : ''}
        {a.cours > 0 && (
          <>
            {' '}
            · {dureeLisible(a.minutes)} · {a.eleves} place{a.eleves > 1 ? 's' : ''} prise{a.eleves > 1 ? 's' : ''}
          </>
        )}
      </p>
    </div>
  )
}
