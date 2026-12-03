-- 0055 : parcours des competences de 1re et de terminale (decision de
-- Gauthier du 3 decembre 2026 : « exhaustif sur les maths, spe et tronc
-- commun, et l'affichage doit dependre de ce que l'eleve a choisi »).
--
-- Trois parcours : specialite (specialite maths), integree (maths integrees a
-- l'enseignement scientifique, 1re generale sans specialite), techno (tronc
-- commun technologique). Une notion commune est un seul noeud qui liste ses
-- parcours ; l'application ne montre a l'eleve que ceux du sien
-- (src/lib/parcoursLycee.ts). La colonne reste vide pour la 2nde et le
-- college, communs a tous. Le validateur (scripts/validate_content.py)
-- verifie que chaque parcours a sa chaine de prerequis complete.
--
-- Rejouable : colonne et contrainte ajoutees si absentes, fonction remplacee.
-- La fonction est celle de 0045, avec la seule colonne parcours en plus.

alter table content_skills add column if not exists parcours text[];

alter table content_skills drop constraint if exists content_skills_parcours_valide;
alter table content_skills add constraint content_skills_parcours_valide
  check (parcours is null or (cardinality(parcours) >= 1 and parcours <@ array['specialite', 'integree', 'techno']));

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
    school_level, validation_test, mastery_threshold, exercise_ids, mindmap_id, programme_ref, parcours
  )
  select
    s->>'id', s->>'domain', s->>'domain_name', s->>'label', s->>'description',
    array(select jsonb_array_elements_text(coalesce(s->'prerequisites', '[]'::jsonb))),
    (s->>'difficulty')::integer, s->>'school_level', s->>'validation_test',
    s->'mastery_threshold',
    array(select jsonb_array_elements_text(coalesce(s->'exercise_ids', '[]'::jsonb))),
    nullif(s->>'mindmap_id', ''),
    coalesce(s->'programme_ref', '[]'::jsonb),
    -- 0055 : parcours de 1re et de terminale ; null pour la 2nde et le college (communs a tous).
    case when jsonb_typeof(s->'parcours') = 'array'
      then array(select jsonb_array_elements_text(s->'parcours')) end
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
