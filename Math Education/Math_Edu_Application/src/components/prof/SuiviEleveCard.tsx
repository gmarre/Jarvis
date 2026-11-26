import { useEffect, useMemo, useState } from 'react'

import { domains, getSkill, levelRank } from '@/content'
import { repository, RepositoryError } from '@/data'
import { Button } from '@/components/ui/Button'
import { Card, CardTitle } from '@/components/ui/Card'
import { Field, Select, TextInput } from '@/components/ui/Field'
import { DevoirsEntrainementProf } from '@/components/suivi/DevoirsEntrainement'
import { Notice } from '@/components/ui/Misc'
import { isCleared, isExercisable, type ProgressMap } from '@/lib/dag'
import { etatDevoir, jourLocal } from '@/lib/devoirs'
import { classeEnClair, formatDateLong } from '@/lib/format'
import type { SchoolLevel } from '@/types/content'
import type { Devoir, NoteProf, ObjectifPeriode } from '@/types/domain'

// Devoirs, objectif de periode et note privee d'un eleve suivi, cote
// professeur (sprint C2, migration 0027). Les formulaires n'existent que pour
// un suivi actif : la base refuserait toute ecriture sinon. Apres la fin du
// suivi, le prof relit ce qu'il avait donne et sa note, sans plus rien ecrire.

interface Props {
  eleveId: string
  prenom: string
  niveau: SchoolLevel | null
  /** Le suivi est actif et porte un mentorat actif (0053) : le prof peut ecrire. */
  actif: boolean
  /** Suivi actif sans mentorat : la phrase dit pourquoi rien ne s'ecrit. */
  sansMentorat?: boolean
  /** Progression partagee par l'eleve, ou null : sert a dire si un devoir est fait. */
  progress: ProgressMap | null
}

const dansUneSemaine = () => {
  const d = new Date()
  d.setDate(d.getDate() + 7)
  return jourLocal(d)
}
const dateDe = (jour: string) => formatDateLong(`${jour}T12:00:00`)

export function SuiviEleveCard({ eleveId, prenom, niveau, actif, sansMentorat = false, progress }: Props) {
  const [devoirs, setDevoirs] = useState<Devoir[]>([])
  const [objectif, setObjectif] = useState<ObjectifPeriode | null>(null)
  const [note, setNote] = useState<NoteProf | null>(null)
  const [skillId, setSkillId] = useState('')
  const [echeance, setEcheance] = useState(dansUneSemaine())
  const [texteObjectif, setTexteObjectif] = useState('')
  const [echeanceObjectif, setEcheanceObjectif] = useState(dansUneSemaine())
  const [texteNote, setTexteNote] = useState('')
  const [enCours, setEnCours] = useState(false)
  const [retour, setRetour] = useState<{ ton: 'mastered' | 'progress'; texte: string } | null>(null)

  useEffect(() => {
    let annule = false
    Promise.all([repository.getDevoirsEleve(eleveId), repository.getObjectifsEleve(eleveId), repository.getNoteProf(eleveId)])
      .then(([d, o, n]) => {
        if (annule) return
        setDevoirs(d)
        // Un objectif par prof et par eleve : celui de ce prof, s'il existe.
        setObjectif(o[0] ?? null)
        setNote(n)
        setTexteNote(n?.texte ?? '')
      })
      .catch((cause) => {
        if (!annule) setRetour({ ton: 'progress', texte: cause instanceof RepositoryError ? cause.message : 'Le suivi n’a pas pu être lu.' })
      })
    return () => {
      annule = true
    }
  }, [eleveId])

  // Competences proposees : celles de la classe de l'eleve et de la precedente,
  // qui ont des exercices ; par domaine.
  const choix = useMemo(() => {
    const rang = niveau ? levelRank(niveau) : 99
    return domains
      .map((d) => ({
        domaine: d,
        skills: d.skills.filter((s) => isExercisable(s.id) && levelRank(s.school_level) <= rang && levelRank(s.school_level) >= rang - 1),
      }))
      .filter((g) => g.skills.length > 0)
  }, [niveau])

  async function agir(action: () => Promise<void>, ok: string) {
    setEnCours(true)
    setRetour(null)
    try {
      await action()
      setRetour({ ton: 'mastered', texte: ok })
    } catch (cause) {
      setRetour({ ton: 'progress', texte: cause instanceof RepositoryError ? cause.message : 'L’enregistrement a échoué. Réessaie.' })
    } finally {
      setEnCours(false)
    }
  }

  const aujourdhui = jourLocal()

  return (
    <Card className="mt-5">
      <CardTitle>Suivi de {prenom}</CardTitle>
      {!actif && (
        <p className="mb-3 text-[14px] text-ink-subtle">
          {sansMentorat
            ? `Devoirs, objectifs et note privée s’ouvrent avec un mentorat : propose-le à ${prenom} plus bas. Tu relis ce que tu avais donné.`
            : 'Le suivi est terminé : tu relis ce que tu avais donné, sans pouvoir le modifier.'}
        </p>
      )}

      <section className="mb-5">
        <p className="mb-2 text-[14px] font-semibold text-ink-soft">Devoirs</p>
        {devoirs.length === 0 ? (
          <p className="text-[14px] text-ink-subtle">Aucun devoir.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {devoirs.map((d) => {
              const etat = etatDevoir(d, progress ? isCleared(progress, d.skill_id) : false, aujourdhui)
              return (
                <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 text-[14px]">
                  <span className="text-ink">
                    {getSkill(d.skill_id)?.label ?? d.skill_id} · pour le {dateDe(d.echeance)}
                    {progress && (
                      <span className="ml-2 text-[14px] font-semibold text-ink-subtle">
                        {etat === 'fait' ? 'fait' : etat === 'en_retard' ? 'en retard' : 'à faire'}
                      </span>
                    )}
                  </span>
                  {actif && (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={enCours}
                      onClick={() =>
                        void agir(async () => {
                          await repository.retirerDevoir(d.id)
                          setDevoirs((l) => l.filter((x) => x.id !== d.id))
                        }, 'Devoir retiré.')
                      }
                    >
                      Retirer
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
        {actif && (
          <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_170px_auto] sm:items-end">
            <Field label="Compétence" htmlFor="devoir-competence">
              <Select id="devoir-competence" value={skillId} onChange={(e) => setSkillId(e.target.value)}>
                <option value="">Choisir…</option>
                {choix.map((g) => (
                  <optgroup key={g.domaine.id} label={g.domaine.name}>
                    {g.skills.map((s) => (
                      <option key={s.id} value={s.id}>
                        {classeEnClair(s.school_level)} · {s.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </Select>
            </Field>
            <Field label="Pour le" htmlFor="devoir-echeance">
              <TextInput id="devoir-echeance" type="date" min={aujourdhui} value={echeance} onChange={(e) => setEcheance(e.target.value)} />
            </Field>
            <Button
              disabled={enCours || !skillId || echeance < aujourdhui}
              onClick={() =>
                void agir(async () => {
                  const d = await repository.donnerDevoir(eleveId, skillId, echeance)
                  setDevoirs((l) => [...l.filter((x) => x.skill_id !== d.skill_id), d].sort((a, b) => a.echeance.localeCompare(b.echeance)))
                  setSkillId('')
                }, `Devoir donné à ${prenom}.`)
              }
            >
              Donner
            </Button>
          </div>
        )}
      </section>

      <DevoirsEntrainementProf eleveId={eleveId} prenom={prenom} niveau={niveau ?? null} actif={actif} />

      <section className="mb-5 border-t border-divider pt-4">
        <p className="mb-2 text-[14px] font-semibold text-ink-soft">Objectif de la période</p>
        {objectif ? (
          <p className="mb-2 text-[14px] text-ink">
            {objectif.texte} <span className="text-ink-subtle">· d’ici le {dateDe(objectif.echeance)}</span>
          </p>
        ) : (
          <p className="mb-2 text-[14px] text-ink-subtle">Aucun objectif fixé.</p>
        )}
        {actif && (
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_170px_auto] sm:items-end">
            <Field label={objectif ? 'Nouvel objectif (remplace le précédent)' : 'Objectif fixé ensemble'} htmlFor="objectif-texte">
              <TextInput id="objectif-texte" maxLength={200} value={texteObjectif} onChange={(e) => setTexteObjectif(e.target.value)} />
            </Field>
            <Field label="D’ici le" htmlFor="objectif-echeance">
              <TextInput id="objectif-echeance" type="date" min={aujourdhui} value={echeanceObjectif} onChange={(e) => setEcheanceObjectif(e.target.value)} />
            </Field>
            <Button
              disabled={enCours || texteObjectif.trim().length < 3}
              onClick={() =>
                void agir(async () => {
                  setObjectif(await repository.fixerObjectif(eleveId, texteObjectif, echeanceObjectif))
                  setTexteObjectif('')
                }, `Objectif enregistré : ${prenom} et son parent le voient.`)
              }
            >
              Enregistrer
            </Button>
          </div>
        )}
      </section>

      <section className="border-t border-divider pt-4">
        <p className="mb-1 text-[14px] font-semibold text-ink-soft">Note privée</p>
        <p className="mb-2 text-[14px] text-ink-faint">Toi seul la lis : ni {prenom}, ni son parent, ni un autre professeur.</p>
        {actif ? (
          <>
            <textarea
              aria-label="Note privée"
              maxLength={2000}
              rows={4}
              value={texteNote}
              onChange={(e) => setTexteNote(e.target.value)}
              className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[14px] text-ink"
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[14px] text-ink-faint">
                {note ? `Enregistrée le ${formatDateLong(note.modifie_le)}.` : 'Pas encore enregistrée.'}
              </span>
              <Button
                size="sm"
                disabled={enCours || texteNote === (note?.texte ?? '')}
                onClick={() => void agir(async () => setNote(await repository.enregistrerNoteProf(eleveId, texteNote)), 'Note enregistrée.')}
              >
                Enregistrer la note
              </Button>
            </div>
          </>
        ) : (
          <p className="whitespace-pre-line text-[14px] text-ink">{note?.texte || 'Aucune note.'}</p>
        )}
      </section>

      {retour && (
        <Notice tone={retour.ton} className="mt-4">
          {retour.texte}
        </Notice>
      )}
    </Card>
  )
}
