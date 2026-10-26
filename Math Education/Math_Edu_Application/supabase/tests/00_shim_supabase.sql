-- Substitut minimal de l'environnement Supabase, pour valider la migration
-- hors de Supabase. N'est PAS livre : sert uniquement au controle de syntaxe.
create schema if not exists auth;

create table auth.users (
  id                 uuid primary key default gen_random_uuid(),
  email              text,
  -- Adresse en attente de confirmation, ecrite par auth.updateUser (0011).
  email_change       text default '',
  raw_user_meta_data jsonb default '{}'::jsonb
);

create or replace function auth.uid() returns uuid
language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

-- auth.role() rend le claim 'role' du JWT : 'authenticated' pour un utilisateur
-- connecte, 'service_role' pour un appel serveur. nullif : un reglage remis
-- a zero (reset all) vaut '' et non null. Les tests se placent par
-- defaut en 'authenticated', c'est le cas a verrouiller.
create or replace function auth.role() returns text
language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'authenticated')
$$;

do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
do $$ begin create role anon; exception when duplicate_object then null; end $$;
-- Role des appels serveur (cle service_role) : seul autorise a publier le contenu.
do $$ begin create role service_role; exception when duplicate_object then null; end $$;

-- Stockage de fichiers (migration 0028) : seulement ce que lisent les
-- politiques. Dans Supabase, storage.objects est sous RLS et l'API y ecrit
-- avec le role de l'utilisateur.
create schema if not exists storage;
create table storage.buckets (
  id                 text primary key,
  name               text not null,
  public             boolean default false,
  file_size_limit    bigint,
  allowed_mime_types text[]
);
create table storage.objects (
  id        uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets (id),
  name      text not null,
  unique (bucket_id, name)
);
alter table storage.objects enable row level security;
-- Les dossiers du chemin, sans le nom du fichier : 'a/b/c.jpg' -> {a,b}.
create or replace function storage.foldername(name text) returns text[]
language sql immutable as $$
  select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1]
$$;
grant usage on schema storage to authenticated, anon;
grant select, insert, update, delete on storage.objects to authenticated;
grant select on storage.buckets to authenticated, anon;

-- Coffre (Vault, migration 0028) : en clair ici, chiffre dans Supabase.
-- Aucun droit pour authenticated, comme en ligne.
create schema if not exists vault;
create table vault.secrets (
  id     uuid primary key default gen_random_uuid(),
  name   text unique,
  secret text not null
);
create view vault.decrypted_secrets as select id, name, secret as decrypted_secret from vault.secrets;
create or replace function vault.update_secret(secret_id uuid, new_secret text) returns void
language sql as $$ update vault.secrets set secret = new_secret where id = secret_id $$;
