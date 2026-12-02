import { Fenetre } from '@/components/ui/Fenetre'
import { MonPlanDeRevision } from '@/components/annales/PlanDeRevision'
import { MonParent } from '@/components/compte/MonParent'
import { BandeauSemaine } from '@/components/accueil/BandeauxR6'
import { resumeSemaine } from '@/lib/resumeSemaine'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'

import { classeEnClair, formatDateLong, formatEuros, initials } from '@/lib/format'
import { erreurDeParcours, parcoursEnClair, parcoursPourLaClasse } from '@/lib/parcoursLycee'
import { ChoixParcoursLycee } from '@/components/profil/ChoixParcoursLycee'
import { ageFrom, estMineur, needsParentalConsent } from '@/lib/age'
import { ConnexionCard } from '@/components/compte/ConnexionCard'
import { ConsentementNotice } from '@/components/compte/ConsentementNotice'
import { RythmeCard } from '@/components/compte/RythmeCard'
import { LigneDeLEleve, MesProgres } from '@/components/profil/MesProgres'
import { cn } from '@/lib/cn'
import { parentRattache, travailBloque } from '@/lib/consentement'
import { palierDe } from '@/lib/palier'
import { THEMES, themeDe } from '@/lib/themes'
import { ProfilPublicCard } from '@/components/prof/ProfilPublicCard'
import type { ModificationEnAttente } from '@/types/domain'
import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, CardTitle } from '@/components/ui/Card'
import { Field, Select, TextInput, Toggle } from '@/components/ui/Field'
import { Avatar, Level, Notice } from '@/components/ui/Misc'
import {
  IconCalendar,
  IconCard,
  IconCheck,
  IconDownload,
  IconEye,
  IconFamily,
  IconKey,
  IconMessage,
  IconPalette,
  IconPath,
  IconShare,
  IconUser,
} from '@/components/ui/icons'
import { VisibiliteProfs } from '@/components/relation/MiseEnRelation'
import { useAuthenticatedSession } from '@/state/session'
import { useEcranLarge } from '@/state/useEcran'
import { repository, RepositoryError } from '@/data'
import { telechargerJson } from '@/lib/telecharger'
import { SCHOOL_LEVELS, type SchoolLevel } from '@/types/content'

// Profil (sprint C18, maquettes Profil.dc.html, Profil-2-reglages.dc.html et
// Ord-Profil.dc.html). Pour l'eleve, deux onglets : « Mes progrès » (toutes
// les statistiques, decision de Gauthier du 8 novembre 2026) et « Mes
// réglages ». Sur ordinateur, les progres a gauche et les reglages dans une
// colonne a droite. Le professeur et le parent n'ont que les reglages.
//
// Les reglages sont des lignes, comme la maquette ; chaque ligne ouvre sur
// place la carte qui existait deja (rythme, connexion, abonnement, donnees...).
// Aucune fonction du profil d'avant n'est perdue, et aucune ligne n'annonce ce
// qui n'existe pas.

type Onglet = 'progres' | 'reglages'

export default function ProfilePage() {
  const { session } = useAuthenticatedSession()
  const ordinateur = useEcranLarge()
  const [parametres, setParametres] = useSearchParams()
  const { profile } = session
  const isStudent = profile.role === 'eleve'
  // L'onglet vit dans l'adresse (?onglet=reglages) : le retour d'un ecran ouvert
  // depuis les reglages (abonnement, mes profs) y revient.
  const onglet: Onglet = parametres.get('onglet') === 'reglages' ? 'reglages' : 'progres'
  const choisir = (o: Onglet) => setParametres(o === 'progres' ? {} : { onglet: o }, { replace: true })
  // « Mes 7 derniers jours » a quitte l'accueil pour Profil (option A de
  // l'accueil, decision du 2 decembre 2026).
  const semaine = useMemo(() => resumeSemaine(session, new Date()), [session])

  if (!isStudent) {
    return (
      <AppShell>
        <PageBody className="max-w-[760px]">
          <PageHeader title="Mon profil" />
          <MesReglages />
        </PageBody>
      </AppShell>
    )
  }

  const prenom = profile.prenom || 'Toi'
  const avatar = (
    <Avatar initials={initials(profile.prenom, profile.nom)} size={ordinateur ? 'xl' : 'lg'} tone="accent" />
  )

  if (ordinateur) {
    return (
      <AppShell>
        <PageBody className="max-w-[1360px]">
          <div className="flex flex-wrap items-start gap-5">
            <div className="flex min-w-0 flex-[999_1_640px] flex-col gap-4">
              <div className="flex items-center gap-3.5">
                {avatar}
                <div className="flex flex-col gap-0.5">
                  <h1 className="font-display text-grand font-semibold text-ink">Mes progrès</h1>
                  <span className="text-petit text-ink-subtle">
                    {prenom}
                    {profile.niveau_scolaire && (
                      <>
                        {' '}· <Level value={profile.niveau_scolaire} />
                      </>
                    )}{' '}
                    · depuis le {formatDateLong(profile.cree_le)}
                  </span>
                </div>
              </div>
              <ConsentementNotice />
              <BandeauSemaine semaine={semaine} grand />
              <MonPlanDeRevision />
              <MesProgres ordinateur />
            </div>
            <aside aria-label="Mes réglages" className="flex min-w-0 max-w-[340px] flex-[1_1_280px] flex-col gap-3 rounded-panel border border-line bg-surface px-[18px] py-4">
              <h2 className="text-corps font-bold text-ink">Mes réglages</h2>
              <MesReglages compact />
            </aside>
          </div>
        </PageBody>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <PageBody className="flex flex-col gap-3 px-4 py-3.5">
        <div className="flex items-center gap-3">
          {avatar}
          <div className="flex min-w-0 flex-col gap-0.5">
            <h1 className="truncate text-titre font-bold text-ink">{prenom}</h1>
            <span className="text-petit text-ink-subtle">
              <LigneDeLEleve />
            </span>
          </div>
        </div>
        <ConsentementNotice />
        <div role="tablist" aria-label="Mon profil" className="grid grid-cols-2 gap-1 rounded-card bg-muted p-1">
          {(
            [
              ['progres', 'Mes progrès'],
              ['reglages', 'Mes réglages'],
            ] as const
          ).map(([id, nom]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={onglet === id}
              onClick={() => choisir(id)}
              className={cn(
                'min-h-[44px] rounded-[9px] text-petit font-semibold transition-colors',
                onglet === id ? 'bg-surface text-accent-700 shadow-card' : 'text-ink-subtle hover:text-ink',
              )}
            >
              {nom}
            </button>
          ))}
        </div>
        <div role="tabpanel">
          {onglet === 'progres' ? (
            <div className="flex flex-col gap-4">
              <BandeauSemaine semaine={semaine} />
              <MonPlanDeRevision />
              <MesProgres ordinateur={false} />
            </div>
          ) : (
            <MesReglages />
          )}
        </div>
      </PageBody>
    </AppShell>
  )
}

// --- Les lignes de reglage ----------------------------------------------------

/**
 * Une ligne de la maquette : titre, detail, et une action. L'action ouvre la
 * carte du reglage juste dessous (`panneau`), ou mene a un autre ecran (`lien`).
 */
// Retours du 25 novembre 2026 (R3) : une liste plus visuelle, comme les
// reglages d'un telephone. Chaque ligne a sa pastille d'icone coloree, et les
// lignes vont par groupes titres (moi, mes proches, mon compte).
type Ton = 'accent' | 'mastered' | 'progress' | 'racine' | 'lien' | 'locked'

const PASTILLE: Record<Ton, string> = {
  accent: 'bg-accent-50 text-accent-700',
  mastered: 'bg-mastered-50 text-mastered-700',
  progress: 'bg-progress-50 text-progress-700',
  racine: 'bg-racine-50 text-racine',
  lien: 'bg-lien-50 text-lien',
  locked: 'bg-locked-50 text-ink-soft',
}

function Pastille({ ton, children }: { ton: Ton; children: ReactNode }) {
  return (
    <span aria-hidden className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-[12px]', PASTILLE[ton])}>
      {children}
    </span>
  )
}

/** Un groupe de lignes sous un titre ; sur telephone, une seule carte. */
function Groupe({ titre, compact, children }: { titre: string; compact: boolean; children: ReactNode }) {
  return (
    <div role="group" aria-label={titre} className="flex flex-col gap-1.5">
      <span className="px-1 text-petit font-bold text-ink-subtle">{titre}</span>
      <div
        className={cn(
          'flex flex-col divide-y divide-divider',
          !compact && 'overflow-hidden rounded-card border border-line bg-surface',
        )}
      >
        {children}
      </div>
    </div>
  )
}

function Ligne({
  titre,
  icone,
  ton,
  detail,
  action,
  ouvert,
  onBasculer,
  lien,
  compact,
  children,
}: {
  titre: string
  icone: ReactNode
  ton: Ton
  detail?: ReactNode
  action?: string
  ouvert?: boolean
  onBasculer?: () => void
  lien?: string
  compact: boolean
  children?: ReactNode
}) {
  const bouton =
    'min-h-[44px] shrink-0 rounded-[10px] border border-accent-200 bg-surface px-3 text-petit font-semibold text-accent-700 hover:bg-accent-50'
  return (
    <section aria-label={titre} className={cn('flex flex-col gap-2.5', compact ? 'py-2.5' : 'px-3 py-3')}>
      <div className="flex items-center gap-3">
        <Pastille ton={ton}>{icone}</Pastille>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-petit font-semibold text-ink">{titre}</span>
          {/* Un email long passe a la ligne au lieu de depasser (R2). */}
          {detail && <span className="text-petit leading-[18px] text-ink-subtle [overflow-wrap:anywhere]">{detail}</span>}
        </div>
        {lien && action && (
          <Link to={lien} className={cn(bouton, 'inline-flex items-center')}>
            {action}
          </Link>
        )}
        {onBasculer && action && (
          <button type="button" aria-haspopup="dialog" aria-expanded={ouvert} onClick={onBasculer} className={bouton}>
            {action}
          </button>
        )}
      </div>
      {/* Retours du 25 novembre 2026 (R1) : un reglage a modifier s'ouvre en
          fenetre ; un reglage sans bouton (interrupteur) reste sur la ligne. */}
      {!onBasculer && !lien && <div className={compact ? '' : 'pl-[52px]'}>{children}</div>}
      {onBasculer && ouvert && (
        <Fenetre titre={titre} onFermer={onBasculer} large={titre === 'Mon compte'}>
          {children}
        </Fenetre>
      )}
    </section>
  )
}

const NOMS_DES_JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']

function texteDuRythme(rythme: number, jours: number[]): string {
  const seances = `${rythme} séance${rythme > 1 ? 's' : ''}`
  if (jours.length === 0) return `${seances} par semaine, jours à choisir`
  return `${seances} : ${jours.map((j) => NOMS_DES_JOURS[j - 1]).join(', ')}`
}

function texteDuParent(profile: ReturnType<typeof useAuthenticatedSession>['session']['profile']): string {
  if (parentRattache(profile)) return `Rattaché : ${profile.email_parent}`
  const avantQuinze = needsParentalConsent('eleve', profile.date_naissance ?? '')
  if (!profile.email_parent) {
    return avantQuinze ? 'Aucun email de parent : il en faut un avant 15 ans' : 'Aucun pour l’instant : tu peux en inviter un'
  }
  return avantQuinze ? `Accord attendu de ${profile.email_parent}` : `Invitation envoyée à ${profile.email_parent}`
}

type Panneau = 'compte' | 'rythme' | 'parent' | 'connexion' | 'abonnement' | 'donnees' | 'fiche'

function MesReglages({ compact = false }: { compact?: boolean }) {
  const { session, updateProfile, getModificationsEnAttente, signOut } = useAuthenticatedSession()
  const navigate = useNavigate()
  const { profile } = session
  const isStudent = profile.role === 'eleve'
  const isTeacher = profile.role === 'prof'
  // Au primaire, l'abonnement, les profs et « visible des professeurs » sont
  // l'affaire du parent (audit UX, AUDIT_UX.md §5) : l'eleve ne les voit pas.
  const primaire = palierDe(profile) === 'primaire'
  const [ouvert, setOuvert] = useState<Panneau | null>(null)
  const basculer = (p: Panneau) => () => setOuvert((o) => (o === p ? null : p))

  // Demandes soumises au parent, affichees tant qu'il n'a pas tranche.
  const [enAttente, setEnAttente] = useState<ModificationEnAttente[]>([])
  const relireEnAttente = useCallback(() => {
    if (profile.role !== 'eleve') return
    getModificationsEnAttente()
      .then(setEnAttente)
      .catch(() => setEnAttente([]))
  }, [getModificationsEnAttente, profile.role])
  useEffect(relireEnAttente, [relireEnAttente])

  const commun = { compact }

  return (
    <div className="flex flex-col gap-4">
      {/* Une demande en attente du parent se voit sans rien ouvrir. */}
      {enAttente.map((demande) => (
        <Notice key={demande.id} tone="progress" icon="!">
          {demande.champ === 'email'
            ? `Nouvelle adresse ${demande.nouvelle_valeur}`
            : demande.champ === 'niveau_scolaire'
              ? `Passage en ${demande.nouvelle_valeur}`
              : demande.champ === 'visible_profs'
                ? 'Visible des professeurs'
                : `Nouvelle date de naissance (${formatDateLong(demande.nouvelle_valeur)})`}{' '}
          en attente de l'accord de {demande.email_parent}, jusqu'au {formatDateLong(demande.expire_le)}.
        </Notice>
      ))}

      <Groupe titre="Moi" compact={compact}>
        <Ligne
          {...commun}
          titre="Mon compte"
          icone={<IconUser />}
          ton="accent"
          detail={
            <>
              {profile.prenom} {profile.nom}
              {isStudent && profile.niveau_scolaire && (
                <>
                  {' '}· <Level value={profile.niveau_scolaire} />
                  {parcoursEnClair(parcoursPourLaClasse(profile.niveau_scolaire, profile)) &&
                    `, ${parcoursEnClair(parcoursPourLaClasse(profile.niveau_scolaire, profile))}`}
                </>
              )}
            </>
          }
          action="Modifier"
          ouvert={ouvert === 'compte'}
          onBasculer={basculer('compte')}
        >
          <MonCompte onDemandeEnvoyee={relireEnAttente} />
        </Ligne>

        {isStudent && (
          <Ligne
            {...commun}
            titre="Mon rythme et mes rappels"
            icone={<IconCalendar />}
            ton="mastered"
            detail={texteDuRythme(profile.rythme_jours, profile.jours_travail)}
            action="Changer"
            ouvert={ouvert === 'rythme'}
            onBasculer={basculer('rythme')}
          >
            <RythmeCard />
          </Ligne>
        )}

        <Ambiances compact={compact} />
      </Groupe>

      <Groupe titre={isTeacher ? 'Mes élèves' : 'Mes proches'} compact={compact}>
        {isTeacher && (
          <Ligne
            {...commun}
            titre="Ma fiche de professeur"
            icone={<IconUser />}
            ton="accent"
            detail="Ce que voient les élèves et les parents"
            action="Modifier"
            ouvert={ouvert === 'fiche'}
            onBasculer={basculer('fiche')}
          >
            <ProfilPublicCard />
          </Ligne>
        )}

        {isStudent && !primaire && (
          <Ligne {...commun} titre="Mes profs" icone={<IconMessage />} ton="lien" detail="Ceux qui te suivent, et vos messages" action="Voir" lien="/mes-profs" />
        )}

        {(isStudent || session.profile.role === 'prof') && (
          <Ligne {...commun} titre="Mentorat" icone={<IconPath />} ton="racine" detail="Un mentor pendant un trimestre, le parent dans la boucle" action="Voir" lien="/mentorat" />
        )}

        {isStudent && (
          <Ligne
            {...commun}
            titre="Mon parent"
            icone={<IconFamily />}
            ton="progress"
            detail={texteDuParent(profile)}
            action="Voir"
            ouvert={ouvert === 'parent'}
            onBasculer={basculer('parent')}
          >
            <MonParent onCorriger={() => setOuvert('compte')} />
          </Ligne>
        )}

        {isStudent && !primaire && (
          <Ligne {...commun} titre="Visible des professeurs" icone={<IconEye />} ton="lien">
            <VisibiliteProfs onDemandeEnvoyee={relireEnAttente} />
          </Ligne>
        )}

        <Ligne {...commun} titre="Partage avec mon professeur" icone={<IconShare />} ton="mastered">
          <Toggle
            label="Partager ma progression avec mon professeur"
            checked={profile.partage_progression_prof}
            onChange={(value) => updateProfile({ partage_progression_prof: value })}
          />
          {/* « Résumé hebdo au parent » reviendra avec son envoi (sprint 4) :
              un reglage qui n'envoie rien est un texte mensonger (regle 2). */}
        </Ligne>
      </Groupe>

      <Groupe titre="Mon compte et mes données" compact={compact}>
        <Ligne
          {...commun}
          titre="Connexion"
          icone={<IconKey />}
          ton="locked"
          detail={profile.email}
          action="Changer"
          ouvert={ouvert === 'connexion'}
          onBasculer={basculer('connexion')}
        >
          <ConnexionCard onDemandeEnvoyee={relireEnAttente} />
        </Ligne>

        {isStudent && !primaire && (
          <Ligne
            {...commun}
            titre="Abonnement"
            icone={<IconCard />}
            ton="progress"
            detail="Pour ton parent. Rien n’est payé pendant la bêta"
            action="Voir"
            ouvert={ouvert === 'abonnement'}
            onBasculer={basculer('abonnement')}
          >
            <SubscriptionCard abonnement={profile.abonnement} />
          </Ligne>
        )}

        <Ligne
          {...commun}
          titre="Mes données"
          icone={<IconDownload />}
          ton="locked"
          detail="Les télécharger ou supprimer ton compte"
          action="Gérer"
          ouvert={ouvert === 'donnees'}
          onBasculer={basculer('donnees')}
        >
          <div>
            <p className="text-petit leading-relaxed text-ink-subtle">
              Données hébergées dans l'Union européenne. Seules les informations nécessaires au suivi pédagogique
              sont conservées.
            </p>
            <DataRights />
          </div>
        </Ligne>
      </Groupe>

      <p className="mt-1 text-petit text-ink-subtle">Connecté en tant que {profile.email}.</p>
      <Button
        variant="secondary"
        fullWidth
        onClick={() => {
          void signOut()
          navigate('/connexion')
        }}
      >
        Se déconnecter
      </Button>
    </div>
  )
}

/**
 * L'ambiance en pastilles (maquette) : chaque pastille porte la vraie couleur
 * de son ambiance (data-theme), sans couleur ecrite en dur. Le choix part sur
 * le compte (migration 0037) : le meme sur le telephone et l'ordinateur.
 */
function Ambiances({ compact }: { compact: boolean }) {
  const { session, updateProfile } = useAuthenticatedSession()
  const theme = themeDe(session.profile)
  return (
    <section aria-label="Ambiance" className={cn('flex flex-col gap-2.5', compact ? 'py-2.5' : 'px-3 py-3')}>
      <div className="flex items-center gap-3">
        <Pastille ton="racine">
          <IconPalette />
        </Pastille>
        <span className="text-petit font-semibold text-ink">Ambiance</span>
      </div>
      <ul className="grid grid-cols-5 gap-1.5">
        {THEMES.map((t) => {
          const actif = t.id === theme
          const court = t.id === 'clair' ? 'Clair' : t.id === 'vif' ? 'Vif' : t.nom
          return (
            <li key={t.id}>
              <button
                type="button"
                aria-pressed={actif}
                aria-label={t.nom}
                title={t.description}
                onClick={() => void updateProfile({ theme: t.id })}
                className={cn(
                  'flex min-h-[56px] w-full flex-col items-center justify-center gap-1 rounded-card bg-surface px-0.5',
                  actif ? 'border-2 border-accent' : 'border border-line hover:border-accent-200',
                )}
              >
                <span data-theme={t.id} aria-hidden className="h-[22px] w-[22px] rounded-full bg-accent" />
                <span className="flex items-center gap-0.5 text-petit text-ink-soft">
                  {court}
                  {actif && <IconCheck size={10} className="text-accent" />}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

// --- Mon compte (identite) ------------------------------------------------------

function MonCompte({ onDemandeEnvoyee }: { onDemandeEnvoyee: () => void }) {
  const { session, updateProfile, modifierProfil, demanderModification, isDemo } = useAuthenticatedSession()
  const { profile } = session

  const [editing, setEditing] = useState(false)
  const brouillonDe = () => ({
    prenom: profile.prenom,
    nom: profile.nom,
    niveau: profile.niveau_scolaire ?? '',
    naissance: profile.date_naissance ?? '',
    emailParent: profile.email_parent ?? '',
    parcours: { voie_lycee: profile.voie_lycee, serie_techno: profile.serie_techno, options_maths: profile.options_maths },
  })
  const [draft, setDraft] = useState(brouillonDe)
  const [erreurs, setErreurs] = useState<Record<string, string>>({})
  const [retour, setRetour] = useState<{ ton: 'mastered' | 'progress'; texte: string } | null>(null)
  const [pending, setPending] = useState(false)

  // Un mineur ne change sa date de naissance qu'avec l'accord de son parent ;
  // la premiere saisie, elle, est libre (migration 0011).
  const mineur = estMineur(profile.date_naissance)
  const isTeacher = profile.role === 'prof'
  // Les blocs scolaires (niveau, consentement parental) ne concernent que l'eleve.
  const isStudent = profile.role === 'eleve'

  const save = async () => {
    const naissanceChangee = draft.naissance !== (profile.date_naissance ?? '')
    const viaParent = naissanceChangee && mineur
    // La classe d'un mineur aussi passe par son parent, une fois saisie (0034).
    const classeChangee = (draft.niveau || null) !== profile.niveau_scolaire
    const classeViaParent = classeChangee && mineur && profile.niveau_scolaire !== null
    const emailParent = draft.emailParent.trim()

    const suivantes: Record<string, string> = {}
    if (!draft.prenom.trim()) suivantes.prenom = 'Indique ton prénom.'
    if (!draft.nom.trim()) suivantes.nom = 'Indique ton nom de famille.'
    const erreurParcours = isStudent ? erreurDeParcours(draft.niveau, draft.parcours) : null
    if (erreurParcours) suivantes.parcours = erreurParcours
    // Voie et maths : libres, sans passer par le parent (0041). Envoyees
    // seulement si elles changent, pour ne pas dependre de la migration.
    const parcours = parcoursPourLaClasse(draft.niveau, draft.parcours)
    const parcoursChange =
      parcours.voie_lycee !== profile.voie_lycee ||
      parcours.serie_techno !== profile.serie_techno ||
      parcours.options_maths.join() !== profile.options_maths.join()
    if (isStudent && naissanceChangee && ageFrom(draft.naissance) === null) {
      suivantes.naissance = 'Cette date ne semble pas valide.'
    }
    if (emailParent && !/^\S+@\S+\.\S+$/.test(emailParent)) {
      suivantes.emailParent = 'Cette adresse semble incomplète.'
    } else if (isStudent && !emailParent && needsParentalConsent('eleve', draft.naissance)) {
      // Avant 15 ans, quelle que soit la voie (directe ou par le parent), il
      // faut l'adresse d'un parent.
      suivantes.emailParent = "Email d'un parent obligatoire avant 15 ans."
    }
    setErreurs(suivantes)
    if (Object.keys(suivantes).length > 0) return

    setPending(true)
    setRetour(null)
    try {
      await modifierProfil({
        prenom: draft.prenom.trim(),
        nom: draft.nom.trim(),
        ...(isStudent
          ? {
              ...(classeViaParent ? {} : { niveau_scolaire: (draft.niveau || null) as SchoolLevel | null }),
              email_parent: emailParent || null,
              ...(parcoursChange ? parcours : {}),
              ...(naissanceChangee && !viaParent ? { date_naissance: draft.naissance } : {}),
            }
          : {}),
      })
      const enAttenteDe: string[] = []
      let destinataire = ''
      if (viaParent) {
        destinataire = (await demanderModification('date_naissance', draft.naissance)).envoye_a
        enAttenteDe.push('de date de naissance')
      }
      if (classeViaParent && draft.niveau) {
        destinataire = (await demanderModification('niveau_scolaire', draft.niveau)).envoye_a
        enAttenteDe.push('de classe')
      }
      if (enAttenteDe.length > 0) {
        onDemandeEnvoyee()
        setRetour({
          ton: 'mastered',
          texte: `Profil enregistré. Le changement ${enAttenteDe.join(' et ')} attend l'accord de ${destinataire}.`,
        })
      } else {
        setRetour({ ton: 'mastered', texte: 'Profil enregistré.' })
      }
      setEditing(false)
    } catch (cause: unknown) {
      setRetour({
        ton: 'progress',
        texte: cause instanceof Error ? cause.message : "L'enregistrement a échoué.",
      })
    } finally {
      setPending(false)
    }
  }

  return (
    <Card>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 text-petit leading-relaxed text-ink-subtle">
          {isTeacher ? (
            <>Professeur · inscrit depuis {formatDateLong(profile.cree_le)}</>
          ) : isStudent && profile.niveau_scolaire ? (
            <>
              Élève · <Level value={profile.niveau_scolaire} /> · inscrit depuis {formatDateLong(profile.cree_le)}
            </>
          ) : isStudent ? (
            <span className="text-ink-faint">Niveau scolaire à renseigner</span>
          ) : (
            <>Inscrit depuis {formatDateLong(profile.cree_le)}</>
          )}
        </p>
        {!editing && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setDraft(brouillonDe())
              setErreurs({})
              setRetour(null)
              setEditing(true)
            }}
          >
            Modifier
          </Button>
        )}
      </div>

      {editing ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Prénom" htmlFor="p-prenom" error={erreurs.prenom}>
            <TextInput id="p-prenom" value={draft.prenom} onChange={(e) => setDraft({ ...draft, prenom: e.target.value })} />
          </Field>
          <Field label="Nom" htmlFor="p-nom" error={erreurs.nom}>
            <TextInput
              id="p-nom"
              autoComplete="family-name"
              value={draft.nom}
              onChange={(e) => setDraft({ ...draft, nom: e.target.value })}
            />
          </Field>
          {isStudent && (
            <Field label="Niveau scolaire" htmlFor="p-niveau">
              <Select id="p-niveau" value={draft.niveau} onChange={(e) => setDraft({ ...draft, niveau: e.target.value })}>
                <option value="">Choisir…</option>
                {SCHOOL_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {classeEnClair(level)}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          {isStudent && (
            <ChoixParcoursLycee
              classe={draft.niveau}
              value={draft.parcours}
              onChange={(p) => setDraft({ ...draft, parcours: p })}
              error={erreurs.parcours}
              idPrefixe="p"
            />
          )}
          {isStudent && (
            <Field
              label="Date de naissance"
              htmlFor="p-naissance"
              hint={mineur ? "Un changement attendra l'accord de ton parent." : undefined}
              error={erreurs.naissance}
            >
              <TextInput
                id="p-naissance"
                type="date"
                autoComplete="bday"
                value={draft.naissance}
                onChange={(e) => setDraft({ ...draft, naissance: e.target.value })}
              />
            </Field>
          )}
          {isStudent && (
            <Field
              label="Email du parent"
              htmlFor="p-parent"
              hint={
                parentRattache(profile)
                  ? 'Ton parent a confirmé : son adresse ne se change pas depuis ton compte.'
                  : travailBloque(profile)
                    ? 'Ton parent a refusé : son adresse ne peut plus changer.'
                    : 'Obligatoire avant 15 ans. La changer renvoie un lien à la nouvelle adresse.'
              }
              error={erreurs.emailParent}
            >
              <TextInput
                id="p-parent"
                type="email"
                readOnly={travailBloque(profile) || parentRattache(profile)}
                value={draft.emailParent}
                onChange={(e) => setDraft({ ...draft, emailParent: e.target.value })}
              />
            </Field>
          )}
          {retour && (
            <Notice tone={retour.ton} className="sm:col-span-2">
              {retour.texte}
            </Notice>
          )}
          <div className="flex gap-2.5 sm:col-span-2">
            <Button onClick={() => void save()} disabled={pending}>
              {pending ? 'Un instant…' : 'Enregistrer'}
            </Button>
            <Button variant="secondary" onClick={() => setEditing(false)} disabled={pending}>
              Annuler
            </Button>
          </div>
        </div>
      ) : (
        <dl className="grid gap-4 sm:grid-cols-2">
          <ReadOnlyField label="Prénom" value={profile.prenom} />
          <ReadOnlyField label="Nom" value={profile.nom || 'À renseigner'} muted={!profile.nom} />
          {isStudent && (
            <ReadOnlyField
              label="Niveau scolaire"
              value={profile.niveau_scolaire ?? 'À renseigner'}
              muted={!profile.niveau_scolaire}
            />
          )}
          {isStudent && (
            <ReadOnlyField
              label="Date de naissance"
              value={profile.date_naissance ? formatDateLong(profile.date_naissance) : 'À renseigner'}
              muted={!profile.date_naissance}
            />
          )}
          {isStudent && (
            <ReadOnlyField
              label="Email du parent"
              value={profile.email_parent ?? 'À renseigner'}
              muted={!profile.email_parent}
            />
          )}
        </dl>
      )}

      {!editing && retour && (
        <Notice tone={retour.ton} className="mt-5">
          {retour.texte}
        </Notice>
      )}

      {/* Raccourci de recette, mode demonstration uniquement. Contre la
          vraie base, un trigger refuse cette ecriture : un mineur ne doit
          pas pouvoir se confirmer a lui-meme l'accord de son parent. */}
      {isDemo && isStudent && !profile.consentement_parental_at && profile.email_parent && (
        <button
          type="button"
          onClick={() => updateProfile({ consentement_parental_at: new Date().toISOString() })}
          className="mt-2 min-h-[44px] text-petit font-semibold text-ink-subtle underline underline-offset-2"
        >
          Simuler la confirmation du parent (démo)
        </button>
      )}
    </Card>
  )
}

function ReadOnlyField({
  label,
  value,
  muted,
}: {
  label: string
  value: string
  muted?: boolean
}) {
  return (
    <div>
      <dt className="mb-1.5 text-petit font-semibold text-ink-faint">{label}</dt>
      <dd
        className={`min-h-[46px] rounded-xl border border-divider bg-canvas px-3.5 py-3 text-petit ${
          muted ? 'text-ink-faint' : 'text-ink'
        }`}
      >
        {value}
      </dd>
    </div>
  )
}

function SubscriptionCard({
  abonnement,
}: {
  abonnement: ReturnType<typeof useAuthenticatedSession>['session']['profile']['abonnement']
}) {
  const features = [
    'Exercices adaptés illimités',
    'Leçons, cartes défi et rappels',
    'Graphe de compétences personnalisé',
  ]

  return (
    <Card>
      {/* Au college, l'abonnement est presente pour ce qu'il est : une affaire du parent. */}
      <CardTitle>Abonnement, pour mon parent</CardTitle>

      {abonnement ? (
        <>
          <div className="mb-1.5 flex items-baseline gap-2">
            <span className="font-display text-grand leading-none text-ink">
              {formatEuros(abonnement.prix_mensuel)}
            </span>
            <span className="text-petit text-ink-subtle">/ mois</span>
          </div>
          <p className="mb-4 text-petit leading-relaxed text-ink-subtle">
            Engagement {abonnement.engagement_mois} mois · renouvelé le{' '}
            {abonnement.jour_renouvellement} de chaque mois. Accès plateforme, hors cours
            particuliers.
          </p>
        </>
      ) : (
        <p className="mb-4 text-petit leading-relaxed text-ink-subtle">
          Aucun abonnement actif. La plateforme est gratuite pendant la phase de test.
        </p>
      )}

      <ul className="mb-5 flex flex-col gap-2.5 text-petit text-ink-muted">
        {features.map((feature) => (
          <li key={feature} className="flex items-center gap-2.5">
            <IconCheck size={15} className="shrink-0 text-mastered" />
            {feature}
          </li>
        ))}
        <li className="flex items-center gap-2.5 text-ink-faint">
          <span className="w-[15px] shrink-0 text-center">+</span>
          Cours particuliers : 20 € / 1h30 à la séance
        </li>
      </ul>

      <ButtonLink to="/abonnement" variant="secondary" fullWidth>
        {abonnement ? "Gérer l'abonnement" : "Découvrir l'abonnement"}
      </ButtonLink>
    </Card>
  )
}

/**
 * Export et suppression des donnees : deux droits RGPD que l'ecran annoncait
 * sans les rendre. L'export se fait cote client depuis la session courante, la
 * suppression efface le compte local puis deconnecte.
 *
 * Contre Supabase, la suppression n'efface encore rien (une deconnexion ne
 * supprime pas le compte) : le bouton n'y est donc pas affiche, il mentirait.
 * La vraie suppression, par une fonction serveur, arrive au sprint 4 (RGPD).
 */
function DataRights() {
  const { session, signOut, isDemo } = useAuthenticatedSession()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [exported, setExported] = useState(false)

  const [mot, setMot] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, setEnCours] = useState(false)

  // Export RGPD : tout ce que la base garde sur le compte (sprint 4), plus
  // les reservations de la session.
  const exportData = async () => {
    setErreur(null)
    try {
      const donnees = await repository.exporterDonnees(session.profile.id)
      telechargerJson(`racine-mes-donnees-${new Date().toISOString().slice(0, 10)}.json`, {
        ...donnees,
        reservations: session.bookings,
      })
      setExported(true)
      window.setTimeout(() => setExported(false), 4000)
    } catch (cause) {
      setErreur(cause instanceof RepositoryError ? cause.message : 'L’export a échoué.')
    }
  }

  // Suppression definitive (fonction supprimer-compte) : le compte, son
  // profil et tout ce qui en depend, en cascade.
  const deleteAccount = async () => {
    setEnCours(true)
    setErreur(null)
    try {
      await repository.supprimerCompte()
      await signOut()
      navigate('/connexion')
    } catch (cause) {
      setErreur(cause instanceof RepositoryError ? cause.message : 'La suppression a échoué.')
      setEnCours(false)
    }
  }

  return (
    <div className="mt-4 border-t border-divider pt-4">
      <div className="flex flex-wrap gap-2.5">
        <Button variant="secondary" size="sm" onClick={() => void exportData()}>
          {exported ? 'Fichier téléchargé' : 'Exporter mes données'}
        </Button>
        {confirming ? (
          <>
            <TextInput
              aria-label="Tape SUPPRIMER pour confirmer"
              value={mot}
              onChange={(e) => setMot(e.target.value)}
              className="max-w-[160px]"
            />
            <Button
              size="sm"
              disabled={mot !== 'SUPPRIMER' || enCours}
              onClick={() => void deleteAccount()}
              className="bg-wrong-600 hover:bg-wrong-600"
            >
              Confirmer la suppression
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
              Annuler
            </Button>
          </>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => setConfirming(true)}>
            Supprimer mon compte
          </Button>
        )}
      </div>
      {confirming && (
        <p role="alert" className="mt-2.5 text-petit leading-relaxed text-wrong-600">
          Cette action efface définitivement ton compte, ta progression, tes tentatives et tes réservations.
          Elle est irréversible. Pense à exporter tes données avant. Tape SUPPRIMER pour confirmer.
          {isDemo && ' (Mode démonstration : la session locale est effacée.)'}
        </p>
      )}
      {erreur && (
        <p role="alert" className="mt-2 text-petit text-wrong-600">
          {erreur}
        </p>
      )}
    </div>
  )
}
