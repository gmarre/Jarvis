-- =============================================================================
-- 0028 : photo du professeur, et secret du Cron gere par la base (sprint C3).
--
-- 1. Photo du professeur. L'eleve choisit un professeur sur son profil public :
--    une photo y rassure plus que des initiales. Fichier dans le stockage
--    Supabase (bucket « photos-profs », lecture publique), un dossier par
--    professeur, nomme par son identifiant : un professeur n'ecrit que dans le
--    sien. Le client reduit l'image a 400 px en JPEG avant l'envoi, ce qui
--    retire aussi les metadonnees (position GPS de la photo).
--
-- 2. Secret du Cron. Jusqu'ici, le secret etait colle a la main dans le coffre
--    (Vault) et dans les secrets des fonctions (CRON_SECRET) : il est apparu en
--    clair dans les journaux de la base. Desormais, la base le genere elle-meme
--    et les fonctions le verifient par verifier_secret_cron() : personne ne le
--    tape, ne le voit ni ne le copie. Chaque passage de ce fichier le renouvelle.
--
-- A coller seul dans le SQL Editor. Rejouable.
-- =============================================================================

-- --- 1. Photo du professeur ---------------------------------------------------------

-- Chemin du fichier dans le bucket : « <id du prof>/<horodatage>.jpg ». Un nom
-- nouveau a chaque envoi : aucun cache ne sert l'ancienne photo.
alter table teachers add column if not exists photo_chemin text;

alter table teachers drop constraint if exists teachers_photo_chemin_format;
alter table teachers add constraint teachers_photo_chemin_format
  check (photo_chemin is null or photo_chemin ~ ('^' || id::text || '/[0-9]{1,16}\.jpg$'));

-- Bucket public en lecture (la photo s'affiche sans session, comme le profil
-- public), 512 Ko au plus, JPEG seulement.
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('photos-profs', 'photos-profs', true, 524288, array['image/jpeg'])
    on conflict (id) do update
      set public = true, file_size_limit = 524288, allowed_mime_types = array['image/jpeg'];
  end if;
end $$;

-- Ecriture : un professeur, dans son propre dossier. Lecture et suppression
-- par l'API : les siennes seulement (l'affichage passe par l'adresse publique).
drop policy if exists photos_profs_insert on storage.objects;
create policy photos_profs_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'photos-profs'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (select 1 from public.teachers t where t.id = auth.uid())
  );

drop policy if exists photos_profs_select on storage.objects;
create policy photos_profs_select on storage.objects
  for select to authenticated
  using (bucket_id = 'photos-profs' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists photos_profs_delete on storage.objects;
create policy photos_profs_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos-profs' and (storage.foldername(name))[1] = auth.uid()::text);

-- --- 2. Secret du Cron ---------------------------------------------------------------

-- Appelee par les fonctions rappel-revision et rapport-hebdo avec la cle
-- service_role : vrai si l'en-tete x-cron-secret est celui du coffre.
create or replace function verifier_secret_cron(secret text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  attendu text;
begin
  if to_regclass('vault.decrypted_secrets') is null then
    return false;
  end if;
  select s.decrypted_secret into attendu
    from vault.decrypted_secrets s
   where s.name = 'rappels_cron_secret';
  return attendu is not null and length(attendu) >= 32 and secret is not null and secret = attendu;
end;
$$;

revoke execute on function verifier_secret_cron(text) from public, anon, authenticated;
grant execute on function verifier_secret_cron(text) to service_role;

-- Nouveau secret, tire au hasard par la base (deux UUID v4, 244 bits) : la
-- requete ne contient que la formule, jamais la valeur. Sans Cron pose (pas
-- de secret au coffre), rien a faire.
do $$
declare
  cle uuid;
begin
  if to_regclass('vault.secrets') is null then
    return;
  end if;
  select id into cle from vault.secrets where name = 'rappels_cron_secret';
  if cle is not null then
    perform vault.update_secret(
      cle,
      replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
    );
  end if;
end $$;
