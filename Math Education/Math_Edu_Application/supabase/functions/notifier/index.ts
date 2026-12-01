// Edge Function « notifier » : fait sonner le telephone du destinataire d'un
// message ou d'un devoir (R14, case E4 des retours du 25 novembre 2026).
//
// L'application l'appelle juste apres l'ecriture, avec { type, id }. Rien n'est
// cru du client : la fonction relit l'ecriture en base, verifie que l'appelant
// en est l'auteur et qu'elle a moins de deux minutes, trouve elle-meme le
// destinataire et ses telephones (appareils_notifications, 0053), puis envoie
// par Firebase (_shared/fcm.ts). Les messages et devoirs ne s'ecrivent que dans
// un mentorat actif (politiques de 0053) : la fonction n'a pas a le reverifier.
//
// Un echec d'envoi n'est jamais une erreur pour l'auteur : le message est deja
// ecrit et se lit dans Racine ; on rend seulement le compte des envois.

import { createClient } from 'npm:@supabase/supabase-js@2'
import { envoyerAuTelephone } from '../_shared/fcm.ts'
import {
  contenuDevoir,
  contenuMessage,
  destinataireDuMessage,
  encoreRecent,
  type ContenuNotification,
} from '../_shared/notifications.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function repondre(statut: number, corps: unknown): Response {
  return new Response(JSON.stringify(corps), {
    status: statut,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
}

const admin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  { auth: { persistSession: false, autoRefreshToken: false } },
)

/** Destinataire et texte, ou null si l'ecriture ne se notifie pas. */
async function aNotifier(
  type: string,
  id: string,
  appelant: string,
): Promise<{ destinataire: string; contenu: ContenuNotification } | null> {
  if (type === 'message') {
    const { data } = await admin
      .from('messages_suivi')
      .select('auteur_id, cree_le, suivis (prof_id, eleve_id)')
      .eq('id', id)
      .maybeSingle()
    const m = data as { auteur_id: string | null; cree_le: string; suivis: { prof_id: string; eleve_id: string } | null } | null
    if (!m || !m.suivis || m.auteur_id !== appelant || !encoreRecent(m.cree_le)) return null
    const destinataire = destinataireDuMessage(appelant, m.suivis)
    if (!destinataire) return null
    return { destinataire, contenu: contenuMessage(appelant === m.suivis.prof_id) }
  }
  if (type === 'devoir') {
    const { data } = await admin.from('devoirs').select('prof_id, eleve_id, cree_le, sujet_id').eq('id', id).maybeSingle()
    const d = data as { prof_id: string; eleve_id: string; cree_le: string; sujet_id: string | null } | null
    if (!d || d.prof_id !== appelant || !encoreRecent(d.cree_le)) return null
    return { destinataire: d.eleve_id, contenu: contenuDevoir(Boolean(d.sujet_id)) }
  }
  return null
}

Deno.serve(async (requete) => {
  if (requete.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (requete.method !== 'POST') return repondre(405, { erreur: 'POST attendu' })

  const jeton = requete.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? ''
  const { data: utilisateur, error: erreurAuth } = await admin.auth.getUser(jeton)
  if (erreurAuth || !utilisateur.user) return repondre(401, { erreur: 'Connexion requise' })

  let corps: { type?: unknown; id?: unknown }
  try {
    corps = await requete.json()
  } catch {
    return repondre(400, { erreur: 'Corps JSON attendu' })
  }
  if ((corps.type !== 'message' && corps.type !== 'devoir') || typeof corps.id !== 'string' || !UUID.test(corps.id)) {
    return repondre(400, { erreur: 'type ou id invalide' })
  }

  try {
    const cible = await aNotifier(corps.type, corps.id, utilisateur.user.id)
    if (!cible) {
      // Ecriture introuvable, d'un autre auteur ou trop ancienne : dit dans les
      // journaux, sinon un essai rate ne se diagnostique pas.
      console.log('notifier', corps.type, 'rien a notifier')
      return repondre(200, { envoyees: 0 })
    }
    const { data: appareils } = await admin
      .from('appareils_notifications')
      .select('jeton')
      .eq('user_id', cible.destinataire)
    let envoyees = 0
    const resultats: string[] = []
    for (const { jeton: jetonAppareil } of (appareils ?? []) as { jeton: string }[]) {
      const resultat = await envoyerAuTelephone(jetonAppareil, cible.contenu)
      resultats.push(resultat)
      if (resultat === 'envoye') envoyees += 1
      if (resultat === 'jeton_perime') await admin.from('appareils_notifications').delete().eq('jeton', jetonAppareil)
    }
    console.log('notifier', corps.type, `${resultats.length} telephone(s)`, resultats.join(',') || 'aucun')
    return repondre(200, { envoyees })
  } catch (e) {
    console.error('notifier', e instanceof Error ? e.message : e)
    return repondre(200, { envoyees: 0 })
  }
})
