import { useState } from 'react'

import { repository, RepositoryError } from '@/data'
import { jourLocal } from '@/lib/devoirs'
import { formatDateLong } from '@/lib/format'
import {
  SEMAINES_BILAN,
  SEMAINES_MENTORAT,
  bilanAttendu,
  pointDeLaSemaine,
  semaineEnCours,
} from '@/lib/mentorat'
import { cn } from '@/lib/cn'
import { Button } from '@/components/ui/Button'
import { FicheSynthese } from '@/components/mentorat/FicheSynthese'
import { ObjectifsDuMentor } from '@/components/mentorat/ObjectifsDuMentor'
import { TravailDuMentorat } from '@/components/mentorat/TravailDuMentorat'
import type { Mentorat } from '@/types/domain'

// Les briques du mentorat, formule A (M1, migration 0050) : la carte d'un
// mentorat vue par l'eleve, le mentor ou le parent, et le formulaire de
// proposition du mentor. Chaque bouton n'apparait qu'a la personne qui peut
// s'en servir (la base refuserait les autres), et chaque echec est dit.

const CHAMP =
  'min-h-[72px] w-full rounded-[12px] border border-line bg-surface px-3 py-2 text-corps text-ink focus:border-accent focus:shadow-focus focus:outline-none'

const dateDe = (iso: string) =>
  formatDateLong(iso.length === 10 ? `${iso}T12:00:00` : iso)

/** Une action qui ecrit : en cours, puis un message ; jamais d'echec silencieux. */
function useAction(onFait: () => void) {
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  async function agir(f: () => Promise<unknown>) {
    setEnCours(true)
    setErreur(null)
    try {
      await f()
      onFait()
    } catch (cause) {
      setErreur(
        cause instanceof RepositoryError
          ? cause.message
          : 'L’enregistrement a échoué. Réessaie.',
      )
    } finally {
      setEnCours(false)
    }
  }
  return { enCours, erreur, agir }
}

function Erreur({ texte }: { texte: string | null }) {
  return texte ? (
    <p role="alert" className="text-petit font-medium text-wrong">
      {texte}
    </p>
  ) : null
}

/** Pour qui la carte est affichee : elle ne montre que les gestes de cette personne. */
export type Vue = 'eleve' | 'mentor' | 'parent'

export function CarteMentorat({
  m,
  vue,
  nom,
  peutAccepter,
  onChange,
  partie = 'tout',
  classeEleve,
}: {
  m: Mentorat
  vue: Vue
  /** Le mentor (vue eleve et parent) ou l'eleve (vue mentor). */
  nom: string
  /** L'eleve de 15 ans et plus, ou le parent avant 15 ans : la base le verifie aussi. */
  peutAccepter: boolean
  onChange: () => void
  /**
   * L'espace Mentorat de l'eleve (option M2, 2 decembre 2026) montre la carte en
   * deux onglets : « Cette semaine » (point, travail donne, reponses, prochain
   * bilan) et « Objectifs » (fiche, objectifs, bilans). « tout » : la carte entiere,
   * pour le mentor, le parent et un mentorat propose.
   */
  partie?: 'tout' | 'semaine' | 'objectifs'
  /** La classe de l'eleve, pour le mentor qui fixe un objectif (sa classe ou celle d'avant). */
  classeEleve?: string | null
}) {
  const montre = (p: 'semaine' | 'objectifs') =>
    partie === 'tout' || partie === p
  const aujourdhui = jourLocal()
  const semaine = semaineEnCours(m.debut, aujourdhui)
  const action = useAction(onChange)
  const [point, setPoint] = useState(
    pointDeLaSemaine(m, aujourdhui)?.point ?? '',
  )
  const [reponses, setReponses] = useState<Record<number, string>>({})
  const [bilan, setBilan] = useState('')
  const attendu = vue === 'mentor' ? bilanAttendu(m, aujourdhui) : null
  const prochainBilan = semaine
    ? (SEMAINES_BILAN.find(
        (s) => s >= semaine && !m.bilans.some((b) => b.semaine === s),
      ) ?? null)
    : null

  return (
    <article
      aria-label={`Mentorat avec ${nom}`}
      className={cn(
        'flex flex-col gap-4',
        partie === 'tout' &&
          'rounded-panel border-2 border-accent-200 bg-surface px-4 py-4 sm:px-5',
      )}
    >
      {partie === 'tout' && (
        <header className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-titre font-semibold text-ink">
            {vue === 'mentor'
              ? `Mentorat de ${nom}`
              : vue === 'parent'
                ? `Le mentorat avec ${nom}`
                : `Ton mentorat avec ${nom}`}
          </h2>
          <span className="rounded-full bg-accent-50 px-2.5 py-0.5 text-petit font-semibold text-accent-700">
            {m.etat === 'propose'
              ? 'Proposé'
              : m.etat === 'actif'
                ? semaine
                  ? `Semaine ${semaine} sur ${SEMAINES_MENTORAT}`
                  : 'Les 9 semaines sont passées'
                : m.etat === 'termine'
                  ? 'Terminé'
                  : 'Refusé'}
          </span>
        </header>
      )}

      {/* Retours du 25 novembre 2026 (M1) : la fiche synthese, des la proposition. */}
      {montre('objectifs') && (m.etat === 'propose' || m.etat === 'actif') && (
        <FicheSynthese m={m} vue={vue} />
      )}
      {montre('semaine') && m.etat === 'actif' && (
        <TravailDuMentorat m={m} vue={vue} />
      )}

      {/* Mentorat v2 (0056) : le mentor fixe des objectifs concrets, rattaches au graphe. */}
      {montre('objectifs') && vue === 'mentor' && (m.etat === 'actif' || m.etat === 'propose') && (
        <ObjectifsDuMentor m={m} classe={classeEleve ?? null} onChange={onChange} />
      )}

      {montre('objectifs') && !(vue === 'mentor' && (m.etat === 'actif' || m.etat === 'propose')) && (
        <div className="flex flex-col gap-1.5">
          <h3 className="text-corps font-semibold text-ink">Les objectifs</h3>
          <ol className="flex list-decimal flex-col gap-1 pl-5 text-corps text-ink">
            {m.objectifs.map((o) => (
              <li key={o.rang}>{o.texte}</li>
            ))}
          </ol>
        </div>
      )}

      {partie === 'tout' &&
        m.etat === 'propose' &&
        (peutAccepter ? (
          <div className="flex flex-col gap-2">
            <p className="text-petit text-ink-muted">
              Neuf semaines à partir d’aujourd’hui si tu acceptes : un point
              chaque semaine, des bilans aux semaines 3, 6 et 9. Gratuit pendant
              la bêta.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={action.enCours}
                onClick={() =>
                  void action.agir(() =>
                    repository.repondreMentorat(m.id, true),
                  )
                }
              >
                Accepter
              </Button>
              <Button
                variant="secondary"
                disabled={action.enCours}
                onClick={() =>
                  void action.agir(() =>
                    repository.repondreMentorat(m.id, false),
                  )
                }
              >
                Refuser
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-petit text-ink-muted">
            {vue === 'mentor'
              ? 'En attente de la réponse de l’élève ou de son parent.'
              : 'Avant 15 ans, c’est ton parent qui accepte, depuis son espace.'}
          </p>
        ))}

      {montre('semaine') &&
        m.etat === 'actif' &&
        vue === 'eleve' &&
        semaine && (
          <div className="flex flex-col gap-2">
            <label
              htmlFor={`point-${m.id}`}
              className="text-corps font-semibold text-ink"
            >
              Mon point de la semaine {semaine}
            </label>
            <textarea
              id={`point-${m.id}`}
              className={CHAMP}
              maxLength={800}
              placeholder="Ce que j’ai fait, ce qui me bloque."
              value={point}
              onChange={(e) => setPoint(e.target.value)}
            />
            <Button
              className="self-start"
              disabled={action.enCours || point.trim() === ''}
              onClick={() =>
                void action.agir(() =>
                  repository.ecrirePointMentorat(m.id, point),
                )
              }
            >
              {pointDeLaSemaine(m, aujourdhui)?.point
                ? 'Modifier mon point'
                : 'Envoyer mon point'}
            </Button>
          </div>
        )}

      {montre('semaine') && prochainBilan && m.etat === 'actif' && (
        <p className="text-petit text-ink-muted">
          Prochain bilan de ton mentor : semaine {prochainBilan}.
        </p>
      )}

      {montre('semaine') && m.semaines.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-corps font-semibold text-ink">Les semaines</h3>
          <ul className="flex flex-col gap-2">
            {[...m.semaines].reverse().map((s) => (
              <li
                key={s.semaine}
                className="flex flex-col gap-1 rounded-[12px] bg-muted px-3 py-2.5"
              >
                <span className="text-petit font-semibold text-ink-muted">
                  Semaine {s.semaine}
                </span>
                {s.point && <p className="text-corps text-ink">{s.point}</p>}
                {s.reponse ? (
                  <p className="text-corps text-ink">
                    <span className="font-semibold">Réponse : </span>
                    {s.reponse}
                  </p>
                ) : (
                  vue === 'mentor' &&
                  m.etat === 'actif' &&
                  s.point && (
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor={`reponse-${m.id}-${s.semaine}`}
                        className="sr-only"
                      >
                        Ta réponse à la semaine {s.semaine}
                      </label>
                      <textarea
                        id={`reponse-${m.id}-${s.semaine}`}
                        className={CHAMP}
                        maxLength={800}
                        placeholder="Ta réponse"
                        value={reponses[s.semaine] ?? ''}
                        onChange={(e) =>
                          setReponses((r) => ({
                            ...r,
                            [s.semaine]: e.target.value,
                          }))
                        }
                      />
                      <Button
                        size="sm"
                        className="self-start"
                        disabled={
                          action.enCours || !(reponses[s.semaine] ?? '').trim()
                        }
                        onClick={() =>
                          void action.agir(() =>
                            repository.repondrePointMentorat(
                              m.id,
                              s.semaine,
                              reponses[s.semaine] ?? '',
                            ),
                          )
                        }
                      >
                        Répondre
                      </Button>
                    </div>
                  )
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {montre('objectifs') && (m.bilans.length > 0 || attendu) && (
        <div className="flex flex-col gap-2">
          <h3 className="text-corps font-semibold text-ink">Les bilans</h3>
          {[...m.bilans]
            .sort((a, b) => a.semaine - b.semaine)
            .map((b) => (
              <div
                key={b.semaine}
                className="rounded-[12px] border border-line px-3 py-2.5"
              >
                <span className="text-petit font-semibold text-ink-muted">
                  Bilan de la semaine {b.semaine} · {dateDe(b.ecrit_le)}
                </span>
                <p className="text-corps text-ink">{b.texte}</p>
              </div>
            ))}
          {attendu && (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor={`bilan-${m.id}`}
                className="text-petit font-semibold text-ink"
              >
                Le bilan de la semaine {attendu} est à écrire
              </label>
              <textarea
                id={`bilan-${m.id}`}
                className={CHAMP}
                maxLength={1500}
                value={bilan}
                onChange={(e) => setBilan(e.target.value)}
              />
              <Button
                size="sm"
                className="self-start"
                disabled={action.enCours || bilan.trim() === ''}
                onClick={() =>
                  void action.agir(() =>
                    repository.ecrireBilanMentorat(m.id, attendu, bilan),
                  )
                }
              >
                Envoyer le bilan
              </Button>
            </div>
          )}
        </div>
      )}

      <Erreur texte={action.erreur} />

      {montre('objectifs') && (m.etat === 'actif' || m.etat === 'propose') && (
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          disabled={action.enCours}
          onClick={() =>
            void action.agir(() => repository.terminerMentorat(m.id))
          }
        >
          Arrêter le mentorat
        </Button>
      )}
    </article>
  )
}

/** Cote mentor, sur la fiche d'un eleve suivi : proposer un mentorat avec 1 a 3 objectifs. */
export function ProposerMentorat({
  suiviId,
  eleveId,
  prenom,
  onPropose,
}: {
  /** Depuis la fiche d'un eleve suivi. */
  suiviId?: string
  /** Ou depuis la liste des anciens eleves (0053, C1) : le suivi s'ouvre avec la proposition. */
  eleveId?: string
  prenom: string
  onPropose: () => void
}) {
  const [ouvert, setOuvert] = useState(false)
  const [objectifs, setObjectifs] = useState(['', '', ''])
  const action = useAction(() => {
    setOuvert(false)
    onPropose()
  })
  if (!ouvert) {
    return (
      <Button variant="secondary" onClick={() => setOuvert(true)}>
        Proposer un mentorat à {prenom}
      </Button>
    )
  }
  const remplis = objectifs.map((o) => o.trim()).filter(Boolean)
  return (
    <section
      aria-label="Proposer un mentorat"
      className="flex flex-col gap-2.5 rounded-panel border-2 border-accent-200 bg-surface px-4 py-4"
    >
      <h2 className="text-corps font-semibold text-ink">
        Proposer un mentorat à {prenom}
      </h2>
      <p className="text-petit text-ink-muted">
        Neuf semaines à partir de l’accord, un point par semaine, des bilans aux
        semaines 3, 6 et 9. Avant 15 ans, son parent accepte.
      </p>
      {objectifs.map((o, i) => (
        <label
          key={i}
          className="flex flex-col gap-1 text-petit font-semibold text-ink-soft"
        >
          Objectif {i + 1}
          {i > 0 && ' (facultatif)'}
          <input
            className="min-h-[44px] rounded-[12px] border border-line bg-surface px-3 text-corps text-ink focus:border-accent focus:outline-none"
            maxLength={200}
            value={o}
            onChange={(e) =>
              setObjectifs((l) =>
                l.map((x, k) => (k === i ? e.target.value : x)),
              )
            }
          />
        </label>
      ))}
      <Erreur texte={action.erreur} />
      <div className="flex gap-2">
        <Button
          variant="secondary"
          onClick={() => setOuvert(false)}
          disabled={action.enCours}
        >
          Annuler
        </Button>
        <Button
          disabled={action.enCours || remplis.length === 0}
          onClick={() =>
            void action.agir(() =>
              suiviId
                ? repository.proposerMentorat(suiviId, remplis)
                : repository.proposerMentoratAncien(eleveId ?? '', remplis),
            )
          }
        >
          Proposer
        </Button>
      </div>
    </section>
  )
}
