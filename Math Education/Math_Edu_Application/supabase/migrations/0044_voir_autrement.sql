-- =============================================================================
-- 0044 : « Voir autrement » et etiquette « methode » (etapes A7 et A8)
--
-- A appliquer dans Supabase : SQL Editor -> New query -> coller -> Run.
-- Rejouable.
--
-- Pourquoi. Decision de Gauthier du 10 novembre 2026 (`pilotage/PLAN_CONTENU.md`) :
-- chaque lecon recoit des explications « Voir autrement » (methode de
-- Singapour, Montessori, Japon...), rangees avec la carte mentale, et les
-- exercices et cartes defi portent une etiquette « methode ». Format :
-- `_travail/A7_pedagogies/format.md`.
--
-- publier_contenu() nomme chaque colonne : une cle nouvelle du JSON publie
-- serait perdue sans erreur. Ce fichier ajoute les trois colonnes et reprend
-- A L'IDENTIQUE la fonction de 0022 (version en ligne, verifiee le
-- 10 novembre), avec trois ajouts seulement : `autrement` des cartes,
-- `methode` des exercices et des cartes defi.
--
-- ATTENTION : rejouer ensuite 0022, 0016 ou 0014 remettrait l'ancienne
-- fonction, et la publication suivante effacerait en silence les explications
-- (incident du 21 octobre). Ne rejouer que ce fichier.
--
-- Pas de contrainte check sur `methode` : la liste est fermee dans les schemas
-- et le validateur, seule voie d'ecriture du contenu.
--
-- Ensuite : python scripts/publier.py --apply (Claude s'en charge).
-- =============================================================================

alter table content_mindmaps   add column if not exists autrement jsonb not null default '[]'::jsonb;
alter table content_exercises  add column if not exists methode   text;
alter table content_flashcards add column if not exists methode   text;

-- --- Publication -------------------------------------------------------------

create or replace function publier_contenu(contenu jsonb, source_commit text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  nb_s integer;
  nb_e integer;
  nb_m integer;
  nb_f integer;
  nb_x integer;
begin
  -- Le contenu ne s'ecrit que depuis le serveur (cle service_role). Sans ce
  -- garde, n'importe quel eleve connecte pourrait reecrire les reponses.
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Publication reservee au serveur' using errcode = 'insufficient_privilege';
  end if;

  -- Remplacement complet, dans la transaction de l'appel : une publication
  -- qui echoue en route ne laisse jamais une base a moitie remplie.
  -- « where true » : l'extension safeupdate, active sur les requetes d'API de
  -- Supabase, refuse un DELETE sans WHERE, meme dans une fonction.
  delete from content_super_keys where true;
  delete from content_super where true;
  delete from content_flashcards where true;
  delete from content_exercise_keys where true;
  delete from content_exercises where true;
  delete from content_mindmaps where true;
  delete from content_skills where true;

  insert into content_skills (
    id, domain, domain_name, label, description, prerequisites, difficulty,
    school_level, validation_test, mastery_threshold, exercise_ids, mindmap_id, programme_ref
  )
  select
    s->>'id', s->>'domain', s->>'domain_name', s->>'label', s->>'description',
    array(select jsonb_array_elements_text(coalesce(s->'prerequisites', '[]'::jsonb))),
    (s->>'difficulty')::integer, s->>'school_level', s->>'validation_test',
    s->'mastery_threshold',
    array(select jsonb_array_elements_text(coalesce(s->'exercise_ids', '[]'::jsonb))),
    nullif(s->>'mindmap_id', ''),
    coalesce(s->'programme_ref', '[]'::jsonb)
  from jsonb_array_elements(contenu->'skills') as s;

  insert into content_exercises (
    id, skill_id, level, type, statement, image, choices, hint, answer_unit,
    estimated_duration_s, review_status, programme_ref, methode
  )
  select
    e->>'id', e->>'skill_id', e->>'level', e->>'type', e->>'statement', e->>'image',
    case when jsonb_typeof(e->'choices') = 'array' then
      (select jsonb_agg(c - 'misconception' order by ord)
       from jsonb_array_elements(e->'choices') with ordinality as t(c, ord))
    end,
    e->>'hint', e->'answer'->>'unit',
    (e->>'estimated_duration_s')::integer, e->>'review_status', e->>'programme_ref',
    e->>'methode'
  from jsonb_array_elements(contenu->'exercises') as e;

  insert into content_exercise_keys (exercise_id, answer, solution_steps, misconceptions)
  select
    e->>'id', e->'answer', e->'solution_steps',
    coalesce(
      (select jsonb_object_agg(c->>'key', c->'misconception')
       from jsonb_array_elements(e->'choices') as c
       where jsonb_typeof(e->'choices') = 'array'),
      '{}'::jsonb
    )
  from jsonb_array_elements(contenu->'exercises') as e;

  insert into content_mindmaps (
    id, title, domain, skill_ids, school_levels, markdown, review_status, programme_ref,
    autrement
  )
  select
    m->>'id', m->>'title', m->>'domain',
    array(select jsonb_array_elements_text(m->'skill_ids')),
    array(select jsonb_array_elements_text(m->'school_levels')),
    m->>'markdown', m->>'review_status', m->>'programme_ref',
    coalesce(m->'autrement', '[]'::jsonb)
  from jsonb_array_elements(contenu->'mindmaps') as m;

  insert into content_flashcards (id, skill_id, recto, verso, review_status, methode)
  select f->>'id', f->>'skill_id', f->>'recto', f->>'verso', f->>'review_status', f->>'methode'
  from jsonb_array_elements(coalesce(contenu->'flashcards', '[]'::jsonb)) as f;

  insert into content_super (
    id, skill_id, skill_ids, school_level, title, contexte, image, duree_estimee_min,
    questions, review_status, programme_ref
  )
  select
    x->>'id', x->>'skill_id',
    array(select jsonb_array_elements_text(x->'skill_ids')),
    x->>'school_level', x->>'title', x->>'contexte', x->>'image',
    (x->>'duree_estimee_min')::integer,
    -- Partie lisible de chaque question : ni reponse, ni corrige, ni
    -- misconception (qui trahirait la bonne proposition).
    (select jsonb_agg(
       jsonb_strip_nulls(jsonb_build_object(
         'key', q->>'key', 'skill_id', q->>'skill_id', 'statement', q->>'statement',
         'type', q->>'type', 'points', (q->>'points')::integer, 'hint', q->>'hint',
         'answer_unit', q->'answer'->>'unit',
         'choices', case when jsonb_typeof(q->'choices') = 'array' then
           (select jsonb_agg(c - 'misconception' order by ord)
            from jsonb_array_elements(q->'choices') with ordinality as t(c, ord)) end
       )) order by qord)
     from jsonb_array_elements(x->'questions') with ordinality as tq(q, qord)),
    x->>'review_status', x->>'programme_ref'
  from jsonb_array_elements(coalesce(contenu->'super', '[]'::jsonb)) as x;

  insert into content_super_keys (super_id, questions)
  select
    x->>'id',
    (select jsonb_agg(jsonb_build_object(
       'key', q->>'key', 'answer', q->'answer', 'solution_steps', q->'solution_steps',
       'misconceptions', coalesce(
         (select jsonb_object_agg(c->>'key', c->'misconception')
          from jsonb_array_elements(q->'choices') as c
          where jsonb_typeof(q->'choices') = 'array'),
         '{}'::jsonb)
     ) order by qord)
     from jsonb_array_elements(x->'questions') with ordinality as tq(q, qord))
  from jsonb_array_elements(coalesce(contenu->'super', '[]'::jsonb)) as x;

  select count(*) into nb_s from content_skills;
  select count(*) into nb_e from content_exercises;
  select count(*) into nb_m from content_mindmaps;
  select count(*) into nb_f from content_flashcards;
  select count(*) into nb_x from content_super;

  insert into content_publications (source_commit, nb_skills, nb_exercises, nb_mindmaps, nb_flashcards, nb_super)
  values (source_commit, nb_s, nb_e, nb_m, nb_f, nb_x);

  return jsonb_build_object('skills', nb_s, 'exercises', nb_e, 'mindmaps', nb_m,
                            'flashcards', nb_f, 'super', nb_x, 'source_commit', source_commit);
end;
$$;

revoke execute on function publier_contenu(jsonb, text) from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function publier_contenu(jsonb, text) to service_role';
  end if;
end $$;

