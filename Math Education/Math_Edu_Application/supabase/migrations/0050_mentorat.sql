-- =============================================================================
-- 0050 : mentorat, formule A « le mentor du trimestre » (M1)
--
-- A appliquer dans Supabase : SQL Editor -> New query -> coller -> Run.
-- Rejouable. Apres 0049.
--
-- Decisions de Gauthier du 23 novembre 2026 (`pilotage/DECISIONS.md`) :
--   - un mentor (professeur verifie) propose un mentorat a un eleve qu'il suit
--     deja (suivi actif), avec 1 a 3 objectifs ;
--   - 9 semaines (un trimestre), bilans a 3, 6 et 9 semaines ;
--   - avant 15 ans, le parent accepte ; a 15 ans et plus, l'eleve accepte (le
--     parent lit tout, comme les messages du suivi) ;
--   - 2 mentorats au plus par mentor, 10 au plus en tout pendant la beta ;
--   - chaque semaine, l'eleve ecrit son point, le mentor repond ; le mentor
--     ecrit les bilans ; l'eleve, le parent ou le mentor arrete quand il veut.
-- Toute ecriture passe par une fonction security definer qui verifie ces
-- regles ; le client n'ecrit jamais directement dans ces tables.
-- =============================================================================

create table if not exists mentorats (
  id           uuid        primary key default gen_random_uuid(),
  suivi_id     uuid        not null references suivis (id) on delete cascade,
  prof_id      uuid        not null references profiles (id) on delete cascade,
  eleve_id     uuid        not null references profiles (id) on delete cascade,
  etat         text        not null default 'propose' check (etat in ('propose', 'actif', 'refuse', 'termine')),
  propose_le   timestamptz not null default now(),
  -- Le jour de l'accord : la semaine 1 commence ce jour-la, la 9e finit 62 jours plus tard.
  debut        date,
  accepte_le   timestamptz,
  accepte_par  uuid        references profiles (id) on delete set null,
  termine_le   timestamptz,
  termine_par  uuid        references profiles (id) on delete set null
);

create index if not exists mentorats_prof_idx on mentorats (prof_id, etat);
create index if not exists mentorats_eleve_idx on mentorats (eleve_id, etat);

create table if not exists mentorat_objectifs (
  mentorat_id  uuid    not null references mentorats (id) on delete cascade,
  rang         integer not null check (rang between 1 and 3),
  texte        text    not null check (char_length(btrim(texte)) between 1 and 200),
  primary key (mentorat_id, rang)
);

create table if not exists mentorat_semaines (
  mentorat_id  uuid        not null references mentorats (id) on delete cascade,
  semaine      integer     not null check (semaine between 1 and 9),
  point        text        check (point is null or char_length(btrim(point)) between 1 and 800),
  point_le     timestamptz,
  reponse      text        check (reponse is null or char_length(btrim(reponse)) between 1 and 800),
  reponse_le   timestamptz,
  primary key (mentorat_id, semaine)
);

create table if not exists mentorat_bilans (
  mentorat_id  uuid        not null references mentorats (id) on delete cascade,
  semaine      integer     not null check (semaine in (3, 6, 9)),
  texte        text        not null check (char_length(btrim(texte)) between 1 and 1500),
  ecrit_le     timestamptz not null default now(),
  primary key (mentorat_id, semaine)
);

-- --- Lecture : le mentor, l'eleve, son parent -------------------------------------------

create or replace function voit_le_mentorat(mentorat uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from mentorats m
    where m.id = mentorat
      and (m.prof_id = auth.uid() or m.eleve_id = auth.uid() or est_parent_de(m.eleve_id))
  );
$$;

revoke execute on function voit_le_mentorat(uuid) from public, anon;
grant execute on function voit_le_mentorat(uuid) to authenticated;

alter table mentorats enable row level security;
alter table mentorat_objectifs enable row level security;
alter table mentorat_semaines enable row level security;
alter table mentorat_bilans enable row level security;

drop policy if exists mentorats_lecture on mentorats;
create policy mentorats_lecture on mentorats for select to authenticated using (voit_le_mentorat(id));
drop policy if exists mentorat_objectifs_lecture on mentorat_objectifs;
create policy mentorat_objectifs_lecture on mentorat_objectifs for select to authenticated using (voit_le_mentorat(mentorat_id));
drop policy if exists mentorat_semaines_lecture on mentorat_semaines;
create policy mentorat_semaines_lecture on mentorat_semaines for select to authenticated using (voit_le_mentorat(mentorat_id));
drop policy if exists mentorat_bilans_lecture on mentorat_bilans;
create policy mentorat_bilans_lecture on mentorat_bilans for select to authenticated using (voit_le_mentorat(mentorat_id));

-- Lecture seule pour le client : toute ecriture passe par les fonctions ci-dessous.
revoke all on mentorats, mentorat_objectifs, mentorat_semaines, mentorat_bilans from anon, authenticated;
grant select on mentorats, mentorat_objectifs, mentorat_semaines, mentorat_bilans to authenticated;

-- --- Regles communes ----------------------------------------------------------------------

-- La semaine en cours d'un mentorat actif (1 a 9), ou null s'il n'a pas commence ou est fini.
create or replace function semaine_du_mentorat(mentorat uuid)
returns integer
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case when m.debut is null then null
              when (current_date - m.debut) / 7 + 1 between 1 and 9 then (current_date - m.debut) / 7 + 1
              else null end
  from mentorats m where m.id = mentorat;
$$;

revoke execute on function semaine_du_mentorat(uuid) from public, anon;
grant execute on function semaine_du_mentorat(uuid) to authenticated;

-- --- Proposer, accepter, arreter ----------------------------------------------------------

create or replace function proposer_mentorat(suivi uuid, objectifs text[])
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  s suivis%rowtype;
  nouveau uuid;
  i integer;
  -- Decision 7 du 23 novembre 2026 : 2 par mentor au depart, 10 en tout pendant la beta.
  par_mentor constant integer := 2;
  en_beta constant integer := 10;
begin
  select * into s from suivis where id = suivi;
  if not found or s.prof_id is distinct from auth.uid() or s.etat <> 'actif' then
    raise exception 'Mentorat : un suivi actif avec cet eleve est necessaire' using errcode = 'insufficient_privilege';
  end if;
  if not prof_verifie(auth.uid()) then
    raise exception 'Mentorat : reserve aux professeurs verifies' using errcode = 'insufficient_privilege';
  end if;
  if objectifs is null or array_length(objectifs, 1) is null or array_length(objectifs, 1) > 3 then
    raise exception 'Mentorat : de 1 a 3 objectifs' using errcode = 'check_violation';
  end if;
  if exists (select 1 from mentorats where suivi_id = suivi and etat in ('propose', 'actif')) then
    raise exception 'Mentorat : deja propose ou en cours pour cet eleve' using errcode = 'unique_violation';
  end if;
  if (select count(*) from mentorats where prof_id = auth.uid() and etat in ('propose', 'actif')) >= par_mentor then
    raise exception 'Mentorat : deux eleves au plus par mentor' using errcode = 'check_violation';
  end if;
  if (select count(*) from mentorats where etat in ('propose', 'actif')) >= en_beta then
    raise exception 'Mentorat : les dix places de la beta sont prises' using errcode = 'check_violation';
  end if;

  insert into mentorats (suivi_id, prof_id, eleve_id) values (suivi, s.prof_id, s.eleve_id) returning id into nouveau;
  for i in 1 .. array_length(objectifs, 1) loop
    insert into mentorat_objectifs (mentorat_id, rang, texte) values (nouveau, i, btrim(objectifs[i]));
  end loop;
  return nouveau;
end;
$$;

revoke execute on function proposer_mentorat(uuid, text[]) from public, anon;
grant execute on function proposer_mentorat(uuid, text[]) to authenticated;

-- Avant 15 ans (ou sans date de naissance), seul le parent rattache accepte ;
-- a 15 ans et plus, l'eleve.
create or replace function repondre_mentorat(mentorat uuid, accepte boolean)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  m mentorats%rowtype;
  naissance date;
  peut boolean;
begin
  select * into m from mentorats where id = mentorat;
  if not found or m.etat <> 'propose' then
    raise exception 'Mentorat introuvable' using errcode = 'insufficient_privilege';
  end if;
  select date_naissance into naissance from profiles where id = m.eleve_id;
  if naissance is not null and age_en_annees(naissance) >= 15 then
    peut := auth.uid() = m.eleve_id;
  else
    peut := est_parent_de(m.eleve_id);
  end if;
  if not peut then
    raise exception 'Mentorat : l accord revient au parent avant 15 ans, a l eleve ensuite' using errcode = 'insufficient_privilege';
  end if;
  update mentorats
     set etat = case when accepte then 'actif' else 'refuse' end,
         debut = case when accepte then current_date else null end,
         accepte_le = case when accepte then now() else null end,
         accepte_par = auth.uid()
   where id = mentorat;
  return case when accepte then 'actif' else 'refuse' end;
end;
$$;

revoke execute on function repondre_mentorat(uuid, boolean) from public, anon;
grant execute on function repondre_mentorat(uuid, boolean) to authenticated;

create or replace function terminer_mentorat(mentorat uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update mentorats set etat = 'termine', termine_le = now(), termine_par = auth.uid()
   where id = mentorat and etat in ('propose', 'actif') and voit_le_mentorat(id);
  if not found then
    raise exception 'Mentorat introuvable' using errcode = 'insufficient_privilege';
  end if;
end;
$$;

revoke execute on function terminer_mentorat(uuid) from public, anon;
grant execute on function terminer_mentorat(uuid) to authenticated;

-- --- La semaine : point de l'eleve, reponse du mentor ---------------------------------------

create or replace function ecrire_point_mentorat(mentorat uuid, texte text)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  m mentorats%rowtype;
  cette_semaine integer;
begin
  select * into m from mentorats where id = mentorat;
  if not found or m.eleve_id is distinct from auth.uid() or m.etat <> 'actif' then
    raise exception 'Mentorat : seul l eleve ecrit son point, pendant le mentorat' using errcode = 'insufficient_privilege';
  end if;
  cette_semaine := semaine_du_mentorat(mentorat);
  if cette_semaine is null then
    raise exception 'Mentorat : en dehors des 9 semaines' using errcode = 'check_violation';
  end if;
  insert into mentorat_semaines (mentorat_id, semaine, point, point_le)
  values (mentorat, cette_semaine, btrim(texte), now())
  on conflict (mentorat_id, semaine) do update set point = excluded.point, point_le = excluded.point_le;
  return cette_semaine;
end;
$$;

revoke execute on function ecrire_point_mentorat(uuid, text) from public, anon;
grant execute on function ecrire_point_mentorat(uuid, text) to authenticated;

create or replace function repondre_point_mentorat(mentorat uuid, numero integer, texte text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not exists (select 1 from mentorats where id = mentorat and prof_id = auth.uid() and etat = 'actif') then
    raise exception 'Mentorat : seul le mentor repond, pendant le mentorat' using errcode = 'insufficient_privilege';
  end if;
  update mentorat_semaines set reponse = btrim(texte), reponse_le = now()
   where mentorat_id = mentorat and semaine = numero and point is not null;
  if not found then
    raise exception 'Mentorat : aucun point a cette semaine' using errcode = 'check_violation';
  end if;
end;
$$;

revoke execute on function repondre_point_mentorat(uuid, integer, text) from public, anon;
grant execute on function repondre_point_mentorat(uuid, integer, text) to authenticated;

-- Les bilans des semaines 3, 6 et 9 : par le mentor, une fois la semaine atteinte.
create or replace function ecrire_bilan_mentorat(mentorat uuid, numero integer, texte text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  en_cours integer;
begin
  if not exists (select 1 from mentorats where id = mentorat and prof_id = auth.uid() and etat = 'actif') then
    raise exception 'Mentorat : seul le mentor ecrit les bilans, pendant le mentorat' using errcode = 'insufficient_privilege';
  end if;
  en_cours := semaine_du_mentorat(mentorat);
  if numero not in (3, 6, 9) or en_cours is null or en_cours < numero then
    raise exception 'Mentorat : bilan des semaines 3, 6 ou 9, une fois la semaine atteinte' using errcode = 'check_violation';
  end if;
  insert into mentorat_bilans (mentorat_id, semaine, texte) values (mentorat, numero, btrim(texte))
  on conflict (mentorat_id, semaine) do update set texte = excluded.texte, ecrit_le = now();
end;
$$;

revoke execute on function ecrire_bilan_mentorat(uuid, integer, text) from public, anon;
grant execute on function ecrire_bilan_mentorat(uuid, integer, text) to authenticated;
