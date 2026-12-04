import { useEffect, useState, type ReactNode } from 'react'

import { getSkill } from '@/content'
import { Button } from '@/components/ui/Button'
import { repository, RepositoryError } from '@/data'
import { cn } from '@/lib/cn'
import type { ProgressMap } from '@/lib/dag'
import { formatDateLong } from '@/lib/format'
import { avancementObjectif, notionsDe, verdictPropose } from '@/lib/mentorat'
import type { BilanMentorat, Mentorat, RaisonBilan, SemaineMentorat, SuiteBilan, VerdictMentorat } from '@/types/domain'

// Espace Mentorat v2, le bilan structure (lot 4, 3 decembre 2026) : aux semaines
// 3, 6 et 9, un verdict par objectif (Racine en propose un d'apres
// l'avancement, le mentor tranche), les raisons cochees dans une liste fixe
// (elles se comptent d'un mentorat a l'autre), la suite decidee, et un texte.
// L'eleve, le mentor et le parent lisent la meme carte. « Et sinon, pourquoi,
// et on se remet en cause » (Gauthier, 3 decembre 2026).

const LIBELLE_VERDICT: Record<VerdictMentorat, string> = {
  atteint: 'Atteint',
  en_partie: 'En partie',
  pas_atteint: 'Pas atteint',
}

const STYLE_VERDICT: Record<VerdictMentorat, string> = {
  atteint: 'bg-mastered-50 text-mastered-700',
  en_partie: 'bg-progress-50 text-progress-900',
  pas_atteint: 'bg-wrong-50 text-wrong-600',
}

const LIBELLE_RAISON: Record<RaisonBilan, string> = {
  classe_ancienne: 'Une notion d’une classe plus ancienne bloquait',
  moins_de_temps: 'Moins de temps certaines semaines',
  trop_difficile: 'Notion trop difficile pour l’instant',
  pas_assez_exercices: 'Pas assez d’exercices faits',
  objectif_trop_large: 'Objectif trop large',
  autre: 'Autre raison',
}

const LIBELLE_SUITE: Record<SuiteBilan, string> = {
  garder: 'On garde l’objectif 3 semaines de plus',
  passer: 'On passe à l’objectif suivant',
  reduire: 'On réduit l’objectif',
  rythme: 'On change le rythme de travail',
}

const LIBELLE_AVANCEE = { bien: 'Ça avance', un_peu: 'Un peu', bloque: 'Je bloque' } as const
const LIBELLE_RESSENTI = ['', 'Pas bien', 'Bof', 'Bien', 'Très bien'] as const

const titreObjectif = (m: Pick<Mentorat, 'objectifs'>, rang: string) => {
  const o = m.objectifs.find((x) => String(x.rang) === rang)
  return o?.titre ?? getSkill(o?.skill_id ?? '')?.label ?? o?.texte ?? `Objectif ${rang}`
}

/** Ce que l'eleve a dit de sa semaine : lu par le mentor et le parent (decision du 3 decembre 2026). */
export function ResumeSemaine({ s }: { s: Pick<SemaineMentorat, 'avancee' | 'ressenti'> }) {
  if (!s.avancee && !s.ressenti) return null
  return (
    <p className="flex flex-wrap gap-x-3 text-petit text-ink-muted">
      {s.avancee && <span>Avancée : {LIBELLE_AVANCEE[s.avancee]}</span>}
      {s.ressenti ? <span>Ressenti avec le mentor : {LIBELLE_RESSENTI[s.ressenti]}</span> : null}
    </p>
  )
}

/** Un bilan, tel que tout le monde le lit. Un bilan d'avant 0056 n'a que son texte. */
export function CarteBilan({ b, m }: { b: BilanMentorat; m: Pick<Mentorat, 'objectifs'> }) {
  const verdicts = Object.entries(b.verdicts ?? {}).sort(([a], [c]) => Number(a) - Number(c))
  return (
    <article aria-label={`Bilan de la semaine ${b.semaine}`} className="flex flex-col gap-2.5 rounded-xl border border-line bg-surface px-3 py-3">
      <span className="text-petit font-semibold text-ink-muted">
        Bilan de la semaine {b.semaine} · {formatDateLong(b.ecrit_le)}
      </span>
      {verdicts.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {verdicts.map(([rang, v]) => (
            <li key={rang} className="flex min-h-11 items-center justify-between gap-2">
              <span className="min-w-0 flex-1 truncate text-corps font-semibold text-ink">{titreObjectif(m, rang)}</span>
              {b.avancements?.[rang] !== undefined && <span className="text-petit text-ink-muted">{b.avancements[rang]} %</span>}
              <span className={cn('inline-flex h-7 shrink-0 items-center rounded-full px-2.5 text-petit font-semibold', STYLE_VERDICT[v])}>
                {LIBELLE_VERDICT[v]}
              </span>
            </li>
          ))}
        </ul>
      )}
      {b.raisons && b.raisons.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {b.raisons.map((r) => (
            <span key={r} className="inline-flex min-h-7 items-center rounded-full bg-muted px-2.5 text-petit text-ink-soft">
              {LIBELLE_RAISON[r]}
            </span>
          ))}
        </div>
      )}
      <p className="whitespace-pre-line text-corps text-ink">{b.texte}</p>
      {b.suite && <p className="text-petit font-semibold text-accent-700">Ce qu’on change : {LIBELLE_SUITE[b.suite]}.</p>}
    </article>
  )
}

function Choix({ choisi, onClick, children }: { choisi: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={choisi}
      onClick={onClick}
      className={cn(
        'flex min-h-btn-compact items-center justify-center rounded-xl border px-2 text-petit font-semibold',
        choisi ? 'border-2 border-accent bg-accent-50 text-accent-700' : 'border-line bg-surface text-ink hover:bg-muted',
      )}
    >
      {children}
    </button>
  )
}

/** Le mentor ecrit le bilan d'une semaine 3, 6 ou 9, avec l'avis de l'eleve sous les yeux. */
export function BilanAEcrire({ m, semaine, onChange }: { m: Mentorat; semaine: 3 | 6 | 9; onChange: () => void }) {
  const [progres, setProgres] = useState<ProgressMap | null>(null)
  const [verdicts, setVerdicts] = useState<Record<string, VerdictMentorat>>({})
  const [raisons, setRaisons] = useState<RaisonBilan[]>([])
  const [suite, setSuite] = useState<SuiteBilan | null>(null)
  const [texte, setTexte] = useState('')
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const concrets = m.objectifs.filter((o) => notionsDe(o).length > 0).sort((a, b) => a.rang - b.rang)
  const avis = m.semaines.find((s) => s.semaine === semaine)

  useEffect(() => {
    let annule = false
    repository
      .getProgressionEleve(m.eleve_id)
      .then((p) => {
        if (annule) return
        const map = p ?? {}
        setProgres(map)
        // Racine propose, le mentor tranche.
        setVerdicts(Object.fromEntries(concrets.map((o) => [String(o.rang), verdictPropose(avancementObjectif(notionsDe(o), map))])))
      })
      .catch(() => !annule && setErreur('La progression de l’élève n’a pas pu être lue.'))
    return () => {
      annule = true
    }
    // concrets derive de m : relire quand le mentorat change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m.eleve_id, m.objectifs])

  async function envoyer() {
    if (!progres) return
    setEnCours(true)
    setErreur(null)
    try {
      await repository.ecrireBilanStructure(m.id, semaine, {
        texte: texte.trim(),
        verdicts,
        raisons,
        suite,
        avancements: Object.fromEntries(concrets.map((o) => [String(o.rang), avancementObjectif(notionsDe(o), progres)])),
      })
      onChange()
    } catch (cause) {
      setErreur(cause instanceof RepositoryError ? cause.message : 'Le bilan n’est pas parti. Réessaie.')
    } finally {
      setEnCours(false)
    }
  }

  return (
    <section aria-label={`Bilan de la semaine ${semaine} à écrire`} className="flex flex-col gap-3 rounded-xl border-2 border-accent-200 bg-surface px-3 py-3">
      <h4 className="text-titre font-semibold text-ink">Le bilan de la semaine {semaine} est à écrire</h4>
      {avis?.avis_verdict ? (
        <p className="rounded-xl bg-muted px-3 py-2 text-petit text-ink">
          <strong>L’avis de l’élève :</strong> {LIBELLE_VERDICT[avis.avis_verdict]}
          {avis.avis_texte ? ` : « ${avis.avis_texte} »` : ''}
        </p>
      ) : (
        <p className="text-petit text-ink-muted">L’élève n’a pas encore donné son avis.</p>
      )}

      {progres &&
        concrets.map((o) => {
          const pct = avancementObjectif(notionsDe(o), progres)
          const cle = String(o.rang)
          return (
            <div key={o.rang} className="flex flex-col gap-1.5">
              <p className="text-petit font-semibold text-ink">
                {o.titre ?? `Objectif ${o.rang}`} · {pct} % avancé
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(['atteint', 'en_partie', 'pas_atteint'] as const).map((v) => (
                  <Choix key={v} choisi={verdicts[cle] === v} onClick={() => setVerdicts((x) => ({ ...x, [cle]: v }))}>
                    {LIBELLE_VERDICT[v]}
                  </Choix>
                ))}
              </div>
            </div>
          )
        })}

      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-petit font-semibold text-ink">Pourquoi ? (plusieurs choix possibles)</legend>
        {(Object.keys(LIBELLE_RAISON) as RaisonBilan[]).map((r) => (
          <label key={r} className="flex min-h-11 items-center gap-2 text-petit text-ink">
            <input
              type="checkbox"
              className="h-5 w-5 accent-accent"
              checked={raisons.includes(r)}
              onChange={() => setRaisons((l) => (l.includes(r) ? l.filter((x) => x !== r) : [...l, r]))}
            />
            {LIBELLE_RAISON[r]}
          </label>
        ))}
      </fieldset>

      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-petit font-semibold text-ink">Ce qu’on change</legend>
        {(Object.keys(LIBELLE_SUITE) as SuiteBilan[]).map((s) => (
          <label key={s} className="flex min-h-11 items-center gap-2 text-petit text-ink">
            <input type="radio" name={`suite-${m.id}-${semaine}`} className="h-5 w-5 accent-accent" checked={suite === s} onChange={() => setSuite(s)} />
            {LIBELLE_SUITE[s]}
          </label>
        ))}
      </fieldset>

      <label htmlFor={`bilan-texte-${m.id}`} className="text-petit font-semibold text-ink">
        Votre bilan, en mots simples (lu par l’élève et son parent)
      </label>
      <textarea
        id={`bilan-texte-${m.id}`}
        className="min-h-20 w-full rounded-xl border border-line bg-surface px-3 py-2 text-corps text-ink focus:border-accent focus:shadow-focus focus:outline-none"
        maxLength={1500}
        value={texte}
        onChange={(e) => setTexte(e.target.value)}
      />
      <Button disabled={enCours || !progres || texte.trim() === ''} onClick={() => void envoyer()}>
        {enCours ? 'Envoi…' : 'Envoyer le bilan'}
      </Button>
      {erreur && <p className="text-petit font-semibold text-wrong-600">{erreur}</p>}
    </section>
  )
}
