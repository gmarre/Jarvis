import { describe, expect, it } from 'vitest'

import { apercuUtile, inserer, touchesPour, versLatex } from './clavierMaths'

describe('clavier de maths', () => {
  it('ne montre rien pour un QCM, une réponse en chiffres ou avant la 5e', () => {
    expect(touchesPour('qcm', 'Terminale')).toEqual([])
    expect(touchesPour('numerique', 'Terminale')).toEqual([])
    expect(touchesPour('texte', 'CM2')).toEqual([])
    expect(touchesPour('texte', null)).toEqual([])
  })

  it('montre l algèbre au collège, et en plus ln, e, π, ∞ et les intervalles au lycée', () => {
    const college = touchesPour('texte', '4e').map((t) => t.libelle)
    expect(college).toEqual(['x', 'x²', '√', '^', '(', ')'])
    const lycee = touchesPour('texte', '1ere').map((t) => t.libelle)
    for (const l of ['π', 'e', 'ln', '∞', ';', '[', ']', '∪', '∅']) expect(lycee).toContain(l)
    // Chaque touche a un nom pour le lecteur d écran.
    expect(touchesPour('texte', 'Terminale').every((t) => t.nom.length > 0)).toBe(true)
  })

  it('insère à la place du curseur, ou de la sélection', () => {
    expect(inserer('2x+1', 1, 1, '√(')).toEqual({ valeur: '2√(x+1', curseur: 3 })
    expect(inserer('abc', 0, 3, '∞')).toEqual({ valeur: '∞', curseur: 1 })
    expect(inserer('ab', 9, 9, ')')).toEqual({ valeur: 'ab)', curseur: 3 })
  })

  it('écrit la saisie en LaTeX pour l aperçu', () => {
    expect(versLatex('√(x+1)')).toBe('\\sqrt{x+1}')
    expect(versLatex('x^(n+1)')).toBe('x^{n+1}')
    expect(versLatex('e^-x')).toBe('e^{-x}')
    expect(versLatex('ln(x)+x²')).toBe('\\ln (x)+x^{2}')
    expect(versLatex(']-∞ ; 3]')).toBe(']-\\infty  ; 3]')
    // Une parenthèse pas encore fermée : l aperçu suit la frappe.
    expect(versLatex('√(x+')).toBe('\\sqrt{x+}')
    // Rien de ce qui est tapé ne devient une commande LaTeX.
    expect(versLatex('\\def$x')).toBe('defx')
  })

  it('ne montre l aperçu que s il y a quelque chose à dessiner', () => {
    expect(apercuUtile('3x+2')).toBe(false)
    expect(apercuUtile('x²')).toBe(true)
    expect(apercuUtile('ln 2')).toBe(true)
  })
})
