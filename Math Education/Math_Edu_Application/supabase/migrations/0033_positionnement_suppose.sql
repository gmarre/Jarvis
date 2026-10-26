-- =============================================================================
-- 0033 : test d'entrée par domaine (sprint C4, décision de Gauthier du
-- 26 octobre 2026).
--
-- Le test suppose que l'élève sait ce qui est sous ses questions, même sous
-- une question ratée : un élève de 6e qui rate une compétence de CM1 garde
-- comme acquis ce qui est en dessous, les exercices iront chercher plus bas
-- s'il bloque. Jusqu'ici, le serveur n'acceptait que les compétences réussies
-- pendant le test et leurs prérequis.
--
-- Désormais, il accepte aussi les prérequis (directs ou non) d'une compétence
-- ratée pendant ce test, à condition qu'elle ne soit pas au-dessus de la
-- classe de l'élève : le test n'en pose jamais au-dessus, et cela empêche de
-- se faire valider tout le programme en ratant exprès une question de 3e.
-- La compétence ratée elle-même reste refusée.
--
-- A coller seul dans le SQL Editor. Rejouable.
-- =============================================================================

create or replace function enregistrer_positionnement(
  p_maitrisees text[],
  p_questions  integer,
  p_lacunes    text[],
  p_objectif   text,
  p_estimation integer
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid      uuid := auth.uid();
  v_depuis   timestamptz;
  v_rang     integer;
  v_hors     text[];
  v_n        integer;
  v_echeance timestamptz := date_trunc('day', now() + interval '14 days') + interval '6 hours';
begin
  if v_uid is null then
    raise exception 'Connexion requise' using errcode = '42501';
  end if;
  if not exists (select 1 from profiles where id = v_uid and role = 'eleve') then
    raise exception 'positionnement reserve aux eleves' using errcode = '42501';
  end if;
  if p_objectif is null or p_objectif !~ '^[A-P][0-9]{3}$' then
    raise exception 'positionnement : objectif invalide' using errcode = '22023';
  end if;

  p_maitrisees := array(select distinct m from unnest(coalesce(p_maitrisees, '{}')) as m);

  select coalesce(max(created_at), '-infinity'::timestamptz) into v_depuis
  from placement_results where user_id = v_uid;

  -- Rang de la classe de l'eleve dans le cursus ; sans classe, aucune
  -- supposition sous une question ratee.
  select array_position(enum_range(null::school_level), niveau_scolaire) into v_rang
  from profiles where id = v_uid;

  with recursive reponses as (
    select r.*
    from placement_reponses r
    where r.user_id = v_uid
      and r.created_at > v_depuis
      and r.created_at > now() - interval '1 day'
  ),
  base(id) as (
    -- Reponse juste du premier coup : l'eleve n'avait jamais vu la
    -- correction de cet exercice (ni au test, ni en exercice). (0023)
    select r.skill_id
    from reponses r
    where r.juste
      and not exists (
        select 1 from placement_reponses r2
        where r2.user_id = r.user_id and r2.exercise_id = r.exercise_id and r2.created_at < r.created_at
      )
      and not exists (
        select 1 from exercise_attempts t
        where t.user_id = r.user_id and t.exercise_id = r.exercise_id and t.created_at < r.created_at
      )
    union
    -- Prerequis directs d'une competence ratee, pas au-dessus de la classe.
    select p.id
    from reponses r
    join content_skills s on s.id = r.skill_id
    cross join lateral unnest(s.prerequisites) as p(id)
    where not r.juste
      and v_rang is not null
      and array_position(enum_range(null::school_level), s.school_level::school_level) <= v_rang
  ),
  acquises(id) as (
    select id from base
    union
    select p.id
    from acquises a
    join content_skills s on s.id = a.id
    cross join lateral unnest(s.prerequisites) as p(id)
  )
  select array(select m from unnest(p_maitrisees) as m where m not in (select id from acquises))
  into v_hors;

  if cardinality(v_hors) > 0 then
    raise exception 'positionnement : competences non reussies pendant le test (%)', array_to_string(v_hors, ', ')
      using errcode = '42501';
  end if;

  insert into placement_results (
    user_id, questions_posees, competences_maitrisees, competences_totales,
    lacunes_racines, objectif_skill_id, estimation_semaines
  ) values (
    v_uid,
    greatest(coalesce(p_questions, 0), 0),
    cardinality(p_maitrisees),
    (select count(*) from content_skills),
    coalesce(p_lacunes, '{}'),
    p_objectif,
    least(greatest(coalesce(p_estimation, 0), 0), 520)
  );

  insert into skill_progress (
    user_id, skill_id, status, recent, score, attempts, review_box, updated_at,
    niveau, exercices_reussis, controles_reussis, prochain_controle, valide_par_test
  )
  select v_uid, s.id, 'mastered', '{}',
         greatest(coalesce((s.mastery_threshold->>'required')::integer, 0), 0),
         greatest(coalesce((s.mastery_threshold->>'out_of')::integer, 0), 0),
         1, now(), 4, '{}', 0, v_echeance, true
  from content_skills s
  where s.id = any(p_maitrisees)
  on conflict (user_id, skill_id) do update set
    status = excluded.status,
    recent = excluded.recent,
    score = excluded.score,
    attempts = excluded.attempts,
    review_box = excluded.review_box,
    updated_at = excluded.updated_at,
    niveau = excluded.niveau,
    exercices_reussis = excluded.exercices_reussis,
    controles_reussis = excluded.controles_reussis,
    prochain_controle = excluded.prochain_controle,
    valide_par_test = excluded.valide_par_test
  where skill_progress.niveau < 4;

  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

revoke execute on function enregistrer_positionnement(text[], integer, text[], text, integer) from public, anon;
grant execute on function enregistrer_positionnement(text[], integer, text[], text, integer) to authenticated;
