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
--    30 jours, toujours sans accord, d'eleves de moins de 15 ans. Appelee chaque jour par le Cron
--    (supabase/cron/rappels.sql) ; jamais par un client.
-- 3. Blocage des ecritures : corriger et rendre-super refusent d'enregistrer,
--    et un declencheur refuse toute autre ecriture du compte bloque (cartes,
--    positionnement, messages, reservations, suivis, progression), meme par
--    une fonction security definer (revue de securite du sprint C2).
-- 4. Tant que le refus tient, l'adresse du parent est figee : sinon l'enfant
--    la remplacait par la sienne et confirmait lui-meme (revue C2, H1).
-- =============================================================================

alter table profiles add column if not exists consentement_refuse_le timestamptz;

-- Le refus est-il en vigueur ? Pose, sans accord depuis, et l'eleve a moins
-- de 15 ans : a 15 ans, l'accord du parent n'est plus requis (decision de
-- Gauthier du 26 octobre 2026), le compte est debloque et n'est pas supprime.
-- Sans date de naissance, le refus reste en vigueur.
create or replace function refus_en_vigueur(refuse timestamptz, accord timestamptz, naissance date)
returns boolean
language sql
stable
set search_path = public, pg_temp
as $$
  select refuse is not null and accord is null
     and (naissance is null or naissance > current_date - interval '15 years');
$$;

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
  if refus_en_vigueur(old.consentement_refuse_le, old.consentement_parental_at, old.date_naissance)
     and new.email_parent is distinct from old.email_parent then
    raise exception 'Le refus du consentement fige l adresse du parent'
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
    where refus_en_vigueur(consentement_refuse_le, consentement_parental_at, date_naissance)
      and consentement_refuse_le < now() - interval '30 days'
  ), supprimes as (
    delete from auth.users u using cibles c where u.id = c.id returning u.id
  )
  select count(*) into n from supprimes;
  return n;
end;
$$;

revoke execute on function supprimer_comptes_refuses() from public, anon, authenticated;

-- --- 3. Aucune ecriture pour un compte bloque ---------------------------------------

-- Le compte vise par la ligne (colonne donnee en argument) a-t-il un refus ?
create or replace function refuser_ecriture_si_bloque()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  cible uuid := (to_jsonb(new) ->> tg_argv[0])::uuid;
begin
  if cible is not null and exists (
    select 1 from profiles p
    where p.id = cible and refus_en_vigueur(p.consentement_refuse_le, p.consentement_parental_at, p.date_naissance)
  ) then
    raise exception 'Compte bloque : le parent a refuse le consentement'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;

revoke execute on function refuser_ecriture_si_bloque() from public, anon, authenticated;

do $$
declare
  t record;
begin
  for t in select * from (values
    ('flashcard_progress', 'user_id'), ('placement_results', 'user_id'), ('placement_reponses', 'user_id'),
    ('skill_progress', 'user_id'), ('exercise_attempts', 'user_id'), ('super_attempts', 'user_id'),
    ('messages_suivi', 'auteur_id'), ('bookings', 'eleve_id'), ('suivis', 'eleve_id')
  ) as v(nom, colonne) loop
    execute format('drop trigger if exists bloque_si_refus on %I', t.nom);
    execute format(
      'create trigger bloque_si_refus before insert or update on %I for each row execute function refuser_ecriture_si_bloque(%L)',
      t.nom, t.colonne);
  end loop;
end $$;
