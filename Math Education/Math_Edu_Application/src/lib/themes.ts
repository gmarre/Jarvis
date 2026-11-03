// Ambiances et tableaux de bord (sprint C9, decisions de Gauthier du
// 3 novembre 2026) : cinq ambiances, quatre tableaux de bord pour /travail,
// reglables en haut a droite de l'application et gardes sur le compte
// (migration 0037).
//
// Les couleurs elles-memes sont dans styles/themes.css ; ce module dit
// seulement laquelle s'applique, et la pose sur <html data-theme>.

import type { Profile, TableauId, ThemeId } from '@/types/domain'

export interface ThemeInfo {
  id: ThemeId
  nom: string
  description: string
}

export const THEMES: ThemeInfo[] = [
  { id: 'clair', nom: 'Racine clair', description: 'Le blanc et le bleu de Racine' },
  { id: 'nuit', nom: 'Nuit', description: 'Sombre, doux pour les yeux le soir' },
  { id: 'vif', nom: 'Vif et coloré', description: 'Ensoleillé, lettres rondes' },
  { id: 'ocean', nom: 'Océan', description: 'Bleu-vert, comme l’eau claire' },
  { id: 'foret', nom: 'Forêt', description: 'Vert pin et mousse' },
]

export interface TableauInfo {
  id: TableauId
  nom: string
  description: string
}

export const TABLEAUX: TableauInfo[] = [
  { id: 'complet', nom: 'Complet', description: 'Tout ton espace de travail' },
  { id: 'essentiel', nom: 'Essentiel', description: 'La tâche du jour, en grand' },
  { id: 'progres', nom: 'Progrès', description: 'Ta série, tes domaines, ton graphe' },
  { id: 'semaine', nom: 'Semaine', description: 'Contrôles, devoirs et cours à venir' },
]

const PRIMAIRE = new Set(['CP', 'CE1', 'CE2', 'CM1', 'CM2'])

/**
 * L'ambiance a appliquer : celle choisie, sinon Vif et colore pour un eleve
 * du CP au CM2 et Racine clair pour les autres. Le defaut se calcule ici, pas
 * en base, pour suivre la classe tant que l'eleve n'a rien choisi.
 */
export function themeDe(profile: Pick<Profile, 'theme' | 'role' | 'niveau_scolaire'> | null | undefined): ThemeId {
  if (profile?.theme) return profile.theme
  if (profile?.role === 'eleve' && profile.niveau_scolaire && PRIMAIRE.has(profile.niveau_scolaire)) return 'vif'
  return 'clair'
}

export function tableauDe(profile: Pick<Profile, 'tableau'> | null | undefined): TableauId {
  return profile?.tableau ?? 'complet'
}

/**
 * Derniere ambiance appliquee, gardee sur l'appareil : index.html la pose
 * avant le premier affichage (pas d'eclair blanc en Nuit), le compte la
 * confirme ensuite.
 */
export const CLE_THEME = 'racine.theme'

const estTheme = (valeur: unknown): valeur is ThemeId => THEMES.some((t) => t.id === valeur)

export function themeEnCache(): ThemeId {
  try {
    const valeur = window.localStorage.getItem(CLE_THEME)
    return estTheme(valeur) ? valeur : 'clair'
  } catch {
    return 'clair'
  }
}

/** Pose l'ambiance sur la page et la barre du telephone. */
export function appliquerTheme(id: ThemeId) {
  const racine = document.documentElement
  if (racine.dataset.theme !== id) racine.dataset.theme = id
  const surface = getComputedStyle(racine).getPropertyValue('--c-surface').trim()
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta && surface) meta.setAttribute('content', `rgb(${surface.split(/\s+/).join(',')})`)
  try {
    window.localStorage.setItem(CLE_THEME, id)
  } catch {
    // Stockage plein ou interdit : l'ambiance vaut pour cette visite.
  }
}
