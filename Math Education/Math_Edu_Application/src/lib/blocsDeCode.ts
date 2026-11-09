// Blocs de code du contenu (lycee, sprint L0b) : un programme Python a lire,
// ecrit entre deux lignes ```python et ```. Il garde ses lignes vides et son
// indentation, que le decoupage en paragraphes de RichText effacerait : on le
// sort donc du texte avant ce decoupage.

export type MorceauDeTexte = { texte: string } | { code: string; langue: string | null }

const BLOC = /^```[ \t]*([a-z]*)[ \t]*\n([\s\S]*?)\n```[ \t]*$/gm

/** Le texte coupe en morceaux : du texte ordinaire et des blocs de code. */
export function decouperBlocsDeCode(texte: string): MorceauDeTexte[] {
  const morceaux: MorceauDeTexte[] = []
  let fin = 0
  for (const m of texte.matchAll(BLOC)) {
    const avant = texte.slice(fin, m.index).trim()
    if (avant) morceaux.push({ texte: avant })
    morceaux.push({ code: m[2], langue: m[1] || null })
    fin = (m.index ?? 0) + m[0].length
  }
  const apres = texte.slice(fin).trim()
  if (apres || morceaux.length === 0) morceaux.push({ texte: apres })
  return morceaux
}
