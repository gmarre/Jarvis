
import { Button, ButtonLink } from '@/components/ui/Button'
import { useSeanceEnCours } from '@/state/useSeanceEnCours'
import type { DailyPlan } from '@/state/usePlan'

// Ce qui reste des bandeaux de l'ancien /travail (audit UX, AUDIT_UX.md §3) :
// la suite d'une seance (les domaines ont quitte l'accueil avec l'option A,
// 2 decembre 2026 ; ils sont dans Graphe). Les autres
// (flammes, controle, a debloquer, seance du jour, ensuite, sept jours) ne
// servaient plus depuis la refonte du 8 novembre ; retires le 10 novembre
// (audit R4, T10) pour ne pas laisser un second affichage du niveau qui
// diverge de lib/niveaux.ts.

/**
 * La suite d'une seance (bilan d'un exercice, fin d'un defi) : un seul bouton
 * plein vers le prochain pas, « Continuer (2 sur 3) », et un lien « Terminer
 * pour aujourd'hui ». La journee finie, il ne reste que « Terminer ».
 */
export function SuiteDeSeance({
  plan,
  ici,
  onMemeEcran,
  sansSuite = false,
}: {
  plan: DailyPlan
  /** Adresse de l'ecran courant : le prochain pas peut y ramener. */
  ici: string
  /** Le prochain pas est cet ecran : on y repart sans changer d'adresse. */
  onMemeEcran?: () => void
  /** Une autre suite est proposee (la redescente vers un prerequis) : seulement « Terminer ». */
  sansSuite?: boolean
}) {
  const { pas } = plan
  const seance = useSeanceEnCours(ici)
  if (seance) {
    // Seance Go en cours (C19) : la suite est son etape suivante, pas le prochain pas du moteur.
    return (
      <div className="mt-7 flex flex-col items-center gap-2">
        {seance.suite ? (
          <>
            <ButtonLink to={seance.suite.etape.adresse} replace size="lg">
              Continuer ({seance.suite.rang} sur {seance.suite.total})
            </ButtonLink>
            <ButtonLink to="/travail" replace variant="ghost" size="lg">
              Terminer pour aujourd’hui
            </ButtonLink>
          </>
        ) : (
          <ButtonLink to="/travail" replace size="lg">
            C’est fait pour aujourd’hui
          </ButtonLink>
        )}
      </div>
    )
  }
  const terminer = (
    <ButtonLink to="/travail" replace variant={pas.journeeFinie || sansSuite ? 'primary' : 'ghost'} size="lg">
      Terminer pour aujourd’hui
    </ButtonLink>
  )
  const memeEcran = pas.adresse.split('?')[0] === ici
  // Le meme ecran sans moyen d'y repartir : un lien vers soi-meme ne ferait rien.
  if (pas.journeeFinie || sansSuite || pas.etat === 'test' || (memeEcran && !onMemeEcran)) {
    return <div className="mt-7 flex flex-col items-center gap-2">{terminer}</div>
  }
  const libelle =
    pas.etat === 'super'
      ? 'Faire le grand problème'
      : pas.etat === 'controle'
        ? 'Continuer mon contrôle'
        : `Continuer${pas.rang && pas.rang.total > 1 ? ` (${pas.rang.prochaine} sur ${pas.rang.total})` : ''}`
  return (
    <div className="mt-7 flex flex-col items-center gap-2">
      {memeEcran && onMemeEcran ? (
        <Button size="lg" onClick={onMemeEcran}>
          {libelle}
        </Button>
      ) : (
        <ButtonLink to={pas.adresse} replace size="lg">
          {libelle}
        </ButtonLink>
      )}
      {terminer}
    </div>
  )
}

