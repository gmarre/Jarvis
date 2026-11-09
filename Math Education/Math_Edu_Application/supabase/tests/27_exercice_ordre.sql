-- Type d'exercice « ordre » (migration 0040) : le serveur publie un exercice
-- dont les etapes sont a remettre dans l'ordre ; la reponse reste dans la
-- table des cles, et un type inconnu est toujours refuse.

grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on content_skills, content_exercises,
  content_exercise_keys, content_mindmaps, content_publications to authenticated, service_role;
grant usage, select on sequence content_publications_id_seq to service_role;

\set contenu '{"skills": [{"id": "A901", "domain": "A", "domain_name": "Nombres", "label": "Parite", "description": "d", "prerequisites": [], "difficulty": 3, "school_level": "2nde", "validation_test": "t", "mastery_threshold": {"required": 2, "out_of": 3}, "exercise_ids": ["EX-A901-M-01"], "mindmap_id": null, "programme_ref": []}], "exercises": [{"id": "EX-A901-M-01", "skill_id": "A901", "level": "maitrise", "type": "ordre", "statement": "Remets la preuve dans l ordre.", "image": null, "choices": [{"key": "a", "text": "Donc a + b = 2(k + m).", "misconception": null}, {"key": "b", "text": "Soit a = 2k et b = 2m.", "misconception": null}, {"key": "c", "text": "Donc a + b est pair.", "misconception": null}], "answer": {"value": "b,a,c"}, "solution_steps": ["On ecrit, on factorise, on conclut."], "review_status": "brouillon"}], "mindmaps": []}'

set role service_role;
set request.jwt.claim.role = 'service_role';
select publier_contenu(:'contenu'::jsonb, 'ordre01');
reset role;

select 'TEST 282 un exercice ordre se publie avec ses etapes publiques' as test,
       (select jsonb_array_length(choices) from content_exercises where id = 'EX-A901-M-01') as etapes,
       ((select type from content_exercises where id = 'EX-A901-M-01') = 'ordre'
        and (select jsonb_array_length(choices) from content_exercises where id = 'EX-A901-M-01') = 3) as ok;

select 'TEST 283 la suite juste reste dans la table des cles' as test,
       ((select answer->>'value' from content_exercise_keys where exercise_id = 'EX-A901-M-01') = 'b,a,c'
        and (select choices::text from content_exercises where id = 'EX-A901-M-01') not like '%b,a,c%') as ok;

\set ON_ERROR_STOP off
set role service_role;
insert into content_exercises (id, skill_id, level, type, statement, review_status)
values ('EX-A901-M-02', 'A901', 'maitrise', 'dessin', 'x', 'brouillon');
reset role;
\set ON_ERROR_STOP on
select 'TEST 284 un type inconnu est toujours refuse' as test,
       (not exists (select 1 from content_exercises where id = 'EX-A901-M-02')) as ok;

select 'TEST FIN 27 le fichier est alle jusqu au bout' as test, true as ok;
