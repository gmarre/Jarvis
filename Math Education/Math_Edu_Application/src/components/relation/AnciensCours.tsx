import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { ProposerMentorat } from '@/components/mentorat/Mentorat'
import { Badge } from '@/components/ui/Badge'
import { Card, CardTitle } from '@/components/ui/Card'
import { repository } from '@/data'
import { classeEnClair, formatDateLong } from '@/lib/format'
import type { AncienEleve, AncienProf, Mentorat } from '@/types/domain'

// Retours du 25 novembre 2026 (C1, P3) : retrouver les eleves qu'on a eus en
// cours, et les professeurs avec qui on a eu cours, et voir qui est mentor ou
// mentore. Hors mentorat, rien d'autre que le compte rendu et la note du
// cours ; un mentorat se propose depuis la liste (0053).

const ETAT: Record<Mentorat['etat'], { texte: string; ton: 'mastered' | 'accent' | 'neutral' }> = {
  actif: { texte: 'Mentorat en cours', ton: 'mastered' },
  propose: { texte: 'Mentorat proposé', ton: 'accent' },
  refuse: { texte: 'Mentorat refusé', ton: 'neutral' },
  termine: { texte: 'Mentorat terminé', ton: 'neutral' },
}

function useListe<T>(lire: () => Promise<T[]>): [T[], () => void] {
  const [liste, setListe] = useState<T[]>([])
  const relire = useCallback(() => {
    lire()
      .then(setListe)
      .catch(() => setListe([]))
  }, [lire])
  useEffect(relire, [relire])
  return [liste, relire]
}

const lireEleves = () => repository.getAnciensEleves()
const lireProfs = () => repository.getAnciensProfs()

/** Pour le professeur : ses anciens eleves, et proposer un mentorat. */
export function MesAnciensEleves({ className }: { className?: string }) {
  const [eleves, relire] = useListe<AncienEleve>(lireEleves)
  if (eleves.length === 0) return null
  return (
    <Card className={className}>
      <CardTitle>Mes anciens élèves</CardTitle>
      <p className="mb-3 text-[14px] text-ink-subtle">
        Les élèves qui ont eu au moins un cours avec toi. Hors mentorat, ils ont ton compte rendu ; messages, devoirs et
        objectifs s’ouvrent avec un mentorat.
      </p>
      <ul className="flex flex-col gap-3">
        {eleves.map((e) => (
          <li key={e.eleve_id} className="flex flex-col gap-2 rounded-xl border border-divider px-3.5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[15px] font-semibold text-ink">
                {e.prenom || 'Élève'}
                {e.niveau_scolaire ? ` · ${classeEnClair(e.niveau_scolaire)}` : ''}
              </span>
              {e.mentorat && <Badge tone={ETAT[e.mentorat].ton}>{ETAT[e.mentorat].texte}</Badge>}
            </div>
            <span className="text-[14px] text-ink-subtle">
              {e.nb_cours} cours, le dernier le {formatDateLong(e.dernier_cours)}
            </span>
            {(e.mentorat === null || e.mentorat === 'refuse' || e.mentorat === 'termine') && (
              <ProposerMentorat eleveId={e.eleve_id} prenom={e.prenom || 'cet élève'} onPropose={relire} />
            )}
          </li>
        ))}
      </ul>
    </Card>
  )
}

/** Pour l'eleve : les professeurs avec qui il a eu cours. */
export function MesAnciensProfs({ className }: { className?: string }) {
  const [profs] = useListe<AncienProf>(lireProfs)
  if (profs.length === 0) return null
  return (
    <Card className={className}>
      <CardTitle>Mes anciens professeurs</CardTitle>
      <p className="mb-3 text-[14px] text-ink-subtle">
        Ceux avec qui tu as eu cours. Leur compte rendu est sur ton accueil ; les messages s’ouvrent avec un mentorat.
      </p>
      <ul className="flex flex-col gap-2.5">
        {profs.map((p) => (
          <li key={p.prof_id}>
            <Link
              to={`/profs/${p.prof_id}`}
              className="flex min-h-[56px] flex-wrap items-center justify-between gap-2 rounded-xl border border-divider px-3.5 py-2.5 hover:border-accent"
            >
              <span className="flex flex-col">
                <span className="text-[15px] font-semibold text-ink">{p.nom_court}</span>
                <span className="text-[14px] text-ink-subtle">
                  {p.nb_cours} cours, le dernier le {formatDateLong(p.dernier_cours)}
                </span>
              </span>
              {p.mentorat && <Badge tone={ETAT[p.mentorat].ton}>{ETAT[p.mentorat].texte}</Badge>}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}
