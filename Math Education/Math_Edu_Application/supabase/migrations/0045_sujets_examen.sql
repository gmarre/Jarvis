-- =============================================================================
-- 0045 : sujets d'examen, brevet puis epreuve anticipee et bac (etape A12)
--
-- A appliquer dans Supabase : SQL Editor -> New query -> coller -> Run.
-- Rejouable. A coller APRES 0044 (ce fichier en reprend les trois colonnes,
-- il suffit donc aussi seul).
--
-- Pourquoi. Decisions de Gauthier du 10 novembre 2026 (`pilotage/PLAN_CONTENU.md`,
-- 13 a 19) : des sujets « type brevet » au format 2027, que Racine corrige ;
-- un sujet ne change pas les niveaux, il donne un bilan par competence ; la
-- note affiche a part les points auto-evalues. Format du sujet :
-- `_travail/A12_annales/rapport.md` §2.2.
--
-- Trois tables, sur le modele des super exercices :
--   content_sujets      partie lisible (enonces, etapes sans reponse) ;
--   content_sujet_keys  reponses, corriges, erreurs types et grilles
--                       d'auto-evaluation, jamais lisibles par le navigateur ;
--   sujet_attempts      passages des eleves, ecrits par la fonction
--                       `rendre-sujet` seulement.
--
-- ATTENTION : la fonction publier_contenu est reprise de 0044 avec la cle
-- "sujets" en plus. Rejouer ensuite 0044, 0022, 0016 ou 0014 effacerait les
-- sujets a la publication suivante. Ne rejouer que ce fichier.
--
-- Ensuite : python scripts/publier.py --apply (Claude s'en charge).
-- =============================================================================

alter table content_mindmaps   add column if not exists autrement jsonb not null default '[]'::jsonb;
alter table content_exercises  add column if not exists methode   text;
alter table content_flashcards add column if not exists methode   text;

-- --- Contenu -------------------------------------------------------------------

create table if not exists content_sujets (
  id               text primary key check (id ~ '^[A-Z0-9][A-Z0-9-]{3,59}$'),
  examen           text not null check (examen in ('dnb', 'eam', 'bac')),
  serie            text,
  nature           text not null check (nature in ('officiel', 'type')),
  school_level     text not null,
  titre            text not null,
  duree_min        integer not null check (duree_min > 0),
  calculatrice     boolean not null default true,
  parties          jsonb,
  total_points     integer not null check (total_points > 0),
  consignes        text not null default '',
  source           jsonb not null default '{}'::jsonb,
  inspire_de       text,
  programme_ref    text,
  notions_hors_dag text[] not null default '{}',
  exercices        jsonb not null,
  review_status    text not null
);

create table if not exists content_sujet_keys (
  sujet_id  text primary key references content_sujets(id) on delete cascade,
  -- [{key, answer, solution_steps, misconceptions}], une par etape
  etapes    jsonb not null,
  -- [{exercice, key, corrige, grille}], une par question
  questions jsonb not null
);

alter table content_sujets     enable row level security;
alter table content_sujet_keys enable row level security;

drop policy if exists content_sujets_lecture on content_sujets;
create policy content_sujets_lecture on content_sujets
  for select to authenticated using (true);

-- Aucune politique sur content_sujet_keys : seuls le serveur (service_role) et
-- publier_contenu (security definer) la lisent ou l'ecrivent.
revoke all on content_sujet_keys from anon, authenticated;
revoke insert, update, delete on content_sujets from anon, authenticated;

alter table content_publications add column if not exists nb_sujets integer not null default 0;

-- --- Passages des eleves -----------------------------------------------------

-- Pas de cle etrangere vers content_sujets : une publication remplace tout, le
-- resultat de l'eleve doit lui survivre.
create table if not exists sujet_attempts (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid        not null references profiles (id) on delete cascade,
  sujet_id         text        not null check (sujet_id ~ '^[A-Z0-9][A-Z0-9-]{3,59}$'),
  -- epreuve : tout le sujet ; guide : un exercice a la fois (`exercice`).
  mode             text        not null check (mode in ('epreuve', 'guide')),
  exercice         text,
  points_corriges  integer     not null check (points_corriges >= 0),
  total_corriges   integer     not null check (total_corriges >= 0),
  -- Auto-evaluation face au corrige : jamais comptee pour la maitrise, ecrite
  -- une seule fois, apres la correction (auto_le).
  points_auto      integer     not null default 0 check (points_auto >= 0),
  total_auto       integer     not null default 0 check (total_auto >= 0),
  auto_evaluation  jsonb,
  auto_le          timestamptz,
  -- {"e4q1b": {"reponse": "16", "juste": true}, ...}
  reponses         jsonb       not null default '{}'::jsonb,
  -- [{"skill_id": "G042", "justes": 2, "total": 3}, ...]
  bilan            jsonb       not null default '[]'::jsonb,
  duree_s          integer     not null default 0 check (duree_s >= 0),
  created_at       timestamptz not null default now(),
  constraint sujet_attempts_corriges_borne check (points_corriges <= total_corriges),
  constraint sujet_attempts_auto_borne check (points_auto <= total_auto),
  constraint sujet_attempts_mode_exercice check ((mode = 'guide') = (exercice is not null))
);

create index if not exists sujet_attempts_user_idx on sujet_attempts (user_id, created_at desc);

alter table sujet_attempts enable row level security;

drop policy if exists sujet_attempts_select_autorises on sujet_attempts;
create policy sujet_attempts_select_autorises on sujet_attempts
  for select to authenticated
  using (peut_lire_eleve(user_id));

-- Ecriture par la fonction `rendre-sujet` seulement (service_role), comme les
-- passages de super exercices depuis 0021.
revoke insert, update, delete on sujet_attempts from authenticated;
revoke all on sujet_attempts from anon;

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
  nb_t integer;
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
  delete from content_sujet_keys where true;
  delete from content_sujets where true;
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

  -- Sujets d'examen (A12) : la partie lisible par l'eleve, sans reponse, ni
  -- corrige, ni erreur type, ni grille d'auto-evaluation (une grille dit ce
  -- qu'il fallait trouver) ; le reste dans content_sujet_keys.
  insert into content_sujets (
    id, examen, serie, nature, school_level, titre, duree_min, calculatrice, parties,
    total_points, consignes, source, inspire_de, programme_ref, notions_hors_dag,
    exercices, review_status
  )
  select
    t->>'id', t->>'examen', t->>'serie', t->>'nature', t->>'school_level', t->>'titre',
    (t->>'duree_min')::integer, coalesce((t->>'calculatrice')::boolean, true),
    case when jsonb_typeof(t->'parties') = 'array' then t->'parties' end,
    (t->>'total_points')::integer, coalesce(t->>'consignes', ''),
    coalesce(t->'source', '{}'::jsonb), t->>'inspire_de', t->>'programme_ref',
    array(select jsonb_array_elements_text(coalesce(t->'notions_hors_dag', '[]'::jsonb))),
    (select jsonb_agg(
       jsonb_strip_nulls(jsonb_build_object(
         'key', ex->>'key', 'titre', ex->>'titre', 'points', (ex->>'points')::integer,
         'partie', ex->>'partie', 'contexte', ex->>'contexte',
         'images', coalesce(ex->'images', '[]'::jsonb),
         'questions', (select jsonb_agg(
            jsonb_strip_nulls(jsonb_build_object(
              'key', q->>'key', 'enonce', q->>'enonce', 'points', (q->>'points')::integer,
              'skill_ids', coalesce(q->'skill_ids', '[]'::jsonb), 'hors_dag', q->>'hors_dag',
              'points_grille', (select coalesce(sum((g->>'points')::integer), 0)
                                from jsonb_array_elements(coalesce(q->'grille', '[]'::jsonb)) as g),
              'etapes', (select coalesce(jsonb_agg(
                 jsonb_strip_nulls(jsonb_build_object(
                   'key', e->>'key', 'skill_id', e->>'skill_id', 'statement', e->>'statement',
                   'type', e->>'type', 'points', (e->>'points')::integer, 'hint', e->>'hint',
                   'answer_unit', e->'answer'->>'unit',
                   'choices', case when jsonb_typeof(e->'choices') = 'array' then
                     (select jsonb_agg(c - 'misconception' order by ord)
                      from jsonb_array_elements(e->'choices') with ordinality as tc(c, ord)) end
                 )) order by eord), '[]'::jsonb)
                 from jsonb_array_elements(coalesce(q->'etapes', '[]'::jsonb)) with ordinality as te(e, eord))
            )) order by qord)
            from jsonb_array_elements(ex->'questions') with ordinality as tq(q, qord))
       )) order by xord)
     from jsonb_array_elements(t->'exercices') with ordinality as tx(ex, xord)),
    t->>'review_status'
  from jsonb_array_elements(coalesce(contenu->'sujets', '[]'::jsonb)) as t;

  insert into content_sujet_keys (sujet_id, etapes, questions)
  select
    t->>'id',
    coalesce((select jsonb_agg(jsonb_build_object(
       'key', e->>'key', 'answer', e->'answer', 'solution_steps', coalesce(e->'solution_steps', '[]'::jsonb),
       'misconceptions', coalesce(
         (select jsonb_object_agg(c->>'key', c->'misconception')
          from jsonb_array_elements(e->'choices') as c
          where jsonb_typeof(e->'choices') = 'array'),
         '{}'::jsonb)))
     from jsonb_array_elements(t->'exercices') as ex,
          jsonb_array_elements(ex->'questions') as q,
          jsonb_array_elements(coalesce(q->'etapes', '[]'::jsonb)) as e), '[]'::jsonb),
    coalesce((select jsonb_agg(jsonb_build_object(
       'exercice', ex->>'key', 'key', q->>'key',
       'corrige', coalesce(q->'corrige', '[]'::jsonb), 'grille', coalesce(q->'grille', '[]'::jsonb)))
     from jsonb_array_elements(t->'exercices') as ex,
          jsonb_array_elements(ex->'questions') as q), '[]'::jsonb)
  from jsonb_array_elements(coalesce(contenu->'sujets', '[]'::jsonb)) as t;

  select count(*) into nb_s from content_skills;
  select count(*) into nb_e from content_exercises;
  select count(*) into nb_m from content_mindmaps;
  select count(*) into nb_f from content_flashcards;
  select count(*) into nb_x from content_super;
  select count(*) into nb_t from content_sujets;

  insert into content_publications (source_commit, nb_skills, nb_exercises, nb_mindmaps, nb_flashcards, nb_super, nb_sujets)
  values (source_commit, nb_s, nb_e, nb_m, nb_f, nb_x, nb_t);

  return jsonb_build_object('skills', nb_s, 'exercises', nb_e, 'mindmaps', nb_m,
                            'flashcards', nb_f, 'super', nb_x, 'sujets', nb_t,
                            'source_commit', source_commit);
end;
$$;

revoke execute on function publier_contenu(jsonb, text) from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function publier_contenu(jsonb, text) to service_role';
  end if;
end $$;

