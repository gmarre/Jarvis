import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Notice } from '@/components/ui/Misc'
import { RepositoryError } from '@/data'
import { classeEnClair } from '@/lib/format'
import { notionsParSemaine, phraseDuPlan, syntheseSujet } from '@/lib/syntheseSujet'
import type { SujetAttempt } from '@/lib/sujet'
import { useAuthenticatedSession } from '@/state/session'

// Apres un devoir blanc, un brevet blanc ou des annales (retours du
// 25 novembre 2026, B1 a B4) : la synthese du niveau, le plan « commence par
// ça, puis ça » reparti sur les semaines, et « Es-tu d'accord ? ». Accepte, le
// plan entre dans Go (usePlan : juste apres les devoirs du professeur).

export function SyntheseDuSujet({ passage }: { passage: SujetAttempt }) {
  const { session, accepterPlanRevision } = useAuthenticatedSession()
  const parSemaine = notionsParSemaine(session.profile.rythme_jours ?? 3)
  const s = syntheseSujet(passage.bilan, session.progress, session.profile.rythme_jours ?? 3)
  const dejaAccepte = session.planRevision?.passage_id === passage.id
  const [etat, setEtat] = useState<'repos' | 'envoi' | 'accepte' | { erreur: string }>(dejaAccepte ? 'accepte' : 'repos')

  // Le plan n'est que pour l'eleve (un professeur ou un parent peut ouvrir un sujet).
  if (session.profile.role !== 'eleve') return null
  if (s.reussies.length === 0 && s.ratees.length === 0) return null

  const accepter = async () => {
    setEtat('envoi')
    try {
      await accepterPlanRevision(passage.id, s.etapes.map((e) => e.skill.id), parSemaine)
      setEtat('accepte')
    } catch (cause) {
      setEtat({ erreur: cause instanceof RepositoryError && cause.refus ? cause.message : 'Le plan n’a pas pu être enregistré. Réessaie.' })
    }
  }

  return (
    <Card className="flex flex-col gap-4 p-6 sm:p-7" aria-label="Ta synthèse">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-[22px] font-medium text-ink">Ta synthèse</h2>
        <p className="text-[15px] text-ink-muted">
          {s.reussies.length} notion{s.reussies.length > 1 ? 's' : ''} réussie{s.reussies.length > 1 ? 's' : ''},{' '}
          {s.ratees.length} à reprendre.
        </p>
      </div>

      {s.reussies.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-[14px] font-bold text-mastered-700">Réussi</p>
          <p className="text-[14px] leading-relaxed text-ink">{s.reussies.map((r) => r.label).join(' · ')}</p>
        </div>
      )}

      {s.etapes.length > 0 ? (
        <>
          <div className="flex flex-col gap-2">
            <p className="text-[15px] font-semibold text-ink">{phraseDuPlan(s.etapes)}</p>
            <ol className="flex flex-col gap-2">
              {s.etapes.map((e, i) => (
                <li key={e.skill.id} className="flex flex-col gap-0.5 rounded-[12px] border border-line px-3.5 py-2.5">
                  <span className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-[15px] font-semibold text-ink">
                      {i + 1}. {e.skill.label} <span className="font-normal text-ink-muted">({classeEnClair(e.skill.school_level)})</span>
                    </span>
                    <Link to={`/exercice/${e.skill.id}`} className="text-[14px] font-semibold text-accent-700">
                      S’entraîner
                    </Link>
                  </span>
                  <span className="text-[14px] text-ink-subtle">
                    {e.pourquoi === 'racine'
                      ? `Elle bloque : ${e.debloque.map((d) => d.label).join(', ')}.`
                      : 'Ratée dans ce sujet.'}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex flex-col gap-1.5">
            <p className="text-[14px] font-bold text-ink-muted">Les prochaines semaines</p>
            <ul className="flex flex-col gap-1">
              {s.semaines.map((sem, i) => (
                <li key={i} className="text-[14px] text-ink">
                  <strong>Semaine {i + 1}</strong> : {sem.map((x) => x.label).join(', ')}
                </li>
              ))}
            </ul>
          </div>

          {etat === 'accepte' ? (
            <Notice tone="mastered">C’est dans ton planning : Go commence par {s.etapes[0].skill.label} dès ta prochaine séance.</Notice>
          ) : (
            <div className="flex flex-col gap-2 rounded-[12px] bg-accent-50 px-4 py-3">
              <p className="text-[15px] font-semibold text-ink">Es-tu d’accord avec ce plan ?</p>
              <Button disabled={etat === 'envoi'} onClick={() => void accepter()} className="self-start">
                {etat === 'envoi' ? 'Un instant…' : 'D’accord, je le mets dans mon planning'}
              </Button>
              {session.planRevision && !dejaAccepte && (
                <p className="text-[14px] text-ink-subtle">Il remplacera le plan que tu suis déjà.</p>
              )}
              {typeof etat === 'object' && <p className="text-[14px] font-semibold text-wrong-600">{etat.erreur}</p>}
            </div>
          )}
        </>
      ) : (
        <p className="text-[15px] text-mastered-700">Rien à reprendre : tout est juste dans ce sujet.</p>
      )}
    </Card>
  )
}
