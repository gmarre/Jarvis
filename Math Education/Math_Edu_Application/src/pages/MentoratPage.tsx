import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { repository } from '@/data'
import { activerNotificationsPoussees } from '@/lib/notificationsPoussees'
import { mentoratOuvert, pointsSansReponse, semaineEnCours, SEMAINES_MENTORAT } from '@/lib/mentorat'
import { jourLocal } from '@/lib/devoirs'
import { cn } from '@/lib/cn'
import { AppShell, PageBody, PageHeader } from '@/components/layout/AppShell'
import { CarteMentorat } from '@/components/mentorat/Mentorat'
import { DevoirsEntrainement } from '@/components/suivi/DevoirsEntrainement'
import { FilDeMessages } from '@/components/suivi/FilDeMessages'
import { Notice } from '@/components/ui/Misc'
import { useAuthenticatedSession } from '@/state/session'
import { useNonLus } from '@/state/useNonLus'
import type { Mentorat, SuiviProf } from '@/types/domain'

// « Mentorat » (M1, decision 8 de Gauthier du 23 novembre 2026) : l'onglet est
// visible de tous les eleves et professeurs. Qui n'a pas de mentorat y lit ce
// que c'est et comment y entrer (pendant la beta : sur proposition d'un mentor,
// gratuit, dix places) : la page dit vrai, aucun bouton ne promet un paiement
// qui n'existe pas. Qui en a un y trouve sa carte : point de la semaine,
// reponses, bilans.

function age(naissance: string | null | undefined): number | null {
  if (!naissance) return null
  const n = new Date(naissance)
  const a = new Date()
  let ans = a.getFullYear() - n.getFullYear()
  if (a.getMonth() < n.getMonth() || (a.getMonth() === n.getMonth() && a.getDate() < n.getDate())) ans -= 1
  return ans
}

export default function MentoratPage() {
  const { session, catalog } = useAuthenticatedSession()
  const prof = session.profile.role === 'prof'
  const [mentorats, setMentorats] = useState<Mentorat[] | null>(null)
  const [suivis, setSuivis] = useState<SuiviProf[]>([])
  const [erreur, setErreur] = useState(false)
  const [version, setVersion] = useState(0)
  const { parFil } = useNonLus()

  // La question du systeme (« Autoriser les notifications ? ») se pose ici,
  // la ou elle a un sens : le telephone sonnera pour un message ou un devoir.
  useEffect(() => {
    void activerNotificationsPoussees(true)
  }, [])

  useEffect(() => {
    let annule = false
    repository
      .getMentorats()
      .then((m) => !annule && setMentorats(m))
      .catch(() => !annule && setErreur(true))
    if (prof) {
      repository
        .getSuivisProf()
        .then((s) => !annule && setSuivis(s))
        .catch(() => undefined)
    }
    return () => {
      annule = true
    }
  }, [prof, version])

  const recharger = () => setVersion((v) => v + 1)
  const nomDuProf = (id: string) => catalog.teachers.find((t) => t.id === id)?.nom_court ?? 'ton mentor'
  const prenomDe = (eleveId: string) => suivis.find((s) => s.eleve_id === eleveId)?.prenom ?? 'ton élève'
  const ouverts = (mentorats ?? []).filter((m) => m.etat === 'propose' || m.etat === 'actif')
  const aMoi = prof ? ouverts : [mentoratOuvert(mentorats ?? [])].filter((m): m is Mentorat => m !== null)
  const ansEleve = age(session.profile.date_naissance)
  const monMentorat = !prof && aMoi[0]?.etat === 'actif' ? aMoi[0] : null

  // L'eleve en mentorat actif : un seul espace a trois onglets (option M2 de
  // l'audit du 1er decembre 2026, acceptee le 2 decembre).
  if (monMentorat) {
    return (
      <EspaceMentorat
        m={monMentorat}
        nom={nomDuProf(monMentorat.prof_id)}
        nonLus={parFil.get(monMentorat.suivi_id) ?? 0}
        erreur={erreur}
        onChange={recharger}
      />
    )
  }

  return (
    <AppShell>
      <PageBody className="max-w-[820px]">
        <PageHeader
          title="Mentorat"
          subtitle={
            prof
              ? 'Tes élèves en mentorat : leurs points de la semaine, tes réponses, tes bilans.'
              : 'Un mentor qui te suit pendant un trimestre, avec ton parent dans la boucle.'
          }
        />

        {erreur && (
          <Notice tone="progress" className="mb-4">
            Tes mentorats n’ont pas pu être lus pour l’instant. Réessaie dans un moment.
          </Notice>
        )}

        {mentorats && aMoi.length > 0 && (
          <div className="mb-6 flex flex-col gap-4">
            {prof && (
              <p className="text-petit text-ink-muted">
                {aMoi.length} sur 2 places de mentor occupées.
                {aMoi.some((m) => pointsSansReponse(m).length > 0) && ' Des points attendent ta réponse.'}
              </p>
            )}
            {aMoi.map((m) => (
              <CarteMentorat
                key={m.id}
                m={m}
                vue={prof ? 'mentor' : 'eleve'}
                nom={prof ? prenomDe(m.eleve_id) : nomDuProf(m.prof_id)}
                // A 15 ans et plus, l'eleve accepte lui-meme (la base le verifie aussi).
                peutAccepter={!prof && ansEleve !== null && ansEleve >= 15}
                onChange={recharger}
              />
            ))}
          </div>
        )}

        {mentorats && aMoi.length === 0 && (
          <section aria-label="Le mentorat Racine" className="flex flex-col gap-3 rounded-panel border border-line bg-surface px-4 py-4 sm:px-5">
            <h2 className="font-display text-titre font-semibold text-ink">
              {prof ? 'Tu n’as pas encore d’élève en mentorat' : 'Tu n’as pas encore de mentor'}
            </h2>
            <ul className="flex list-disc flex-col gap-1.5 pl-5 text-corps text-ink">
              <li>Neuf semaines, trois objectifs fixés au départ.</li>
              <li>Un point chaque semaine dans l’application, une réponse du mentor.</li>
              <li>Des bilans aux semaines 3, 6 et 9, lus par l’élève et son parent.</li>
              <li>Avant 15 ans, le parent accepte le mentorat ; il lit tout, du début à la fin.</li>
            </ul>
            <p className="text-petit leading-relaxed text-ink-muted">
              {prof
                ? 'Pendant la bêta, un mentor vérifié propose le mentorat à un élève qu’il suit déjà, depuis la fiche de l’élève (Mes élèves). Deux élèves au plus par mentor.'
                : 'Pendant la bêta, le mentorat est gratuit et sur invitation : dix places, proposées par un professeur qui te suit déjà. Après la bêta, il fera partie d’un abonnement dédié.'}
            </p>
            <Link to={prof ? '/prof/eleves' : '/abonnement'} className="self-start text-petit font-semibold text-accent-700 underline underline-offset-4">
              {prof ? 'Voir mes élèves' : 'Voir les abonnements'}
            </Link>
          </section>
        )}
      </PageBody>
    </AppShell>
  )
}

type Onglet = 'messages' | 'semaine' | 'objectifs'
const ONGLETS: { id: Onglet; nom: string }[] = [
  { id: 'messages', nom: 'Messages' },
  { id: 'semaine', nom: 'Cette semaine' },
  { id: 'objectifs', nom: 'Objectifs' },
]

/**
 * L'espace Mentorat de l'eleve : Messages (le fil), Cette semaine (point,
 * travail donne et echeances, reponses, prochain bilan), Objectifs (fiche,
 * objectifs, bilans). L'onglet vit dans l'adresse (?onglet=semaine) : les
 * notifications de message et de devoir y menent directement.
 */
function EspaceMentorat({
  m,
  nom,
  nonLus,
  erreur,
  onChange,
}: {
  m: Mentorat
  nom: string
  nonLus: number
  erreur: boolean
  onChange: () => void
}) {
  const { session } = useAuthenticatedSession()
  const [parametres, setParametres] = useSearchParams()
  const demande = parametres.get('onglet')
  const onglet: Onglet = demande === 'messages' || demande === 'semaine' || demande === 'objectifs' ? demande : nonLus > 0 ? 'messages' : 'semaine'
  const semaine = semaineEnCours(m.debut, jourLocal())

  return (
    <AppShell>
      <PageBody className="max-w-[820px]">
        <PageHeader title={`${nom}, ton mentor`} subtitle={semaine ? `Semaine ${semaine} sur ${SEMAINES_MENTORAT}` : 'Les 9 semaines sont passées'} />
        {erreur && (
          <Notice tone="progress" className="mb-4">
            Ton mentorat n’a pas pu être relu pour l’instant. Réessaie dans un moment.
          </Notice>
        )}
        <div role="tablist" aria-label="Mon mentorat" className="mb-4 grid grid-cols-3 gap-1 rounded-card bg-muted p-1">
          {ONGLETS.map((o) => (
            <button
              key={o.id}
              type="button"
              role="tab"
              aria-selected={onglet === o.id}
              onClick={() => setParametres({ onglet: o.id }, { replace: true })}
              className={cn(
                'relative flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-petit font-semibold transition-colors',
                onglet === o.id ? 'bg-surface text-accent-700 shadow-card' : 'text-ink-subtle hover:text-ink',
              )}
            >
              <span className="truncate">{o.nom}</span>
              {o.id === 'messages' && nonLus > 0 && (
                <span
                  aria-label={`${nonLus} non lu${nonLus > 1 ? 's' : ''}`}
                  className="grid h-5 min-w-5 place-items-center rounded-full bg-wrong px-1 text-petit font-bold leading-none text-on-accent"
                >
                  {nonLus > 9 ? '9+' : nonLus}
                </span>
              )}
            </button>
          ))}
        </div>
        <div role="tabpanel" aria-label={ONGLETS.find((o) => o.id === onglet)?.nom}>
          {onglet === 'messages' && <FilDeMessages suiviId={m.suivi_id} />}
          {onglet === 'semaine' && (
            <div className="flex flex-col gap-4 rounded-panel border border-line bg-surface px-4 py-4 sm:px-5">
              <CarteMentorat m={m} vue="eleve" nom={nom} peutAccepter={false} onChange={onChange} partie="semaine" />
              {/* Les devoirs sur un sujet (devoir blanc, brevet) : une notification de devoir mene ici. */}
              <DevoirsEntrainement eleveId={session.profile.id} pour="eleve" />
            </div>
          )}
          {onglet === 'objectifs' && (
            <div className="rounded-panel border border-line bg-surface px-4 py-4 sm:px-5">
              <CarteMentorat m={m} vue="eleve" nom={nom} peutAccepter={false} onChange={onChange} partie="objectifs" />
            </div>
          )}
        </div>
      </PageBody>
    </AppShell>
  )
}
