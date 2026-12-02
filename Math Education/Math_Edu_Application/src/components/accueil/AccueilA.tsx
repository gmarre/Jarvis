import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { ButtonLink } from '@/components/ui/Button'
import { IconChevronRight, IconClose, IconMessage, IconStreak } from '@/components/ui/icons'
import { repository } from '@/data'
import { cn } from '@/lib/cn'
import { jourLocal } from '@/lib/devoirs'
import { mentoratOuvert, pointDeLaSemaine, semaineEnCours, SEMAINES_MENTORAT } from '@/lib/mentorat'
import { niveauEnMots } from '@/lib/niveaux'
import type { JourDeSemaine, Planning, TypeJour } from '@/lib/planning'
import { texteSemainePlanning } from '@/lib/planning'
import type { Bandeau } from '@/lib/revision'
import { etapesEnClair, type EtatEtapeSeance, type MaSeance } from '@/lib/seanceDuJour'
import { useAuthenticatedSession } from '@/state/session'
import { useNonLus } from '@/state/useNonLus'
import type { Mentorat, MessageSuivi, SkillProgress } from '@/types/domain'

// L'accueil, option A « Aujourd'hui d'abord » (audit du 1er decembre 2026,
// `_travail/design/U1_accueil/`, toutes les recommandations acceptees par
// Gauthier le 2 decembre) : un seul bloc sombre pour la seance du jour et son
// Go de 56 px, la carte « Mon mentor » toujours la, la semaine sur 7 colonnes
// fixes, puis des raccourcis de 64 px. Rien ne change de taille avec le
// contenu : titres a hauteur fixe, lignes tronquees, cases de meme largeur.

// --- Bandeau du jour ------------------------------------------------------------------------

const PASTILLE: Record<Bandeau['mode'], string> = {
  controle: 'bg-accent text-on-accent',
  debloquer: 'bg-progress text-ink',
  fait: 'bg-mastered text-ink',
}

const SEGMENT: Record<EtatEtapeSeance, string> = {
  faite: 'bg-on-hero',
  prochaine: 'bg-on-hero/60',
  a_faire: 'bg-on-hero/20',
}

/** Cinq points de niveau, lisibles sur le fond sombre. */
function NiveauSurSombre({ ligne }: { ligne?: SkillProgress }) {
  const { niveau } = niveauEnMots(ligne)
  return (
    <span className="flex items-center gap-1" role="img" aria-label={`Niveau ${niveau} sur 5`} data-niveau={niveau}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={cn('h-2 w-2 rounded-full', i <= niveau ? 'bg-progress' : 'bg-on-hero/25')} />
      ))}
    </span>
  )
}

export function BandeauDuJour({
  bandeau: b,
  seance,
  minutes,
  go,
  ligne,
  competence,
  ordi,
}: {
  bandeau: Bandeau
  seance: MaSeance
  minutes: number
  go: string
  ligne?: SkillProgress
  /** La competence a debloquer, pour les parcours e2e (data-competence). */
  competence?: string
  ordi?: boolean
}) {
  const etapes = seance.etapes
  const raison = b.note ? `${b.sous} ${b.note}` : b.sous
  return (
    <section
      aria-label="Ma révision"
      data-competence={b.mode === 'debloquer' ? competence : undefined}
      className={cn('flex flex-col rounded-panel bg-hero text-on-hero', ordi ? 'p-7' : 'p-4')}
    >
      <div className="flex h-7 items-center justify-between gap-2">
        <span className={cn('inline-flex h-7 items-center truncate rounded-full px-2.5 text-petit font-semibold', PASTILLE[b.mode])}>
          {b.etiquette}
        </span>
        {b.mode === 'debloquer' && <NiveauSurSombre ligne={ligne} />}
      </div>
      {/* Hauteur fixe de deux lignes : un titre court ou long ne pousse rien. A trois
          lignes (maquette), un titre court laissait un grand vide au-dessus. */}
      <h2 className={cn('mt-3 flex items-end font-display font-semibold', ordi ? 'h-16 text-grand leading-8' : 'h-14 text-titre leading-7')}>
        <span className="line-clamp-2">{b.titre}</span>
      </h2>
      <p className="mt-1.5 h-10 text-petit text-on-hero-soft">
        <span className="line-clamp-2">{raison}</span>
      </p>
      {etapes.length > 0 && (
        <div className="mt-4" aria-label="Les étapes de ta séance">
          <div className="flex gap-1" aria-hidden>
            {etapes.map((e, i) => (
              <span key={i} className={cn('h-1.5 flex-1 rounded-full', SEGMENT[e.etat])} />
            ))}
          </div>
          <p className="mt-2 h-5 truncate text-petit font-medium text-on-hero-soft">{etapesEnClair(etapes.map((e) => e.court))}</p>
        </div>
      )}
      <div className={cn('mt-4', ordi && 'flex items-center gap-4')}>
        <ButtonLink
          to={go}
          aria-label={b.go}
          variant="hero"
          size="lg"
          fullWidth={!ordi}
          className={cn(ordi && 'w-[280px]', !b.goPlein && 'bg-transparent text-on-hero ring-2 ring-inset ring-on-hero hover:bg-on-hero/10')}
        >
          <span className="text-titre font-bold">{b.go}</span>
          {b.goPlein && minutes > 0 && <span className="text-petit font-semibold opacity-70">· {minutes} min</span>}
        </ButtonLink>
        <Link
          to="/comprendre"
          className={cn(
            'h-11 items-center justify-center text-petit font-semibold text-on-hero underline decoration-on-hero/40 underline-offset-4',
            ordi ? 'inline-flex px-2' : 'mt-1 flex',
          )}
        >
          {b.mode === 'controle' ? 'Comment je le prépare ?' : 'Pourquoi cette notion ?'}
        </Link>
      </div>
    </section>
  )
}

// --- Mon mentor -----------------------------------------------------------------------------

type LectureMentor =
  | { etat: 'chargement' }
  | { etat: 'erreur' }
  | { etat: 'pret'; mentorat: Mentorat | null; dernier: MessageSuivi | null }

function initiales(nom: string): string {
  return nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m.charAt(0).toUpperCase())
    .join('')
}

/**
 * La carte « Mon mentor » (option M2) : toujours la pendant un mentorat, avec
 * la pastille des non-lus et l'apercu du dernier message. Elle remplace la
 * grande carte bleue des messages et l'icone de l'en-tete. Sans mentorat :
 * rien (pas d'encadre vide).
 */
export function CarteMonMentor({ ordi }: { ordi?: boolean }) {
  const { catalog } = useAuthenticatedSession()
  const { parFil, releve } = useNonLus()
  const [lecture, setLecture] = useState<LectureMentor>({ etat: 'chargement' })

  useEffect(() => {
    let annule = false
    repository
      .getMentorats()
      .then(async (liste) => {
        const mentorat = mentoratOuvert(liste)
        const messages = mentorat?.etat === 'actif' ? await repository.getMessages(mentorat.suivi_id) : []
        const dernier = [...messages].sort((a, b) => b.cree_le.localeCompare(a.cree_le))[0] ?? null
        if (!annule) setLecture({ etat: 'pret', mentorat, dernier })
      })
      .catch(() => !annule && setLecture({ etat: 'erreur' }))
    return () => {
      annule = true
    }
    // Relire l'apercu quand le releve des non-lus change (nouveau message).
  }, [releve])

  if (lecture.etat === 'chargement') return null
  if (lecture.etat === 'erreur') {
    return (
      <p className="flex h-11 items-center gap-2 rounded-panel border border-line bg-surface px-3 text-petit text-ink-muted">
        <IconClose size={16} className="shrink-0 text-wrong" />
        Mentorat : lecture impossible, réessaie plus tard.
      </p>
    )
  }
  const m = lecture.mentorat
  if (!m) return null

  const nom = catalog.teachers.find((t) => t.id === m.prof_id)?.nom_court ?? 'Ton mentor'
  const nonLus = parFil.get(m.suivi_id) ?? 0
  const aujourdhui = jourLocal()
  const semaine = semaineEnCours(m.debut, aujourdhui)
  const point = pointDeLaSemaine(m, aujourdhui)

  let sous: string
  let apercu: string
  if (m.etat === 'propose') {
    sous = 'Te propose un mentorat'
    apercu = 'Neuf semaines avec un mentor : lis sa proposition'
  } else {
    sous = semaine ? `Semaine ${semaine} sur ${SEMAINES_MENTORAT}` : 'Mentorat'
    if (nonLus > 0) {
      const extrait = lecture.dernier?.texte.trim()
      apercu = `${nonLus} nouveau${nonLus > 1 ? 'x' : ''} message${nonLus > 1 ? 's' : ''}${extrait ? ` : « ${extrait} »` : ''}`
    } else if (semaine && !point?.point) {
      apercu = `Ton point de la semaine ${semaine} t’attend`
    } else {
      apercu = lecture.dernier ? `« ${lecture.dernier.texte.trim()} »` : 'Écris à ton mentor'
    }
  }
  // Un message non lu ouvre l'onglet Messages de l'espace Mentorat ; sinon, sa semaine.
  const adresse = nonLus > 0 ? '/mentorat?onglet=messages' : m.etat === 'actif' ? '/mentorat?onglet=semaine' : '/mentorat'

  return (
    <Link
      to={adresse}
      aria-label={`Mon mentor, ${nom}${nonLus > 0 ? `, ${nonLus} non lu${nonLus > 1 ? 's' : ''}` : ''}`}
      className={cn(
        'block rounded-panel bg-surface transition-colors hover:border-accent-200',
        nonLus > 0 ? 'border-2 border-accent' : 'border border-line',
        ordi ? 'p-5' : 'p-3',
      )}
    >
      <span className="flex h-12 items-center gap-3">
        <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent-50 text-corps font-bold text-accent-700">
          {initiales(nom)}
          {nonLus > 0 && (
            <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-wrong px-1 text-petit font-bold leading-none text-on-accent ring-2 ring-surface">
              {nonLus}
            </span>
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-corps font-semibold text-ink">{nom}, ton mentor</span>
          <span className="truncate text-petit text-ink-muted">{sous}</span>
        </span>
        <IconChevronRight size={16} className="shrink-0 text-ink-muted" />
      </span>
      <span className={cn('mt-2.5 flex h-11 items-center gap-2 rounded-xl px-3', nonLus > 0 ? 'bg-accent-50' : 'bg-muted')}>
        <IconMessage size={18} className={cn('shrink-0', nonLus > 0 ? 'text-accent-700' : 'text-ink-muted')} />
        <span className={cn('min-w-0 flex-1 truncate text-petit', nonLus > 0 ? 'font-semibold text-ink' : 'text-ink-muted')}>{apercu}</span>
      </span>
    </Link>
  )
}

// --- Ma semaine -----------------------------------------------------------------------------

const STYLE_CASE: Record<TypeJour, string> = {
  faite: 'border-flamme-50 bg-flamme-50 text-ink',
  aujourdhui_faite: 'border-2 border-accent bg-flamme-50 text-ink',
  manquee: 'border-muted bg-muted text-ink-muted',
  avenir: 'border-line bg-surface text-ink',
  aujourdhui: 'border-2 border-accent bg-accent-50 text-accent-700',
  controle: 'border-hero bg-hero text-on-hero',
  repos: 'border-dashed border-line bg-transparent text-ink-subtle',
}

/** Le repere de la troisieme rangee : jamais de texte libre dans une case. */
function Repere({ type }: { type: TypeJour }) {
  if (type === 'faite' || type === 'aujourdhui_faite') return <IconStreak size={14} className="text-flamme" />
  if (type === 'avenir' || type === 'aujourdhui') return <span className="h-1.5 w-1.5 rounded-full bg-current" />
  if (type === 'manquee') return <IconClose size={12} />
  if (type === 'controle') return <span className="h-2.5 w-2.5 rounded-full border-2 border-current" />
  return null
}

/**
 * Ma semaine : toujours 7 colonnes, du lundi au dimanche, au telephone comme sur
 * ordinateur (une semaine au telephone, deux sur ordinateur). Une case = trois
 * rangees fixes (jour, numero, repere) ; les minutes et le detail vont dans la
 * ligne du dessous, de hauteur fixe.
 */
export function MaSemaine({
  semaines,
  planning,
  aDejaTravaille,
  ordi,
}: {
  semaines: { titre: string; jours: JourDeSemaine[] }[]
  planning: Planning
  aDejaTravaille: boolean
  ordi?: boolean
}) {
  const affichees = ordi ? semaines : semaines.slice(0, 1)
  const tous = affichees.flatMap((s) => s.jours)
  const parDefaut =
    tous.find((j) => j.type === 'aujourdhui' || j.type === 'aujourdhui_faite') ?? tous.find((j) => j.type === 'avenir') ?? tous[0]
  const [choisi, setChoisi] = useState(parDefaut?.cle ?? '')
  const detail = tous.find((j) => j.cle === choisi)?.detail ?? ''

  return (
    <section aria-label="Ma semaine" className={cn('rounded-panel border border-line bg-surface', ordi ? 'px-5 py-4' : 'p-3')}>
      <div className="mb-2.5 flex h-7 items-center justify-between gap-2">
        <h2 className="shrink-0 whitespace-nowrap text-corps font-semibold text-ink">Ma semaine</h2>
        <span className="inline-flex h-7 min-w-0 items-center gap-1 rounded-full bg-flamme-50 px-2.5 text-petit font-semibold text-ink">
          <IconStreak size={13} className="shrink-0 text-flamme" />
          <span className="truncate">{texteSemainePlanning(planning, aDejaTravaille)}</span>
        </span>
      </div>
      {affichees.map((s, si) => (
        <div key={s.titre} className={cn(si > 0 && 'mt-3')}>
          {ordi && <p className="mb-1.5 text-petit font-semibold text-ink-muted">{s.titre}</p>}
          <div className="grid grid-cols-7 gap-1">
            {s.jours.map((j) => (
              <button
                key={j.cle}
                type="button"
                onClick={() => setChoisi(j.cle)}
                aria-label={j.detail}
                aria-pressed={j.cle === choisi}
                className={cn(
                  'grid h-16 min-w-0 grid-rows-[18px_22px_16px] place-items-center content-center rounded-xl border',
                  STYLE_CASE[j.type],
                  j.cle === choisi && 'ring-2 ring-accent ring-offset-1 ring-offset-surface',
                )}
              >
                <span className="text-petit font-medium leading-[18px]">{j.type === 'aujourdhui' || j.type === 'aujourdhui_faite' ? 'auj.' : j.jourCourt}</span>
                <span className="text-corps font-bold leading-[22px]">{j.numero}</span>
                <span className="grid h-4 place-items-center">
                  <Repere type={j.type} />
                </span>
              </button>
            ))}
          </div>
        </div>
      ))}
      <p className="mt-2 flex h-5 items-center gap-1 text-petit text-ink-muted" aria-live="polite">
        <span className="min-w-0 truncate">{detail}</span>
        {planning.joursSupposes && (
          <Link to="/rythme?retour=/travail" className="shrink-0 font-semibold text-accent-700 underline-offset-2 hover:underline">
            Choisis tes jours
          </Link>
        )}
      </p>
    </section>
  )
}
