-- =============================================================================
-- 0026 : le refus du consentement parental bloque le compte, puis le supprime
--
-- A appliquer dans Supabase : SQL Editor -> New query -> coller -> Run.
-- Rejouable. Apres 0011.
--
-- Avant ce fichier, un parent qui refusait le consentement fermait seulement
-- le lien : le compte d'un enfant de moins de 15 ans restait utilisable « en
-- attente ». Sans accord du parent, ses donnees ne doivent pas etre traitees
-- (RGPD). Decision de Gauthier du 25 octobre 2026 : le refus bloque le travail
-- tout de suite, et le compte est supprime au bout de 30 jours, sauf si le
-- parent donne son accord d'ici la (l'enfant peut lui renvoyer la demande).
--
-- 1. profiles.consentement_refuse_le : pose par la fonction accord-parental au
--    refus, remis a null a l'accord. Le client ne peut pas l'ecrire.
-- 2. supprimer_comptes_refuses() : supprime les comptes refuses depuis plus de
--    30 jours et toujours sans accord. Appelee chaque jour par le Cron
--    (supabase/cron/rappels.sql) ; jamais par un client.
-- Le blocage du travail lui-meme est dans les fonctions corriger et
-- rendre-super (aucune reponse enregistree) et a l'ecran.
-- =============================================================================

alter table profiles add column if not exists consentement_refuse_le timestamptz;

-- --- 1. Colonne protegee du client ---------------------------------------------------

create or replace function proteger_refus_consentement()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- Les fonctions serveur (service_role) la posent et la retirent.
  if coalesce(auth.role(), '') <> 'authenticated' then
    return new;
  end if;
  if new.consentement_refuse_le is distinct from old.consentement_refuse_le then
    raise exception 'Le refus du consentement ne se modifie pas depuis le client'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_refus_consentement on profiles;
create trigger profiles_refus_consentement
  before update on profiles
  for each row execute function proteger_refus_consentement();

-- --- 2. Suppression a 30 jours -------------------------------------------------------

create or replace function supprimer_comptes_refuses()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  n integer;
begin
  -- La suppression du compte d'authentification emporte le profil et toutes
  -- les donnees de l'eleve (on delete cascade).
  with cibles as (
    select id from profiles
    where consentement_refuse_le is not null
      and consentement_refuse_le < now() - interval '30 days'
      and consentement_parental_at is null
  ), supprimes as (
    delete from auth.users u using cibles c where u.id = c.id returning u.id
  )
  select count(*) into n from supprimes;
  return n;
end;
$$;

revoke execute on function supprimer_comptes_refuses() from public, anon, authenticated;
