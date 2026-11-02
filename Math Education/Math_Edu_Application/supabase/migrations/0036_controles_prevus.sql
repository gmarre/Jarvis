-- =============================================================================
-- 0036 : controles prevus (revision ciblee, sprint C6)
--
-- Decision de Gauthier du 2 novembre 2026 : l'eleve annonce un controle de
-- classe (des chapitres, c'est-a-dire des cartes mentales de sa classe, des
-- competences decochables, et la date). Jusqu'a cette date, la revision de
-- ces competences passe avant tout dans son travail du jour.
--
-- Garde au serveur (un etat garde sur l'appareil se perd, lecon de C4) et lu
-- par l'eleve, son parent et le professeur d'un suivi actif, pour qu'ils
-- sachent ce qu'il prepare. Seul l'eleve l'ecrit.
--
-- A coller seul dans le SQL Editor. Rejouable. Apres 0026 (refus du
-- consentement) et 0027 (suit_activement).
-- =============================================================================

create table if not exists controles_prevus (
  id            uuid        primary key default gen_random_uuid(),
  eleve_id      uuid        not null references profiles (id) on delete cascade,
  date_controle date        not null,
  -- Cartes mentales choisies (MM-C-03) et competences gardees (C012) : un
  -- texte libre n'a rien a faire ici, seuls des identifiants du contenu.
  chapitres     text[]      not null constraint controles_prevus_chapitres_valides check (
    cardinality(chapitres) between 1 and 12
    and array_to_string(chapitres, ',') ~ '^MM-[A-P]-[0-9]{2}(,MM-[A-P]-[0-9]{2})*$'
  ),
  competences   text[]      not null constraint controles_prevus_competences_valides check (
    cardinality(competences) between 1 and 60
    and array_to_string(competences, ',') ~ '^[A-P][0-9]{3}(,[A-P][0-9]{3})*$'
  ),
  cree_le       timestamptz not null default now()
);

create index if not exists controles_prevus_eleve_idx on controles_prevus (eleve_id, date_controle);

alter table controles_prevus enable row level security;
revoke all on controles_prevus from anon;

-- Qui lit : l'eleve, son parent, le professeur qui le suit activement.
-- est_parent_de n'est appelable que par une fonction security definer (0007).
create or replace function voit_controles(eleve uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() = eleve or est_parent_de(eleve) or suit_activement(eleve);
$$;

revoke execute on function voit_controles(uuid) from public, anon;
grant execute on function voit_controles(uuid) to authenticated;

drop policy if exists controles_lecture on controles_prevus;
create policy controles_lecture on controles_prevus for select to authenticated
  using (voit_controles(eleve_id));

-- Un controle se prevoit pour aujourd'hui ou plus tard, jamais pour hier.
drop policy if exists controles_ajout on controles_prevus;
create policy controles_ajout on controles_prevus for insert to authenticated
  with check (eleve_id = auth.uid() and role_actuel() = 'eleve' and date_controle >= current_date);

drop policy if exists controles_modification on controles_prevus;
create policy controles_modification on controles_prevus for update to authenticated
  using (eleve_id = auth.uid())
  with check (eleve_id = auth.uid() and date_controle >= current_date);

drop policy if exists controles_retrait on controles_prevus;
create policy controles_retrait on controles_prevus for delete to authenticated
  using (eleve_id = auth.uid());

-- Compte bloque par le refus du consentement : pas d'ecriture non plus (0026).
drop trigger if exists bloque_si_refus on controles_prevus;
create trigger bloque_si_refus before insert or update on controles_prevus
  for each row execute function refuser_ecriture_si_bloque('eleve_id');
