// Ambiances (sprint C9, decisions de Gauthier du 3 novembre 2026), huit depuis
// le 2 decembre 2026 (U8 : « on va tout garder », migration 0054 ; Lagon
// remplace Ocean). Gardees sur le compte. Depuis l'audit UX (C12),
// elles se reglent dans Profil, plus en haut a droite ; les quatre tableaux de
// bord de /travail sont supprimes (la colonne `tableau` reste en base, ignoree).
//
// Les couleurs elles-memes sont dans styles/themes.css ; ce module dit
// seulement laquelle s'applique, et la pose sur <html data-theme>.

import { palierDe } from '@/lib/palier'
import type { Profile, ThemeId } from '@/types/domain'

export interface ThemeInfo {
  id: ThemeId
  nom: string
  description: string
}

export const THEMES: ThemeInfo[] = [
  { id: 'clair', nom: 'Racine', description: 'Le blanc et le bleu de Racine' },
  { id: 'nuit', nom: 'Nuit', description: 'Bleu nuit, doux pour les yeux le soir' },
  { id: 'vif', nom: 'Vif et coloré', description: 'Ensoleillé, lettres rondes' },
  { id: 'lagon', nom: 'Lagon', description: 'Eau claire, calme et frais' },
  { id: 'foret', nom: 'Forêt', description: 'Sauge, vert pin et prune' },
  { id: 'cahier', nom: 'Cahier', description: 'Papier crème et encre indigo' },
  { id: 'ardoise', nom: 'Ardoise', description: 'Sombre et neutre, gris graphite' },
  { id: 'contraste', nom: 'Contraste fort', description: 'Noir sur blanc, pour bien lire' },
]

/** Ambiances retirees : l'eleve qui l'avait choisie passe a sa remplacante (0054). */
const REMPLACEES: Record<string, ThemeId> = { ocean: 'lagon' }

/**
 * L'ambiance a appliquer : celle choisie, sinon Vif et colore pour un eleve
 * du CP au CM2 et Racine clair pour les autres. Le defaut se calcule ici, pas
 * en base, pour suivre la classe tant que l'eleve n'a rien choisi.
 */
export function themeDe(profile: Pick<Profile, 'theme' | 'role' | 'niveau_scolaire'> | null | undefined): ThemeId {
  if (profile?.theme) return REMPLACEES[profile.theme] ?? profile.theme
  if (palierDe(profile) === 'primaire') return 'vif'
  return 'clair'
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
    if (valeur && REMPLACEES[valeur]) return REMPLACEES[valeur]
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
