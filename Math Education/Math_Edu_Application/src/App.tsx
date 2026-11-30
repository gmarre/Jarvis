import { App as CapApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { Suspense, lazy, useEffect, useRef, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'

import { LoadingScreen } from '@/components/ui/Misc'
import { ConsentementRefuse } from '@/components/compte/ConsentementRefuse'
import { SyncErrorBanner } from '@/components/layout/SyncErrorBanner'
import { isProfileComplete, repository } from '@/data'
import { travailBloque } from '@/lib/consentement'
import { activerNotificationsPoussees, ecouterNotificationsPoussees } from '@/lib/notificationsPoussees'
import { actionRetour } from '@/lib/retourAndroid'
import { appliquerTheme, themeDe } from '@/lib/themes'
import { useProgrammationNotifications } from '@/state/notifications'
import { useSession } from '@/state/session'
import type { UserRole } from '@/types/domain'

import LoginPage from '@/pages/LoginPage'
import WorkspacePage from '@/pages/WorkspacePage'

// Les ecrans qui embarquent une grosse dependance sont charges a la demande :
// react-flow pour le graphe, markmap pour les cartes mentales. La majorite du
// trafic sera mobile, le premier chargement doit rester leger.
const GoPage = lazy(() => import('@/pages/GoPage'))
const AnnalesPage = lazy(() => import('@/pages/AnnalesPage'))
const DevoirsPage = lazy(() => import('@/pages/DevoirsPage'))
const SujetPage = lazy(() => import('@/pages/SujetPage'))
const RythmePage = lazy(() => import('@/pages/RythmePage'))
const TestControlePage = lazy(() => import('@/pages/TestControlePage'))
const PathPage = lazy(() => import('@/pages/PathPage'))
const GraphePage = lazy(() => import('@/pages/GraphePage'))
const ComprendrePage = lazy(() => import('@/pages/ComprendrePage'))
const DessinCompletPage = lazy(() => import('@/pages/DessinCompletPage'))
const MindmapPage = lazy(() => import('@/pages/MindmapPage'))
const MindmapListPage = lazy(() => import('@/pages/MindmapListPage'))
const ExercisePage = lazy(() => import('@/pages/ExercisePage'))
const DefiPage = lazy(() => import('@/pages/DefiPage'))
const SuperPage = lazy(() => import('@/pages/SuperPage'))
const PlacementTestPage = lazy(() => import('@/pages/PlacementTestPage'))
const ProfilePage = lazy(() => import('@/pages/ProfilePage'))
const SchedulePage = lazy(() => import('@/pages/SchedulePage'))
const TeacherSchedulePage = lazy(() => import('@/pages/TeacherSchedulePage'))
const ParentPage = lazy(() => import('@/pages/ParentPage'))
const SubscriptionPage = lazy(() => import('@/pages/SubscriptionPage'))
const WelcomePage = lazy(() => import('@/pages/WelcomePage'))
const RecettePage = lazy(() => import('@/pages/RecettePage'))
const AccordPage = lazy(() => import('@/pages/AccordPage'))
const RappelPage = lazy(() => import('@/pages/RappelPage'))
const TeacherAgendaPage = lazy(() => import('@/pages/TeacherAgendaPage'))
const StudentGraphPage = lazy(() => import('@/pages/StudentGraphPage'))
const TeacherPublicPage = lazy(() => import('@/pages/TeacherPublicPage'))
const ParentRevisionPage = lazy(() => import('@/pages/ParentRevisionPage'))
const RapportPage = lazy(() => import('@/pages/RapportPage'))
const MessagesPage = lazy(() => import('@/pages/MessagesPage'))
const SuiviPage = lazy(() => import('@/pages/SuiviPage'))
const MentoratPage = lazy(() => import('@/pages/MentoratPage'))
const MesProfsPage = lazy(() => import('@/pages/MesProfsPage'))
const MesElevesPage = lazy(() => import('@/pages/MesElevesPage'))
const TrouverElevesPage = lazy(() => import('@/pages/TrouverElevesPage'))
const AnnuaireProfsPage = lazy(() => import('@/pages/AnnuaireProfsPage'))
const SeancePage = lazy(() => import('@/pages/SeancePage'))
const RecherchePage = lazy(() => import('@/pages/RecherchePage'))
const FichePage = lazy(() => import('@/pages/FichePage'))
const ChercheDAbordPage = lazy(() => import('@/pages/ChercheDAbordPage'))
const CartablePage = lazy(() => import('@/pages/CartablePage'))

/** Accueil propre a chaque role. */
function homeFor(role: UserRole): string {
  if (role === 'prof') return '/prof/cours'
  if (role === 'parent') return '/parent'
  return '/travail'
}

/**
 * Ecran reserve aux comptes connectes, et optionnellement a certains roles.
 *
 * Etre connecte ne suffit pas : sans le controle de role, un eleve pouvait
 * ouvrir /prof/cours en tapant l'URL. Un role qui n'a rien a faire sur un ecran
 * est renvoye vers son propre accueil, pas vers une page d'erreur.
 */
function RequireAuth({ roles, children }: { roles?: UserRole[]; children: ReactNode }) {
  const { status, session } = useSession()
  const location = useLocation()

  if (status === 'loading') return <LoadingScreen label="Ouverture de ton espace…" />
  if (status === 'anonymous' || !session) {
    return <Navigate to="/connexion" replace state={{ from: location.pathname }} />
  }
  // Un compte eleve arrive sans niveau scolaire ni date de naissance, qu'il
  // vienne de Google ou de l'inscription par email :
  // on ne peut ni construire son parcours, ni appliquer la regle des 15 ans.
  // Tout le reste attend.
  if (!isProfileComplete(session.profile)) {
    return <Navigate to="/bienvenue" replace />
  }
  if (roles && !roles.includes(session.profile.role)) {
    return <Navigate to={homeFor(session.profile.role)} replace />
  }
  // Parent qui a refuse le consentement (0026) : plus d'espace de travail,
  // seulement /profil pour corriger son adresse.
  if (travailBloque(session.profile) && location.pathname !== '/profil') {
    return <ConsentementRefuse />
  }
  return <>{children}</>
}

/** Accueil : chaque role atterrit dans son espace, jamais dans celui d'un autre. */
function HomeRedirect() {
  const { status, session } = useSession()

  if (status === 'loading') return <LoadingScreen label="Ouverture de ton espace…" />
  if (status === 'anonymous' || !session) return <Navigate to="/connexion" replace />
  if (!isProfileComplete(session.profile)) return <Navigate to="/bienvenue" replace />
  return <Navigate to={homeFor(session.profile.role)} replace />
}

const ELEVE: UserRole[] = ['eleve']
const PROF: UserRole[] = ['prof']
const ELEVE_OU_PROF: UserRole[] = ['eleve', 'prof']
const PARENT: UserRole[] = ['parent']

/** Notifications programmees sur le telephone (application Capacitor seulement). */
function ProgrammationNotifications() {
  useProgrammationNotifications()
  return null
}

/**
 * Notifications poussees (E4) : une fois connecte, le telephone s'inscrit si
 * l'autorisation est deja donnee (la question elle-meme se pose aux ecrans
 * Messages et Mentorat) ; toucher une notification ouvre l'ecran prevu.
 */
function NotificationsPoussees() {
  const navigate = useNavigate()
  const { session } = useSession()
  const compte = session?.profile.id
  useEffect(() => {
    if (!compte) return
    const arret = ecouterNotificationsPoussees(
      (jeton) => {
        repository.enregistrerAppareil(jeton).catch((e: unknown) => {
          // Sans inscription, seule la sonnerie du telephone manque : messages et
          // devoirs restent dans Racine, avec leur banniere et leur pastille.
          console.warn('Inscription du téléphone impossible', e)
        })
      },
      (route) => navigate(route),
    )
    void activerNotificationsPoussees(false)
    return arret
  }, [compte, navigate])
  return null
}

/**
 * Chaque changement d'ecran repart du haut (audit UX, AUDIT_UX.md §2.3) :
 * sans cela, l'eleve qui sortait du test arrivait au milieu de /travail, sur
 * « Mon mois » et ses zeros. Un changement de requete seule (?onglet=) garde
 * la position : c'est le meme ecran.
 */
function RemonteeEnHaut() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

/**
 * Bouton retour d'Android (lib/retourAndroid.ts). Dans un navigateur, rien
 * n'est ecoute : le navigateur gere son propre retour.
 */
function RetourAndroid() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const chemin = useRef(pathname)
  chemin.current = pathname
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const ecoute = CapApp.addListener('backButton', ({ canGoBack }) => {
      const peutRevenir = canGoBack && (window.history.state?.idx ?? 0) > 0
      const action = actionRetour(chemin.current, peutRevenir)
      if (action === 'reduire') void CapApp.minimizeApp()
      else if (action === 'revenir') navigate(-1)
      else navigate('/', { replace: true })
    })
    return () => {
      void ecoute.then((e) => e.remove())
    }
  }, [navigate])
  return null
}

/**
 * Ambiance du compte (sprint C9) : posee sur <html> des que le profil est la,
 * et a chaque changement. Deconnecte, la derniere ambiance reste (index.html).
 */
function AmbianceDuCompte() {
  const { session } = useSession()
  const theme = session ? themeDe(session.profile) : null
  useEffect(() => {
    if (theme) appliquerTheme(theme)
  }, [theme])
  return null
}

export default function App() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <SyncErrorBanner />
      <RemonteeEnHaut />
      <RetourAndroid />
      <ProgrammationNotifications />
      <NotificationsPoussees />
      <AmbianceDuCompte />
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/connexion" element={<LoginPage />} />
        <Route path="/bienvenue" element={<WelcomePage />} />
        {/* Ouverte par le parent depuis son email, sans compte : le jeton suffit. */}
        <Route path="/accord/:jeton" element={<AccordPage />} />
        <Route path="/rappels/:jeton" element={<RappelPage />} />
        <Route path="/rapport/:jeton" element={<RapportPage />} />

        {/* Espace eleve */}
        <Route
          path="/test"
          element={
            <RequireAuth roles={ELEVE}>
              <PlacementTestPage />
            </RequireAuth>
          }
        />
        <Route
          path="/travail"
          element={
            <RequireAuth roles={ELEVE}>
              <WorkspacePage />
            </RequireAuth>
          }
        />
        <Route
          path="/controle/test"
          element={
            <RequireAuth roles={ELEVE}>
              <TestControlePage />
            </RequireAuth>
          }
        />
        <Route
          path="/rythme"
          element={
            <RequireAuth roles={ELEVE}>
              <RythmePage />
            </RequireAuth>
          }
        />
        <Route
          path="/go"
          element={
            <RequireAuth roles={ELEVE}>
              <GoPage />
            </RequireAuth>
          }
        />
        <Route
          path="/parcours"
          element={
            <RequireAuth roles={ELEVE}>
              <PathPage />
            </RequireAuth>
          }
        />
        {/* Graphe par domaine et Comprendre ma revision (sprint C17). */}
        <Route
          path="/graphe"
          element={
            <RequireAuth roles={ELEVE}>
              <GraphePage />
            </RequireAuth>
          }
        />
        {/* Tout le programme, constellation ou metro (avant : /parcours?onglet=graphe). */}
        <Route
          path="/graphe/dessin"
          element={
            <RequireAuth roles={ELEVE}>
              <DessinCompletPage />
            </RequireAuth>
          }
        />
        <Route
          path="/graphe/:domaine"
          element={
            <RequireAuth roles={ELEVE}>
              <GraphePage />
            </RequireAuth>
          }
        />
        <Route
          path="/comprendre"
          element={
            <RequireAuth roles={ELEVE}>
              <ComprendrePage />
            </RequireAuth>
          }
        />
        <Route
          path="/exercice/:skillId"
          element={
            <RequireAuth roles={ELEVE}>
              <ExercisePage />
            </RequireAuth>
          }
        />
        <Route
          path="/defi/:skillId"
          element={
            <RequireAuth roles={ELEVE}>
              <DefiPage />
            </RequireAuth>
          }
        />
        {/* Annales (A12) : sujets d'examen corriges par le serveur. */}
        <Route
          path="/annales"
          element={
            <RequireAuth roles={ELEVE}>
              <AnnalesPage />
            </RequireAuth>
          }
        />
        {/* Devoirs blancs (A11) : un par chapitre du college, corriges comme un sujet. */}
        <Route
          path="/devoirs-blancs"
          element={
            <RequireAuth roles={ELEVE}>
              <DevoirsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/sujet/:sujetId"
          element={
            <RequireAuth roles={ELEVE}>
              <SujetPage />
            </RequireAuth>
          }
        />
        <Route
          path="/super/:superId"
          element={
            <RequireAuth roles={ELEVE}>
              <SuperPage />
            </RequireAuth>
          }
        />
        {/* Recette du contenu : la page verifie elle-meme que le compte est relecteur. */}
        <Route
          path="/recette"
          element={
            <RequireAuth roles={ELEVE}>
              <RecettePage />
            </RequireAuth>
          }
        />
        <Route
          path="/recherche"
          element={
            <RequireAuth roles={ELEVE}>
              <RecherchePage />
            </RequireAuth>
          }
        />
        <Route
          path="/cartes"
          element={
            <RequireAuth roles={ELEVE}>
              <MindmapListPage />
            </RequireAuth>
          }
        />
        <Route
          path="/cartes/:mindmapId"
          element={
            <RequireAuth roles={ELEVE}>
              <MindmapPage />
            </RequireAuth>
          }
        />
        {/* « Cherche d'abord » (decision 10) : adresse a part, la seance Go en fait une etape distincte de la lecon. */}
        <Route
          path="/cartes/:mindmapId/cherche"
          element={
            <RequireAuth roles={ELEVE}>
              <ChercheDAbordPage />
            </RequireAuth>
          }
        />
        <Route
          path="/cartes/:mindmapId/fiche"
          element={
            <RequireAuth roles={ELEVE}>
              <FichePage />
            </RequireAuth>
          }
        />
        {/* Le Cartable (sprint C18) : bibliotheque des lecons, exercices, defis et grands problemes. */}
        <Route
          path="/cartable"
          element={
            <RequireAuth roles={ELEVE}>
              <CartablePage vue="accueil" />
            </RequireAuth>
          }
        />
        <Route
          path="/cartable/recherche"
          element={
            <RequireAuth roles={ELEVE}>
              <CartablePage vue="recherche" />
            </RequireAuth>
          }
        />
        <Route
          path="/cartable/chapitre/:mindmapId"
          element={
            <RequireAuth roles={ELEVE}>
              <CartablePage vue="chapitre" />
            </RequireAuth>
          }
        />
        <Route
          path="/cartable/:domaine"
          element={
            <RequireAuth roles={ELEVE}>
              <CartablePage vue="domaine" />
            </RequireAuth>
          }
        />
        <Route
          path="/cours"
          element={
            <RequireAuth roles={ELEVE}>
              <SchedulePage />
            </RequireAuth>
          }
        />

        {/* Espace professeur */}
        <Route
          path="/prof/cours"
          element={
            <RequireAuth roles={PROF}>
              <TeacherSchedulePage />
            </RequireAuth>
          }
        />
        <Route
          path="/prof/agenda"
          element={
            <RequireAuth roles={PROF}>
              <TeacherAgendaPage />
            </RequireAuth>
          }
        />
        <Route
          path="/prof/eleves"
          element={
            <RequireAuth roles={PROF}>
              <MesElevesPage />
            </RequireAuth>
          }
        />
        <Route
          path="/prof/trouver"
          element={
            <RequireAuth roles={PROF}>
              <TrouverElevesPage />
            </RequireAuth>
          }
        />
        <Route
          path="/mentorat"
          element={
            <RequireAuth roles={ELEVE_OU_PROF}>
              <MentoratPage />
            </RequireAuth>
          }
        />
        <Route
          path="/messages"
          element={
            <RequireAuth>
              <MessagesPage />
            </RequireAuth>
          }
        />
        <Route
          path="/suivi/:suiviId"
          element={
            <RequireAuth>
              <SuiviPage />
            </RequireAuth>
          }
        />
        <Route
          path="/seance/:slotId"
          element={
            <RequireAuth roles={ELEVE_OU_PROF}>
              <SeancePage />
            </RequireAuth>
          }
        />
        <Route
          path="/mes-profs"
          element={
            <RequireAuth roles={ELEVE}>
              <MesProfsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/prof/eleves/:eleveId"
          element={
            <RequireAuth roles={PROF}>
              <StudentGraphPage />
            </RequireAuth>
          }
        />
        <Route
          path="/profs"
          element={
            <RequireAuth roles={ELEVE}>
              <AnnuaireProfsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/profs/:profId"
          element={
            <RequireAuth roles={ELEVE}>
              <TeacherPublicPage />
            </RequireAuth>
          }
        />

        {/* Espace parent */}
        <Route
          path="/parent"
          element={
            <RequireAuth roles={PARENT}>
              <ParentPage />
            </RequireAuth>
          }
        />
        <Route
          path="/parent/revision/:skillId"
          element={
            <RequireAuth roles={PARENT}>
              <ParentRevisionPage />
            </RequireAuth>
          }
        />

        {/* Commun */}
        <Route
          path="/abonnement"
          element={
            <RequireAuth>
              <SubscriptionPage />
            </RequireAuth>
          }
        />
        <Route
          path="/profil"
          element={
            <RequireAuth>
              <ProfilePage />
            </RequireAuth>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
