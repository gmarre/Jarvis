-- =============================================================================
-- 0030 : corrections de la revue de sécurité du sprint C3.
--
-- 1. Photos des professeurs (0028). N'importe quel compte, élève compris,
--    pouvait se créer une ligne `teachers` (la politique d'insertion ne
--    regardait pas le rôle), puis déposer dans le bucket public des fichiers
--    de nom libre, sans limite de nombre. Désormais :
--      - une ligne `teachers` ne se crée que pour un compte professeur (le
--        trigger de 0002 la crée déjà à l'inscription, le client n'en crée
--        jamais) ;
--      - le dépôt exige le rôle professeur, un nom « <id>/<chiffres>.jpg » et
--        au plus 3 fichiers dans son dossier (l'ancienne photo est supprimée
--        après l'envoi de la nouvelle).
-- 2. Séance en direct (0029) : seul un professeur vérifié pousse en séance,
--    comme seul un professeur vérifié est visible des élèves.
--
-- A coller seul dans le SQL Editor. Rejouable.
-- =============================================================================

-- --- 1. Photos ----------------------------------------------------------------------

drop policy if exists teachers_insert_soi on teachers;
create policy teachers_insert_soi on teachers
  for insert to authenticated
  with check (id = auth.uid() and role_actuel() = 'prof');

drop policy if exists photos_profs_insert on storage.objects;
create policy photos_profs_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'photos-profs'
    and role_actuel() = 'prof'
    and name ~ ('^' || auth.uid()::text || '/[0-9]{1,16}\.jpg$')
    and exists (select 1 from public.teachers t where t.id = auth.uid())
    and (
      select count(*) from storage.objects o
      where o.bucket_id = 'photos-profs' and (storage.foldername(o.name))[1] = auth.uid()::text
    ) < 3
  );

-- --- 2. Séance en direct -------------------------------------------------------------

create or replace function pousser_en_seance(creneau uuid, type_element text, element text)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  nouveau integer;
begin
  if not exists (
    select 1 from availability_slots s
    where s.id = creneau and s.prof_id = auth.uid() and prof_verifie(s.prof_id)
  ) then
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
