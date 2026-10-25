-- =============================================================================
-- 0025 : failles du sprint 6 (sprint C1)
--
-- A appliquer dans Supabase : SQL Editor -> New query -> coller -> Run.
-- Rejouable. Apres 0021.
--
-- 1. Corriges du parent. Depuis 0019, tout parent ayant un enfant rattache
--    lisait les reponses de tous les exercices de n'importe quelle competence.
--    Un eleve pouvait donner une seconde adresse comme « parent », confirmer
--    lui-meme le lien, puis lire toutes les reponses. Decision de Gauthier du
--    25 octobre 2026 : le parent ne recoit que les corriges des exercices
--    qu'un de ses enfants rattaches a deja tentes, en exercice ou au test de
--    positionnement (l'eleve les a deja vus corriges).
--
-- 2. Super exercice repasse. La fonction rendre-super refuse un second
--    passage du meme super exercice avant 24 h ; ce declencheur le garantit
--    aussi face a des copies rendues en meme temps (deux lectures avant la
--    premiere ecriture), grace a un verrou par eleve et par super exercice.
-- =============================================================================

create or replace function corriges_pour_parent(competence text)
returns table (exercise_id text, answer jsonb, solution_steps jsonb, misconceptions jsonb)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select k.exercise_id, k.answer, k.solution_steps, k.misconceptions
  from content_exercise_keys k
  join content_exercises e on e.id = k.exercise_id
  where e.skill_id = competence
    and exists (
      select 1
      from parent_links l
      where l.parent_id = auth.uid()
        and l.confirme_le is not null
        and (exists (select 1 from exercise_attempts a
                     where a.user_id = l.eleve_id and a.exercise_id = k.exercise_id)
             or exists (select 1 from placement_reponses r
                        where r.user_id = l.eleve_id and r.exercise_id = k.exercise_id))
    )
  order by k.exercise_id;
$$;

revoke execute on function corriges_pour_parent(text) from public, anon;
grant execute on function corriges_pour_parent(text) to authenticated;

-- --- 2. Un passage de super exercice par 24 h ---------------------------------------

create or replace function super_un_passage_par_jour()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- Verrou tenu jusqu'a la fin de la transaction : une seconde copie du meme
  -- eleve sur le meme super exercice attend la premiere, puis la voit.
  perform pg_advisory_xact_lock(hashtext(new.user_id::text || '|' || new.super_id));
  if exists (
    select 1 from super_attempts s
    where s.user_id = new.user_id
      and s.super_id = new.super_id
      and s.created_at > now() - interval '24 hours'
  ) then
    raise exception 'Ce super exercice se repasse 24 h après le dernier passage'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists super_un_passage_par_jour on super_attempts;
create trigger super_un_passage_par_jour
  before insert on super_attempts
  for each row execute function super_un_passage_par_jour();
