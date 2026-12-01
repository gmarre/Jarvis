// Envoi par Firebase Cloud Messaging, API HTTP v1 (R14, case E4).
//
// La cle du compte de service est le secret FCM_SERVICE_ACCOUNT_B64 (le JSON
// telecharge depuis la console Firebase, encode en base64) : jamais dans le
// depot. On en tire un jeton d'acces Google (JWT signe RS256, une heure), garde
// en memoire tant que l'instance de la fonction vit.

import type { ContenuNotification } from './notifications.ts'

interface CompteService {
  project_id: string
  client_email: string
  private_key: string
}

let compte: CompteService | null = null
let acces: { jeton: string; expire: number } | null = null

function lireCompte(): CompteService {
  if (compte) return compte
  const brut = Deno.env.get('FCM_SERVICE_ACCOUNT_B64')
  if (!brut) throw new Error('Secret FCM_SERVICE_ACCOUNT_B64 absent')
  const json = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(brut), (c) => c.charCodeAt(0))))
  if (!json.project_id || !json.client_email || !json.private_key) throw new Error('Compte de service incomplet')
  compte = { project_id: json.project_id, client_email: json.client_email, private_key: json.private_key }
  return compte
}

function base64url(octets: Uint8Array | string): string {
  const binaire = typeof octets === 'string' ? octets : String.fromCharCode(...octets)
  return btoa(binaire).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function cleDeSignature(pem: string): Promise<CryptoKey> {
  const corps = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')
  const der = Uint8Array.from(atob(corps), (c) => c.charCodeAt(0))
  return await crypto.subtle.importKey(
    'pkcs8',
    der,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  )
}

async function jetonAcces(): Promise<string> {
  const maintenant = Math.floor(Date.now() / 1000)
  if (acces && acces.expire - 60 > maintenant) return acces.jeton
  const c = lireCompte()
  const entete = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const charge = base64url(
    JSON.stringify({
      iss: c.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: maintenant,
      exp: maintenant + 3600,
    }),
  )
  const aSigner = `${entete}.${charge}`
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    await cleDeSignature(c.private_key),
    new TextEncoder().encode(aSigner),
  )
  const assertion = `${aSigner}.${base64url(new Uint8Array(signature))}`
  const rep = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  })
  if (!rep.ok) throw new Error(`Jeton Google refuse (${rep.status})`)
  const donnees = (await rep.json()) as { access_token: string; expires_in: number }
  acces = { jeton: donnees.access_token, expire: maintenant + (donnees.expires_in ?? 3600) }
  return acces.jeton
}

export type ResultatEnvoi = 'envoye' | 'jeton_perime' | 'echec'

/** Envoie une notification a un telephone ; « jeton_perime » : l'oublier. */
export async function envoyerAuTelephone(jetonAppareil: string, contenu: ContenuNotification): Promise<ResultatEnvoi> {
  const c = lireCompte()
  const rep = await fetch(`https://fcm.googleapis.com/v1/projects/${c.project_id}/messages:send`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await jetonAcces()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: {
        token: jetonAppareil,
        notification: { title: contenu.titre, body: contenu.corps },
        data: { route: contenu.route },
        android: {
          priority: 'HIGH',
          // Memes icone et couleur que les rappels programmes (telephone.ts).
          notification: { icon: 'ic_stat_racine', color: '#0265C8' },
        },
      },
    }),
  })
  if (rep.ok) return 'envoye'
  // Le motif de refus de Google (jamais le jeton) : sans lui, un envoi rate
  // ne laissait aucune trace (essai n° 79 du 1er decembre 2026).
  const motif = await rep.text().then((t) => t.slice(0, 300)).catch(() => '')
  console.warn('fcm refuse', rep.status, motif)
  // 404 UNREGISTERED : application desinstallee ; 400 INVALID_ARGUMENT : jeton mal forme.
  if (rep.status === 404 || rep.status === 400) return 'jeton_perime'
  return 'echec'
}
