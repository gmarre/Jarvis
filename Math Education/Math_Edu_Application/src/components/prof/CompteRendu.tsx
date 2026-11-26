import { useEffect, useState } from 'react'

import { repository, RepositoryError } from '@/data'
import { formatDateShort, formatHour, formatWeekday } from '@/lib/format'
import { Button } from '@/components/ui/Button'
import { useAuthenticatedSession } from '@/state/session'
import type { AvailabilitySlot, CompteRendu } from '@/types/domain'

// Compte rendu de cours (R9, P3, migration 0049). Le professeur l'ecrit une fois
// le cours commence : ce qui a ete travaille, ce qui est a revoir, le devoir.
// L'eleve inscrit et son parent le lisent. Trois lignes, pas un rapport : c'est
// la trace que la famille attend apres un cours.

const LIMITE = 600

function quand(slot: Pick<AvailabilitySlot, 'start_at'>): string {
  return `${formatWeekday(slot.start_at)} ${formatDateShort(slot.start_at)}, ${formatHour(slot.start_at)}`
}

const CHAMP =
  'min-h-[72px] w-full rounded-[12px] border border-line bg-surface px-3 py-2 text-[15px] text-ink focus:border-accent focus:shadow-focus focus:outline-none'

/** Le formulaire du professeur, pour un cours commence sans compte rendu. */
export function FormulaireCompteRendu({ slot, onEcrit }: { slot: AvailabilitySlot; onEcrit: (cr: CompteRendu) => void }) {
  const [ouvert, setOuvert] = useState(false)
  const [travaille, setTravaille] = useState('')
  const [aRevoir, setARevoir] = useState('')
  const [devoir, setDevoir] = useState('')
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  // Retours du 25 novembre 2026 (C3, P2) : un mot pour chaque inscrit, que lui
  // et son parent seuls liront (0053).
  const [inscrits, setInscrits] = useState<{ eleve_id: string; prenom: string }[]>([])
  const [mots, setMots] = useState<Record<string, string>>({})
  useEffect(() => {
    if (!ouvert) return
    let actif = true
    repository
      .getInscrits(slot.id)
      .then((l) => actif && setInscrits(l.map((i) => ({ eleve_id: i.eleve_id, prenom: i.prenom }))))
      .catch(() => undefined)
    return () => {
      actif = false
    }
  }, [ouvert, slot.id])

  if (!ouvert) {
    return (
      <li className="flex items-center gap-3 rounded-[12px] border border-line px-3 py-2">
        <span className="flex-1 text-[15px] text-ink">Cours du {quand(slot)}</span>
        <Button size="sm" onClick={() => setOuvert(true)}>
          Écrire
        </Button>
      </li>
    )
  }

  async function enregistrer() {
    setEnCours(true)
    setErreur(null)
    try {
      const cr = await repository.enregistrerCompteRendu(slot.id, {
        travaille: travaille.trim(),
        a_revoir: aRevoir.trim() || null,
        devoir: devoir.trim() || null,
      })
      for (const i of inscrits) {
        const mot = (mots[i.eleve_id] ?? '').trim()
        if (mot) await repository.ecrireMotEleve(slot.id, i.eleve_id, mot)
      }
      onEcrit(cr)
    } catch (cause) {
      // Jamais d'echec silencieux : le texte reste dans le formulaire.
      setErreur(cause instanceof RepositoryError ? cause.message : 'Le compte rendu n’a pas pu être enregistré. Réessaie.')
    } finally {
      setEnCours(false)
    }
  }

  return (
    <li className="flex flex-col gap-2.5 rounded-[12px] border-2 border-accent-200 px-3 py-3">
      <span className="text-[15px] font-semibold text-ink">Cours du {quand(slot)}</span>
      <label className="flex flex-col gap-1 text-[14px] font-semibold text-ink-soft">
        Ce que vous avez travaillé
        <textarea className={CHAMP} maxLength={LIMITE} value={travaille} onChange={(e) => setTravaille(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-[14px] font-semibold text-ink-soft">
        À revoir (facultatif)
        <textarea className={CHAMP} maxLength={LIMITE} value={aRevoir} onChange={(e) => setARevoir(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-[14px] font-semibold text-ink-soft">
        Le devoir (facultatif)
        <textarea className={CHAMP} maxLength={LIMITE} value={devoir} onChange={(e) => setDevoir(e.target.value)} />
      </label>
      <p className="text-[14px] text-ink-muted">Les élèves inscrits et leurs parents le liront.</p>
      {inscrits.map((i) => (
        <label key={i.eleve_id} className="flex flex-col gap-1 text-[14px] font-semibold text-ink-soft">
          Un mot pour {i.prenom || 'cet élève'} (facultatif : lui et son parent seuls le liront)
          <textarea
            className={CHAMP}
            maxLength={400}
            value={mots[i.eleve_id] ?? ''}
            onChange={(e) => setMots((m) => ({ ...m, [i.eleve_id]: e.target.value }))}
          />
        </label>
      ))}
      {erreur && (
        <p role="alert" className="text-[14px] font-medium text-wrong">
          {erreur}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="secondary" onClick={() => setOuvert(false)} disabled={enCours}>
          Plus tard
        </Button>
        <Button size="sm" onClick={() => void enregistrer()} disabled={enCours || travaille.trim() === ''}>
          {enCours ? 'Envoi…' : 'Envoyer le compte rendu'}
        </Button>
      </div>
    </li>
  )
}

/** Les comptes rendus recus, pour un eleve ou un parent : le plus recent d'abord. */
export function ComptesRendusRecus({
  comptes,
  slots,
  nomDuProf,
  mots = [],
  className,
}: {
  comptes: CompteRendu[]
  slots: AvailabilitySlot[]
  nomDuProf: (profId: string) => string
  /** Les mots personnels lisibles (0053) : celui de l'eleve, ou de ses enfants pour un parent. */
  mots?: { slot_id: string; eleve_id: string; mot: string }[]
  className?: string
}) {
  const lignes = comptes
    .map((c) => ({ c, slot: slots.find((s) => s.id === c.slot_id) }))
    .filter((x): x is { c: CompteRendu; slot: AvailabilitySlot } => Boolean(x.slot))
    .sort((a, b) => b.slot.start_at.localeCompare(a.slot.start_at))
    .slice(0, 5)
  if (lignes.length === 0) return null
  return (
    <section aria-label="Comptes rendus de cours" className={className}>
      <h2 className="mb-2.5 text-[16px] font-semibold text-ink">Comptes rendus de cours</h2>
      <ul className="flex flex-col gap-2.5">
        {lignes.map(({ c, slot }) => (
          <li key={c.slot_id} className="flex flex-col gap-1.5 rounded-panel border border-line bg-surface px-4 py-3">
            <span className="text-[14px] font-semibold text-ink-muted">
              {quand(slot)} · {nomDuProf(c.prof_id)}
            </span>
            <p className="text-[15px] text-ink">
              <span className="font-semibold">Travaillé : </span>
              {c.travaille}
            </p>
            {c.a_revoir && (
              <p className="text-[15px] text-ink">
                <span className="font-semibold">À revoir : </span>
                {c.a_revoir}
              </p>
            )}
            {c.devoir && (
              <p className="text-[15px] text-ink">
                <span className="font-semibold">Devoir : </span>
                {c.devoir}
              </p>
            )}
            {mots
              .filter((m) => m.slot_id === c.slot_id)
              .map((m) => (
                <p key={m.eleve_id} className="rounded-[10px] bg-accent-50 px-3 py-2 text-[15px] text-ink">
                  <span className="font-semibold text-accent-700">Le mot du professeur : </span>
                  {m.mot}
                </p>
              ))}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Pour l'eleve (/cours) et le parent : lit ses comptes rendus et les montre, rien s'il n'y en a pas. */
export function ComptesRendusDeMesCours({ className }: { className?: string }) {
  const { catalog } = useAuthenticatedSession()
  const [comptes, setComptes] = useState<CompteRendu[]>([])
  const [mots, setMots] = useState<{ slot_id: string; eleve_id: string; mot: string }[]>([])
  const [erreur, setErreur] = useState(false)
  useEffect(() => {
    let annule = false
    repository
      .getComptesRendus()
      .then((c) => !annule && setComptes(c))
      .catch(() => !annule && setErreur(true))
    repository
      .getMotsEleves()
      .then((m) => !annule && setMots(m))
      .catch(() => undefined)
    return () => {
      annule = true
    }
  }, [])
  if (erreur) return <p className={`text-[14px] text-progress-700 ${className ?? ''}`}>Les comptes rendus de cours n’ont pas pu être lus.</p>
  return (
    <ComptesRendusRecus
      className={className}
      comptes={comptes}
      slots={catalog.slots}
      nomDuProf={(id) => catalog.teachers.find((t) => t.id === id)?.nom_court ?? 'Ton professeur'}
      mots={mots}
    />
  )
}
