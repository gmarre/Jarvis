-- =============================================================================
-- 0027 : devoirs, objectif de periode et note privee du professeur
--
-- A appliquer dans Supabase : SQL Editor -> New query -> coller -> Run.
-- Rejouable. Apres 0020 (suivis).
--
-- Propositions du sprint 5 retenues par Gauthier le 25 octobre 2026 (sprint C2).
-- Un professeur ne les donne qu'a un eleve qu'il suit (suivi « actif ») :
--   - devoirs : des competences a travailler avant une date ; elles passent en
--     tete du plan du jour de l'eleve. Lus par l'eleve, son parent, le prof ;
--   - objectif de periode : une phrase fixee ensemble, avec une echeance. Lu par
--     l'eleve, son parent, le prof ;
--   - note privee : ce que le prof retient de l'eleve. Lue par ce prof SEUL :
--     ni l'eleve, ni le parent, ni un autre professeur.
-- La fin du suivi n'efface rien : le prof garde l'historique, il ne peut plus
-- ecrire. Les donnees partent avec le compte de l'eleve ou du prof (cascade).
-- =============================================================================

-- --- Qui peut ecrire : le prof d'un suivi actif ---------------------------------------

create or replace function suit_activement(eleve uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from suivis s
    where s.prof_id = auth.uid() and s.eleve_id = eleve and s.etat = 'actif'
  );
$$;

revoke execute on function suit_activement(uuid) from public, anon;
grant execute on function suit_activement(uuid) to authenticated;

-- Qui peut lire un devoir ou un objectif : le prof qui l'a donne, l'eleve, son
-- parent. Pas un autre professeur de l'eleve. est_parent_de n'est appelable
-- que par une fonction security definer (0007) : d'ou cette fonction.
create or replace function voit_le_suivi(eleve uuid, prof uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() = prof or auth.uid() = eleve or est_parent_de(eleve);
$$;

revoke execute on function voit_le_suivi(uuid, uuid) from public, anon;
grant execute on function voit_le_suivi(uuid, uuid) to authenticated;

-- --- Devoirs -------------------------------------------------------------------------

create table if not exists devoirs (
  id        uuid        primary key default gen_random_uuid(),
  prof_id   uuid        not null references profiles (id) on delete cascade,
  eleve_id  uuid        not null references profiles (id) on delete cascade,
  skill_id  text        not null check (skill_id ~ '^[A-P][0-9]{3}$'),
  echeance  date        not null,
  cree_le   timestamptz not null default now(),
  -- Redonner la meme competence change seulement l'echeance.
  unique (prof_id, eleve_id, skill_id)
);

create index if not exists devoirs_eleve_idx on devoirs (eleve_id, echeance);

alter table devoirs enable row level security;

drop policy if exists devoirs_lecture on devoirs;
create policy devoirs_lecture on devoirs for select to authenticated
  using (voit_le_suivi(eleve_id, prof_id));

drop policy if exists devoirs_ajout on devoirs;
create policy devoirs_ajout on devoirs for insert to authenticated
  with check (prof_id = auth.uid() and suit_activement(eleve_id) and echeance >= current_date);

drop policy if exists devoirs_modification on devoirs;
create policy devoirs_modification on devoirs for update to authenticated
  using (prof_id = auth.uid() and suit_activement(eleve_id))
  with check (prof_id = auth.uid() and suit_activement(eleve_id) and echeance >= current_date);

drop policy if exists devoirs_retrait on devoirs;
create policy devoirs_retrait on devoirs for delete to authenticated
  using (prof_id = auth.uid());

-- --- Objectif de periode ---------------------------------------------------------------

create table if not exists objectifs_periode (
  id         uuid        primary key default gen_random_uuid(),
  prof_id    uuid        not null references profiles (id) on delete cascade,
  eleve_id   uuid        not null references profiles (id) on delete cascade,
  texte      text        not null check (char_length(btrim(texte)) between 3 and 200),
  echeance   date        not null,
  modifie_le timestamptz not null default now(),
  -- Un objectif en cours par prof et par eleve : le nouveau remplace l'ancien.
  unique (prof_id, eleve_id)
);

alter table objectifs_periode enable row level security;

drop policy if exists objectifs_lecture on objectifs_periode;
create policy objectifs_lecture on objectifs_periode for select to authenticated
  using (voit_le_suivi(eleve_id, prof_id));

drop policy if exists objectifs_ajout on objectifs_periode;
create policy objectifs_ajout on objectifs_periode for insert to authenticated
  with check (prof_id = auth.uid() and suit_activement(eleve_id));

drop policy if exists objectifs_modification on objectifs_periode;
create policy objectifs_modification on objectifs_periode for update to authenticated
  using (prof_id = auth.uid() and suit_activement(eleve_id))
  with check (prof_id = auth.uid() and suit_activement(eleve_id));

drop policy if exists objectifs_retrait on objectifs_periode;
create policy objectifs_retrait on objectifs_periode for delete to authenticated
  using (prof_id = auth.uid());

-- --- Note privee du professeur ---------------------------------------------------------

create table if not exists notes_prof (
  prof_id    uuid        not null references profiles (id) on delete cascade,
  eleve_id   uuid        not null references profiles (id) on delete cascade,
  texte      text        not null check (char_length(texte) <= 2000),
  modifie_le timestamptz not null default now(),
  primary key (prof_id, eleve_id)
);

alter table notes_prof enable row level security;

-- Le prof seul : lecture de ses notes, meme apres la fin du suivi.
drop policy if exists notes_lecture on notes_prof;
create policy notes_lecture on notes_prof for select to authenticated
  using (prof_id = auth.uid());

drop policy if exists notes_ajout on notes_prof;
create policy notes_ajout on notes_prof for insert to authenticated
  with check (prof_id = auth.uid() and suit_activement(eleve_id));

drop policy if exists notes_modification on notes_prof;
create policy notes_modification on notes_prof for update to authenticated
  using (prof_id = auth.uid() and suit_activement(eleve_id))
  with check (prof_id = auth.uid() and suit_activement(eleve_id));

drop policy if exists notes_retrait on notes_prof;
create policy notes_retrait on notes_prof for delete to authenticated
  using (prof_id = auth.uid());

-- Droits de table : le RLS fait le tri ligne a ligne ; anon ne voit rien.
revoke all on devoirs, objectifs_periode, notes_prof from anon;
grant select, insert, update, delete on devoirs, objectifs_periode, notes_prof to authenticated;
