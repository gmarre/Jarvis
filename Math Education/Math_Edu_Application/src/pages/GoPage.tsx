import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { AppShell, PageBody } from '@/components/layout/AppShell'
import { IconClose } from '@/components/ui/icons'
import { NiveauEnClair } from '@/components/ui/NiveauEnClair'
import { entreeDe, etapesDe } from '@/lib/seanceDuJour'
import { ecrireSeance, nouvelleSeance } from '@/lib/seanceEnCours'
import { seanceGo } from '@/lib/seanceGo'
import { useAuthenticatedSession } from '@/state/session'
import { useDailyPlan } from '@/state/usePlan'

// La premiere page d'une seance Go (refonte du 8 novembre 2026, maquette
// Seance.dc.html) : le theme, le pourquoi, le plan et ses durees, puis
// « C'est parti », qui lance la seance : ses etapes s'enchainent d'un ecran a
// l'autre (lib/seanceEnCours.ts, sprint C19). Les etapes viennent de
// lib/seanceDuJour.ts, que l'accueil lit aussi (« Ma séance », R6).

const JOUR = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric' })

export default function GoPage() {
  const { session } = useAuthenticatedSession()
  const plan = useDailyPlan()
  const navigate = useNavigate()
  const entree = useMemo(() => entreeDe(plan, session), [plan, session])
  const seance = useMemo(() => seanceGo(entree), [entree])
  const etapes = useMemo(() => etapesDe(plan, entree), [plan, entree])
  const partir = () => {
    if (etapes.length === 0) {
      navigate(plan.pas.adresse)
      return
    }
    ecrireSeance(nouvelleSeance(etapes, new Date()))
    navigate(etapes[0].adresse)
  }

  return (
    <AppShell>
      <PageBody className="max-w-[720px] pt-3 lg:pt-8">
        <div className="mb-3 flex items-center gap-1">
          <Link
            to="/travail"
            aria-label="Quitter la séance"
            className="-ml-2 flex h-11 w-11 items-center justify-center rounded-btn text-ink-muted hover:bg-muted"
          >
            <IconClose size={20} />
          </Link>
          <span className="flex-1 text-[15px] font-semibold text-ink">Séance du {JOUR.format(new Date())}</span>
          <span className="text-[14px] text-ink-muted">{seance.minutes} min environ</span>
        </div>

        <div className="flex flex-col gap-3">
          <h1 className="font-display text-[24px] font-semibold leading-[29px] text-ink lg:text-[30px] lg:leading-9">{seance.titre}</h1>
          {/* Ou en est la competence du jour, et ce qui lui reste a faire (P6). */}
          {!entree.controle && plan.priority && <NiveauEnClair ligne={session.progress[plan.priority.id]} phrase />}
          <div className="flex flex-col gap-1 rounded-[14px] bg-accent-50 px-3.5 py-3">
            <span className="text-[14px] font-bold text-accent-700">Pourquoi ?</span>
            <span className="text-[14px] leading-5 text-ink">{seance.pourquoi}</span>
          </div>
          <ol className="flex flex-col gap-2">
            {seance.etapes.map((e, i) => (
              <li key={e.quoi} className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-[14px] font-bold text-ink-soft">
                  {i + 1}
                </span>
                <span className="flex-1 text-[14px] font-medium text-ink">{e.quoi}</span>
                <span className="text-[14px] text-ink-muted">{e.duree}</span>
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={partir}
            className="mt-2 flex h-[52px] items-center justify-center rounded-btn bg-accent text-[17px] font-bold text-on-accent lg:max-w-[320px]"
          >
            C’est parti
          </button>
        </div>
      </PageBody>
    </AppShell>
  )
}
