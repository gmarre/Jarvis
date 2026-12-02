import { useParams } from 'react-router-dom'

import { AppShell, BoutonRetour, PageBody, PageHeader } from '@/components/layout/AppShell'
import { FilDeMessages } from '@/components/suivi/FilDeMessages'
import { useAuthenticatedSession } from '@/state/session'

// Fil de messages d'un suivi (sprint 5, migration 0020) : l'ecran du
// professeur et du parent. L'eleve en mentorat lit le meme fil dans l'onglet
// Messages de l'espace Mentorat (option M2, 2 decembre 2026).

export default function SuiviPage() {
  const { suiviId = '' } = useParams()
  const { session } = useAuthenticatedSession()
  const moi = session.profile
  return (
    <AppShell>
      <PageBody className="max-w-[760px]">
        <BoutonRetour secours={moi.role === 'parent' ? '/parent' : moi.role === 'prof' ? '/prof/eleves' : '/mentorat'} />
        <PageHeader
          title="Messages du suivi"
          subtitle={
            moi.role === 'parent'
              ? 'Vous voyez tous les échanges entre votre enfant et son professeur, et vous pouvez écrire.'
              : moi.role === 'prof'
                ? 'Le parent de l’élève voit tous les échanges et peut y écrire.'
                : 'Ton parent voit tous les échanges et peut y écrire.'
          }
        />
        <FilDeMessages suiviId={suiviId} />
      </PageBody>
    </AppShell>
  )
}
