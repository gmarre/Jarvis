-- Parcours des competences de 1re (migration 0055) : la publication les garde,
-- la seconde et le college restent sans parcours, une valeur inconnue est
-- refusee.

grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on content_skills, content_exercises,
  content_exercise_keys, content_mindmaps, content_publications to authenticated, service_role;
grant usage, select on sequence content_publications_id_seq to service_role;

-- Deux competences : une de 2nde (commune), une de 1re (specialite et techno).
\set contenu '{"skills": [{"id": "F080", "domain": "F", "domain_name": "Algebre", "label": "Equation produit", "description": "d", "prerequisites": [], "difficulty": 6, "school_level": "2nde", "validation_test": "t", "mastery_threshold": {"required": 3, "out_of": 4}, "exercise_ids": [], "mindmap_id": null, "programme_ref": []}, {"id": "N001", "domain": "N", "domain_name": "Analyse", "label": "Nombre derive", "description": "d", "prerequisites": ["F080"], "difficulty": 7, "school_level": "1ere", "validation_test": "t", "mastery_threshold": {"required": 3, "out_of": 4}, "exercise_ids": [], "mindmap_id": null, "programme_ref": [], "parcours": ["specialite", "techno"]}], "exercises": [], "mindmaps": []}'

set role service_role;
set request.jwt.claim.role = 'service_role';
select publier_contenu(:'contenu'::jsonb, 'parcours');
reset role;

select 'TEST 373 la publication garde les parcours de 1re' as test,
       (select parcours::text from content_skills where id = 'N001') as parcours,
       ((select parcours from content_skills where id = 'N001') = array['specialite', 'techno']) as ok;

select 'TEST 374 la seconde reste sans parcours (commune a tous)' as test,
       ((select parcours is null from content_skills where id = 'F080')) as ok;

\set ON_ERROR_STOP off
update content_skills set parcours = array['pro'] where id = 'N001';
update content_skills set parcours = array[]::text[] where id = 'N001';
\set ON_ERROR_STOP on
select 'TEST 375 un parcours inconnu ou vide est refuse' as test,
       ((select parcours from content_skills where id = 'N001') = array['specialite', 'techno']) as ok;

select 'TEST FIN 42 le fichier est alle jusqu au bout' as test, true as ok;
