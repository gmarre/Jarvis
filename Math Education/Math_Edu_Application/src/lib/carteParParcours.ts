import type { Mindmap } from '@/types/content'

/**
 * La carte mentale telle que la lit un eleve de 1re ou de terminale : seulement
 * les parties de son parcours (decision du 4 decembre 2026, point 14 du
 * cartographe de l'etape 15). MM-M-02, par exemple, sert la voie technologique
 * pour M002 et M012 seulement : un eleve de cette voie ne doit pas lire les
 * parties M007, M011 et M014, qui ne sont pas a son programme.
 *
 * Convention du contenu (verifiee par le validateur, lue aussi par
 * `chercheDAbordDe`) : la i-eme ligne `##` porte la i-eme competence de
 * `skill_ids` ; les parties en plus (« Erreurs à éviter ») viennent apres et ne
 * portent aucune competence. Le redacteur ne les met que sur une carte dont
 * chaque partie est lue par tous ses parcours : on les garde donc telles
 * quelles.
 *
 * Rend la carte elle-meme si tout est visible, une copie reduite sinon, et
 * null si aucune de ses competences n'est du parcours.
 */
export function carteDuParcours(carte: Mindmap, visible: (skillId: string) => boolean): Mindmap | null {
  if (carte.skill_ids.length === 0 || carte.skill_ids.every(visible)) return carte
  if (!carte.skill_ids.some(visible)) return null

  const lignes = carte.markdown.split(/\r?\n/)
  const gardees: string[] = []
  let rang = -1
  let garder = true
  for (const ligne of lignes) {
    // `##` suivi d'un espace : une ligne `###` n'ouvre pas de partie.
    if (/^##\s+/.test(ligne.trim())) {
      rang += 1
      const skillId = carte.skill_ids[rang]
      garder = skillId === undefined || visible(skillId)
    }
    if (garder) gardees.push(ligne)
  }
  const markdown = gardees.join('\n')

  // Une explication « Voir autrement » s'ancre par le debut de sa ligne (`###`,
  // ou `##` pour un « Cherche d'abord ») : elle part avec sa partie.
  const sources = gardees.map((l) => l.trim().replace(/^#+\s*/, ''))
  const autrement = carte.autrement?.filter((a) => {
    const ancre = a.idee.trim()
    return ancre !== '' && sources.some((s) => s.startsWith(ancre))
  })

  return {
    ...carte,
    skill_ids: carte.skill_ids.filter(visible),
    markdown,
    ...(carte.autrement ? { autrement } : {}),
  }
}
