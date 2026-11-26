-- =============================================================================
-- 0052 : plan de revision apres un devoir blanc, un brevet blanc ou des annales
--
-- Retours de Gauthier du 25 novembre 2026 (pilotage/RETOURS_25NOV.md, B1 a
-- B5) : apres un sujet, une synthese du niveau et des recommandations
-- (« commence par ca, puis ca »), reparties sur les semaines qui viennent ;
-- l'eleve dit « d'accord », et le plan entre dans le planning de Go.
--
-- La synthese se calcule dans l'application depuis le bilan du passage
-- (sujet_attempts.bilan, 0045) : seule l'acceptation s'ecrit ici. Un seul plan
-- en cours par eleve ; en accepter un nouveau clot l'ancien. Le parent et le
-- professeur qui suit l'eleve le lisent (peut_lire_eleve), personne ne
-- l'ecrit directement : tout passe par les deux fonctions ci-dessous.
--
-- A coller seul dans le SQL Editor. Rejouable.
-- =============================================================================

create table if not exists plans_revision (
  id                   uuid        primary key default gen_random_uuid(),
  eleve_id             uuid        not null references profiles (id) on delete cascade,
  passage_id           uuid        references sujet_attempts (id) on delete set null,
  sujet_id             text        not null check (sujet_id ~ '^[A-Z0-9][A-Z0-9-]{3,59}$'),
  -- Les competences, dans l'ordre ou les travailler (6 au plus).
  etapes               text[]      not null,
  notions_par_semaine  integer     not null check (notions_par_semaine between 1 and 3),
  accepte_le           timestamptz not null default now(),
  termine_le           timestamptz,
  constraint plans_revision_etapes_valides check (
    cardinality(etapes) between 1 and 6
    and array_to_string(etapes, ',') ~ '^[A-Q][0-9]{3}(,[A-Q][0-9]{3})*$'
  )
);

create index if not exists plans_revision_eleve_idx on plans_revision (eleve_id, accepte_le desc);
-- Un seul plan en cours par eleve.
create unique index if not exists plans_revision_un_en_cours on plans_revision (eleve_id) where termine_le is null;

alter table plans_revision enable row level security;

drop policy if exists plans_revision_select_autorises on plans_revision;
create policy plans_revision_select_autorises on plans_revision
  for select to authenticated
  using (peut_lire_eleve(eleve_id));

revoke insert, update, delete on plans_revision from authenticated, anon;
grant select on plans_revision to authenticated;

-- L'eleve accepte le plan tire d'un de ses passages.
create or replace function accepter_plan_revision(passage uuid, competences text[], par_semaine integer)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  p sujet_attempts%rowtype;
  nouveau uuid;
begin
  if role_actuel() is distinct from 'eleve' then
    raise exception 'Plan de revision reserve aux eleves' using errcode = 'insufficient_privilege';
  end if;
  select * into p from sujet_attempts where id = passage and user_id = auth.uid();
  if not found then
    raise exception 'Plan de revision : passage introuvable' using errcode = 'insufficient_privilege';
  end if;
  -- Seules des competences publiees, et du bilan ou de leurs prerequis : on ne
  -- verifie ici que l'existence, le calcul de l'ordre reste a l'application.
  if exists (select 1 from unnest(competences) c where not exists (select 1 from content_skills s where s.id = c)) then
    raise exception 'Plan de revision : competence inconnue' using errcode = 'check_violation';
  end if;
  update plans_revision set termine_le = now() where eleve_id = auth.uid() and termine_le is null;
  insert into plans_revision (eleve_id, passage_id, sujet_id, etapes, notions_par_semaine)
  values (auth.uid(), passage, p.sujet_id, competences, par_semaine)
  returning id into nouveau;
  return nouveau;
end;
$$;

-- L'eleve arrete son plan en cours (le plan fini se clot aussi par la).
create or replace function terminer_plan_revision()
returns void
language sql
security definer
set search_path = public
as $$
  update plans_revision set termine_le = now() where eleve_id = auth.uid() and termine_le is null;
$$;

revoke execute on function accepter_plan_revision(uuid, text[], integer) from public, anon;
grant execute on function accepter_plan_revision(uuid, text[], integer) to authenticated;
revoke execute on function terminer_plan_revision() from public, anon;
grant execute on function terminer_plan_revision() to authenticated;
