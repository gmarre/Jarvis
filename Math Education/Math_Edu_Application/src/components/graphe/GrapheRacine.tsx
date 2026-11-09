import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react'

import { domains, levelRank } from '@/content'
import { cn } from '@/lib/cn'
import { COULEURS, COULEURS_DOMAINES } from '@/lib/couleurs'
import { ancestorsOf, statusOf, type ProgressMap } from '@/lib/dag'
import {
  NOM_COURT,
  NOMS_DES_CLASSES,
  arcDuSecteur,
  competencesVisibles,
  descendantsOf,
  placer,
  traitDuLien,
  type FiltreGraphe,
  type Placement,
  type VueGraphe,
} from '@/lib/grapheVues'
import { IconMinus, IconPlus } from '@/components/ui/icons'
import type { Skill } from '@/types/content'

// Graphe v2 (sprint C7) : les trois dessins de lib/grapheVues.ts, a deplacer
// au doigt et a zoomer. Toucher une competence allume ses racines en orange et
// ce qu'elle debloque en bleu (deux crans) ; le panneau de detail est celui du parcours.

interface GrapheRacineProps {
  vue: VueGraphe
  filtre: FiltreGraphe
  progress: ProgressMap
  /** Rang de la classe de l'eleve (rangDeLaClasse). */
  rangClasse: number
  selectedId: string | null
  onSelect: (skillId: string | null) => void
  className?: string
}

interface Cadre {
  k: number
  x: number
  y: number
}

const POLICE = 'Inter Variable, Inter, system-ui, sans-serif'

function couleurDe(domaine: string): string {
  return COULEURS_DOMAINES[domaine] ?? COULEURS.inkFaint
}

/** Lacune racine : pas acquise, ouverte (prerequis acquis), d'une classe d'avant. */
function estLacune(progress: ProgressMap, s: Skill, rangClasse: number): boolean {
  const statut = statusOf(progress, s.id)
  return (statut === 'available' || statut === 'in_progress') && levelRank(s.school_level) < rangClasse
}

export function GrapheRacine({ vue, filtre, progress, rangClasse, selectedId, onSelect, className }: GrapheRacineProps) {
  const sceneRef = useRef<HTMLDivElement>(null)
  const mondeRef = useRef<SVGGElement>(null)
  const cadre = useRef<Cadre>({ k: 1, x: 0, y: 0 })

  const liste = useMemo(() => competencesVisibles(filtre, rangClasse), [filtre, rangClasse])
  const domaineDe = useMemo(() => new Map(liste.map((s) => [s.id, s.domain])), [liste])
  const placement: Placement = useMemo(
    () => placer(vue, liste, rangClasse, (id) => statusOf(progress, id) === 'mastered'),
    [vue, liste, rangClasse, progress],
  )

  // Ce qui s'allume autour de la competence choisie.
  const allume = useMemo(() => {
    if (!selectedId || !placement.positions.has(selectedId)) return null
    return { racines: new Set(ancestorsOf(selectedId)), suite: descendantsOf(selectedId, 2) }
  }, [selectedId, placement])

  // --- Cadrage, deplacement, zoom ---------------------------------------------------
  const appliquer = useCallback(() => {
    const { k, x, y } = cadre.current
    mondeRef.current?.setAttribute('transform', `translate(${x},${y}) scale(${k})`)
  }, [])

  const cadrer = useCallback(() => {
    const scene = sceneRef.current
    const monde = mondeRef.current
    if (!scene || !monde) return
    const { width: w, height: h } = scene.getBoundingClientRect()
    if (w === 0 || h === 0) return
    monde.setAttribute('transform', '')
    const b = monde.getBBox()
    let k = Math.min(w / (b.width + 40), h / (b.height + 40))
    let cx = b.x + b.width / 2
    // Sur telephone, un dessin large serait minuscule : on cadre sur la
    // hauteur, centre sur la competence choisie ; le reste se decouvre en glissant.
    if (w < 640) {
      k = Math.max(k, Math.min(h / (b.height + 40), 0.9))
      const p = selectedId ? placement.positions.get(selectedId) : undefined
      if (p) cx = Math.min(Math.max(p.x, b.x + w / 2 / k), b.x + b.width - w / 2 / k)
    }
    cadre.current = { k, x: w / 2 - cx * k, y: h / 2 - (b.y + b.height / 2) * k }
    appliquer()
    // Le cadrage ne suit que le dessin, pas chaque nouvelle selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placement, appliquer])

  useLayoutEffect(() => {
    cadrer()
  }, [cadrer])

  useEffect(() => {
    const scene = sceneRef.current
    if (!scene || typeof ResizeObserver === 'undefined') return
    const observateur = new ResizeObserver(() => cadrer())
    observateur.observe(scene)
    return () => observateur.disconnect()
  }, [cadrer])

  const zoomer = useCallback(
    (facteur: number, cx?: number, cy?: number) => {
      const scene = sceneRef.current
      if (!scene) return
      const r = scene.getBoundingClientRect()
      const px = cx ?? r.width / 2
      const py = cy ?? r.height / 2
      const t = cadre.current
      const k = Math.min(8, Math.max(0.12, t.k * facteur))
      const ratio = k / t.k
      cadre.current = { k, x: px - (px - t.x) * ratio, y: py - (py - t.y) * ratio }
      appliquer()
    },
    [appliquer],
  )

  // La molette doit empecher la page de defiler : ecouteur non passif.
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    const molette = (ev: WheelEvent) => {
      ev.preventDefault()
      const r = scene.getBoundingClientRect()
      zoomer(Math.exp(-ev.deltaY * 0.0015), ev.clientX - r.left, ev.clientY - r.top)
    }
    scene.addEventListener('wheel', molette, { passive: false })
    return () => scene.removeEventListener('wheel', molette)
  }, [zoomer])

  const doigts = useRef(new Map<number, { x: number; y: number }>())
  const geste = useRef<{ x: number; y: number; depart: Cadre; cible: string | null; bouge: number } | null>(null)
  const pince = useRef<{ d: number; k: number } | null>(null)

  const onPointerDown = (ev: React.PointerEvent) => {
    try {
      sceneRef.current?.setPointerCapture(ev.pointerId)
    } catch {
      // Pointeur deja relache : le geste continue sans capture.
    }
    doigts.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY })
    if (doigts.current.size === 1) {
      const cible = (ev.target as Element).closest('[data-id]')?.getAttribute('data-id') ?? null
      geste.current = { x: ev.clientX, y: ev.clientY, depart: { ...cadre.current }, cible, bouge: 0 }
    } else if (doigts.current.size === 2) {
      const [a, b] = [...doigts.current.values()]
      pince.current = { d: Math.hypot(a.x - b.x, a.y - b.y), k: cadre.current.k }
      geste.current = null
    }
  }
  const onPointerMove = (ev: React.PointerEvent) => {
    if (!doigts.current.has(ev.pointerId)) return
    doigts.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY })
    const r = sceneRef.current?.getBoundingClientRect()
    if (!r) return
    if (pince.current && doigts.current.size === 2) {
      const [a, b] = [...doigts.current.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      zoomer((pince.current.k * (d / pince.current.d)) / cadre.current.k, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top)
    } else if (geste.current) {
      const dx = ev.clientX - geste.current.x
      const dy = ev.clientY - geste.current.y
      geste.current.bouge = Math.max(geste.current.bouge, Math.hypot(dx, dy))
      cadre.current = { ...geste.current.depart, x: geste.current.depart.x + dx, y: geste.current.depart.y + dy }
      appliquer()
    }
  }
  const onPointerUp = (ev: React.PointerEvent) => {
    if (!doigts.current.has(ev.pointerId)) return
    doigts.current.delete(ev.pointerId)
    // Un toucher sans glisser choisit (ou, dans le vide, deselectionne).
    if (geste.current && geste.current.bouge < 6) onSelect(geste.current.cible)
    if (doigts.current.size < 2) pince.current = null
    if (doigts.current.size === 0) geste.current = null
  }

  // --- Dessin ------------------------------------------------------------------------
  const { positions, rayon } = placement
  const choisie = selectedId ? positions.get(selectedId) : undefined
  const competenceChoisie = selectedId ? liste.find((s) => s.id === selectedId) : undefined

  return (
    <div
      ref={sceneRef}
      className={cn(
        'relative touch-none select-none overflow-hidden rounded-panel border border-line bg-surface',
        className,
      )}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <svg className="block h-full w-full" role="img" aria-label="Graphe de tes compétences">
        <g ref={mondeRef} fontFamily={POLICE}>
          <Decor placement={placement} rangClasse={rangClasse} />

          <g fill="none">
            {liste.flatMap((s) =>
              s.prerequisites.map((p) => {
                const a = positions.get(p)
                const b = positions.get(s.id)
                if (!a || !b) return null
                const meme = domaineDe.get(p) === s.domain
                if (vue === 'metro' && meme && a.y === b.y) return null // le trait de la ligne suffit
                const acquis = statusOf(progress, p) === 'mastered' && statusOf(progress, s.id) === 'mastered'
                const versRacine = allume && (s.id === selectedId || allume.racines.has(s.id)) && allume.racines.has(p)
                const versSuite = allume && (p === selectedId || allume.suite.has(p)) && allume.suite.has(s.id)
                return (
                  <path
                    key={`${p}-${s.id}`}
                    d={traitDuLien(vue, a, b)}
                    stroke={versRacine ? COULEURS.racine : versSuite ? COULEURS.accent : meme ? couleurDe(s.domain) : COULEURS.inkFaint}
                    strokeWidth={versRacine ? 2.2 : versSuite ? 1.8 : vue === 'racines' && acquis ? 2 : 1}
                    strokeOpacity={versRacine ? 0.85 : versSuite ? 0.75 : allume ? 0.04 : vue === 'metro' ? 0.13 : meme ? (acquis ? 0.45 : 0.22) : 0.16}
                    strokeDasharray={vue === 'racines' && !acquis && !versRacine && !versSuite ? '3 4' : undefined}
                  />
                )
              }),
            )}
          </g>

          <g>
            {liste.map((s) => {
              const p = positions.get(s.id)
              if (!p) return null
              const statut = statusOf(progress, s.id)
              const couleur = couleurDe(s.domain)
              const eteinte = allume && s.id !== selectedId && !allume.racines.has(s.id) && !allume.suite.has(s.id)
              return (
                <g
                  key={s.id}
                  data-id={s.id}
                  transform={`translate(${p.x},${p.y})`}
                  opacity={eteinte ? 0.14 : 1}
                  className="cursor-pointer"
                >
                  <title>{s.label}</title>
                  {/* Cible plus large que le point, pour le doigt. */}
                  <circle r={rayon + 7} fill="transparent" />
                  {estLacune(progress, s, rangClasse) && (
                    <circle r={rayon + 5} fill="none" stroke={COULEURS.racine} strokeWidth={2} className="motion-safe:animate-pulse" />
                  )}
                  {statut === 'mastered' ? (
                    <circle r={rayon} fill={couleur} stroke={COULEURS.surface} strokeWidth={1.5} />
                  ) : statut === 'in_progress' ? (
                    <>
                      <circle r={rayon} fill={COULEURS.surface} stroke={couleur} strokeWidth={2} />
                      <path d={`M0,${-rayon} A${rayon},${rayon} 0 0 1 0,${rayon} Z`} fill={couleur} />
                    </>
                  ) : statut === 'available' ? (
                    <circle r={rayon} fill={COULEURS.surface} stroke={couleur} strokeWidth={2.2} />
                  ) : (
                    <circle r={rayon - 1.5} fill={COULEURS.surface} stroke={COULEURS.locked200} strokeWidth={1.6} strokeDasharray="2 2" />
                  )}
                </g>
              )
            })}
          </g>

          {choisie && competenceChoisie && (
            <g pointerEvents="none">
              <circle cx={choisie.x} cy={choisie.y} r={13} fill="none" stroke={COULEURS.ink} strokeWidth={2} />
              <text
                x={choisie.x}
                y={choisie.y - 22}
                textAnchor="middle"
                fontSize={13}
                fontWeight={600}
                fill={COULEURS.ink}
                stroke={COULEURS.surface}
                strokeWidth={5}
                strokeLinejoin="round"
                paintOrder="stroke"
              >
                {competenceChoisie.label.length > 46 ? `${competenceChoisie.label.slice(0, 44)}…` : competenceChoisie.label}
              </text>
            </g>
          )}
        </g>
      </svg>

      <div className="absolute right-3 top-3 flex gap-2">
        <BoutonZoom label="Dézoomer" onClick={() => zoomer(1 / 1.35)}>
          <IconMinus size={16} />
        </BoutonZoom>
        <BoutonZoom label="Zoomer" onClick={() => zoomer(1.35)}>
          <IconPlus size={16} />
        </BoutonZoom>
        <BoutonZoom label="Tout voir" onClick={cadrer}>
          <span className="px-1 text-[12px] font-semibold">Tout voir</span>
        </BoutonZoom>
      </div>
      <p className="pointer-events-none absolute bottom-2.5 left-3 rounded-lg bg-surface/85 px-2 py-1 text-[11.5px] text-ink-faint">
        {/* Pas de doigts a la souris : le geste depend de l'ecran. */}
        <span className="lg:hidden">Glisse pour te déplacer · pince pour zoomer · touche une compétence</span>
        <span className="hidden lg:inline">Fais glisser pour te déplacer · molette pour zoomer · clique une compétence</span>
      </p>
    </div>
  )
}

function BoutonZoom({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      // Le bouton ne doit pas declencher le glisser de la scene.
      onPointerDown={(ev) => ev.stopPropagation()}
      onClick={onClick}
      className="grid min-h-[44px] min-w-[44px] place-items-center rounded-[10px] border border-line bg-surface text-ink shadow-card hover:bg-muted"
    >
      {children}
    </button>
  )
}

/**
 * Un ciel etoile, visible seulement en Nuit (--etoiles vaut 1 dans cette
 * ambiance, 0 ailleurs, themes.css) comme sur la maquette C9. Positions fixes,
 * pour que le dessin ne bouge pas d'un affichage a l'autre.
 */
function Etoiles({ x, y, largeur, hauteur }: { x: number; y: number; largeur: number; hauteur: number }) {
  const nombre = Math.min(90, Math.round((largeur * hauteur) / 9000))
  return (
    <g aria-hidden style={{ opacity: 'var(--etoiles)' }}>
      {Array.from({ length: nombre }, (_, i) => (
        <circle
          key={i}
          cx={x + (((i * 9733) % 1000) / 1000) * largeur}
          cy={y + (((i * 6151) % 1000) / 1000) * hauteur}
          r={i % 5 === 0 ? 1.6 : 1}
          fill="#FFFFFF"
          opacity={0.25 + (i % 4) * 0.12}
        />
      ))}
    </g>
  )
}

/** Anneaux et secteurs, colonnes et lignes, ou terre et ciel : le fond de chaque dessin. */
function Decor({ placement, rangClasse }: { placement: Placement; rangClasse: number }) {
  const { decor } = placement
  const nomClasse = (rang: number) =>
    rang === rangClasse ? `${NOMS_DES_CLASSES[rang]} · ta classe` : NOMS_DES_CLASSES[rang]

  if (decor.kind === 'constellation') {
    const rMax = decor.rayonExterieur + 18
    return (
      <g>
        <Etoiles x={-rMax - 60} y={-rMax - 60} largeur={2 * rMax + 120} hauteur={2 * rMax + 120} />
        {decor.anneaux.map(({ rang, r }) => (
          <g key={rang}>
            <circle
              r={r}
              fill="none"
              stroke={rang === rangClasse ? COULEURS.accent : COULEURS.line}
              strokeWidth={rang === rangClasse ? 1.6 : 1}
              strokeDasharray={rang === rangClasse ? '5 5' : undefined}
            />
            <text y={-r + 4} textAnchor="middle" fontSize={12} fontWeight={rang === rangClasse ? 700 : 600} fill={rang === rangClasse ? COULEURS.accent : COULEURS.inkFaint}>
              {nomClasse(rang)}
            </text>
          </g>
        ))}
        {decor.secteurs.map(({ domaine, a0, a1 }) => {
          const m = (a0 + a1) / 2
          const cos = Math.cos(m)
          return (
            <g key={domaine}>
              <path d={arcDuSecteur(decor.rayonExterieur, a0, a1)} stroke={couleurDe(domaine)} strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.85} />
              <text
                x={cos * rMax}
                y={Math.sin(m) * rMax + 4}
                textAnchor={Math.abs(cos) < 0.25 ? 'middle' : cos > 0 ? 'start' : 'end'}
                fontSize={14}
                fontWeight={600}
                fill={couleurDe(domaine)}
              >
                {NOM_COURT[domaine] ?? domaine}
              </text>
            </g>
          )
        })}
      </g>
    )
  }

  if (decor.kind === 'metro') {
    const colonneClasse = decor.colonnes.find((c) => c.rang === rangClasse)
    return (
      <g>
        {colonneClasse && (
          <rect x={colonneClasse.x} y={decor.haut} width={colonneClasse.largeur} height={decor.bas - decor.haut} fill={COULEURS.accent50} rx={14} />
        )}
        {decor.colonnes.map(({ rang, x, largeur }) => (
          <g key={rang}>
            <text x={x + largeur / 2} y={34} textAnchor="middle" fontSize={13} fontWeight={rang === rangClasse ? 700 : 600} fill={rang === rangClasse ? COULEURS.accent : COULEURS.inkFaint}>
              {nomClasse(rang)}
            </text>
            {rang > 0 && <line x1={x} x2={x} y1={44} y2={decor.bas} stroke={COULEURS.line} strokeDasharray="2 6" />}
          </g>
        ))}
        {decor.lignes.map(({ domaine, y, x0, x1, ici }) => {
          const couleur = couleurDe(domaine)
          // Le trait plein va jusqu'a la premiere station pas encore acquise : « tu es ici ».
          const fin = ici ?? x1
          return (
            <g key={domaine}>
              <text x={decor.marge - 16} y={y + 4} textAnchor="end" fontSize={13.5} fontWeight={600} fill={couleur}>
                {NOM_COURT[domaine] ?? domaine}
              </text>
              <line x1={x0} x2={x1} y1={y} y2={y} stroke={couleur} strokeWidth={5} strokeLinecap="round" opacity={0.22} />
              {fin > x0 && <line x1={x0} x2={fin} y1={y} y2={y} stroke={couleur} strokeWidth={5} strokeLinecap="round" />}
              {ici !== null && <path d={`M${ici - 6},${y - 21} L${ici + 6},${y - 21} L${ici},${y - 13} Z`} fill={COULEURS.ink} />}
            </g>
          )
        })}
      </g>
    )
  }

  const largeur = decor.droite - decor.gauche
  return (
    <g>
      <defs>
        <linearGradient id="graphe-sol" x1={0} y1={0} x2={0} y2={1}>
          <stop offset={0} stopColor={COULEURS.solHaut} />
          <stop offset={1} stopColor={COULEURS.solBas} />
        </linearGradient>
      </defs>
      <rect x={decor.gauche} y={decor.haut} width={largeur} height={decor.sol - decor.haut} fill={COULEURS.ciel} />
      <Etoiles x={decor.gauche} y={decor.haut} largeur={largeur} hauteur={decor.sol - decor.haut} />
      <rect x={decor.gauche} y={decor.sol} width={largeur} height={decor.bas - decor.sol} fill="url(#graphe-sol)" />
      <line x1={decor.gauche} x2={decor.droite} y1={decor.sol} y2={decor.sol} stroke={COULEURS.racine} strokeWidth={1.4} opacity={0.55} />
      {decor.etages.map(({ rang, y }) => (
        <text key={rang} x={decor.gauche + 16} y={y + 4} fontSize={13} fontWeight={rang === rangClasse ? 700 : 600} fill={rang === rangClasse ? COULEURS.accent : COULEURS.inkFaint}>
          {rang === rangClasse
            ? `${NOMS_DES_CLASSES[rang]} · ta classe, au ras du sol`
            : `${NOMS_DES_CLASSES[rang]} · ${rang < rangClasse ? 'racine' : 'à venir'}`}
        </text>
      ))}
      {decor.domaines.map(({ domaine, x }) => (
        <text key={domaine} x={x} y={decor.bas - 16} textAnchor="middle" fontSize={12.5} fontWeight={600} fill={couleurDe(domaine)}>
          {NOM_COURT[domaine] ?? domaine}
        </text>
      ))}
    </g>
  )
}

/** Ce que veut dire chaque forme du dessin. */
export function LegendeGraphe({ className }: { className?: string }) {
  const c = COULEURS_DOMAINES.A
  const rond = (contenu: React.ReactNode) => (
    <svg width={22} height={22} viewBox="-11 -11 22 22" aria-hidden className="shrink-0">
      {contenu}
    </svg>
  )
  const trait = (couleur: string, largeur: number) => (
    <svg width={24} height={10} aria-hidden className="shrink-0">
      <line x1={0} x2={24} y1={5} y2={5} stroke={couleur} strokeWidth={largeur} />
    </svg>
  )
  const entrees: [React.ReactNode, string][] = [
    [rond(<circle r={6} fill={c} />), 'Acquise'],
    [rond(<><circle r={6} fill={COULEURS.surface} stroke={c} strokeWidth={2} /><path d="M0,-6 A6,6 0 0 1 0,6 Z" fill={c} /></>), 'En cours'],
    [rond(<circle r={6} fill={COULEURS.surface} stroke={c} strokeWidth={2.2} />), 'À travailler'],
    [rond(<circle r={4.5} fill={COULEURS.surface} stroke={COULEURS.locked200} strokeWidth={1.6} strokeDasharray="2 2" />), 'Après ses prérequis'],
    [rond(<><circle r={6} fill={COULEURS.surface} stroke={c} strokeWidth={2.2} /><circle r={10} fill="none" stroke={COULEURS.racine} strokeWidth={2} /></>), 'Lacune racine'],
    [trait(COULEURS.racine, 2.2), 'Ses racines'],
    [trait(COULEURS.accent, 2), 'Ce qu’elle débloque'],
  ]
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-ink-muted">
        {entrees.map(([dessin, texte]) => (
          <li key={texte} className="flex items-center gap-1.5">
            {dessin}
            {texte}
          </li>
        ))}
      </ul>
      <ul className="flex flex-wrap gap-1.5">
        {/* Seuls les domaines du contenu publie : pas de pastille pour un domaine du lycee encore vide. */}
        {Object.entries(NOM_COURT).filter(([domaine]) => domains.some((d) => d.id === domaine)).map(([domaine, nom]) => (
          <li key={domaine} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[11.5px] font-semibold text-ink-muted">
            <span className="h-2 w-2 rounded-full" style={{ background: couleurDe(domaine) }} aria-hidden />
            {nom}
          </li>
        ))}
      </ul>
    </div>
  )
}
