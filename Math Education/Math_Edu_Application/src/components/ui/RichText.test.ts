import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { milliersInsecables } from '@/lib/format'

import { RichText } from './RichText'

const rendre = (texte: string) => renderToStaticMarkup(createElement(RichText, { as: 'inline', children: texte }))

describe('RichText', () => {
  it('rend une formule placee dans du gras', () => {
    const html = rendre('**Cinq sixièmes, $\frac{5}{6}$** : on garde 6.')
    expect(html).toContain('<strong')
    expect(html).toContain('katex')
    expect(html).not.toContain('$')
  })

  it('n injecte jamais de HTML, meme quand la formule fait planter KaTeX', () => {
    const piege = rendre(String.raw`$\def\a{\sqrt{\a}}\a<img src=x onerror=alert(1)>$`)
    expect(piege).not.toContain('<img')
    expect(rendre('$<b>gras</b>$')).not.toContain('<b>')
  })

  it('laisse le texte simple tel quel', () => {
    expect(rendre('**Faux** : 2/6')).toContain('<strong class="font-semibold text-ink">Faux</strong>')
  })
})

describe('milliersInsecables', () => {
  it('les milliers ne se coupent plus, le reste ne bouge pas', () => {
    expect(milliersInsecables('1 204, 1 240 et 12 345 678')).toBe('1\u202F204, 1\u202F240 et 12\u202F345\u202F678')
    expect(milliersInsecables('3 pommes et 12 poires')).toBe('3 pommes et 12 poires')
    expect(milliersInsecables('les nombres 4 12')).toBe('les nombres 4 12')
  })
  it('dans le rendu, hors des formules', () => {
    expect(rendre('Range 1 204 et $1 000$')).toContain('1\u202F204')
  })
})
