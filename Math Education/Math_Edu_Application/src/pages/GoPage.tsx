import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { AppShell, PageBody } from '@/components/layout/AppShell'
import { IconClose } from '@/components/ui/icons'
import { NiveauEnClair } from '@/components/ui/NiveauEnClair'
import { getDomain, getExercisesForSkill, getFlashcardsForSkill, getMindmap, getSuperForSkill } from '@/content'
import { adresseEtapeControle, adresseRappel, REPONSES_D_UN_JEU } from '@/lib/prochainPas'
import { ecrireSeance, nouvelleSeance, type EtapeSeance } from '@/lib/seanceEnCours'
import { jourDuControle } from '@/lib/revision'
import { seanceGo, type EntreeSeanceGo } from '@/lib/seanceGo'
import { useAuthenticatedSession } from '@/state/session'
import { useDailyPlan, type DailyPlan } from '@/state/usePlan'
import type { Session } from '@/data/repository'

// La premiere page d'une seance Go (refonte du 8 novembre 2026, maquette
// Seance.dc.html) : le theme, le pourquoi, le plan et ses durees, puis
// « C'est parti », qui lance la seance : ses etapes s'enchainent d'un ecran a
// l'autre (lib/seanceEnCours.ts, sprint C19).

/**
 * Les etapes concretes de la seance, dans l'ordre annonce : rappels, lecon si
 * la notion est nouvelle, cartes defi, exercices (ou grand probleme). Avec un
 * controle, son travail du jour. Elles suivent la meme entree que le plan
 * affiche : la page ne promet rien que la seance ne fasse.
 */
function etapesDe(plan: DailyPlan, e: EntreeSeanceGo): EtapeSeance[] {
  const c = plan.controle
  if (c && c.aujourdhui.length > 0) {
    return c.aujourdhui.map((x) => ({
      quoi: x.kind === 'defis' ? `Cartes défi : ${x.skill.label}` : x.kind === 'super' ? 'Le grand problème' : `Exercices : ${x.skill.label}`,
      adresse: adresseEtapeControle(x),
    }))
  }
  const p = plan.priority
  const etapes: EtapeSeance[] = plan.pas.rappels.map((r) => ({ quoi: 'Un rappel', adresse: adresseRappel(r) }))
  if (p && e.lecon && p.mindmap_id) etapes.push({ quoi: 'La leçon', adresse: `/cartes/${p.mindmap_id}` })
  if (p && e.cartesDefi > 0) etapes.push({ quoi: 'Les cartes défi', adresse: `/defi/${p.id}` })
  if (p && e.grandProbleme && plan.pas.etat === 'super') etapes.push({ quoi: 'Le grand problème', adresse: plan.pas.adresse })
  else if (p && e.exercices > 0) etapes.push({ quoi: 'Les exercices', adresse: `/exercice/${p.id}` })
  return etapes
}

const minuscule = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)

function entreeDe(plan: DailyPlan, session: Session): EntreeSeanceGo {
  const c = plan.controle
  const p = plan.priority
  const iP = p ? plan.path.findIndex((s) => s.skill.id === p.id) : -1
  const suivante = iP >= 0 ? plan.path[iP + 1]?.skill : undefined

  if (c && c.aujourdhui.length > 0) {
    const chapitre = getMindmap(c.controle.chapitres[0])
    let cartes = 0
    let exercices = 0
    let duree = 0
    let grand: { duree_min: number } | null = null
    for (const e of c.aujourdhui) {
      if (e.kind === 'defis') cartes += e.cartes
      if (e.kind === 'exercices') {
        const liste = getExercisesForSkill(e.skill.id).slice(0, REPONSES_D_UN_JEU)
        exercices += liste.length
        duree += liste.reduce((t, x) => t + x.estimated_duration_s, 0)
      }
      if (e.kind === 'super') grand = { duree_min: e.superExercise.duree_estimee_min }
    }
    return {
      controle: {
        nom: (chapitre && getDomain(chapitre.domain)?.name) ?? 'ton contrôle',
        jour: jourDuControle(c.controle.date_controle),
        competence: c.aujourdhui[0]?.skill.label ?? null,
      },
      devoir: null,
      competence: c.aujourdhui[0]?.skill.label ?? null,
      besoinPour: null,
      rappels: 0,
      lecon: false,
      cartesDefi: cartes,
      exercices,
      dureeExercices_s: duree,
      grandProbleme: grand,
    }
  }

  const exos = p ? getExercisesForSkill(p.id).slice(0, REPONSES_D_UN_JEU) : []
  const super_ = plan.pas.etat === 'super' && p ? getSuperForSkill(p.id)[0] : undefined
  const jamaisTravaillee = p ? !session.attempts.some((a) => a.skill_id === p.id) : false
  return {
    controle: null,
    devoir: plan.pas.etat === 'devoir' && plan.devoirs[0] ? jourDuControle(plan.devoirs[0].echeance) : null,
    competence: p?.label ?? null,
    besoinPour: suivante ? minuscule(suivante.label) : null,
    rappels: plan.pas.rappels.length,
    lecon: Boolean(p && jamaisTravaillee && getMindmap(p.mindmap_id)),
    cartesDefi: p && plan.pas.travailAFaire ? Math.min(3, getFlashcardsForSkill(p.id).length) : 0,
    exercices: plan.pas.travailAFaire && !super_ ? exos.length : 0,
    dureeExercices_s: plan.pas.travailAFaire && !super_ ? exos.reduce((t, x) => t + x.estimated_duration_s, 0) : 0,
    grandProbleme: super_ ? { duree_min: super_.duree_estimee_min } : null,
  }
}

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
          <span className="text-[12px] text-ink-muted">{seance.minutes} min environ</span>
        </div>

        <div className="flex flex-col gap-3">
          <h1 className="font-display text-[24px] font-semibold leading-[29px] text-ink lg:text-[30px] lg:leading-9">{seance.titre}</h1>
          {/* Ou en est la competence du jour, et ce qui lui reste a faire (P6). */}
          {!entree.controle && plan.priority && <NiveauEnClair ligne={session.progress[plan.priority.id]} phrase />}
          <div className="flex flex-col gap-1 rounded-[14px] bg-accent-50 px-3.5 py-3">
            <span className="text-[12px] font-bold text-accent-700">Pourquoi ?</span>
            <span className="text-[14px] leading-5 text-ink">{seance.pourquoi}</span>
          </div>
          <ol className="flex flex-col gap-2">
            {seance.etapes.map((e, i) => (
              <li key={e.quoi} className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-[13px] font-bold text-ink-soft">
                  {i + 1}
                </span>
                <span className="flex-1 text-[14px] font-medium text-ink">{e.quoi}</span>
                <span className="text-[12px] text-ink-muted">{e.duree}</span>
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
