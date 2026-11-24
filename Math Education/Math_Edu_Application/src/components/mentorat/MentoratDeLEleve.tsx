import { useEffect, useState } from 'react'

import { repository } from '@/data'
import { mentoratOuvert } from '@/lib/mentorat'
import { CarteMentorat, ProposerMentorat } from '@/components/mentorat/Mentorat'
import { useAuthenticatedSession } from '@/state/session'
import type { Mentorat } from '@/types/domain'

// Le mentorat sur la fiche d'un eleve suivi (professeur) et dans l'espace
// parent (M1). Le professeur propose ; le parent accepte avant 15 ans. Rien ne
// s'affiche chez le parent tant qu'aucun mentorat n'est propose.

function useMentoratDe(eleveId: string) {
  const [mentorat, setMentorat] = useState<Mentorat | null | undefined>(undefined)
  const [version, setVersion] = useState(0)
  useEffect(() => {
    let annule = false
    repository
      .getMentorats()
      .then((l) => !annule && setMentorat(mentoratOuvert(l.filter((m) => m.eleve_id === eleveId))))
      .catch(() => !annule && setMentorat(null))
    return () => {
      annule = true
    }
  }, [eleveId, version])
  return { mentorat, recharger: () => setVersion((v) => v + 1) }
}

export function MentoratDeLEleve({ suiviId, eleveId, prenom, className }: { suiviId: string; eleveId: string; prenom: string; className?: string }) {
  const { mentorat, recharger } = useMentoratDe(eleveId)
  if (mentorat === undefined) return null
  return (
    <div className={className}>
      {mentorat ? (
        <CarteMentorat m={mentorat} vue="mentor" nom={prenom} peutAccepter={false} onChange={recharger} />
      ) : (
        <ProposerMentorat suiviId={suiviId} prenom={prenom} onPropose={recharger} />
      )}
    </div>
  )
}

export function MentoratDeLEnfant({ eleveId, prenom, className }: { eleveId: string; prenom: string; className?: string }) {
  const { catalog } = useAuthenticatedSession()
  const { mentorat, recharger } = useMentoratDe(eleveId)
  if (!mentorat) return null
  const nomDuProf = catalog.teachers.find((t) => t.id === mentorat.prof_id)?.nom_court ?? 'son mentor'
  return (
    <div className={className}>
      <p className="mb-2 text-[14px] font-semibold text-ink-soft">Le mentorat de {prenom}</p>
      {/* Le parent accepte avant 15 ans ; la base refuse s'il n'en a pas le droit et l'ecran le dit. */}
      <CarteMentorat m={mentorat} vue="parent" nom={nomDuProf} peutAccepter onChange={recharger} />
    </div>
  )
}
