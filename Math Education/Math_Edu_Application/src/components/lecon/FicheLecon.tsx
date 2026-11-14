import { useEffect, useMemo, useState, type ReactNode } from 'react'

import { ExerciseFigure } from '@/components/exercise/ExerciseFigure'
import { MindmapView } from '@/components/mindmap/MindmapView'
import { Button } from '@/components/ui/Button'
import { RichText } from '@/components/ui/RichText'
import { IconClose } from '@/components/ui/icons'
import { cn } from '@/lib/cn'
import { LIBELLE_METHODE, LIBELLE_TYPE, ancreIdee, type Idee, type LeconEnCartes, type TypeIdee } from '@/lib/leconEnCartes'
import { allerA } from '@/state/useIdeeActive'
import { renderInlineHtml } from '@/lib/mindmapTree'
import type { Autrement, Flashcard } from '@/types/content'

// La lecon en cartes (R2 ; maquette option 5, `Management de
// Projet/maquettes/R1_lecon/`, validee par Gauthier le 10 novembre 2026) :
// une carte par idee, son type en etiquette, ses calculs dessous ; un
// sommaire ; la carte mentale au bouton ; « Je vérifie » avec les cartes defi
// de la lecon. Le verso « Voir autrement » (A7, A8) : sur ordinateur, la carte
// s'ouvre en deux (la regle a gauche, l'autre explication a droite) ; au
// telephone, deux faces « La règle » et « Autrement ». Une idee sans
// explication n'a aucun bouton.

const STYLE_TYPE: Record<TypeIdee, { point: string; texte: string; carte: string }> = {
  regle: { point: 'bg-accent', texte: 'text-accent-700', carte: 'border-line' },
  methode: { point: 'bg-ink-soft', texte: 'text-ink-soft', carte: 'border-line' },
  controle: { point: 'bg-mastered', texte: 'text-mastered-700', carte: 'border-line' },
  piege: { point: 'bg-wrong', texte: 'text-wrong-600', carte: 'border-line border-l-4 border-l-wrong' },
}

/** Markdown en ligne (gras, formules) ; le contenu est echappe par renderInlineHtml. */
function EnLigne({ texte, className }: { texte: string; className?: string }) {
  const html = useMemo(() => renderInlineHtml(texte), [texte])
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
}

/** L'autre explication d'une idee : sa methode, son texte, sa figure. Aussi la page « Cherche d'abord » de Go. */
export function BlocAutrement({ a, grand }: { a: Autrement; grand?: boolean }) {
  const [reponse, setReponse] = useState(false)
  return (
    <div className="flex flex-col gap-2 rounded-[14px] border border-accent-200 bg-accent-50 px-4 py-3.5">
      <span className="flex flex-wrap items-center gap-2 text-[14px] font-bold uppercase tracking-[0.04em] text-accent-700">
        {a.methode === 'probleme_ouvert' ? 'Avant la règle' : 'Voir autrement'}
        <span className="rounded-full bg-surface px-2 py-0.5 text-[14px] font-semibold normal-case tracking-normal text-accent-700">
          {LIBELLE_METHODE[a.methode]}
        </span>
      </span>
      <p className={cn('font-semibold text-ink', grand ? 'text-[18px] leading-6' : 'text-[16px] leading-[22px]')}>
        <EnLigne texte={a.titre} />
      </p>
      <RichText className={cn('text-ink', grand ? 'text-[17px] leading-[28px]' : 'text-[16px] leading-[26px]')}>{a.texte}</RichText>
      {a.image && <ExerciseFigure image={a.image} className="my-2" />}
      {a.reponse &&
        (reponse ? (
          <RichText className="rounded-[10px] bg-surface px-3 py-2 text-[16px] leading-[26px] text-ink">{a.reponse}</RichText>
        ) : (
          <Button variant="secondary" size="sm" className="self-start" onClick={() => setReponse(true)}>
            Voir la réponse
          </Button>
        ))}
    </div>
  )
}

/** Le recto d'une carte : type, titre, texte, calculs. */
function RectoIdee({ idee, grand, bouton }: { idee: Idee; grand?: boolean; bouton?: ReactNode }) {
  const s = STYLE_TYPE[idee.type]
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <span className={cn('flex items-center gap-1.5 text-[14px] font-bold uppercase tracking-[0.04em]', s.texte)}>
          <span aria-hidden className={cn('h-2 w-2 rounded-full', s.point)} />
          {LIBELLE_TYPE[idee.type]}
        </span>
        {bouton}
      </div>
      {idee.titre && (
        <h3 className={cn('font-semibold text-ink', grand ? 'text-[21px] leading-7' : 'text-[18px] leading-6')}>
          <EnLigne texte={idee.titre} />
        </h3>
      )}
      <p className={cn('text-ink', grand ? 'text-[19px] leading-[30px]' : 'text-[17px] leading-[27px]')}>
        <EnLigne texte={idee.texte} />
      </p>
      {idee.calculs.length > 0 && (
        <div className="mt-1 flex flex-col gap-1.5 rounded-[12px] bg-muted px-3.5 py-3">
          <span className="text-[14px] font-bold text-ink-soft">Par exemple</span>
          {idee.calculs.map((c, i) => (
            <p key={i} className={cn('text-ink', grand ? 'text-[18px] leading-[30px]' : 'text-[16px] leading-[27px]')}>
              <EnLigne texte={c} />
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

export function CarteIdee({ idee, grand }: { idee: Idee; grand?: boolean }) {
  const [ouvert, setOuvert] = useState(false)
  const s = STYLE_TYPE[idee.type]
  const a = idee.autrement
  const cadre = cn('flex scroll-mt-24 flex-col gap-2 rounded-panel border bg-surface', grand ? 'px-6 py-5' : 'px-4 py-3.5', s.carte)

  // Ordinateur : la carte s'ouvre en deux, la regle reste a gauche.
  if (a && grand) {
    const bouton = (
      <button
        type="button"
        aria-expanded={ouvert}
        onClick={() => setOuvert((o) => !o)}
        className="min-h-[40px] shrink-0 rounded-btn px-2 text-[14px] font-semibold text-accent-700 hover:bg-accent-50"
      >
        {ouvert ? 'Masquer l’autre explication' : 'Voir autrement'}
      </button>
    )
    return (
      <article id={ancreIdee(idee.id)} data-idee={idee.id} className={cadre}>
        <div className={cn(ouvert && 'grid grid-cols-2 items-start gap-6')}>
          <RectoIdee idee={idee} grand bouton={bouton} />
          {ouvert && <BlocAutrement a={a} grand />}
        </div>
      </article>
    )
  }

  // Telephone : deux faces dans la carte.
  if (a) {
    const face = (autre: boolean, libelle: string) => (
      <button
        type="button"
        role="tab"
        aria-selected={ouvert === autre}
        onClick={() => setOuvert(autre)}
        className={cn(
          'min-h-[40px] flex-1 rounded-[10px] text-[14px] font-semibold',
          ouvert === autre ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted',
        )}
      >
        {libelle}
      </button>
    )
    return (
      <article id={ancreIdee(idee.id)} data-idee={idee.id} className={cadre}>
        <div role="tablist" aria-label="Deux façons de lire l’idée" className="flex gap-1 rounded-[12px] bg-muted p-1">
          {face(false, 'La règle')}
          {face(true, 'Autrement')}
        </div>
        {ouvert ? <BlocAutrement a={a} /> : <RectoIdee idee={idee} />}
      </article>
    )
  }

  return (
    <article id={ancreIdee(idee.id)} data-idee={idee.id} className={cadre}>
      <RectoIdee idee={idee} grand={grand} />
    </article>
  )
}

/** Les parties et leurs cartes, de haut en bas. */
export function CartesDeLaLecon({ lecon, grand }: { lecon: LeconEnCartes; grand?: boolean }) {
  return (
    <>
      {lecon.parties.map((p, k) => (
        <section key={k} aria-label={p.titre || `Partie ${k + 1}`} className="flex flex-col gap-3">
          {(p.titre || lecon.parties.length > 1) && (
            <h2 className="mt-3 flex flex-col gap-0.5">
              <span className="text-[14px] font-bold uppercase tracking-[0.04em] text-ink-subtle">Partie {k + 1}</span>
              {p.titre && (
                <span className={cn('font-display font-semibold text-ink', grand ? 'text-[24px] leading-8' : 'text-[20px] leading-[26px]')}>
                  <EnLigne texte={p.titre} />
                </span>
              )}
            </h2>
          )}
          {p.chercheDAbord && <BlocAutrement a={p.chercheDAbord} grand={grand} />}
          {p.idees.map((i) => (
            <CarteIdee key={i.id} idee={i} grand={grand} />
          ))}
        </section>
      ))}
    </>
  )
}

/** Le nom d'une idee dans le sommaire : son titre, sinon le debut de son texte. */
function nomDansLeSommaire(i: Idee): string {
  if (i.titre) return i.titre
  return i.type === 'regle' ? i.texte : LIBELLE_TYPE[i.type]
}

export function SommaireLecon({
  lecon,
  active,
  verifier,
  onChoisir,
  onCarteMentale,
}: {
  lecon: LeconEnCartes
  active: string | null
  /** Ancre de « Je vérifie », ou null s'il n'y a pas de carte defi. */
  verifier: string | null
  onChoisir?: () => void
  onCarteMentale: () => void
}) {
  const [repliees, setRepliees] = useState<Set<number>>(new Set())
  const aller = (ancre: string) => {
    allerA(ancre)
    onChoisir?.()
  }
  return (
    <nav aria-label="Sommaire de la leçon" className="flex flex-col gap-1">
      {lecon.parties.map((p, k) => {
        const repliee = repliees.has(k)
        return (
          <div key={k} className="flex flex-col">
            <button
              type="button"
              aria-expanded={!repliee}
              onClick={() =>
                setRepliees((r) => {
                  const n = new Set(r)
                  if (n.has(k)) n.delete(k)
                  else n.add(k)
                  return n
                })
              }
              className="flex min-h-[44px] items-center justify-between gap-2 text-left text-[14px] font-semibold text-ink"
            >
              <span>
                {k + 1}. <EnLigne texte={p.titre || 'La leçon'} />
              </span>
              <span aria-hidden className={cn('text-ink-subtle transition', repliee && '-rotate-90')}>
                ▾
              </span>
            </button>
            {!repliee && (
              <ul className="flex flex-col">
                {p.idees.map((i) => (
                  <li key={i.id}>
                    <button
                      type="button"
                      onClick={() => aller(ancreIdee(i.id))}
                      aria-current={active === i.id ? 'location' : undefined}
                      className={cn(
                        'flex min-h-[40px] w-full items-start gap-2.5 rounded-[10px] px-2 py-1.5 text-left text-[14px] leading-[19px] text-ink-muted hover:bg-muted',
                        active === i.id && 'bg-accent-50 font-semibold text-accent-700',
                      )}
                    >
                      <span aria-hidden className={cn('mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full', STYLE_TYPE[i.type].point)} />
                      <EnLigne texte={nomDansLeSommaire(i)} className="line-clamp-2 flex-1" />
                      {i.autrement && (
                        <span className="mt-0.5 shrink-0 rounded-full bg-accent-50 px-1.5 text-[14px] font-semibold text-accent-700">
                          autrement
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      })}
      {verifier && (
        <button
          type="button"
          onClick={() => aller(verifier)}
          className="mt-1 flex min-h-[44px] items-center gap-2.5 rounded-[10px] px-2 text-left text-[14px] font-semibold text-accent-700 hover:bg-muted"
        >
          Je vérifie : les cartes défi
        </button>
      )}
      <Button variant="secondary" size="sm" className="mt-3" onClick={onCarteMentale}>
        Voir la carte mentale
      </Button>
    </nav>
  )
}

/**
 * « Je vérifie » : des cartes defi de la lecon, la reponse au toucher. Rien
 * n'est enregistre ici (les cartes defi gardent leur propre revision) : on
 * ne dit donc pas que la reponse compte.
 */
export function JeVerifie({ cartes, grand }: { cartes: Flashcard[]; grand?: boolean }) {
  const [vues, setVues] = useState<Set<string>>(new Set())
  return (
    <div className="flex flex-col gap-3">
      {cartes.map((c, k) => {
        const vue = vues.has(c.id)
        return (
          <article key={c.id} className={cn('flex flex-col gap-3 rounded-panel border border-line bg-surface', grand ? 'px-6 py-5' : 'px-4 py-3.5')}>
            <span className="text-[14px] font-bold uppercase tracking-[0.04em] text-accent-700">
              Question éclair {k + 1} sur {cartes.length}
            </span>
            <RichText className={cn('font-medium text-ink', grand ? 'text-[19px] leading-[30px]' : 'text-[17px] leading-[27px]')}>{c.recto}</RichText>
            {vue ? (
              <div className="rounded-[12px] bg-mastered-50 px-3.5 py-3">
                <span className="text-[14px] font-bold text-mastered-700">La réponse</span>
                <RichText className="text-[16px] leading-[26px] text-ink">{c.verso}</RichText>
              </div>
            ) : (
              <Button variant="secondary" onClick={() => setVues((v) => new Set(v).add(c.id))}>
                Voir la réponse
              </Button>
            )}
          </article>
        )
      })}
    </div>
  )
}

/** La carte mentale en grand, par-dessus la lecon. */
export function CarteMentaleEnGrand({ markdown, titre, onFermer }: { markdown: string; titre: string; onFermer: () => void }) {
  const [toutDeplie, setToutDeplie] = useState(false)
  useEffect(() => {
    const echap = (e: KeyboardEvent) => e.key === 'Escape' && onFermer()
    window.addEventListener('keydown', echap)
    return () => window.removeEventListener('keydown', echap)
  }, [onFermer])
  return (
    <div role="dialog" aria-modal="true" aria-label="Carte mentale" className="fixed inset-0 z-50 flex flex-col bg-canvas">
      <div className="flex items-center gap-2 border-b border-divider bg-surface px-4 py-2.5">
        <span className="flex-1 text-[15px] font-semibold text-ink">Carte mentale</span>
        <Button variant="secondary" size="sm" onClick={() => setToutDeplie((v) => !v)}>
          {toutDeplie ? 'Replier' : 'Tout déplier'}
        </Button>
        <button
          type="button"
          onClick={onFermer}
          aria-label="Fermer la carte mentale"
          className="grid h-11 w-11 place-items-center rounded-[10px] text-ink-muted hover:bg-muted"
        >
          <IconClose size={18} />
        </button>
      </div>
      <div className="relative flex-1">
        <MindmapView markdown={markdown} title={titre} toutDeplie={toutDeplie} className="absolute inset-0 h-full w-full p-2" />
      </div>
      <p className="py-2 text-center text-[14px] text-ink-faint">
        <span className="lg:hidden">Touche</span>
        <span className="hidden lg:inline">Clique</span> un rond pour déplier ou replier une branche.
      </p>
    </div>
  )
}
