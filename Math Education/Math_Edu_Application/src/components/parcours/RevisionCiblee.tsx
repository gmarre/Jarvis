import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { getMindmap, getSkill } from '@/content'
import { repository } from '@/data'
import { cn } from '@/lib/cn'
import { jourLocal } from '@/lib/devoirs'
import {
  chapitresDeLaClasse,
  planDuControle,
  type EtapeDuJour,
  type PlanControle,
} from '@/lib/revisionCiblee'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardTitle, SectionLabel } from '@/components/ui/Card'
import { Field, TextInput } from '@/components/ui/Field'
import { Level } from '@/components/ui/Misc'
import { ProgressBar } from '@/components/ui/Progress'
import { IconChevronRight } from '@/components/ui/icons'
import { useAuthenticatedSession } from '@/state/session'
import type { ControlePrevu } from '@/types/domain'

// Revision ciblee (sprint C6, decision de Gauthier du 2 novembre 2026) :
// l'eleve annonce un controle de classe par chapitres et par date ; jusqu'a la
// date, le travail du jour commence par lui (lib/revisionCiblee.ts).

const DATE_LONGUE = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

/** « 2026-11-12 » lu comme un jour local, pas comme minuit UTC. */
function dateDuControle(jour: string): string {
  const [y, m, j] = jour.split('-').map(Number)
  return DATE_LONGUE.format(new Date(y, m - 1, j))
}

function echeance(jours: number): string {
  if (jours === 0) return "aujourd'hui"
  if (jours === 1) return 'demain'
  return `dans ${jours} jours`
}

function titreDesChapitres(chapitres: string[]): string {
  return chapitres.map((id) => getMindmap(id)?.title ?? id).join(', ')
}

/**
 * La liste du jour d'un controle, une ligne par competence : ses cartes defi
 * d'abord, puis ses exercices si elle n'est pas acquise. Deux lignes au meme
 * libelle se lisaient comme un doublon.
 */
function EtapesDuJour({ etapes }: { etapes: EtapeDuJour[] }) {
  const parCompetence = new Map<string, EtapeDuJour[]>()
  for (const etape of etapes) {
    const cle = etape.kind === 'super' ? `super-${etape.superExercise.id}` : etape.skill.id
    parCompetence.set(cle, [...(parCompetence.get(cle) ?? []), etape])
  }
  return (
    <ul className="flex flex-col gap-2.5">
      {[...parCompetence.entries()].map(([cle, groupe]) => {
        const premiere = groupe[0]
        return (
          <li key={cle} className="rounded-xl border border-divider bg-surface px-3.5 py-3">
            <p className="text-[13.5px] font-semibold leading-snug text-ink">
              {premiere.kind === 'super' ? premiere.superExercise.title : premiere.skill.label}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {groupe.map((etape) => (
                <Link
                  key={etape.kind}
                  to={
                    etape.kind === 'defis'
                      ? `/defi/${etape.skill.id}?controle=1`
                      : etape.kind === 'super'
                        ? `/super/${etape.superExercise.id}`
                        : `/exercice/${etape.skill.id}`
                  }
                  className={cn(
                    'inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-3.5 text-[12.5px] font-semibold transition',
                    etape.kind === 'defis'
                      ? 'bg-accent text-on-accent hover:bg-accent-600'
                      : 'border border-line text-ink-muted hover:bg-muted',
                  )}
                >
                  {etape.kind === 'defis'
                    ? `${etape.cartes} carte${etape.cartes > 1 ? 's' : ''} défi`
                    : etape.kind === 'super'
                      ? `Grand problème · ${etape.superExercise.duree_estimee_min} min`
                      : 'Exercices, pas encore acquise'}
                  <IconChevronRight size={14} />
                </Link>
              ))}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/** En tete de /travail : le controle le plus proche passe avant tout. */
export function ControleDuJourCard({ plan, className }: { plan: PlanControle; className?: string }) {
  const total = plan.competences.length
  return (
    <Card tone="accent" className={className}>
      <SectionLabel className="mb-2 text-accent-700">
        Contrôle {echeance(plan.joursRestants)} · {dateDuControle(plan.controle.date_controle)}
      </SectionLabel>
      <h2 className="font-display text-[19px] font-medium leading-snug text-ink">
        {titreDesChapitres(plan.controle.chapitres)}
      </h2>
      <div className="mb-4 mt-3 flex items-center gap-3">
        <ProgressBar
          value={plan.pretes}
          max={total}
          className="flex-1"
          label={`${plan.pretes} compétences prêtes sur ${total}`}
        />
        <span className="shrink-0 text-[12px] font-semibold text-ink-muted">
          {plan.pretes} / {total} prêtes
        </span>
      </div>
      {plan.aujourdhui.length > 0 ? (
        <EtapesDuJour etapes={plan.aujourdhui} />
      ) : (
        <p className="rounded-card border border-divider bg-surface p-4 text-[13px] leading-relaxed text-ink-subtle">
          Rien de plus pour ce contrôle aujourd'hui : tout ce qui était prévu est révisé.
          {plan.joursRestants > 1 && ' La veille, une révision éclair et un grand problème t’attendent.'}
        </p>
      )}
      <Link
        to="/parcours?onglet=controle"
        className="mt-4 inline-flex min-h-[44px] items-center text-[12.5px] font-semibold text-accent hover:text-accent-600"
      >
        Modifier mon contrôle
      </Link>
    </Card>
  )
}

/** Onglet « J'ai un contrôle » de /parcours. */
export function JaiUnControle() {
  const { session, retirerControle } = useAuthenticatedSession()
  const [edition, setEdition] = useState<ControlePrevu | 'nouveau' | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const aujourdhui = jourLocal()
  const controles = session.controles.filter((c) => c.date_controle >= aujourdhui)
  const maintenant = useMemo(() => new Date(), [])

  const retirer = async (id: string) => {
    setErreur(null)
    try {
      await retirerControle(id)
    } catch (cause) {
      setErreur(cause instanceof Error ? cause.message : String(cause))
    }
  }

  if (!session.profile.niveau_scolaire) {
    return (
      <Card tone="flat">
        <p className="text-[13px] leading-relaxed text-ink-subtle">
          Indique ta classe dans <Link to="/profil" className="font-semibold text-accent">ton profil</Link> pour
          voir les chapitres de ton année.
        </p>
      </Card>
    )
  }

  if (edition) {
    return (
      <ControleForm
        avant={edition === 'nouveau' ? null : edition}
        onFini={() => setEdition(null)}
      />
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[13px] leading-relaxed text-ink-subtle">
        Dis-nous sur quoi porte ton prochain contrôle et quand il a lieu : chaque jour jusque-là, ton travail
        commence par lui, cartes défi d'abord. Ton parent et ton professeur le voient aussi.
      </p>
      {erreur && (
        <p role="alert" className="text-[12.5px] font-semibold text-wrong-600">
          {erreur}
        </p>
      )}
      {controles.map((c) => {
        const plan = planDuControle(
          c,
          { progress: session.progress, defis: session.defis, attempts: session.attempts, superAttempts: session.superAttempts },
          maintenant,
        )
        return (
          <Card key={c.id}>
            <CardTitle action={<Badge tone="accent">{echeance(plan.joursRestants)}</Badge>}>
              Contrôle du {dateDuControle(c.date_controle)}
            </CardTitle>
            <p className="mb-3 text-[13px] font-semibold leading-snug text-ink">{titreDesChapitres(c.chapitres)}</p>
            <ul className="mb-4 flex flex-wrap gap-1.5">
              {plan.competences.map(({ skill, etat }) => (
                <li key={skill.id}>
                  <Badge tone={etat === 'prete' ? 'mastered' : etat === 'a_revoir' ? 'accent' : 'progress'} dot>
                    {skill.label}
                  </Badge>
                </li>
              ))}
            </ul>
            <p className="mb-4 text-[11.5px] leading-relaxed text-ink-faint">
              Vert : prête · bleu : acquise, à réviser · ambre : à travailler
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Button variant="secondary" onClick={() => setEdition(c)}>
                Modifier
              </Button>
              <Button variant="ghost" onClick={() => void retirer(c.id)}>
                Retirer
              </Button>
            </div>
          </Card>
        )
      })}
      <div>
        <Button onClick={() => setEdition('nouveau')}>{controles.length > 0 ? 'Prévoir un autre contrôle' : "J'ai un contrôle"}</Button>
      </div>
    </div>
  )
}

/** Choix des chapitres (cartes mentales de la classe), des competences gardees et de la date. */
function ControleForm({ avant, onFini }: { avant: ControlePrevu | null; onFini: () => void }) {
  const { session, prevoirControle } = useAuthenticatedSession()
  const classe = session.profile.niveau_scolaire
  const chapitres = useMemo(() => (classe ? chapitresDeLaClasse(classe) : []), [classe])
  const [date, setDate] = useState(avant?.date_controle ?? '')
  const [choisis, setChoisis] = useState<string[]>(avant?.chapitres ?? [])
  const [competences, setCompetences] = useState<string[]>(avant?.competences ?? [])
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, setEnCours] = useState(false)

  const basculerChapitre = (id: string) => {
    const chapitre = chapitres.find((c) => c.mindmap.id === id)
    if (!chapitre) return
    const ids = chapitre.competences.map((s) => s.id)
    if (choisis.includes(id)) {
      setChoisis(choisis.filter((c) => c !== id))
      setCompetences(competences.filter((s) => !ids.includes(s)))
    } else {
      // Un chapitre coche arrive avec toutes ses competences de la classe.
      setChoisis([...choisis, id])
      setCompetences([...new Set([...competences, ...ids])])
    }
  }
  const basculerCompetence = (id: string) =>
    setCompetences(competences.includes(id) ? competences.filter((s) => s !== id) : [...competences, id])

  const enregistrer = async () => {
    setErreur(null)
    if (!date) return setErreur('Indique la date du contrôle.')
    if (date < jourLocal()) return setErreur('La date du contrôle est déjà passée.')
    if (choisis.length === 0) return setErreur('Choisis au moins un chapitre.')
    if (competences.length === 0) return setErreur('Garde au moins une compétence.')
    setEnCours(true)
    try {
      await prevoirControle({ date_controle: date, chapitres: choisis, competences }, avant?.id)
      onFini()
    } catch (cause) {
      setErreur(cause instanceof Error ? cause.message : String(cause))
      setEnCours(false)
    }
  }

  // Les chapitres par domaine, dans l'ordre du contenu.
  const parDomaine = useMemo(() => {
    const groupes = new Map<string, typeof chapitres>()
    for (const c of chapitres) {
      const nom = getSkill(c.competences[0].id)?.domain_name ?? c.mindmap.domain
      groupes.set(nom, [...(groupes.get(nom) ?? []), c])
    }
    return [...groupes.entries()]
  }, [chapitres])

  return (
    <Card>
      <CardTitle>{avant ? 'Modifier mon contrôle' : 'Mon contrôle'}</CardTitle>
      <Field label="Date du contrôle" htmlFor="date-controle" className="mb-5 max-w-[240px]">
        <TextInput
          id="date-controle"
          type="date"
          min={jourLocal()}
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
      </Field>

      <p className="mb-3 text-[12.5px] font-semibold text-ink-soft">
        Chapitres de <Level value={classe} /> au programme du contrôle
      </p>
      <div className="flex flex-col gap-5">
        {parDomaine.map(([domaine, liste]) => (
          <section key={domaine} aria-label={domaine}>
            <h3 className="mb-2 text-[11.5px] font-semibold uppercase tracking-wide text-ink-faint">{domaine}</h3>
            <ul className="flex flex-col gap-2">
              {liste.map((c) => {
                const coche = choisis.includes(c.mindmap.id)
                return (
                  <li key={c.mindmap.id} className={cn('rounded-xl border', coche ? 'border-accent bg-accent-50' : 'border-line')}>
                    <button
                      type="button"
                      aria-pressed={coche}
                      onClick={() => basculerChapitre(c.mindmap.id)}
                      className="flex min-h-[48px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left"
                    >
                      <span className="text-[13.5px] font-semibold leading-snug text-ink">{c.mindmap.title}</span>
                      <span
                        className={cn(
                          'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold',
                          coche ? 'bg-accent text-on-accent' : 'bg-muted text-ink-muted',
                        )}
                      >
                        {coche ? 'Au contrôle' : 'Ajouter'}
                      </span>
                    </button>
                    {coche && (
                      <ul className="flex flex-col border-t border-accent-100 px-1.5 py-1.5">
                        {c.competences.map((s) => {
                          const gardee = competences.includes(s.id)
                          return (
                            <li key={s.id}>
                              <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg px-2 text-[12.5px] leading-snug text-ink-muted hover:bg-surface">
                                <input
                                  type="checkbox"
                                  checked={gardee}
                                  onChange={() => basculerCompetence(s.id)}
                                  className="h-[18px] w-[18px] shrink-0 accent-accent"
                                />
                                {s.label}
                              </label>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>

      {erreur && (
        <p role="alert" className="mt-4 text-[12.5px] font-semibold text-wrong-600">
          {erreur}
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-2.5">
        <Button onClick={() => void enregistrer()} disabled={enCours}>
          {enCours ? 'Enregistrement…' : avant ? 'Enregistrer' : 'Préparer ce contrôle'}
        </Button>
        <Button variant="ghost" onClick={onFini} disabled={enCours}>
          Annuler
        </Button>
      </div>
    </Card>
  )
}

/**
 * Controles a venir d'un eleve, lus par son parent ou le professeur qui le
 * suit (migration 0036). Rien ne s'affiche s'il n'en a pas annonce.
 */
export function ControlesDeLEleve({ eleveId, prenom, className }: { eleveId: string; prenom: string; className?: string }) {
  const [controles, setControles] = useState<ControlePrevu[]>([])
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    let actif = true
    repository
      .getControlesEleve(eleveId)
      .then((liste) => actif && setControles(liste))
      .catch((cause: unknown) => actif && setErreur(cause instanceof Error ? cause.message : String(cause)))
    return () => {
      actif = false
    }
  }, [eleveId])

  if (erreur) {
    return (
      <p role="alert" className={cn('text-[12.5px] text-wrong-600', className)}>
        Contrôles prévus : {erreur}
      </p>
    )
  }
  if (controles.length === 0) return null
  return (
    <Card className={className}>
      <CardTitle>Contrôles annoncés par {prenom}</CardTitle>
      <ul className="flex flex-col gap-3">
        {controles.map((c) => (
          <li key={c.id} className="rounded-xl border border-divider px-3.5 py-3">
            <p className="text-[13px] font-semibold leading-snug text-ink">{dateDuControle(c.date_controle)}</p>
            <p className="text-[12px] leading-relaxed text-ink-subtle">{titreDesChapitres(c.chapitres)}</p>
            <p className="text-[11.5px] leading-relaxed text-ink-faint">
              {c.competences.map((id) => getSkill(id)?.label ?? id).join(' · ')}
            </p>
          </li>
        ))}
      </ul>
    </Card>
  )
}
