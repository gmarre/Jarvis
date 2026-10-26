// Appel du Cron (migration 0028) : l'en-tete x-cron-secret doit etre le secret
// du coffre de la base, que la base genere elle-meme. La comparaison se fait en
// SQL (verifier_secret_cron, reservee a service_role) : le secret ne passe ni
// par une variable d'environnement ni par un collage.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Client = any

export async function appelDuCron(admin: Client, requete: Request): Promise<boolean> {
  const secret = requete.headers.get('x-cron-secret')
  if (!secret) return false
  const { data, error } = await admin.rpc('verifier_secret_cron', { secret })
  return !error && data === true
}
