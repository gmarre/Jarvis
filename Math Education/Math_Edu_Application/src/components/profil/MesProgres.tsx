import { useMemo, type ReactNode } from 'react'

import { nomDuDomaine } from '@/lib/cartable'
import { cn } from '@/lib/cn'
import { NOM_COURT } from '@/lib/grapheVues'
import { classeEnClair } from '@/lib/format'
import { libelleNiveau, type Niveau } from '@/lib/maitrise'
import { repartitionNiveaux } from '@/lib/niveaux'
import {
  controlesDuProfil,
  domainesDuProfil,
  nomDuMois,
  phraseDuMois,
  pourcent,
  reussiteParType,
  seancesTenues,
  semainesDeTravail,
  semainesTenuesDaffilee,
  titreDuMois,
  type Semaine,
} from '@/lib/statistiques'
import { ButtonLink } from '@/components/ui/Button'
import { Level } from '@/components/ui/Misc'
import { useAuthenticatedSession } from '@/state/session'
import { useDailyPlan } from '@/state/usePlan'

// Onglet « Mes progrès » de Profil (sprint C18, maquettes Profil.dc.html et
// Ord-Profil.dc.html). Les chiffres viennent de lib/statistiques.ts, qui dit
// aussi ce qu'ils mesurent et ce qu'ils ne mesurent pas.
//
// « Ce qui marche pour toi » ne montre que la reussite selon le type de
// travail : l'explication vue (la regle seule ou « Voir autrement ») n'est pas
// encore enregistree, la partie « selon l'explication » des maquettes et la
// phrase sur les dessins attendront qu'elle le soit (regle : jamais de texte
// mensonger).

/** Assez de semaines pour une longue serie ; l'ecran n'en montre que 8 ou 12. */
const HISTORIQUE_SEMAINES = 104

function Section({ titre, aDroite, className, children }: { titre: string; aDroite?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section aria-label={titre} className={cn('flex flex-col gap-2.5 rounded-panel border border-line bg-surface px-3.5 py-3 lg:px-[18px] lg:py-4', className)}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-petit font-bold text-ink lg:text-corps">{titre}</h2>
        {aDroite}
      </div>
      {children}
    </section>
  )
}

/** Barre horizontale : nom, barre, valeur. L'etiquette accessible dit tout en mots. */
function Barre({ nom, part, valeur, aide, ton }: { nom: string; part: number; valeur: string; aide: string; ton: 'accent' | 'mastered' }) {
  return (
    <div
      role="img"
      aria-label={aide}
      title={aide}
      className="grid grid-cols-[116px_minmax(0,1fr)_56px] items-center gap-2 text-petit lg:grid-cols-[150px_minmax(0,1fr)_56px] lg:gap-2.5"
    >
      {/* Colonne fixe (barres alignees) : un nom long se coupe avec un trait d union a 120 % (U8). */}
      <span className="min-w-0 hyphens-auto text-ink [overflow-wrap:anywhere]">{nom}</span>
      <span className="h-2.5 overflow-hidden rounded-r bg-divider">
        <span className={cn('block h-2.5 rounded-r', ton === 'accent' ? 'bg-accent' : 'bg-mastered')} style={{ width: `${Math.round(part * 100)}%` }} />
      </span>
      <span className="text-right font-semibold text-ink-soft">{valeur}</span>
    </div>
  )
}

function dateCourte(lundi: string): string {
  const [, m, j] = lundi.split('-').map(Number)
  return `${j}/${m}`
}

function Semaines({ semaines }: { semaines: Semaine[] }) {
  return (
    <div className={cn('grid gap-1 lg:gap-1.5', semaines.length > 8 ? 'grid-cols-12' : 'grid-cols-8')}>
      {semaines.map((s) => {
        const aide = s.avantInscription
          ? `Semaine du ${dateCourte(s.lundi)} : avant ton arrivée`
          : `Semaine du ${dateCourte(s.lundi)} : ${s.faites} séance${s.faites > 1 ? 's' : ''} sur ${s.visees}${s.enCours ? ', semaine en cours' : ''}`
        // Remplies par le bas, comme une jauge.
        const cases = Array.from({ length: s.visees }, (_, i) => s.visees - 1 - i < s.faites)
        return (
          <div key={s.lundi} role="img" aria-label={aide} title={aide} className="flex flex-col items-center gap-[3px]">
            {cases.map((pleine, i) => (
              <span
                key={i}
                className={cn(
                  'h-3 w-full max-w-[28px] rounded border',
                  s.avantInscription
                    ? 'border-dashed border-divider bg-canvas'
                    : pleine
                      ? 'border-flamme bg-flamme'
                      : 'border-locked-200 bg-surface',
                )}
              />
            ))}
            {/* Axe du petit graphique des semaines, laisse a 12 px (exception de la decision 22) :
                a 14 px, « 12/10 » deborde de sa colonne (huit colonnes a 360 px, douze sur ordinateur). */}
            <span className={cn('whitespace-nowrap text-[12px] tabular-nums', s.enCours ? 'font-bold text-ink' : 'text-ink-subtle')}>{dateCourte(s.lundi)}</span>
          </div>
        )
      })}
    </div>
  )
}

const RESSENTI = { bien: 'Bien', moyen: 'Moyen', difficile: 'Difficile' } as const

const DATE_DU_CONTROLE = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

function dateDuControle(jour: string): string {
  const [a, m, j] = jour.split('-').map(Number)
  return DATE_DU_CONTROLE.format(new Date(a, m - 1, j))
}

export function MesProgres({ ordinateur }: { ordinateur: boolean }) {
  const { session } = useAuthenticatedSession()
  const plan = useDailyPlan()
  const { profile } = session
  const maintenant = useMemo(() => new Date(), [])

  const stats = useMemo(() => {
    const dates = session.attempts.map((a) => a.created_at)
    const historique = semainesDeTravail(dates, HISTORIQUE_SEMAINES, profile.rythme_jours, profile.cree_le, maintenant)
    const quatre = seancesTenues(historique.slice(-4))
    const reussite = reussiteParType(session.attempts, session.defis, session.superAttempts, maintenant)
    return {
      historique,
      quatre,
      affilee: semainesTenuesDaffilee(historique),
      reussite,
      mois: phraseDuMois(maintenant, session.attempts, session.superAttempts, session.progress, session.devoirs ?? [], session.controles ?? []),
      domaines: domainesDuProfil(session.progress, profile.niveau_scolaire),
      // Les notions deja travaillees seulement : « 250 pas commencées » n'aide pas.
      niveaux: repartitionNiveaux(
        session.progress,
        Object.keys(session.progress).filter((id) => (session.progress[id]?.niveau ?? 0) > 0),
      ),
      controles: controlesDuProfil(
        session.controles ?? [],
        { progress: session.progress, defis: session.defis, attempts: session.attempts, superAttempts: session.superAttempts },
        maintenant,
      ),
    }
  }, [session, profile.rythme_jours, profile.cree_le, profile.niveau_scolaire, maintenant])

  const nbSemaines = ordinateur ? 12 : 8
  const visibles = stats.historique.slice(-nbSemaines)
  const surLaPeriode = seancesTenues(visibles)
  const justes = pourcent(stats.reussite.exercices.justes, stats.reussite.exercices.total)
  const affilee = stats.affilee === 0 ? 'Pas encore' : stats.affilee === 1 ? '1 semaine' : `${stats.affilee} d’affilée`

  const tuiles = [
    { nom: 'Séances tenues', valeur: `${stats.quatre.faites} sur ${stats.quatre.visees}`, sous: 'ces 4 semaines' },
    { nom: 'Semaines tenues', valeur: affilee, sous: 'à ton rythme' },
    {
      nom: ordinateur ? 'Justes du premier coup' : 'Justes du 1er coup',
      valeur: justes === null ? 'Pas encore' : `${justes} %`,
      sous: justes === null ? 'aucun exercice ces 4 semaines' : 'ces 4 semaines',
    },
    { nom: 'Notions acquises', valeur: String(stats.mois.acquises), sous: `en ${nomDuMois(maintenant)}` },
  ]

  const { defis, exercices, grands } = stats.reussite
  const barres = [
    defis.total > 0 && {
      nom: 'Cartes défi',
      part: defis.sues / defis.total,
      valeur: `${pourcent(defis.sues, defis.total)} %`,
      aide: `Cartes défi : ${defis.sues} sues sur ${defis.total} revues, à leur dernière révision`,
    },
    exercices.total > 0 && {
      nom: 'Exercices',
      part: exercices.justes / exercices.total,
      valeur: `${justes} %`,
      aide: `Exercices : ${exercices.justes} justes du premier coup sur ${exercices.total}`,
    },
    grands.total > 0 && {
      nom: 'Grands problèmes',
      part: grands.points / grands.total,
      valeur: `${pourcent(grands.points, grands.total)} %`,
      aide: `Grands problèmes : ${grands.points} points sur ${grands.total}`,
    },
  ].filter((b): b is { nom: string; part: number; valeur: string; aide: string } => Boolean(b))

  const semainesTitre = ordinateur ? `Mes ${nbSemaines} dernières semaines` : 'Mes semaines'
  const enTeteSemaines = <span className="text-petit text-ink-subtle">séances faites sur {profile.rythme_jours}</span>

  const blocSemaines = (
    <Section titre={semainesTitre} aDroite={enTeteSemaines} className={ordinateur ? 'flex-[1_1_360px] min-w-0' : undefined}>
      <Semaines semaines={visibles} />
      {ordinateur && (
        <span className="text-petit text-ink-soft">
          {surLaPeriode.faites} séance{surLaPeriode.faites > 1 ? 's' : ''} sur {surLaPeriode.visees} prévues à ton rythme.
        </span>
      )}
    </Section>
  )

  const blocMarche = (
    <Section titre="Ce qui marche pour toi" className={ordinateur ? 'flex-[1_1_360px] min-w-0' : undefined}>
      <span className="-mt-1.5 text-petit text-ink-subtle">Selon le travail, ces 4 semaines</span>
      {barres.length === 0 ? (
        <p className="text-petit leading-relaxed text-ink-subtle">
          Fais quelques exercices et cartes défi : tu verras ici ce qui te réussit le mieux.
        </p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {barres.map((b) => (
            <Barre key={b.nom} {...b} ton="accent" />
          ))}
        </div>
      )}
    </Section>
  )

  const blocDomaines = (
    <Section
      titre={profile.niveau_scolaire ? `Mes domaines jusqu’à la ${classeEnClair(profile.niveau_scolaire)}` : 'Mes domaines'}
    >
      <div className="flex flex-col gap-[7px]">
        {stats.domaines.map((d) => {
          const nom = ordinateur ? nomDuDomaine(d.id) : NOM_COURT[d.id] ?? nomDuDomaine(d.id)
          return (
            <Barre
              key={d.id}
              nom={nom}
              part={d.total === 0 ? 0 : d.acquises / d.total}
              valeur={ordinateur ? `${d.acquises} sur ${d.total}` : `${d.acquises}/${d.total}`}
              aide={`${nom} : ${d.acquises} notion${d.acquises > 1 ? 's' : ''} acquise${d.acquises > 1 ? 's' : ''} sur ${d.total}`}
              ton="mastered"
            />
          )
        })}
      </div>
    </Section>
  )

  // « Mes niveaux » (audit R4, P6) : combien de notions a chaque niveau, de
  // « Premier pas » a « Solide ». Jamais en rouge, l'effort reste en premier.
  const blocNiveaux = (
    <Section
      titre="Mes niveaux"
      aDroite={<span className="text-petit text-ink-subtle">notions travaillées</span>}
    >
      {stats.niveaux.total === 0 ? (
        <p className="text-petit leading-relaxed text-ink-subtle">Réussis un premier exercice : tes niveaux apparaîtront ici.</p>
      ) : (
        <div className="flex flex-col gap-[7px]">
          {([5, 4, 3, 2, 1] as Niveau[]).map((n) => {
            const nb = stats.niveaux.parNiveau[n]
            const aRevoir = n === 3 && stats.niveaux.aRevoir > 0 ? `, dont ${stats.niveaux.aRevoir} à revoir` : ''
            return (
              <Barre
                key={n}
                nom={`${n}. ${libelleNiveau(n)}`}
                part={nb / stats.niveaux.total}
                valeur={String(nb)}
                aide={`Niveau ${n} sur 5, ${libelleNiveau(n).toLowerCase()} : ${nb} notion${nb > 1 ? 's' : ''}${aRevoir}`}
                ton={n >= 4 ? 'mastered' : 'accent'}
              />
            )
          })}
        </div>
      )}
    </Section>
  )

  const blocControles = (
    <Section titre="Mes contrôles">
      {stats.controles.length === 0 ? (
        <p className="text-petit text-ink-subtle">Aucun contrôle annoncé pour l’instant.</p>
      ) : (
        <ul className="flex flex-col">
          {stats.controles.slice(0, 6).map((c) => (
            <li key={c.controle.id} className="flex items-center gap-2.5 border-t border-divider py-2 first:border-t-0 first:pt-0">
              <div className="flex min-w-0 flex-1 flex-col gap-px">
                <span className="text-petit font-semibold text-ink">{c.chapitres.join(' · ') || 'Contrôle'}</span>
                <span className="text-petit text-ink-subtle">{dateDuControle(c.controle.date_controle)}</span>
              </div>
              {c.aVenir ? (
                <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-petit font-bold text-on-accent">
                  {c.pretes} notion{(c.pretes ?? 0) > 1 ? 's' : ''} prête{(c.pretes ?? 0) > 1 ? 's' : ''} sur {c.notions}
                </span>
              ) : c.controle.ressenti ? (
                // Le ressenti du lendemain et la note facultative (C15, migration 0039).
                <span
                  className={cn(
                    'shrink-0 rounded-full px-2 py-0.5 text-petit font-bold',
                    c.controle.ressenti === 'bien'
                      ? 'bg-mastered-50 text-mastered-700'
                      : c.controle.ressenti === 'moyen'
                        ? 'bg-progress-50 text-progress-700'
                        : 'bg-muted text-ink-soft',
                  )}
                >
                  {RESSENTI[c.controle.ressenti]}
                  {c.controle.note != null && c.controle.note_sur != null
                    ? ` · ${String(c.controle.note).replace('.', ',')}/${c.controle.note_sur}`
                    : ''}
                </span>
              ) : (
                <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-petit font-bold text-ink-soft">Passé</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Section>
  )

  const blocMois = (
    <section aria-label={titreDuMois(maintenant)} className="flex flex-col gap-1 rounded-panel bg-accent-50 px-3.5 py-3 lg:px-[18px] lg:py-4">
      <h2 className="text-petit font-bold text-ink lg:text-corps">{titreDuMois(maintenant)}</h2>
      <span className="text-petit leading-[19px] text-ink">{stats.mois.phrase}</span>
      <span className="text-petit text-ink-soft">Ton parent et le prof qui te suit voient aussi ce bilan.</span>
    </section>
  )

  return (
    <div className="flex flex-col gap-3 lg:gap-4">
      {plan.needsPlacement && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-panel border border-dashed border-locked-200 bg-surface px-3.5 py-3">
          <p className="text-petit leading-relaxed text-ink-subtle">
            Le test de départ trouve ce qui te bloque : tes progrès partiront de là.
          </p>
          <ButtonLink to="/test" size="sm">
            Faire le test
          </ButtonLink>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-3">
        {tuiles.map((t) => (
          <div key={t.nom} className="flex flex-col gap-0.5 rounded-panel border border-line bg-surface px-3 py-2.5 lg:gap-1 lg:px-4 lg:py-3.5">
            <span className="text-petit font-medium text-ink-subtle">{t.nom}</span>
            <span className="text-titre font-bold leading-7 text-ink lg:text-grand lg:leading-[34px]">{t.valeur}</span>
            <span className="text-petit text-ink-subtle">{t.sous}</span>
          </div>
        ))}
      </div>

      {ordinateur ? (
        <>
          <div className="flex flex-wrap gap-4">
            {blocSemaines}
            {blocMarche}
          </div>
          <div className="flex flex-wrap gap-4">
            <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-4">
              {blocDomaines}
              {blocNiveaux}
            </div>
            <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-4">
              {blocControles}
              {blocMois}
            </div>
          </div>
        </>
      ) : (
        <>
          {blocSemaines}
          {blocMarche}
          {blocDomaines}
          {blocNiveaux}
          {blocControles}
          {blocMois}
        </>
      )}
    </div>
  )
}

/** « 4e · 3 séances par semaine » : la ligne sous le prénom. */
export function LigneDeLEleve() {
  const { session } = useAuthenticatedSession()
  const { profile } = session
  return (
    <>
      {profile.niveau_scolaire && (
        <>
          <Level value={profile.niveau_scolaire} /> ·{' '}
        </>
      )}
      {profile.rythme_jours} séances par semaine
    </>
  )
}
