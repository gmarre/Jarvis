import { useEffect, useMemo, useState, type ReactNode } from 'react'

import { ExerciseFigure } from '@/components/exercise/ExerciseFigure'
import { MindmapView } from '@/components/mindmap/MindmapView'
import { Button } from '@/components/ui/Button'
import { RichText } from '@/components/ui/RichText'
import { IconChevronRight, IconClose } from '@/components/ui/icons'
import { PictoMethode } from '@/components/lecon/PictoMethode'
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
// telephone, l'explication remplace la regle dans la carte. Une idee sans
// explication n'a aucun bouton. R8 (Gauthier, 23 novembre 2026 : « beaucoup
// plus visuel, que le bouton ressorte ») : bouton plein sur toute la largeur de
// la carte avec le pictogramme de la methode, bandeau en tete de lecon qui
// compte les explications et les ouvre toutes d'un geste.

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
    <div className="flex flex-col gap-2.5 rounded-[14px] border-2 border-accent-200 bg-accent-50 px-4 py-3.5">
      <div className="flex items-center gap-3">
        <span className={cn('grid shrink-0 place-items-center rounded-full bg-accent text-on-accent', grand ? 'h-12 w-12' : 'h-11 w-11')}>
          <PictoMethode methode={a.methode} size={grand ? 26 : 24} />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-[14px] font-bold uppercase tracking-[0.04em] text-accent-700">
            {a.methode === 'probleme_ouvert' ? 'Avant la règle' : 'Voir autrement'}
          </span>
          <span className="text-[16px] font-semibold text-ink">{LIBELLE_METHODE[a.methode]}</span>
        </span>
      </div>
      <p className={cn('font-semibold text-ink', grand ? 'text-[18px] leading-6' : 'text-[16px] leading-[22px]')}>
        <EnLigne texte={a.titre} />
      </p>
      {/* La figure avant le texte quand il y en a une : l'image porte l'explication. */}
      {a.image && (
        <div className="rounded-[12px] bg-surface p-2">
          <ExerciseFigure image={a.image} />
        </div>
      )}
      <RichText className={cn('text-ink', grand ? 'text-[17px] leading-[28px]' : 'text-[16px] leading-[26px]')}>{a.texte}</RichText>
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

/** Le bouton « Voir autrement » d'une carte : plein, sur toute la largeur, avec le pictogramme de la methode. */
function BoutonAutrement({ a, ouvert, onClick }: { a: Autrement; ouvert: boolean; onClick: () => void }) {
  if (ouvert) {
    return (
      <button
        type="button"
        aria-expanded
        onClick={onClick}
        className="flex min-h-[48px] w-full items-center justify-center rounded-btn border-2 border-accent bg-surface px-4 text-[15px] font-bold text-accent-700"
      >
        Masquer l’autre explication
      </button>
    )
  }
  return (
    <button
      type="button"
      aria-expanded={false}
      aria-label="Voir autrement"
      onClick={onClick}
      className="group flex min-h-[60px] w-full items-center gap-3 rounded-btn bg-accent px-3.5 py-2 text-left text-on-accent shadow-sm transition hover:brightness-110"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface text-accent-700">
        <PictoMethode methode={a.methode} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[16px] font-bold leading-5">Voir autrement</span>
        <span className="text-[14px] font-medium leading-[18px] opacity-90">{LIBELLE_METHODE[a.methode]}</span>
      </span>
      <IconChevronRight size={20} className="shrink-0 transition group-hover:translate-x-0.5" />
    </button>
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

export function CarteIdee({ idee, grand, ouvertAuDepart = false }: { idee: Idee; grand?: boolean; ouvertAuDepart?: boolean }) {
  const [ouvert, setOuvert] = useState(ouvertAuDepart)
  const s = STYLE_TYPE[idee.type]
  const a = idee.autrement
  const cadre = cn('flex scroll-mt-24 flex-col gap-3 rounded-panel border bg-surface', grand ? 'px-6 py-5' : 'px-4 py-3.5', s.carte)

  if (!a) {
    return (
      <article id={ancreIdee(idee.id)} data-idee={idee.id} className={cadre}>
        <RectoIdee idee={idee} grand={grand} />
      </article>
    )
  }

  const bouton = <BoutonAutrement a={a} ouvert={ouvert} onClick={() => setOuvert((o) => !o)} />
  let corps: ReactNode
  if (grand) {
    // Ordinateur : la carte s'ouvre en deux, la regle reste a gauche.
    corps = (
      <div className={cn(ouvert && 'grid grid-cols-2 items-start gap-6')}>
        <RectoIdee idee={idee} grand />
        {ouvert && <BlocAutrement a={a} grand />}
      </div>
    )
  } else {
    // Telephone : l'autre explication prend la place de la regle.
    corps = ouvert ? <BlocAutrement a={a} /> : <RectoIdee idee={idee} />
  }
  return (
    <article id={ancreIdee(idee.id)} data-idee={idee.id} data-autrement={ouvert ? 'ouvert' : 'ferme'} className={cadre}>
      {corps}
      {grand ? <div className={cn('w-full', ouvert ? 'max-w-[300px] self-end' : 'max-w-[420px]')}>{bouton}</div> : bouton}
    </article>
  )
}

/** En tete de lecon : combien d'explications « Voir autrement », leurs methodes, et tout ouvrir d'un geste. */
function BandeauAutrement({ lecon, tout, onBasculer }: { lecon: LeconEnCartes; tout: boolean; onBasculer: () => void }) {
  const autres = lecon.parties.flatMap((p) => p.idees.flatMap((i) => (i.autrement ? [i.autrement] : [])))
  if (autres.length === 0) return null
  const methodes = [...new Set(autres.map((x) => x.methode))]
  return (
    <section
      aria-label="Voir autrement dans cette leçon"
      className="flex flex-col gap-3 rounded-panel border-2 border-accent-200 bg-accent-50 px-4 py-3.5 sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="text-[16px] font-bold text-ink">
          {autres.length === 1 ? 'Une idée s’explique aussi autrement' : `${autres.length} idées s’expliquent aussi autrement`}
        </span>
        <ul className="flex flex-wrap gap-1.5">
          {methodes.map((m) => (
            <li key={m} className="flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-[14px] font-semibold text-accent-700">
              <PictoMethode methode={m} size={18} />
              {LIBELLE_METHODE[m]}
            </li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        onClick={onBasculer}
        className="flex min-h-[48px] shrink-0 items-center justify-center rounded-btn bg-accent px-4 text-[15px] font-bold text-on-accent"
      >
        {tout ? 'Revenir aux règles' : 'Tout voir autrement'}
      </button>
    </section>
  )
}

/** Les parties et leurs cartes, de haut en bas, sous le bandeau « Voir autrement ». */
export function CartesDeLaLecon({ lecon, grand }: { lecon: LeconEnCartes; grand?: boolean }) {
  // « Tout voir autrement » : chaque carte repart de cet etat (cle), puis l'eleve
  // ouvre ou ferme encore chacune.
  const [tout, setTout] = useState(false)
  return (
    <>
      <BandeauAutrement lecon={lecon} tout={tout} onBasculer={() => setTout((v) => !v)} />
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
            <CarteIdee key={`${i.id}-${tout}`} idee={i} grand={grand} ouvertAuDepart={tout} />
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
                        <span className="mt-0.5 flex shrink-0 items-center gap-1 rounded-full bg-accent px-1.5 text-[14px] font-semibold text-on-accent">
                          <PictoMethode methode={i.autrement.methode} size={14} />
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
