import { describe, expect, it } from 'vitest'

import { renderInlineHtml } from './mindmapTree'

describe('renderInlineHtml', () => {
  it('rend une formule placee dans du gras, sans laisser de $ visible', () => {
    const html = renderInlineHtml('**Règle : $a \times b$**')
    expect(html).toContain('<strong>')
    expect(html).toContain('katex')
    expect(html).not.toContain('$')
  })

  it("echappe toujours le HTML du contenu, meme en gras", () => {
    expect(renderInlineHtml('**<img src=x>**')).toBe('<strong>&lt;img src=x&gt;</strong>')
  })
})
