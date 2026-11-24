-- =============================================================================
-- 0049 : compte rendu de cours, devoirs d'entrainement (sujets et problemes)
--
-- A appliquer dans Supabase : SQL Editor -> New query -> coller -> Run.
-- Rejouable. Apres 0048.
--
-- Espace professeur v2 (R9, propositions du 23 novembre 2026, jugees ensuite
-- par Gauthier, `_travail/R9_prof/propositions.md`) :
--   P3. Compte rendu de cours : apres un cours, le professeur ecrit ce qui a ete
--       travaille, ce qui est a revoir et le devoir. Un par creneau (le groupe
--       entier). Lu par le professeur, chaque inscrit et le parent de chaque
--       inscrit ; ecrit seulement par le professeur du creneau, une fois le
--       cours commence. Il sert aussi de point d'appui au mentorat (M1).
--   P4. Devoirs d'entrainement : un devoir peut etre, en plus d'une competence,
--       un sujet d'examen ou devoir blanc (`sujet_id`), ou un probleme de la
--       banque (`sujet_id` et `exercice`). Exactement une des deux cibles.
-- Pas de cle etrangere vers content_sujets : la publication remplace le
-- contenu, une cle etrangere la bloquerait ; le format de l'identifiant suffit.
-- =============================================================================

-- --- P3 : compte rendu de cours ------------------------------------------------------

-- Qui lit le compte rendu d'un creneau : son professeur, un inscrit, le parent
-- d'un inscrit. est_parent_de n'est appelable que d'une fonction security
-- definer (0007).
create or replace function voit_le_compte_rendu(creneau uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (select 1 from availability_slots s where s.id = creneau and s.prof_id = auth.uid())
      or exists (
        select 1 from bookings b
        where b.slot_id = creneau and (b.eleve_id = auth.uid() or est_parent_de(b.eleve_id))
      );
$$;

revoke execute on function voit_le_compte_rendu(uuid) from public, anon;
grant execute on function voit_le_compte_rendu(uuid) to authenticated;

-- Qui ecrit : le professeur du creneau, une fois le cours commence.
create or replace function peut_ecrire_compte_rendu(creneau uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from availability_slots s
    where s.id = creneau and s.prof_id = auth.uid() and s.start_at <= now()
  );
$$;

revoke execute on function peut_ecrire_compte_rendu(uuid) from public, anon;
grant execute on function peut_ecrire_compte_rendu(uuid) to authenticated;

create table if not exists comptes_rendus (
  slot_id     uuid        primary key references availability_slots (id) on delete cascade,
  prof_id     uuid        not null references profiles (id) on delete cascade,
  travaille   text        not null check (char_length(btrim(travaille)) between 1 and 600),
  a_revoir    text        check (a_revoir is null or char_length(a_revoir) <= 600),
  devoir      text        check (devoir is null or char_length(devoir) <= 600),
  cree_le     timestamptz not null default now(),
  modifie_le  timestamptz not null default now()
);

alter table comptes_rendus enable row level security;

drop policy if exists comptes_rendus_lecture on comptes_rendus;
create policy comptes_rendus_lecture on comptes_rendus for select to authenticated
  using (voit_le_compte_rendu(slot_id));

drop policy if exists comptes_rendus_ajout on comptes_rendus;
create policy comptes_rendus_ajout on comptes_rendus for insert to authenticated
  with check (prof_id = auth.uid() and peut_ecrire_compte_rendu(slot_id));

drop policy if exists comptes_rendus_modification on comptes_rendus;
create policy comptes_rendus_modification on comptes_rendus for update to authenticated
  using (prof_id = auth.uid() and peut_ecrire_compte_rendu(slot_id))
  with check (prof_id = auth.uid() and peut_ecrire_compte_rendu(slot_id));

drop policy if exists comptes_rendus_retrait on comptes_rendus;
create policy comptes_rendus_retrait on comptes_rendus for delete to authenticated
  using (prof_id = auth.uid());

-- La date de modification suit chaque mise a jour (le client ne la choisit pas).
create or replace function comptes_rendus_modifie_le()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.modifie_le := now();
  new.cree_le := coalesce(old.cree_le, new.cree_le);
  return new;
end;
$$;

drop trigger if exists comptes_rendus_modifie_le on comptes_rendus;
create trigger comptes_rendus_modifie_le before update on comptes_rendus
  for each row execute function comptes_rendus_modifie_le();

revoke all on comptes_rendus from anon;
grant select, insert, update, delete on comptes_rendus to authenticated;

-- --- P4 : devoirs d'entrainement --------------------------------------------------------

alter table devoirs add column if not exists sujet_id text;
alter table devoirs add column if not exists exercice text;
alter table devoirs alter column skill_id drop not null;

alter table devoirs drop constraint if exists devoirs_cible;
alter table devoirs add constraint devoirs_cible check (
  (skill_id is not null and sujet_id is null and exercice is null)
  or (skill_id is null and sujet_id is not null and sujet_id ~ '^[A-Z0-9][A-Z0-9-]{3,59}$'
      and (exercice is null or exercice ~ '^[a-z0-9]{1,12}$'))
);

-- Un meme sujet (ou un meme probleme de la banque) n'est donne qu'une fois :
-- le redonner change seulement l'echeance, comme pour une competence.
create unique index if not exists devoirs_sujet_unique
  on devoirs (prof_id, eleve_id, sujet_id, coalesce(exercice, ''))
  where sujet_id is not null;
