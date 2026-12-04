import { useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/Button'
import { repository, RepositoryError } from '@/data'
import { cn } from '@/lib/cn'
import { jourLocal } from '@/lib/devoirs'
import { semaineEnCours } from '@/lib/mentorat'
import type { AvanceeMentorat, Mentorat, VerdictMentorat } from '@/types/domain'

// Espace Mentorat v2, onglet « Cette semaine » (maquettes du 3 decembre 2026) :
// comment j'avance, mon ressenti avec mon mentor (decision de Gauthier : lu par
// le mentor et par le parent), une phrase facultative, et aux semaines 3, 6 et
// 9 mon avis avant le bilan. Un seul bouton plein, « Envoyer ». Chaque echec
// est dit (regle « jamais d'echec silencieux »).

const AVANCEES: { id: AvanceeMentorat; texte: string }[] = [
  { id: 'bien', texte: 'Ça avance' },
  { id: 'un_peu', texte: 'Un peu' },
  { id: 'bloque', texte: 'Je bloque' },
]

/** Quatre visages : la bouche dit l'humeur, la couleur la double (jamais seule). */
const VISAGES: { note: number; texte: string; bouche: string; couleur: string }[] = [
  { note: 1, texte: 'Pas bien', bouche: 'M8.5 16.5c1.8-1.8 5.2-1.8 7 0', couleur: 'stroke-wrong' },
  { note: 2, texte: 'Bof', bouche: 'M9 16h6', couleur: 'stroke-progress' },
  { note: 3, texte: 'Bien', bouche: 'M8.5 14.5c1.8 1.8 5.2 1.8 7 0', couleur: 'stroke-accent' },
  { note: 4, texte: 'Très bien', bouche: 'M7.5 13.5c2 3 7 3 9 0', couleur: 'stroke-mastered' },
]

const AVIS: { id: VerdictMentorat; texte: string }[] = [
  { id: 'atteint', texte: 'Atteint' },
  { id: 'en_partie', texte: 'En partie' },
  { id: 'pas_atteint', texte: 'Pas atteint' },
]

const CHAMP =
  'min-h-20 w-full rounded-xl border border-line bg-surface px-3 py-2 text-corps text-ink focus:border-accent focus:shadow-focus focus:outline-none'

function Choix({ choisi, onClick, children }: { choisi: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={choisi}
      onClick={onClick}
      className={cn(
        'flex min-h-btn-standard items-center justify-center rounded-xl border px-2 text-petit font-semibold transition-colors',
        choisi ? 'border-2 border-accent bg-accent-50 text-accent-700' : 'border-line bg-surface text-ink hover:bg-muted',
      )}
    >
      {children}
    </button>
  )
}

export function SemaineEleve({
  m,
  nomMentor,
  onQuestion,
  onChange,
}: {
  m: Mentorat
  nomMentor: string
  /** « J'ai une question » ouvre l'onglet Messages. */
  onQuestion: () => void
  onChange: () => void
}) {
  const semaine = semaineEnCours(m.debut, jourLocal())
  const ligne = m.semaines.find((s) => s.semaine === semaine)
  const [avancee, setAvancee] = useState<AvanceeMentorat | null>(ligne?.avancee ?? null)
  const [ressenti, setRessenti] = useState<number | null>(ligne?.ressenti ?? null)
  const [point, setPoint] = useState(ligne?.point ?? '')
  const [avis, setAvis] = useState<VerdictMentorat | null>(ligne?.avis_verdict ?? null)
  const [avisTexte, setAvisTexte] = useState(ligne?.avis_texte ?? '')
  const [enCours, setEnCours] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null)

  if (semaine === null) {
    return <p className="text-petit text-ink-muted">Les 9 semaines du mentorat sont passées.</p>
  }
  const semaineDeBilan = semaine === 3 || semaine === 6 || semaine === 9
  const rien = !avancee && !ressenti && !point.trim() && !avis

  async function envoyer() {
    setEnCours(true)
    setMessage(null)
    try {
      await repository.ecrireSemaineMentorat(m.id, {
        avancee: avancee ?? undefined,
        ressenti: ressenti ?? undefined,
        point: point.trim() || undefined,
        avis: semaineDeBilan ? (avis ?? undefined) : undefined,
        avisTexte: semaineDeBilan ? avisTexte.trim() || undefined : undefined,
      })
      setMessage({ ok: true, texte: `Envoyé à ${nomMentor}.` })
      onChange()
    } catch (cause) {
      setMessage({ ok: false, texte: cause instanceof RepositoryError ? cause.message : 'L’envoi a échoué. Réessaie.' })
    } finally {
      setEnCours(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {semaineDeBilan && (
        <section aria-label="Mon avis avant le bilan" className="flex flex-col gap-3 rounded-panel border-2 border-accent-200 bg-surface px-4 py-4">
          <h3 className="text-titre font-semibold text-ink">Bilan de la semaine {semaine} : selon toi, ton objectif est…</h3>
          <div className="grid grid-cols-3 gap-2">
            {AVIS.map((a) => (
              <Choix key={a.id} choisi={avis === a.id} onClick={() => setAvis(a.id)}>
                {a.texte}
              </Choix>
            ))}
          </div>
          <label htmlFor="avis-pourquoi" className="text-petit font-semibold text-ink">
            Pourquoi ? <span className="font-normal text-ink-muted">(une phrase)</span>
          </label>
          <textarea id="avis-pourquoi" className={CHAMP} maxLength={300} value={avisTexte} onChange={(e) => setAvisTexte(e.target.value)} />
          <p className="text-petit text-ink-muted">{nomMentor} le lit avant d’écrire le bilan.</p>
        </section>
      )}

      <section aria-label="Comment j’avance" className="flex flex-col gap-3 rounded-panel border border-line bg-surface px-4 py-4">
        <h3 className="text-titre font-semibold text-ink">Comment j’avance ?</h3>
        <div className="grid grid-cols-3 gap-2">
          {AVANCEES.map((a) => (
            <Choix key={a.id} choisi={avancee === a.id} onClick={() => setAvancee(a.id)}>
              {a.texte}
            </Choix>
          ))}
        </div>

        <h3 className="mt-2 text-titre font-semibold text-ink">Avec {nomMentor}, je me sens…</h3>
        <div className="grid grid-cols-4 gap-2">
          {VISAGES.map((v) => (
            <button
              key={v.note}
              type="button"
              aria-pressed={ressenti === v.note}
              onClick={() => setRessenti(v.note)}
              className={cn(
                'flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl border transition-colors',
                ressenti === v.note ? 'border-2 border-accent bg-accent-50' : 'border-line bg-surface hover:bg-muted',
              )}
            >
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" className={v.couleur} aria-hidden>
                <circle cx="12" cy="12" r="9.5" />
                <circle cx="9" cy="10" r="1" className="fill-current" />
                <circle cx="15" cy="10" r="1" className="fill-current" />
                <path d={v.bouche} />
              </svg>
              <span className="text-petit font-semibold text-ink-soft">{v.texte}</span>
            </button>
          ))}
        </div>
        <p className="text-petit text-ink-muted">{nomMentor} et ton parent voient ces deux réponses.</p>
      </section>

      <section aria-label="Une phrase pour mon mentor" className="flex flex-col gap-3 rounded-panel border border-line bg-surface px-4 py-4">
        <label htmlFor="phrase-mentor" className="text-titre font-semibold text-ink">
          Une phrase pour {nomMentor} <span className="text-petit font-normal text-ink-muted">(facultatif)</span>
        </label>
        <textarea
          id="phrase-mentor"
          className={CHAMP}
          maxLength={800}
          placeholder="Ce que j’ai fait, ce qui me bloque…"
          value={point}
          onChange={(e) => setPoint(e.target.value)}
        />
        <Button size="lg" fullWidth disabled={enCours || rien} onClick={() => void envoyer()}>
          {enCours ? 'Envoi…' : `Envoyer à ${nomMentor}`}
        </Button>
        <Button variant="secondary" fullWidth onClick={onQuestion}>
          J’ai une question
        </Button>
        {message && (
          <p role="status" className={cn('text-petit font-semibold', message.ok ? 'text-mastered-700' : 'text-wrong-600')}>
            {message.texte}
          </p>
        )}
      </section>
    </div>
  )
}
