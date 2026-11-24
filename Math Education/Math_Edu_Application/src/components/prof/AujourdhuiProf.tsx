import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { getSkill } from '@/content'
import { repository } from '@/data'
import { jourLocal } from '@/lib/devoirs'
import { formatHour } from '@/lib/format'
import { coursSansCompteRendu, demandesEnAttente, elevesARelancer, texteRaison, type ARelancer, type EleveSuivi } from '@/lib/profAujourdhui'
import { FormulaireCompteRendu } from '@/components/prof/CompteRendu'
import { seanceOuverte } from '@/lib/seance'
import { Notice } from '@/components/ui/Misc'
import type { AvailabilitySlot, CompteRendu, SuiviProf } from '@/types/domain'

// « Aujourd'hui », en tete de l'agenda du professeur (R9, P1, propositions du
// 23 novembre 2026, `_travail/R9_prof/propositions.md`) : ses cours du jour,
// les demandes de suivi a traiter et les eleves suivis a relancer, avec la
// raison en clair, et les cours qui attendent leur compte rendu (P3). Une
// lecture ratee est dite, jamais tue.

interface Etat {
  demandes: SuiviProf[]
  aRelancer: ARelancer[]
}

/** Ce que le professeur peut lire d'un eleve suivi ; une lecture refusee (pas de partage) rend du vide. */
async function lireEleve(suivi: SuiviProf): Promise<EleveSuivi> {
  const vide = <T,>(p: Promise<T[]>) => p.catch(() => [] as T[])
  const [tentatives, devoirs, controles, messages, progression] = await Promise.all([
    vide(repository.getTentativesEleve(suivi.eleve_id)),
    vide(repository.getDevoirsEleve(suivi.eleve_id)),
    vide(repository.getControlesEleve(suivi.eleve_id)),
    vide(repository.getMessages(suivi.suivi_id)),
    suivi.partage ? repository.getProgressionEleve(suivi.eleve_id).catch(() => null) : Promise.resolve(null),
  ])
  return { suivi, tentatives, devoirs, controles, messages, progression }
}

export function AujourdhuiProf({
  profId,
  coursDuJour,
  creneaux,
}: {
  profId: string
  coursDuJour: AvailabilitySlot[]
  /** Tous les creneaux du catalogue : ceux du professeur, passes compris, pour les comptes rendus. */
  creneaux: AvailabilitySlot[]
}) {
  const [etat, setEtat] = useState<Etat | null>(null)
  const [erreur, setErreur] = useState(false)
  const [comptes, setComptes] = useState<CompteRendu[] | null>(null)
  const [erreurComptes, setErreurComptes] = useState(false)

  useEffect(() => {
    let annule = false
    repository
      .getComptesRendus()
      .then((c) => !annule && setComptes(c))
      .catch(() => !annule && setErreurComptes(true))
    return () => {
      annule = true
    }
  }, [])
  const aEcrire = comptes ? coursSansCompteRendu(creneaux, profId, comptes) : []

  useEffect(() => {
    let annule = false
    repository
      .getSuivisProf()
      .then(async (suivis) => {
        const eleves = await Promise.all(suivis.filter((s) => s.etat === 'actif').map(lireEleve))
        if (!annule) setEtat({ demandes: demandesEnAttente(suivis), aRelancer: elevesARelancer(eleves, profId, jourLocal()) })
      })
      .catch(() => !annule && setErreur(true))
    return () => {
      annule = true
    }
  }, [profId])

  const nomCompetence = (id: string) => getSkill(id)?.label ?? id

  return (
    <section aria-label="Aujourd’hui" className="mb-6 flex flex-col gap-3 rounded-panel border-2 border-accent-200 bg-surface px-4 py-4 sm:px-5">
      <h2 className="font-display text-[22px] font-semibold text-ink">Aujourd’hui</h2>

      {coursDuJour.length > 0 && (
        <ul aria-label="Mes cours du jour" className="flex flex-col gap-2">
          {coursDuJour.map((s) => (
            <li key={s.id} className="flex items-center gap-3 rounded-[12px] bg-accent-50 px-3 py-2">
              <span className="flex-1 text-[15px] font-semibold text-ink">Cours à {formatHour(s.start_at)}</span>
              {seanceOuverte(s.start_at, s.duree_min) && (
                <Link to={`/seance/${s.id}`} className="flex h-11 items-center rounded-btn bg-accent px-4 text-[14px] font-bold text-on-accent">
                  Rejoindre
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}

      {erreur && <Notice tone="progress">Impossible de lire tes élèves suivis pour l’instant. Réessaie dans un moment.</Notice>}
      {!erreur && etat === null && <p className="text-[14px] text-ink-muted">Lecture de tes élèves…</p>}

      {etat && etat.demandes.length > 0 && (
        <Link
          to="/prof/eleves"
          className="flex min-h-[48px] items-center justify-between gap-2 rounded-[12px] border border-line px-3 text-[15px] font-semibold text-accent-700 hover:bg-muted"
        >
          {etat.demandes.length === 1
            ? `${etat.demandes[0].prenom} te demande un suivi`
            : `${etat.demandes.length} demandes de suivi à traiter`}
          <span aria-hidden>›</span>
        </Link>
      )}

      {etat && etat.aRelancer.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-[15px] font-semibold text-ink">À relancer</h3>
          <ul aria-label="Élèves à relancer" className="flex flex-col gap-2">
            {etat.aRelancer.map((r) => (
              <li key={r.suivi.suivi_id} className="flex flex-col gap-2 rounded-[12px] border border-line px-3 py-2.5 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-[15px] font-semibold text-ink">
                    {r.suivi.prenom}
                    {r.suivi.niveau_scolaire && <span className="font-normal text-ink-muted"> · {r.suivi.niveau_scolaire}</span>}
                  </span>
                  <span className="text-[14px] leading-[19px] text-ink-muted">{r.raisons.map((x) => texteRaison(x, nomCompetence)).join(' · ')}</span>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Link to={`/suivi/${r.suivi.suivi_id}`} className="flex h-11 items-center rounded-btn bg-accent px-3.5 text-[14px] font-bold text-on-accent">
                    Écrire
                  </Link>
                  <Link
                    to={`/prof/eleves/${r.suivi.eleve_id}`}
                    className="flex h-11 items-center rounded-btn border border-line px-3.5 text-[14px] font-semibold text-ink hover:bg-muted"
                  >
                    Sa fiche
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {erreurComptes && <Notice tone="progress">Impossible de lire tes comptes rendus pour l’instant.</Notice>}
      {aEcrire.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-[15px] font-semibold text-ink">Comptes rendus à écrire</h3>
          <ul aria-label="Comptes rendus à écrire" className="flex flex-col gap-2">
            {aEcrire.map((s) => (
              <FormulaireCompteRendu key={s.id} slot={s} onEcrit={(cr) => setComptes((c) => [cr, ...(c ?? [])])} />
            ))}
          </ul>
        </div>
      )}

      {etat && etat.demandes.length === 0 && etat.aRelancer.length === 0 && aEcrire.length === 0 && (
        <p className="text-[14px] text-ink-muted">
          {coursDuJour.length === 0 ? 'Aucun cours aujourd’hui, et rien ne presse : ' : 'Rien d’autre ne presse : '}
          tes élèves suivis avancent.
        </p>
      )}
    </section>
  )
}
