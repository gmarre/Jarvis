// Le cache du contenu dans IndexedDB (sprint C20, chargement leger).
//
// Pourquoi : le contenu publie (environ 7 M de caracteres, CP a 3e) ne tient
// pas dans le stockage local du navigateur (environ 5 Mo). L'ecriture echouait
// en silence, et l'application relisait tout le contenu a chaque ouverture :
// mesure sur le telephone de Gauthier le 9 novembre 2026, trois ouvertures
// sur trois depuis le reseau. IndexedDB n'a pas ce plafond.
//
// Tout echec (navigation privee, base corrompue, environnement sans
// IndexedDB comme les tests) rend « rien en cache » : le contenu se relit du
// serveur, jamais d'erreur pour l'eleve.

const BASE = 'racine'
const MAGASIN = 'contenu'
const VERSION = 1

function ouvrir(): Promise<IDBDatabase | null> {
  return new Promise((resoudre) => {
    try {
      if (typeof indexedDB === 'undefined') return resoudre(null)
      const demande = indexedDB.open(BASE, VERSION)
      demande.onupgradeneeded = () => {
        if (!demande.result.objectStoreNames.contains(MAGASIN)) demande.result.createObjectStore(MAGASIN)
      }
      demande.onsuccess = () => resoudre(demande.result)
      demande.onerror = () => resoudre(null)
      demande.onblocked = () => resoudre(null)
    } catch {
      resoudre(null)
    }
  })
}

export async function lireCacheIndexe<T>(cle: string): Promise<T | null> {
  const db = await ouvrir()
  if (!db) return null
  return new Promise((resoudre) => {
    try {
      const demande = db.transaction(MAGASIN, 'readonly').objectStore(MAGASIN).get(cle)
      demande.onsuccess = () => resoudre((demande.result as T | undefined) ?? null)
      demande.onerror = () => resoudre(null)
    } catch {
      resoudre(null)
    } finally {
      db.close()
    }
  })
}

export async function ecrireCacheIndexe(cle: string, valeur: unknown): Promise<boolean> {
  const db = await ouvrir()
  if (!db) return false
  return new Promise((resoudre) => {
    try {
      const transaction = db.transaction(MAGASIN, 'readwrite')
      transaction.objectStore(MAGASIN).put(valeur, cle)
      transaction.oncomplete = () => resoudre(true)
      transaction.onerror = () => resoudre(false)
      transaction.onabort = () => resoudre(false)
    } catch {
      resoudre(false)
    } finally {
      db.close()
    }
  })
}
