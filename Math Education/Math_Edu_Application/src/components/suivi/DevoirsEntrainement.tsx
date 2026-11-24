import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { repository, RepositoryError } from '@/data'
import { entrainementsPour, etatDevoirSujet, jourLocal } from '@/lib/devoirs'
import { formatDateLong } from '@/lib/format'
import type { SujetAttempt, SujetResume } from '@/lib/sujet'
import { Button } from '@/components/ui/Button'
import { Field, Select, TextInput } from '@/components/ui/Field'
import type { DevoirSujet } from '@/types/domain'

// Devoirs d'entrainement (R9, P4, migration 0049) : un devoir blanc ou un sujet
// de brevet a faire avant une date. Le professeur d'un suivi actif le donne ;
// l'eleve le voit avec un lien vers le sujet, « fait » des qu'il l'a rendu en
// entier ; le parent le voit aussi. A part des devoirs de competence, qui
// pilotent le plan du jour.

const dateDe = (jour: string) => formatDateLong(`${jour}T12:00:00`)
const dansUneSemaine = () => {
  const d = new Date()
  d.setDate(d.getDate() + 7)
  return jourLocal(d)
}

/** Les sujets publies, pour les titres et le choix du professeur ; vide si la lecture echoue. */
function useSujets(): SujetResume[] {
  const [sujets, setSujets] = useState<SujetResume[]>([])
  useEffect(() => {
    let annule = false
    repository
      .getSujets()
      .then((s) => !annule && setSujets(s))
      .catch(() => undefined)
    return () => {
      annule = true
    }
  }, [])
  return sujets
}

/** Cote professeur, dans la carte de suivi : la liste et le formulaire (suivi actif seulement). */
export function DevoirsEntrainementProf({ eleveId, prenom, niveau, actif }: { eleveId: string; prenom: string; niveau: string | null; actif: boolean }) {
  const sujets = useSujets()
  const [devoirs, setDevoirs] = useState<DevoirSujet[]>([])
  const [sujetId, setSujetId] = useState('')
  const [echeance, setEcheance] = useState(dansUneSemaine())
  const [enCours, setEnCours] = useState(false)
  const [retour, setRetour] = useState<{ ok: boolean; texte: string } | null>(null)
  const aujourdhui = jourLocal()
  const choix = useMemo(() => entrainementsPour(sujets, niveau), [sujets, niveau])
  const titre = (id: string) => sujets.find((s) => s.id === id)?.titre ?? id

  useEffect(() => {
    let annule = false
    repository
      .getDevoirsSujetsEleve(eleveId)
      .then((d) => !annule && setDevoirs(d))
      .catch(() => !annule && setRetour({ ok: false, texte: 'Les devoirs d’entraînement n’ont pas pu être lus.' }))
    return () => {
      annule = true
    }
  }, [eleveId])

  async function donner() {
    setEnCours(true)
    setRetour(null)
    try {
      const d = await repository.donnerDevoirSujet(eleveId, sujetId, echeance)
      setDevoirs((l) => [...l.filter((x) => x.id !== d.id), d].sort((a, b) => a.echeance.localeCompare(b.echeance)))
      setSujetId('')
      setRetour({ ok: true, texte: `Entraînement donné à ${prenom}.` })
    } catch (cause) {
      setRetour({ ok: false, texte: cause instanceof RepositoryError ? cause.message : 'Le devoir n’a pas pu être donné. Réessaie.' })
    } finally {
      setEnCours(false)
    }
  }

  if (!actif && devoirs.length === 0) return null
  return (
    <section aria-label="Entraînements donnés" className="mb-5 border-t border-divider pt-4">
      <p className="mb-2 text-[14px] font-semibold text-ink-soft">Entraînements (devoir blanc, sujet de brevet)</p>
      {devoirs.length > 0 && (
        <ul className="mb-2 flex flex-col gap-1.5">
          {devoirs.map((d) => (
            <li key={d.id} className="text-[14px] text-ink">
              {titre(d.sujet_id)} · pour le {dateDe(d.echeance)}
              {d.echeance < aujourdhui && <span className="text-progress-700"> (échéance passée)</span>}
            </li>
          ))}
        </ul>
      )}
      {actif && choix.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_170px_auto] sm:items-end">
          <Field label="Sujet" htmlFor="entrainement-sujet">
            <Select id="entrainement-sujet" value={sujetId} onChange={(e) => setSujetId(e.target.value)}>
              <option value="">Choisir…</option>
              {choix.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.titre}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Pour le" htmlFor="entrainement-echeance">
            <TextInput id="entrainement-echeance" type="date" min={aujourdhui} value={echeance} onChange={(e) => setEcheance(e.target.value)} />
          </Field>
          <Button disabled={enCours || !sujetId || echeance < aujourdhui} onClick={() => void donner()}>
            Donner
          </Button>
        </div>
      )}
      {retour && <p className={`mt-2 text-[14px] ${retour.ok ? 'text-mastered-700' : 'text-progress-700'}`}>{retour.texte}</p>}
    </section>
  )
}

/** Cote eleve et parent : les entrainements a faire, avec le lien vers le sujet (eleve) ; rien s'il n'y en a pas. */
export function DevoirsEntrainement({ eleveId, pour, className }: { eleveId: string; pour: 'eleve' | 'parent'; className?: string }) {
  const sujets = useSujets()
  const [devoirs, setDevoirs] = useState<DevoirSujet[]>([])
  const [passages, setPassages] = useState<SujetAttempt[]>([])
  const aujourdhui = jourLocal()

  useEffect(() => {
    let annule = false
    repository
      .getDevoirsSujetsEleve(eleveId)
      .then((d) => !annule && setDevoirs(d))
      .catch(() => undefined)
    // Ses propres passages : l'eleve sait ce qu'il a rendu ; le parent voit l'echeance.
    if (pour === 'eleve') {
      repository
        .getMesPassagesSujets()
        .then((p) => !annule && setPassages(p))
        .catch(() => undefined)
    }
    return () => {
      annule = true
    }
  }, [eleveId, pour])

  if (devoirs.length === 0) return null
  return (
    <section aria-label="Entraînements à faire" className={`rounded-panel border border-line bg-surface px-4 py-3.5 ${className ?? ''}`}>
      <h2 className="mb-2 text-[16px] font-semibold text-ink">Entraînements donnés par {pour === 'eleve' ? 'ton' : 'son'} professeur</h2>
      <ul className="flex flex-col gap-2">
        {devoirs.map((d) => {
          const etat = pour === 'eleve' ? etatDevoirSujet(d, passages, aujourdhui) : d.echeance < aujourdhui ? 'en_retard' : 'a_faire'
          const titre = sujets.find((s) => s.id === d.sujet_id)?.titre ?? 'Sujet'
          return (
            <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="flex-1 text-[15px] text-ink">
                {titre}
                <span className={etat === 'fait' ? 'text-mastered-700' : etat === 'en_retard' ? 'text-progress-700' : 'text-ink-muted'}>
                  {' '}
                  · {etat === 'fait' ? 'Fait' : etat === 'en_retard' ? `En retard (pour le ${dateDe(d.echeance)})` : `Pour le ${dateDe(d.echeance)}`}
                </span>
              </span>
              {pour === 'eleve' && etat !== 'fait' && (
                <Link to={`/sujet/${d.sujet_id}`} className="flex h-11 items-center rounded-btn bg-accent px-3.5 text-[14px] font-bold text-on-accent">
                  Ouvrir le sujet
                </Link>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
