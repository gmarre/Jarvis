-- =============================================================================
-- 0029 : la séance en temps réel (sprint C3, décision de Gauthier du 26 octobre
-- 2026).
--
-- Pendant un cours, le professeur montre une carte mentale ou envoie un
-- exercice aux élèves inscrits ; chacun répond depuis son écran, et le
-- professeur voit tout de suite qui a juste ou faux. L'affichage suit en
-- direct par Supabase Realtime, qui applique les mêmes politiques RLS.
--
--   - seances_direct : ce que le professeur montre en ce moment (une ligne par
--     créneau). `tour` augmente à chaque envoi : une réponse vaut pour un tour.
--     Écriture par pousser_en_seance() seulement, réservée au professeur du
--     créneau, de 30 min avant le cours à 1 h après sa fin.
--   - seance_reponses : une réponse par élève et par tour. Écrite par la
--     fonction `corriger` (mode « seance ») avec la clé service_role, après
--     correction côté serveur : un élève ne choisit pas son verdict.
--     Lue par l'élève (la sienne) et par le professeur du créneau.
--
-- Une réponse de séance ne compte pas dans la progression : le professeur
-- explique en direct, l'élève n'est pas seul face à l'exercice.
--
-- A coller seul dans le SQL Editor. Rejouable.
-- =============================================================================

create table if not exists seances_direct (
  slot_id      uuid        primary key references availability_slots (id) on delete cascade,
  tour         integer     not null default 1,
  element_type text,
  element_id   text,
  pousse_le    timestamptz not null default now(),
  constraint seances_direct_element check (
    (element_type is null and element_id is null)
    or (element_type = 'carte' and element_id ~ '^MM-[A-P]-[0-9]{2}$')
    or (element_type = 'exercice' and element_id ~ '^EX-[A-P][0-9]{3}-[DEM]-[0-9]{2}$')
  )
);

create table if not exists seance_reponses (
  id          uuid        primary key default gen_random_uuid(),
  slot_id     uuid        not null references availability_slots (id) on delete cascade,
  tour        integer     not null,
  eleve_id    uuid        not null references profiles (id) on delete cascade,
  exercise_id text        not null,
  reponse     text        not null check (char_length(reponse) <= 500),
  juste       boolean     not null,
  cree_le     timestamptz not null default now(),
  -- Une seule réponse par tour : pas de second essai une fois la correction vue.
  unique (slot_id, tour, eleve_id)
);

create index if not exists seance_reponses_slot_idx on seance_reponses (slot_id, tour);

alter table seances_direct enable row level security;
alter table seance_reponses enable row level security;

-- Le client ne fait que lire ; les écritures passent par les fonctions.
revoke all on seances_direct, seance_reponses from anon;
revoke insert, update, delete on seances_direct, seance_reponses from authenticated;
grant select on seances_direct, seance_reponses to authenticated;

-- Le professeur du créneau et les élèves inscrits (participe_au_creneau, 0018).
drop policy if exists seances_direct_select on seances_direct;
create policy seances_direct_select on seances_direct
  for select to authenticated
  using (participe_au_creneau(slot_id));

drop policy if exists seance_reponses_select on seance_reponses;
create policy seance_reponses_select on seance_reponses
  for select to authenticated
  using (
    eleve_id = auth.uid()
    or exists (select 1 from availability_slots s where s.id = slot_id and s.prof_id = auth.uid())
  );

-- Compte bloqué par le refus du parent (0026) : rien d'écrit, même par le serveur.
drop trigger if exists bloque_si_refus on seance_reponses;
create trigger bloque_si_refus before insert or update on seance_reponses
  for each row execute function refuser_ecriture_si_bloque('eleve_id');

-- La séance est ouverte de 30 min avant le cours à 1 h après sa fin.
create or replace function seance_ouverte(creneau uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from availability_slots s
    where s.id = creneau
      and now() between s.start_at - interval '30 minutes'
                    and s.start_at + make_interval(mins => s.duree_min) + interval '60 minutes'
  );
$$;

revoke execute on function seance_ouverte(uuid) from public, anon;
grant execute on function seance_ouverte(uuid) to authenticated, service_role;

-- Montrer une carte, envoyer un exercice, ou tout retirer (type null).
-- Rend le numéro du nouveau tour.
create or replace function pousser_en_seance(creneau uuid, type_element text, element text)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  nouveau integer;
begin
  if not exists (select 1 from availability_slots s where s.id = creneau and s.prof_id = auth.uid()) then
    raise exception 'Seance reservee a son professeur';
  end if;
  if not seance_ouverte(creneau) then
    raise exception 'Seance fermee : elle s ouvre 30 min avant le cours et se ferme 1 h apres';
  end if;
  if type_element is null then
    element := null;
  elsif type_element = 'carte' then
    if not exists (select 1 from content_mindmaps m where m.id = element) then
      raise exception 'Element de seance inconnu';
    end if;
  elsif type_element = 'exercice' then
    if not exists (select 1 from content_exercises e where e.id = element) then
      raise exception 'Element de seance inconnu';
    end if;
  else
    raise exception 'Element de seance inconnu';
  end if;

  insert into seances_direct (slot_id, tour, element_type, element_id, pousse_le)
  values (creneau, 1, type_element, element, now())
  on conflict (slot_id) do update
    set tour = seances_direct.tour + 1,
        element_type = excluded.element_type,
        element_id = excluded.element_id,
        pousse_le = excluded.pousse_le
  returning tour into nouveau;
  return nouveau;
end;
$$;

revoke execute on function pousser_en_seance(uuid, text, text) from public, anon;
grant execute on function pousser_en_seance(uuid, text, text) to authenticated;

-- Supabase Realtime : les deux tables suivent en direct. Absent des tests
-- (PGlite), d'où la garde.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'seances_direct') then
      alter publication supabase_realtime add table seances_direct;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'seance_reponses') then
      alter publication supabase_realtime add table seance_reponses;
    end if;
  end if;
end $$;
