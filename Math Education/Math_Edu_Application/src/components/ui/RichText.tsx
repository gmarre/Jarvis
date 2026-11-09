import { milliersInsecables } from '@/lib/format'
import katex from 'katex'
import { Fragment, type ReactNode } from 'react'

import { decouperBlocsDeCode } from '@/lib/blocsDeCode'
import { cn } from '@/lib/cn'

// Rendu des textes du contenu pedagogique : enonces, corriges, indices.
// Le schema autorise du Markdown leger et des formules LaTeX entre $...$
// (bloc entre $$...$$). On ne branche pas un moteur Markdown complet : le
// contenu est ecrit par Marius dans un format volontairement etroit, et une
// bibliotheque de plus serait du poids pour rien.

const TOKEN = /(\$\$[^$]+\$\$|\$[^$]+\$|\*\*[^*]+\*\*|`[^`]+`)/g

/** Le texte tel quel, sans balise possible : il part dans innerHTML. */
function echapper(texte: string): string {
  return texte.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)
}

function renderMath(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: false,
      output: 'html',
      // Une macro recursive (\def\a{\a}) ne doit pas epuiser la pile.
      maxExpand: 200,
    })
  } catch {
    // Une formule cassee ne doit jamais faire tomber un ecran devant un eleve.
    // Echappee : RichText affiche aussi des textes tapes par un eleve (seance
    // en direct), et une exception de KaTeX ne doit pas ouvrir une injection
    // de HTML (revue de securite du sprint C3).
    return echapper(tex)
  }
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  return text.split(TOKEN).map((chunk, index) => {
    const key = `${keyPrefix}-${index}`
    if (!chunk) return null

    if (chunk.startsWith('$$') && chunk.endsWith('$$')) {
      return (
        <span
          key={key}
          className="my-2 block max-w-full overflow-x-auto text-center"
          dangerouslySetInnerHTML={{ __html: renderMath(chunk.slice(2, -2), true) }}
        />
      )
    }

    if (chunk.startsWith('$') && chunk.endsWith('$') && chunk.length > 2) {
      return (
        <span
          key={key}
          dangerouslySetInnerHTML={{ __html: renderMath(chunk.slice(1, -1), false) }}
        />
      )
    }

    if (chunk.startsWith('**') && chunk.endsWith('**')) {
      // Le gras peut contenir une formule (fraction en gras au verso
      // d'une carte defi, releve par le redacteur du lot pilote).
      return (
        <strong key={key} className="font-semibold text-ink">
          {renderInline(chunk.slice(2, -2), key)}
        </strong>
      )
    }

    if (chunk.startsWith('`') && chunk.endsWith('`') && chunk.length > 2) {
      return (
        <code key={key} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.9em]">
          {chunk.slice(1, -1)}
        </code>
      )
    }

    return <Fragment key={key}>{milliersInsecables(chunk)}</Fragment>
  })
}

interface RichTextProps {
  children: string
  className?: string
  /** `block` pose les paragraphes, `inline` reste dans le flux du parent. */
  as?: 'block' | 'inline'
}

export function RichText({ children, className, as = 'block' }: RichTextProps) {
  if (as === 'inline') {
    return <span className={className}>{renderInline(children, 'i')}</span>
  }

  // Un programme a lire (```python … ```) garde ses lignes : il est sorti du
  // texte avant le decoupage en paragraphes (lib/blocsDeCode.ts).
  return (
    <div className={cn('space-y-3', className)}>
      {decouperBlocsDeCode(children).map((morceau, m) =>
        'code' in morceau ? (
          <pre
            key={m}
            aria-label={morceau.langue === 'python' ? 'Programme en Python' : 'Programme'}
            className="max-w-full overflow-x-auto rounded-[10px] border border-line bg-muted px-4 py-3 font-mono text-[14px] leading-relaxed text-ink"
          >
            <code>{morceau.code}</code>
          </pre>
        ) : (
          morceau.texte.split(/\n{2,}/).map((paragraph, index) => (
            <p key={`${m}-${index}`} className="whitespace-pre-line">
              {renderInline(paragraph, `p${m}-${index}`)}
            </p>
          ))
        ),
      )}
    </div>
  )
}
