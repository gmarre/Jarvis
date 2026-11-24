import { useMemo, useState } from 'react'

import { ExerciseFigure } from '@/components/exercise/ExerciseFigure'
import { PictoMethode } from '@/components/lecon/PictoMethode'
import { Button } from '@/components/ui/Button'
import { RichText } from '@/components/ui/RichText'
import { cn } from '@/lib/cn'
import { LIBELLE_METHODE } from '@/lib/leconEnCartes'
import { renderInlineHtml } from '@/lib/mindmapTree'
import type { Autrement } from '@/types/content'

// Une explication « Voir autrement » seule (A7, A8, R8), dans son propre fichier :
// l'ecran d'exercice la montre apres deux erreurs sans charger la carte mentale.

/** Markdown en ligne (gras, formules) ; le contenu est echappe par renderInlineHtml. */
function EnLigne({ texte }: { texte: string }) {
  const html = useMemo(() => renderInlineHtml(texte), [texte])
  return <span dangerouslySetInnerHTML={{ __html: html }} />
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
