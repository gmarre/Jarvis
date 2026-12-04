import { useEffect, useMemo, useState } from 'react'

import { getSkill, levelRank, skills } from '@/content'
import { CarteObjectif } from '@/components/mentorat/ObjectifConcret'
import { Button } from '@/components/ui/Button'
import { repository, RepositoryError } from '@/data'
import { cn } from '@/lib/cn'
import { buildPathToTarget, type ProgressMap } from '@/lib/dag'
import { classeEnClair } from '@/lib/format'
import { NIVEAU_REUSSI } from '@/lib/mentorat'
import type { SchoolLevel } from '@/types/content'
import type { ExerciseAttempt, Mentorat } from '@/types/domain'

// Espace Mentorat v2, cote mentor (3 decembre 2026) : fixer 1 a 3 objectifs
// concrets. Le mentor choisit la notion visee dans la classe de l'eleve ou celle
// d'avant ; Racine coche ce qui lui manque pour l'atteindre (le chemin du graphe,
// 6 notions au plus) ; le mentor ajuste, donne un titre en mots d'eleve et dit
// pourquoi ca compte. L'eleve voit ensuite l'anneau, sa reussite, ses notions.

const MAX_NOTIONS = 6
const CHAMP = 'w-full rounded-xl border border-line bg-surface px-3 py-2 text-corps text-ink focus:border-accent focus:shadow-focus focus:outline-none'

/** Ce que Racine propose de travailler pour atteindre la notion visee : le chemin, les 6 dernieres marches. */
function notionsProposees(progres: ProgressMap, visee: string): string[] {
  const chemin = buildPathToTarget(progres, visee, { includeAcquiredAnchor: false }).map((p) => p.skill.id)
  return (chemin.length > 0 ? chemin : [visee]).slice(-MAX_NOTIONS)
}

function FormulaireObjectif({
  m,
  rang,
  progres,
  classe,
  initial,
  onFini,
}: {
  m: Mentorat
  rang: number
  progres: ProgressMap
  classe: string | null
  initial?: { visee: string; notions: string[]; titre: string; pourquoi: string }
  onFini: () => void
}) {
  const rangClasse = classe ? levelRank(classe as SchoolLevel) : 99
  // La classe de l'eleve et celle d'avant (decision : « de sa classe ou de sa classe anterieure »).
  const choix = useMemo(
    () =>
      skills
        .filter((s) => s.exercise_ids.length > 0 && levelRank(s.school_level) <= rangClasse && levelRank(s.school_level) >= rangClasse - 1)
        .sort((a, b) => a.domain_name.localeCompare(b.domain_name) || levelRank(a.school_level) - levelRank(b.school_level) || a.label.localeCompare(b.label)),
    [rangClasse],
  )
  const [visee, setVisee] = useState(initial?.visee ?? '')
  const [notions, setNotions] = useState<string[]>(initial?.notions ?? [])
  const [titre, setTitre] = useState(initial?.titre ?? '')
  const [pourquoi, setPourquoi] = useState(initial?.pourquoi ?? '')
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const proposees = useMemo(() => (visee ? notionsProposees(progres, visee) : []), [progres, visee])

  function choisirVisee(id: string) {
    setVisee(id)
    const p = id ? notionsProposees(progres, id) : []
    // Cochees d'office : ce qui n'est pas encore reussi, plus la notion visee.
    setNotions(p.filter((n) => n === id || (progres[n]?.niveau ?? 0) < NIVEAU_REUSSI))
    setTitre(getSkill(id)?.label ?? '')
  }

  async function enregistrer() {
    setEnCours(true)
    setErreur(null)
    try {
      await repository.fixerObjectifMentorat(m.id, rang, { visee, notions, titre: titre.trim(), pourquoi: pourquoi.trim() || null })
      onFini()
    } catch (cause) {
      setErreur(cause instanceof RepositoryError ? cause.message : 'L’objectif n’a pas été enregistré. Réessaie.')
    } finally {
      setEnCours(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-accent-200 bg-accent-50 px-3 py-3">
      <label htmlFor={`visee-${m.id}-${rang}`} className="text-petit font-semibold text-ink">
        Notion visée (classe de l’élève ou celle d’avant)
      </label>
      <select id={`visee-${m.id}-${rang}`} className={CHAMP} value={visee} onChange={(e) => choisirVisee(e.target.value)}>
        <option value="">Choisir une notion</option>
        {choix.map((s) => (
          <option key={s.id} value={s.id}>
            {s.domain_name} · {s.label} ({classeEnClair(s.school_level)}
            {(progres[s.id]?.niveau ?? 0) >= NIVEAU_REUSSI ? ', déjà réussie' : ''})
          </option>
        ))}
      </select>

      {proposees.length > 0 && (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1 text-petit font-semibold text-ink">
            Notions à travailler ({notions.length} sur {MAX_NOTIONS} au plus)
          </legend>
          {proposees.map((id) => {
            const s = getSkill(id)
            const coche = notions.includes(id)
            return (
              <label key={id} className="flex min-h-11 items-center gap-2 text-petit text-ink">
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-accent"
                  checked={coche}
                  disabled={id === visee || (!coche && notions.length >= MAX_NOTIONS)}
                  onChange={() => setNotions((l) => (coche ? l.filter((x) => x !== id) : [...l, id]))}
                />
                <span className="min-w-0 flex-1 truncate">
                  {s?.label} ({classeEnClair(s?.school_level)}) · niveau {progres[id]?.niveau ?? 0} sur 5
                </span>
              </label>
            )
          })}
        </fieldset>
      )}

      <label htmlFor={`titre-${m.id}-${rang}`} className="text-petit font-semibold text-ink">
        Titre pour l’élève
      </label>
      <input id={`titre-${m.id}-${rang}`} className={CHAMP} maxLength={80} value={titre} onChange={(e) => setTitre(e.target.value)} />
      <label htmlFor={`pourquoi-${m.id}-${rang}`} className="text-petit font-semibold text-ink">
        Pourquoi ça compte <span className="font-normal text-ink-muted">(facultatif, une phrase)</span>
      </label>
      <input id={`pourquoi-${m.id}-${rang}`} className={CHAMP} maxLength={200} value={pourquoi} onChange={(e) => setPourquoi(e.target.value)} />

      <div className="flex flex-wrap gap-2">
        <Button disabled={enCours || !visee || notions.length === 0 || !titre.trim()} onClick={() => void enregistrer()}>
          {enCours ? 'Enregistrement…' : 'Enregistrer l’objectif'}
        </Button>
        <Button variant="ghost" onClick={onFini}>
          Annuler
        </Button>
      </div>
      {erreur && <p className="text-petit font-semibold text-wrong-600">{erreur}</p>}
    </div>
  )
}

/** Les objectifs du mentorat vus et fixes par le mentor (1 a 3). */
export function ObjectifsDuMentor({ m, classe, onChange }: { m: Mentorat; classe: string | null; onChange: () => void }) {
  const [progres, setProgres] = useState<ProgressMap | null>(null)
  const [tentatives, setTentatives] = useState<ExerciseAttempt[]>([])
  const [ouvert, setOuvert] = useState<number | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    let annule = false
    Promise.all([repository.getProgressionEleve(m.eleve_id), repository.getTentativesEleve(m.eleve_id).catch(() => [])])
      .then(([p, t]) => {
        if (annule) return
        setProgres(p ?? {})
        setTentatives(t)
      })
      .catch(() => !annule && setErreur('La progression de l’élève n’a pas pu être lue.'))
    return () => {
      annule = true
    }
  }, [m.eleve_id])

  if (erreur) return <p className="text-petit font-semibold text-wrong-600">{erreur}</p>
  if (!progres) return null
  const objectifs = [...m.objectifs].sort((a, b) => a.rang - b.rang)
  const libre = [1, 2, 3].find((r) => !objectifs.some((o) => o.rang === r))
  const fini = () => {
    setOuvert(null)
    onChange()
  }

  async function retirer(rang: number) {
    setErreur(null)
    try {
      await repository.retirerObjectifMentorat(m.id, rang)
      onChange()
    } catch (cause) {
      setErreur(cause instanceof RepositoryError ? cause.message : 'L’objectif n’a pas été retiré.')
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-corps font-semibold text-ink">Les objectifs (1 à 3)</h3>
      {objectifs.map((o) => (
        <div key={o.rang} className="flex flex-col gap-2">
          <CarteObjectif objectif={o} progres={progres} tentatives={tentatives} classe={classe} nomMentor="Vous" eleve={false} />
          {ouvert === o.rang ? (
            <FormulaireObjectif
              m={m}
              rang={o.rang}
              progres={progres}
              classe={classe}
              initial={o.notions?.length ? { visee: o.skill_id ?? '', notions: o.notions, titre: o.titre ?? '', pourquoi: o.texte } : undefined}
              onFini={fini}
            />
          ) : (
            <div className={cn('flex flex-wrap gap-2')}>
              <Button size="sm" variant="secondary" onClick={() => setOuvert(o.rang)}>
                {o.notions?.length ? 'Changer cet objectif' : 'Le rattacher au graphe'}
              </Button>
              {objectifs.length > 1 && (
                <Button size="sm" variant="ghost" onClick={() => void retirer(o.rang)}>
                  Retirer
                </Button>
              )}
            </div>
          )}
        </div>
      ))}
      {libre && (ouvert === libre ? (
        <FormulaireObjectif m={m} rang={libre} progres={progres} classe={classe} onFini={fini} />
      ) : (
        <Button size="sm" variant="secondary" className="self-start" onClick={() => setOuvert(libre)}>
          Ajouter un objectif
        </Button>
      ))}
    </div>
  )
}
