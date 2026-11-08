import { useState } from 'react'

import { cn } from '@/lib/cn'
import { useAuthenticatedSession } from '@/state/session'
import type { ControlePrevu, Ressenti } from '@/types/domain'

// Le lendemain d'un controle (refonte du 8 novembre 2026, maquette
// Tel-06-lendemain.dc.html, decision de Gauthier) : « Comment s'est passé ton
// contrôle ? », bien, moyen ou difficile, et la note si l'eleve le veut. Le
// parent et le professeur qui le suit le voient ; Profil le garde. La question
// prend la place du bandeau revision jusqu'a la reponse.

const RESSENTIS: { valeur: Ressenti; libelle: string }[] = [
  { valeur: 'bien', libelle: 'Bien' },
  { valeur: 'moyen', libelle: 'Moyen' },
  { valeur: 'difficile', libelle: 'Difficile' },
]

export function QuestionLendemain({ controle, nom }: { controle: ControlePrevu; nom: string }) {
  const { noterControle } = useAuthenticatedSession()
  const [choisi, setChoisi] = useState<Ressenti | null>(null)
  const [avecNote, setAvecNote] = useState(false)
  const [note, setNote] = useState('')
  const [sur, setSur] = useState('20')
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [noteGardee, setNoteGardee] = useState(false)

  const envoyer = async (ressenti: Ressenti, n: number | null, s: number | null) => {
    setEnvoi(true)
    setErreur(null)
    try {
      await noterControle(controle.id, ressenti, n, s)
      return true
    } catch (cause) {
      setErreur(cause instanceof Error ? cause.message : 'Ta réponse n’a pas pu être enregistrée.')
      return false
    } finally {
      setEnvoi(false)
    }
  }

  const choisir = async (r: Ressenti) => {
    setChoisi(r)
    await envoyer(r, null, null)
  }

  const valeurNote = Number(note.replace(',', '.'))
  const valeurSur = Number(sur)
  const noteValide = note !== '' && Number.isFinite(valeurNote) && valeurSur >= 5 && valeurSur <= 100 && valeurNote >= 0 && valeurNote <= valeurSur

  return (
    <section aria-label="Mon contrôle d’hier" className="flex flex-col gap-2.5 rounded-panel border-2 border-accent bg-surface p-3.5">
      <h2 className="text-[16px] font-semibold leading-[21px] text-ink">Comment s’est passé ton contrôle de {nom} ?</h2>
      <div className="flex gap-2">
        {RESSENTIS.map((r) => (
          <button
            key={r.valeur}
            type="button"
            aria-pressed={choisi === r.valeur}
            disabled={envoi}
            onClick={() => void choisir(r.valeur)}
            className={cn(
              'h-11 flex-1 rounded-btn text-[14px] font-semibold',
              choisi === r.valeur ? 'border-2 border-accent bg-accent text-on-accent' : 'border border-locked-200 bg-surface text-ink',
            )}
          >
            {r.libelle}
          </button>
        ))}
      </div>
      {erreur && (
        <p role="alert" className="text-[13px] font-medium text-wrong">
          {erreur}
        </p>
      )}
      {choisi && !erreur && !avecNote && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] text-ink-muted">{noteGardee ? 'Note gardée. Merci !' : 'Merci. Ton parent et ton prof le verront.'}</span>
          {!noteGardee && (
            <button
              type="button"
              onClick={() => setAvecNote(true)}
              className="h-11 shrink-0 rounded-btn border border-accent-200 bg-surface px-3 text-[13px] font-semibold text-accent-700"
            >
              Ajouter ma note
            </button>
          )}
        </div>
      )}
      {choisi && avecNote && (
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-[12px] text-ink-muted">
            Ma note
            <input
              inputMode="decimal"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="h-11 w-20 rounded-btn border border-line px-2 text-[16px] text-ink"
            />
          </label>
          <label className="flex flex-col gap-1 text-[12px] text-ink-muted">
            sur
            <input
              inputMode="numeric"
              value={sur}
              onChange={(e) => setSur(e.target.value)}
              className="h-11 w-16 rounded-btn border border-line px-2 text-[16px] text-ink"
            />
          </label>
          <button
            type="button"
            disabled={!noteValide || envoi}
            onClick={async () => {
              if (await envoyer(choisi, valeurNote, valeurSur)) {
                setAvecNote(false)
                setNoteGardee(true)
              }
            }}
            className="h-11 rounded-btn bg-accent px-4 text-[14px] font-bold text-on-accent disabled:opacity-50"
          >
            Garder ma note
          </button>
        </div>
      )}
    </section>
  )
}

/** Le controle d'hier (ou des 7 derniers jours) qui attend son ressenti, le plus recent. */
export function controleSansRessenti(controles: ControlePrevu[], aujourdhui: string, ilYA7Jours: string): ControlePrevu | null {
  return (
    controles
      .filter((c) => c.date_controle < aujourdhui && c.date_controle >= ilYA7Jours && !c.ressenti)
      .sort((a, b) => b.date_controle.localeCompare(a.date_controle))[0] ?? null
  )
}
