import { NiveauMaitrise } from '@/components/ui/NiveauMaitrise'
import { cn } from '@/lib/cn'
import { ligneNiveau, niveauEnMots } from '@/lib/niveaux'
import type { SkillProgress } from '@/types/domain'

// Les cinq ronds et le niveau en mots (audit R4, P6) : « Niveau 2 sur 5, en
// route », et sur demande la phrase qui dit ce qui reste a faire. Jamais de
// rouge, meme pour une competence a revoir (NiveauMaitrise).

export function NiveauEnClair({
  ligne,
  phrase,
  court,
  className,
}: {
  ligne: SkillProgress | undefined
  /** Ajoute la phrase « Encore un exercice de maîtrise à réussir. » */
  phrase?: boolean
  /** Le mot seul (« En route ») au lieu de « Niveau 2 sur 5, en route ». */
  court?: boolean
  className?: string
}) {
  const n = niveauEnMots(ligne)
  return (
    <span className={cn('flex flex-col gap-0.5', className)} data-niveau={n.niveau}>
      <span className="flex flex-wrap items-center gap-1.5">
        <NiveauMaitrise niveau={n.niveau} />
        <span className="text-[12px] font-semibold text-ink-soft">{court ? n.mot : ligneNiveau(n)}</span>
      </span>
      {phrase && <span className="text-[14px] leading-[18px] text-ink-muted">{n.phrase}</span>}
    </span>
  )
}
