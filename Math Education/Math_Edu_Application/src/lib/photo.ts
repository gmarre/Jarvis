// Photo du professeur (sprint C3, migration 0028). L'image est reduite dans le
// navigateur avant l'envoi : 400 px de cote au plus, en JPEG. Redessiner
// l'image sur un canevas retire aussi ses metadonnees (position GPS, appareil),
// qui ne doivent pas partir sur une adresse publique.

export const COTE_MAX = 400
/** Au-dela, le stockage refuse le fichier (bucket « photos-profs », 512 Ko). */
export const POIDS_MAX = 512 * 1024

/** Dimensions reduites, proportions gardees ; une petite image reste telle quelle. */
export function dimensionsReduites(largeur: number, hauteur: number, max = COTE_MAX): { largeur: number; hauteur: number } {
  if (largeur <= 0 || hauteur <= 0) throw new Error('Image vide')
  const echelle = Math.min(1, max / Math.max(largeur, hauteur))
  return { largeur: Math.max(1, Math.round(largeur * echelle)), hauteur: Math.max(1, Math.round(hauteur * echelle)) }
}

/** Le fichier choisi, reduit et reencode en JPEG. */
export async function reduirePhoto(fichier: File): Promise<Blob> {
  if (!fichier.type.startsWith('image/')) throw new Error('Choisis une image (JPEG, PNG…).')
  const image = await createImageBitmap(fichier).catch(() => {
    throw new Error('Cette image ne peut pas être lue. Essaie une photo en JPEG ou PNG.')
  })
  const { largeur, hauteur } = dimensionsReduites(image.width, image.height)
  const canevas = document.createElement('canvas')
  canevas.width = largeur
  canevas.height = hauteur
  const contexte = canevas.getContext('2d')
  if (!contexte) throw new Error('Ton navigateur ne peut pas préparer la photo.')
  contexte.drawImage(image, 0, 0, largeur, hauteur)
  image.close()
  const blob = await new Promise<Blob | null>((ok) => canevas.toBlob(ok, 'image/jpeg', 0.85))
  if (!blob) throw new Error('Ton navigateur ne peut pas préparer la photo.')
  if (blob.size > POIDS_MAX) throw new Error('La photo reste trop lourde, même réduite.')
  return blob
}
