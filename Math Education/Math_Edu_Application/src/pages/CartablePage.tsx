import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { flashcards, getExercisesForSkill, getMindmap, getSkill, levelRank, mindmaps, skills, superExercises } from '@/content'
import { repository } from '@/data'
import {
  TITRE_DU_TYPE,
  chapitresDuControle,
  chapitresDuDomaine,
  domainesDuCartable,
  etatDesDefis,
  classesDuChapitre,
  etatDuGrand,
  exercicesDeLaNotion,
  etatDeLaNotion,
  lienDesDefis,
  nomDuDomaine,
  notionsDesDefis,
  ongletDe,
  pourTonControle,
  resumeDuChapitre,
  texteDuContenu,
  titreSansClasse,
  LIBELLE_GRAND,
  type OngletChapitre,
  type TypeResultat,
} from '@/lib/cartable'
import { devoirsParClasse, sujetsEnCartes } from '@/lib/annales'
import { cn } from '@/lib/cn'
import { construireIndex, rechercher } from '@/lib/recherche'
import { AppShell, PageBody } from '@/components/layout/AppShell'
import { ContenuDuChapitre, OngletsDuChapitre } from '@/components/cartable/Chapitre'
import { ButtonLink } from '@/components/ui/Button'
import { Level } from '@/components/ui/Misc'
import { PastilleClasse } from '@/components/cartable/PastilleClasse'
import { IconChevronLeft, IconChevronRight, IconSearch } from '@/components/ui/icons'
import { useAuthenticatedSession } from '@/state/session'
import { useEcranLarge, useLargeur } from '@/state/useEcran'
import { useDailyPlan } from '@/state/usePlan'
import type { Mindmap } from '@/types/content'

// Le Cartable (sprint C18, maquettes Cartable.dc.html et Ord-Cartable.dc.html) :
// la bibliotheque de l'eleve, qui remplace l'onglet Leçons (decision de
// Gauthier du 8 novembre 2026). Au telephone, une pile d'ecrans : accueil
// (recherche, raccourci du controle, onze domaines), domaine (ses chapitres),
// chapitre (quatre onglets), recherche. Sur ordinateur, trois colonnes :
// domaines et recherche, chapitres, chapitre ouvert.
//
// L'adresse porte tout l'etat (/cartable/C, /cartable/chapitre/MM-C-06?onglet=defis,
// /cartable/recherche?q=inverse) : le retour arriere et un lien partage
// retombent au meme endroit.

export type VueCartable = 'accueil' | 'domaine' | 'chapitre' | 'recherche'

export default function CartablePage({ vue }: { vue: VueCartable }) {
  const ordinateur = useEcranLarge()
  const { domaine: domaineParam = '', mindmapId = '' } = useParams()
  const mindmap = vue === 'chapitre' ? getMindmap(mindmapId) : undefined
  const domaines = useMemo(() => domainesDuCartable(null).map((d) => d.id), [])

  // Une adresse qui ne mene a rien renvoie a l'accueil du Cartable, pas a un ecran vide.
  if (vue === 'chapitre' && !mindmap) return <Navigate to="/cartable" replace />
  if (vue === 'domaine' && !domaines.includes(domaineParam)) return <Navigate to="/cartable" replace />

  return (
    <AppShell>
      {ordinateur ? (
        <CartableOrdinateur vue={vue} domaine={mindmap?.domain ?? domaineParam} mindmap={mindmap} />
      ) : (
        <PageBody className="flex flex-col gap-2.5 px-4 py-3.5">
          {vue === 'accueil' && <Accueil />}
          {vue === 'domaine' && <Domaine domaine={domaineParam} />}
          {vue === 'chapitre' && mindmap && <ChapitreTelephone mindmap={mindmap} />}
          {vue === 'recherche' && <Recherche />}
        </PageBody>
      )}
    </AppShell>
  )
}

// --- Briques communes --------------------------------------------------------

/** Le controle prevu et ses chapitres, s'il y en a un (useDailyPlan, en lecture seule). */
function useControle(): { titre: string; chapitres: Mindmap[] } | null {
  const plan = useDailyPlan()
  const chapitres = chapitresDuControle(plan.controle?.controle ?? null)
  if (!plan.controle || chapitres.length === 0) return null
  return { titre: pourTonControle(plan.controle.controle.date_controle, new Date()), chapitres }
}

function RaccourciControle({ controle }: { controle: { titre: string; chapitres: Mindmap[] } }) {
  return (
    <section aria-label={controle.titre} className="flex flex-col gap-2 rounded-panel bg-accent-50 px-3.5 py-3">
      <h2 className="text-[14px] font-bold text-accent-700">{controle.titre}</h2>
      {controle.chapitres.map((m) => (
        <Link
          key={m.id}
          to={`/cartable/chapitre/${m.id}`}
          className="flex min-h-[44px] items-center justify-between gap-2 rounded-card bg-surface px-3 py-2 text-ink transition hover:shadow-card"
        >
          <span className="text-[14px] font-semibold leading-snug">{titreSansClasse(m.title)}</span>
          <IconChevronRight size={16} className="shrink-0 text-ink-subtle" />
        </Link>
      ))}
    </section>
  )
}

/**
 * Annales du brevet (A12) : un raccourci pour l'eleve de 3e et au-dela, seulement
 * s'il y a des sujets publies (jamais de lien vers une page vide).
 */
function RaccourciAnnales() {
  const { session } = useAuthenticatedSession()
  const classe = session.profile.niveau_scolaire
  const concerne = !!classe && levelRank(classe) >= levelRank('3e')
  const [nb, setNb] = useState(0)
  useEffect(() => {
    if (!concerne) return
    let annule = false
    repository
      .getSujets()
      // La banque n'est pas faite de sujets complets : elle ne compte pas ici.
      .then((s) => !annule && setNb(sujetsEnCartes(s).length))
      .catch(() => undefined)
    return () => {
      annule = true
    }
  }, [concerne])
  if (!concerne || nb === 0) return null
  return (
    <Link
      to="/annales"
      className="flex min-h-[52px] items-center justify-between gap-3 rounded-panel border border-line bg-surface px-3.5 py-3 text-ink transition hover:shadow-card"
    >
      <span className="flex flex-col">
        <span className="text-[15px] font-semibold">Annales du brevet</span>
        <span className="text-[14px] text-ink-subtle">
          {nb} sujet{nb > 1 ? 's' : ''} complet{nb > 1 ? 's' : ''}, corrigé{nb > 1 ? 's' : ''} par Racine
        </span>
      </span>
      <IconChevronRight size={16} className="shrink-0 text-ink-subtle" />
    </Link>
  )
}

/**
 * Devoirs blancs (A11) : un raccourci des la 6e, seulement s'il y a un devoir
 * de la classe de l'eleve ou d'avant (jamais de lien vers une page vide).
 */
function RaccourciDevoirs() {
  const { session } = useAuthenticatedSession()
  const classe = session.profile.niveau_scolaire
  const concerne = !!classe && levelRank(classe) >= levelRank('6e')
  const [nb, setNb] = useState(0)
  useEffect(() => {
    if (!concerne) return
    let annule = false
    repository
      .getSujets()
      .then((s) => !annule && setNb(devoirsParClasse(s, classe).reduce((n, g) => n + g.devoirs.length, 0)))
      .catch(() => undefined)
    return () => {
      annule = true
    }
  }, [concerne, classe])
  if (!concerne || nb === 0) return null
  return (
    <Link
      to="/devoirs-blancs"
      className="flex min-h-[52px] items-center justify-between gap-3 rounded-panel border border-line bg-surface px-3.5 py-3 text-ink transition hover:shadow-card"
    >
      <span className="flex flex-col">
        <span className="text-[15px] font-semibold">Devoirs blancs</span>
        <span className="text-[14px] text-ink-subtle">
          {nb} devoir{nb > 1 ? 's' : ''} sur 20, un par chapitre, corrigé{nb > 1 ? 's' : ''} par Racine
        </span>
      </span>
      <IconChevronRight size={16} className="shrink-0 text-ink-subtle" />
    </Link>
  )
}

/** Fleche retour et titre, au telephone : la maquette remplace le logo par eux. */
function EnTeteRetour({ vers, titre }: { vers: string; titre: string }) {
  return (
    <div className="-mx-1 flex min-h-[44px] items-center gap-1">
      <Link to={vers} aria-label="Retour" className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] text-ink hover:bg-muted">
        <IconChevronLeft size={22} />
      </Link>
      <h1 className="min-w-0 flex-1 truncate text-[15px] font-semibold text-ink">{titre}</h1>
    </div>
  )
}

function texteDesChapitres(n: number): string {
  return n === 0 ? 'Plus tard' : `${n} chapitre${n > 1 ? 's' : ''}`
}

/** Carte d'un chapitre : titre, etiquette « contrôle », contenu, barre des notions acquises. */
function CarteChapitre({
  mindmap,
  controle,
  ouvert = false,
  avecContenu = true,
}: {
  mindmap: Mindmap
  controle: boolean
  ouvert?: boolean
  avecContenu?: boolean
}) {
  const { session } = useAuthenticatedSession()
  const r = resumeDuChapitre(mindmap, session.progress)
  const titre = titreSansClasse(mindmap.title)
  const largeur = r.notions === 0 ? 0 : Math.round((100 * r.acquises) / r.notions)
  return (
    <Link
      to={`/cartable/chapitre/${mindmap.id}`}
      aria-current={ouvert ? 'page' : undefined}
      className={cn(
        'flex flex-col gap-1.5 rounded-panel bg-surface px-3 py-2.5 text-ink transition hover:shadow-card',
        controle || ouvert ? 'border-2 border-accent' : 'border border-line',
        ouvert && 'bg-accent-50',
      )}
    >
      <span className="flex w-full items-start justify-between gap-2">
        <span className="text-[14px] font-semibold leading-[19px]">{titre}</span>
        <span className="flex shrink-0 items-center gap-1.5">
          {controle && (
            <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[14px] font-bold text-on-accent">contrôle</span>
          )}
          <PastilleClasse niveaux={classesDuChapitre(mindmap)} classe={session.profile.niveau_scolaire} />
        </span>
      </span>
      {avecContenu && <span className="text-[14px] text-ink-subtle">{texteDuContenu(r)}</span>}
      <span className="flex w-full items-center gap-2">
        <span
          className="h-1.5 flex-1 overflow-hidden rounded-[3px] bg-divider"
          role="img"
          aria-label={`${r.acquises} notion${r.acquises > 1 ? 's' : ''} acquise${r.acquises > 1 ? 's' : ''} sur ${r.notions}`}
        >
          <span className="block h-1.5 bg-mastered" style={{ width: `${largeur}%` }} />
        </span>
        <span className="text-[14px] text-ink-soft">
          {r.acquises} acquise{r.acquises > 1 ? 's' : ''} sur {r.notions}
        </span>
      </span>
    </Link>
  )
}

/** Chapitres d'un domaine : ceux jusqu'a sa classe, et ceux d'apres a la demande. */
function ListeDesChapitres({ domaine, ouvert, avecContenu }: { domaine: string; ouvert?: string; avecContenu: boolean }) {
  const { session } = useAuthenticatedSession()
  const plan = useDailyPlan()
  const classe = session.profile.niveau_scolaire
  const { deSaClasse, plusTard } = chapitresDuDomaine(domaine, classe)
  const duControle = new Set(plan.controle?.controle.chapitres ?? [])
  // Le chapitre ouvert peut etre d'une classe suivante : la liste reste ouverte.
  const [voirPlusTard, setVoirPlusTard] = useState(() => plusTard.some((m) => m.id === ouvert))

  return (
    <>
      {deSaClasse.length === 0 && (
        <p className="text-[14px] text-ink-subtle">Ce domaine commence plus tard que ta classe.</p>
      )}
      <ul className="flex flex-col gap-2.5">
        {deSaClasse.map((m) => (
          <li key={m.id}>
            <CarteChapitre mindmap={m} controle={duControle.has(m.id)} ouvert={m.id === ouvert} avecContenu={avecContenu} />
          </li>
        ))}
      </ul>
      {plusTard.length > 0 && (
        <>
          <button
            type="button"
            aria-expanded={voirPlusTard}
            onClick={() => setVoirPlusTard((v) => !v)}
            className="min-h-[44px] rounded-card border border-line bg-surface px-3 text-[14px] font-semibold text-accent-700 hover:bg-muted"
          >
            {voirPlusTard
              ? 'Cacher les classes suivantes'
              : `Voir les classes suivantes (${plusTard.length} chapitre${plusTard.length > 1 ? 's' : ''})`}
          </button>
          {voirPlusTard && (
            <ul className="flex flex-col gap-2.5" aria-label="Chapitres des classes suivantes">
              {plusTard.map((m) => (
                <li key={m.id}>
                  <CarteChapitre mindmap={m} controle={duControle.has(m.id)} ouvert={m.id === ouvert} avecContenu={avecContenu} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  )
}

/** L'onglet vit dans l'adresse (?onglet=) : le retour d'un exercice rouvre le meme onglet. */
function useOnglet(): [OngletChapitre, (o: OngletChapitre) => void] {
  const [parametres, setParametres] = useSearchParams()
  const onglet = ongletDe(parametres.get('onglet'))
  return [onglet, (o) => setParametres(o === 'exercices' ? {} : { onglet: o }, { replace: true })]
}

// --- Telephone ---------------------------------------------------------------

function Accueil() {
  const { session } = useAuthenticatedSession()
  const controle = useControle()
  const domaines = domainesDuCartable(session.profile.niveau_scolaire)
  return (
    <>
      <h1 className="font-display text-[24px] font-semibold text-ink">Mon cartable</h1>
      <Link
        to="/cartable/recherche"
        className="flex min-h-[48px] items-center gap-2.5 rounded-card border border-locked-200 bg-surface px-3.5 text-[15px] text-ink-subtle"
      >
        <IconSearch size={18} className="text-ink-soft" />
        Chercher une leçon, un exercice…
      </Link>
      {controle && <RaccourciControle controle={controle} />}
      <RaccourciDevoirs />
      <RaccourciAnnales />
      <h2 className="mt-1 text-[14px] font-bold text-ink-soft">Tous les domaines</h2>
      <ul className="flex flex-col gap-2.5">
        {domaines.map((d) => (
          <li key={d.id}>
            <Link
              to={`/cartable/${d.id}`}
              className="flex min-h-[48px] items-center gap-2.5 rounded-card border border-line bg-surface px-3 py-1.5 text-ink transition hover:border-accent-200"
            >
              <span className="flex-1 text-[14px] font-semibold">{d.nom}</span>
              <span className="text-[14px] text-ink-subtle">{texteDesChapitres(d.chapitres)}</span>
              <IconChevronRight size={16} className="text-ink-subtle" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}

function Domaine({ domaine }: { domaine: string }) {
  const { session } = useAuthenticatedSession()
  const classe = session.profile.niveau_scolaire
  const n = chapitresDuDomaine(domaine, classe).deSaClasse.length
  return (
    <>
      <EnTeteRetour vers="/cartable" titre={nomDuDomaine(domaine)} />
      {n > 0 && (
        <p className="text-[14px] text-ink-subtle">
          {texteDesChapitres(n)}
          {classe && (
            <>
              {' '}jusqu’à la <Level value={classe} />
            </>
          )}
          .
        </p>
      )}
      <ListeDesChapitres domaine={domaine} avecContenu />
    </>
  )
}

function ChapitreTelephone({ mindmap }: { mindmap: Mindmap }) {
  const [onglet, choisir] = useOnglet()
  return (
    <>
      <EnTeteRetour vers={`/cartable/${mindmap.domain}`} titre={titreSansClasse(mindmap.title)} />
      <OngletsDuChapitre onglet={onglet} onChoisir={choisir} ordinateur={false} />
      <div role="tabpanel">
        <ContenuDuChapitre mindmap={mindmap} onglet={onglet} ordinateur={false} />
      </div>
    </>
  )
}

function Recherche() {
  const [parametres, setParametres] = useSearchParams()
  const requete = parametres.get('q') ?? ''
  return (
    <>
      <EnTeteRetour vers="/cartable" titre="Chercher" />
      <ChampDeRecherche
        valeur={requete}
        onChange={(q) => setParametres(q ? { q } : {}, { replace: true })}
        autoFocus
        className="border-2 border-accent"
      />
      <ResultatsDeRecherche requete={requete} />
    </>
  )
}

// --- Recherche ---------------------------------------------------------------

function ChampDeRecherche({
  valeur,
  onChange,
  autoFocus,
  className,
}: {
  valeur: string
  onChange: (q: string) => void
  autoFocus?: boolean
  className?: string
}) {
  return (
    <label className={cn('flex min-h-[48px] items-center gap-2.5 rounded-card border border-locked-200 bg-surface px-3.5', className)}>
      <IconSearch size={18} className="shrink-0 text-ink-soft" />
      <input
        type="search"
        autoFocus={autoFocus}
        autoComplete="off"
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Chercher dans le cartable"
        aria-label="Chercher dans le cartable"
        className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-faint"
      />
    </label>
  )
}

interface Trouve {
  id: string
  titre: string
  detail: string
  /** null : rien a ouvrir (notion pas encore ouverte, sans chapitre). */
  lien: string | null
}

/** Les resultats de lib/recherche.ts, ranges par type comme dans la maquette. */
function ResultatsDeRecherche({ requete }: { requete: string }) {
  const { session } = useAuthenticatedSession()
  // L'index se construit une fois par visite : 331 competences, 80 cartes, 1 800 defis, 300 problemes.
  const index = useMemo(() => construireIndex({ skills, mindmaps, flashcards, superExercises }), [])
  const resultats = useMemo(() => rechercher(requete, index), [requete, index])

  if (requete.trim().length < 2) {
    return <p className="text-[14px] text-ink-subtle">Un chapitre, une notion, une formule : « fractions », « Pythagore », « 3/4 »…</p>
  }

  const maintenant = new Date()
  const groupes: [TypeResultat, Trouve[]][] = [
    [
      'lecon',
      resultats.cartes.map(({ objet: m }) => ({
        id: m.id,
        titre: titreSansClasse(m.title),
        detail: nomDuDomaine(m.domain),
        lien: `/cartable/chapitre/${m.id}?onglet=lecon`,
      })),
    ],
    [
      'exercices',
      resultats.competences
        .filter(({ objet: s }) => getExercisesForSkill(s.id).length > 0)
        .map(({ objet: s }) => {
          const e = exercicesDeLaNotion(s.id, session.attempts)
          const avant = etatDeLaNotion(session.progress, s.id) === 'il_faut_dabord'
          return {
            id: s.id,
            titre: s.label,
            detail: `${e.total} exercice${e.total > 1 ? 's' : ''} · ${e.faits} fait${e.faits > 1 ? 's' : ''}${avant ? ' · il faut d’abord ses prérequis' : ''}`,
            // Le chapitre montre la notion parmi les autres ; sans chapitre, l'exercice directement.
            lien: s.mindmap_id ? `/cartable/chapitre/${s.mindmap_id}` : `/exercice/${s.id}`,
          }
        }),
    ],
    [
      'defis',
      notionsDesDefis(resultats.defis.map(({ objet }) => objet.skill_id)).flatMap((id) => {
        const s = getSkill(id)
        if (!s) return []
        const etat = etatDesDefis([id], session.defis, maintenant)
        return [{ id, titre: s.label, detail: `${etat.total} carte${etat.total > 1 ? 's' : ''} défi · ${etat.sues} sue${etat.sues > 1 ? 's' : ''}`, lien: lienDesDefis(id, etat) }]
      }),
    ],
    [
      'grands',
      resultats.grands.map(({ objet: sx }) => ({
        id: sx.id,
        titre: sx.title,
        detail: `${sx.duree_estimee_min} min environ · ${LIBELLE_GRAND[etatDuGrand(sx, session.superAttempts).etat].toLowerCase()}`,
        lien: `/super/${sx.id}`,
      })),
    ],
  ]
  const nonVides = groupes.filter(([, items]) => items.length > 0)

  if (nonVides.length === 0) {
    return <p className="text-[14px] text-ink-subtle">Rien trouvé pour « {requete} ». Essaie un seul mot, ou le nom du chapitre.</p>
  }

  return (
    <div className="flex flex-col gap-3">
      {nonVides.map(([type, items]) => (
        <section key={type} aria-label={TITRE_DU_TYPE[type]} className="flex flex-col gap-1.5">
          <h2 className="text-[14px] font-bold text-ink-subtle">{TITRE_DU_TYPE[type]}</h2>
          <ul className="flex flex-col gap-1.5">
            {items.map((i) => (
              <li key={i.id}>
                <LigneTrouvee trouve={i} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function LigneTrouvee({ trouve }: { trouve: Trouve }) {
  const contenu: ReactNode = (
    <>
      <span className="text-[14px] font-semibold text-ink">{trouve.titre}</span>
      <span className="text-[14px] text-ink-subtle">{trouve.detail}</span>
    </>
  )
  const classe = 'flex min-h-[48px] flex-col justify-center gap-0.5 rounded-card border border-line bg-surface px-3 py-2'
  return trouve.lien ? (
    <Link to={trouve.lien} className={cn(classe, 'transition hover:border-accent-200')}>
      {contenu}
    </Link>
  ) : (
    <div className={classe}>{contenu}</div>
  )
}

// --- Ordinateur --------------------------------------------------------------

/**
 * Trois colonnes (Ord-Cartable.dc.html). Les largeurs tiennent a 1280 px a cote
 * du rail de navigation (232 px) ; plus etroit, la troisieme passe dessous. Sans domaine dans l'adresse, la
 * colonne du milieu montre celui du controle prevu, sinon le premier domaine
 * de sa classe : l'ecran n'arrive jamais vide.
 */
function CartableOrdinateur({ vue, domaine, mindmap }: { vue: VueCartable; domaine: string; mindmap?: Mindmap }) {
  const { session } = useAuthenticatedSession()
  const navigate = useNavigate()
  const [parametres] = useSearchParams()
  const requete = vue === 'recherche' ? parametres.get('q') ?? '' : ''
  const controle = useControle()
  const domaines = domainesDuCartable(session.profile.niveau_scolaire)
  const choisi = domaine || controle?.chapitres[0].domain || domaines.find((d) => d.chapitres > 0)?.id || domaines[0]?.id

  return (
    <PageBody className="max-w-[1360px]">
      <div className="flex flex-wrap items-start gap-5">
        <aside aria-label="Domaines" className="flex min-w-0 max-w-[240px] flex-[1_1_200px] flex-col gap-2.5">
          <ChampDeRecherche
            valeur={requete}
            onChange={(q) => navigate(q ? `/cartable/recherche?q=${encodeURIComponent(q)}` : '/cartable/recherche', { replace: vue === 'recherche' })}
            autoFocus={vue === 'recherche'}
          />
          {controle && <RaccourciControle controle={controle} />}
          <RaccourciDevoirs />
          <RaccourciAnnales />
          <ul className="flex flex-col gap-1.5">
            {domaines.map((d) => {
              const actif = vue !== 'recherche' && d.id === choisi
              return (
                <li key={d.id}>
                  <Link
                    to={`/cartable/${d.id}`}
                    aria-current={actif ? 'page' : undefined}
                    className={cn(
                      'flex min-h-[44px] items-center justify-between gap-2 rounded-[10px] px-3 py-1.5 text-ink transition',
                      actif ? 'border-2 border-accent bg-accent-50' : 'border border-line bg-surface hover:border-accent-200',
                    )}
                  >
                    <span className="text-[14px] font-semibold">{d.nom}</span>
                    <span className="text-[14px] text-ink-subtle">{d.chapitres}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </aside>

        {vue === 'recherche' ? (
          <section aria-label="Résultats" className="min-w-0 flex-[999_1_380px] rounded-panel border border-line bg-surface p-5">
            <h1 className="mb-3 font-display text-[22px] font-semibold text-ink">Chercher dans le cartable</h1>
            <ResultatsDeRecherche requete={requete} />
          </section>
        ) : (
          <>
            <section aria-label="Chapitres" className="flex min-w-0 max-w-[300px] flex-[1_1_240px] flex-col gap-2">
              <h2 className="font-display text-[22px] font-semibold text-ink">{nomDuDomaine(choisi)}</h2>
              {/* key : changer de domaine repart de sa propre liste (classes suivantes repliees). */}
              <ListeDesChapitres key={choisi} domaine={choisi} ouvert={mindmap?.id} avecContenu={false} />
            </section>
            <section aria-label="Chapitre ouvert" className="min-w-0 flex-[999_1_380px] rounded-panel border border-line bg-surface px-5 py-[18px]">
              {mindmap ? (
                <ChapitreOrdinateur mindmap={mindmap} />
              ) : (
                <p className="py-10 text-center text-[14px] text-ink-subtle">Choisis un chapitre pour voir sa leçon, ses exercices, ses cartes défi et ses grands problèmes.</p>
              )}
            </section>
          </>
        )}
      </div>
    </PageBody>
  )
}

function ChapitreOrdinateur({ mindmap }: { mindmap: Mindmap }) {
  const { session } = useAuthenticatedSession()
  const [onglet, choisir] = useOnglet()
  const r = resumeDuChapitre(mindmap, session.progress)
  // A 1024 px, le panneau ne fait que 450 px : le tableau des notions y
  // cachait deux colonnes (audit R5, G1). En dessous de 640 px, la mise en
  // page du telephone.
  const panneau = useRef<HTMLDivElement>(null)
  const largeur = useLargeur(panneau)
  const large = largeur === null || largeur >= 640
  return (
    <div ref={panneau} className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[24px] font-semibold leading-[30px] text-ink">{titreSansClasse(mindmap.title)}</h1>
          <span className="text-[14px] text-ink-subtle">{texteDuContenu(r, ['carte défi', 'cartes défi'])}</span>
        </div>
        <ButtonLink to={`/cartes/${mindmap.id}/fiche`} variant="secondary" size="sm">
          Fiche à imprimer
        </ButtonLink>
      </div>
      <OngletsDuChapitre onglet={onglet} onChoisir={choisir} ordinateur={large} />
      <div role="tabpanel">
        <ContenuDuChapitre mindmap={mindmap} onglet={onglet} ordinateur={large} />
      </div>
    </div>
  )
}
