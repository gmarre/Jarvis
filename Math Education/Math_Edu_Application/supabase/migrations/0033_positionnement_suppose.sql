-- =============================================================================
-- 0033 : test d'entrée par domaine (sprint C4, décisions de Gauthier du
-- 26 octobre 2026), avec les corrections de sa revue indépendante.
--
-- Le test situe l'élève domaine par domaine en supposant qu'il sait : pour un
-- élève de 6e, une question de CM2, puis de 6e si c'est juste, ou de CM1 si
-- c'est faux ; deux questions au plus par domaine, jamais plus de deux
-- classes sous la sienne. Ce qui est en dessous est supposé acquis ; une
-- erreur pendant les exercices remet ensuite la supposition en question.
--
-- C'est désormais le serveur qui calcule ce qui est acquis, à partir des
-- réponses qu'il a lui-même corrigées (fonction `corriger`, mode
-- « positionnement ») : le navigateur ne déclare plus rien. Cela ferme ce que
-- la revue avait montré : liste refusée pour un élève de bonne foi, ou au
-- contraire 273 compétences validées par des réponses vides envoyées exprès.
--
--   1. commencer_positionnement() ouvre une session de test et y fige la
--      classe de l'élève (au plus la plus haute classe du contenu : un élève
--      de lycée passe le test de 3e). Rend la classe du test et les exercices
--      déjà vus, pour que le test en pose de nouveaux.
--   2. terminer_positionnement() retient, dans chaque domaine, les deux
--      premières réponses de la session posées dans la fenêtre de classes ;
--      les autres sont ignorées. Sont acquises :
--        - les compétences réussies du premier coup (0023) ;
--        - supposées : les prérequis, directs ou non, des questions retenues,
--          et dans chaque domaine testé tout ce qui est sous la classe de sa
--          question la plus basse (décision de Gauthier du 26 octobre 2026) ;
--      jamais une compétence ratée, ni ce qui en dépend.
--      Une compétence réussie au test a un contrôle à J+14 ; une compétence
--      supposée n'en a pas (sinon des centaines de contrôles tomberaient le
--      même jour) : c'est une erreur en exercice qui la rouvre. Elle est
--      marquée `suppose` pour le parent et le professeur.
--
-- A coller seul dans le SQL Editor. Rejouable.
-- =============================================================================

alter table skill_progress add column if not exists suppose boolean not null default false;

create table if not exists placement_sessions (
  id       uuid        primary key default gen_random_uuid(),
  user_id  uuid        not null references profiles (id) on delete cascade,
  -- Classe du test, figee au debut : une classe changee en cours de test ne
  -- change rien a ce que le serveur retient.
  niveau   school_level not null,
  debut    timestamptz not null default now()
);

create index if not exists placement_sessions_user_idx on placement_sessions (user_id, debut desc);

alter table placement_sessions enable row level security;
revoke all on placement_sessions from anon;
revoke insert, update, delete on placement_sessions from authenticated;
grant select on placement_sessions to authenticated;

drop policy if exists placement_sessions_select_soi on placement_sessions;
create policy placement_sessions_select_soi on placement_sessions
  for select to authenticated
  using (user_id = auth.uid());

-- Position d'une classe dans le cursus (CP = 1).
create or replace function rang_niveau(niveau text)
returns integer
language sql
stable
set search_path = public, pg_temp
as $$
  -- Sans conversion : une valeur hors liste rend null au lieu d'une erreur.
  select array_position(enum_range(null::school_level)::text[], niveau);
$$;

revoke execute on function rang_niveau(text) from public, anon;
grant execute on function rang_niveau(text) to authenticated;

-- --- 1. Debut du test ------------------------------------------------------------------

create or replace function commencer_positionnement()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid    uuid := auth.uid();
  v_niveau school_level;
  v_haut   integer;
  v_test   school_level;
  v_debut  timestamptz;
begin
  if v_uid is null then
    raise exception 'Connexion requise' using errcode = '42501';
  end if;
  select niveau_scolaire into v_niveau from profiles where id = v_uid and role = 'eleve';
  if not found then
    raise exception 'positionnement reserve aux eleves' using errcode = '42501';
  end if;
  if v_niveau is null then
    raise exception 'positionnement : indique ta classe dans ton profil' using errcode = '22023';
  end if;

  select max(rang_niveau(school_level)) into v_haut from content_skills;
  v_test := (enum_range(null::school_level))[least(rang_niveau(v_niveau::text), coalesce(v_haut, rang_niveau(v_niveau::text)))];

  insert into placement_sessions (user_id, niveau) values (v_uid, v_test) returning debut into v_debut;

  return jsonb_build_object(
    'niveau', v_test,
    'debut', v_debut,
    'vus', coalesce((
      select jsonb_agg(distinct e)
      from (
        select exercise_id as e from placement_reponses where user_id = v_uid
        union
        select exercise_id from exercise_attempts where user_id = v_uid
      ) x
    ), '[]'::jsonb)
  );
end;
$$;

revoke execute on function commencer_positionnement() from public, anon;
grant execute on function commencer_positionnement() to authenticated;

-- --- 2. Fin du test ------------------------------------------------------------------

create or replace function terminer_positionnement(
  p_lacunes    text[],
  p_objectif   text,
  p_estimation integer
)
returns text[]
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid      uuid := auth.uid();
  v_depuis   timestamptz;
  v_session  placement_sessions;
  v_rang     integer;
  v_poses    text[];
  v_justes   text[];
  v_rates    text[];
  v_acquises text[];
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

  select coalesce(max(created_at), '-infinity'::timestamptz) into v_depuis
  from placement_results where user_id = v_uid;

  select * into v_session from placement_sessions
  where user_id = v_uid and debut > v_depuis
  order by debut desc limit 1;
  if v_session.id is null then
    raise exception 'positionnement : aucun test en cours' using errcode = '22023';
  end if;
  if v_session.debut < now() - interval '7 days' then
    raise exception 'positionnement : test commence il y a plus de 7 jours, a recommencer' using errcode = '22023';
  end if;
  v_rang := rang_niveau(v_session.niveau::text);

  -- Les deux premieres competences de chaque domaine, dans la fenetre de
  -- classes ; pour chacune, sa premiere reponse seulement (une reponse
  -- renvoyee apres une erreur reseau ne prend pas la place de la suivante).
  with premieres as (
    select distinct on (pr.skill_id) pr.*
    from placement_reponses pr
    where pr.user_id = v_uid and pr.created_at >= v_session.debut
    order by pr.skill_id, pr.created_at, pr.id
  ),
  r as (
    select pr.skill_id, pr.juste,
           pr.juste
             and not exists (
               select 1 from placement_reponses r2
               where r2.user_id = pr.user_id and r2.exercise_id = pr.exercise_id and r2.created_at < pr.created_at
             )
             and not exists (
               select 1 from exercise_attempts t
               where t.user_id = pr.user_id and t.exercise_id = pr.exercise_id and t.created_at < pr.created_at
             ) as premier_coup,
           row_number() over (partition by s.domain order by pr.created_at, pr.id) as n
    from premieres pr
    join content_skills s on s.id = pr.skill_id
    where rang_niveau(s.school_level) between v_rang - 2 and v_rang
  )
  select coalesce(array_agg(distinct skill_id), '{}'),
         coalesce(array_agg(distinct skill_id) filter (where premier_coup), '{}'),
         coalesce(array_agg(distinct skill_id) filter (where not juste), '{}')
  into v_poses, v_justes, v_rates
  from r where n <= 2;

  -- Aucune reponse retenue : rien a enregistrer. C'est aussi le cas d'un test
  -- dont la session a ete remplacee par une autre, ouverte ailleurs : on le
  -- dit plutot que d'enregistrer un graphe vide.
  if cardinality(v_poses) = 0 then
    raise exception 'positionnement : aucune reponse dans ce test, a recommencer' using errcode = '22023';
  end if;

  -- Une competence ratee puis reussie du premier coup (deux exercices) reste reussie.
  v_rates := array(select x from unnest(v_rates) x where x <> all(v_justes));

  with recursive prerequis(id) as (
    select p.id
    from content_skills s cross join lateral unnest(s.prerequisites) as p(id)
    where s.id = any(v_poses)
    union
    select p.id
    from prerequis a
    join content_skills s on s.id = a.id
    cross join lateral unnest(s.prerequisites) as p(id)
  ),
  dessous as (
    -- Dans chaque domaine teste, ce qui est sous la classe de sa question la plus basse.
    select s.id
    from content_skills s
    where rang_niveau(s.school_level) < (
      select min(rang_niveau(q.school_level))
      from content_skills q
      where q.id = any(v_poses) and q.domain = s.domain
    )
  ),
  bloquees(id) as (
    select s.id from content_skills s where s.prerequisites && v_rates
    union
    select s.id from bloquees b join content_skills s on b.id = any(s.prerequisites)
  )
  select array(
    select id from (select id from prerequis union select id from dessous) supposees
    where id <> all(v_rates) and id not in (select id from bloquees)
    union
    select unnest(v_justes)
  )
  into v_acquises;

  insert into placement_results (
    user_id, questions_posees, competences_maitrisees, competences_totales,
    lacunes_racines, objectif_skill_id, estimation_semaines
  ) values (
    v_uid,
    cardinality(v_poses),
    cardinality(v_acquises),
    (select count(*) from content_skills),
    coalesce(p_lacunes, '{}'),
    p_objectif,
    least(greatest(coalesce(p_estimation, 0), 0), 520)
  );

  insert into skill_progress (
    user_id, skill_id, status, recent, score, attempts, review_box, updated_at,
    niveau, exercices_reussis, controles_reussis, prochain_controle, valide_par_test, suppose
  )
  select v_uid, s.id, 'mastered', '{}',
         greatest(coalesce((s.mastery_threshold->>'required')::integer, 0), 0),
         greatest(coalesce((s.mastery_threshold->>'out_of')::integer, 0), 0),
         1, now(), 4, '{}', 0,
         case when s.id = any(v_justes) then v_echeance end,
         true,
         not (s.id = any(v_justes))
  from content_skills s
  where s.id = any(v_acquises)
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
    valide_par_test = excluded.valide_par_test,
    suppose = excluded.suppose
  where skill_progress.niveau < 4;

  return v_acquises;
end;
$$;

revoke execute on function terminer_positionnement(text[], text, integer) from public, anon;
grant execute on function terminer_positionnement(text[], text, integer) to authenticated;
