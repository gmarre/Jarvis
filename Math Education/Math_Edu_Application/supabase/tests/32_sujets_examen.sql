-- Sujets d'examen (migration 0045, etape A12) : la publication separe la
-- partie lisible des reponses, un eleve lit l'enonce mais jamais une reponse,
-- un corrige ou une grille, et il n'ecrit pas ses passages lui-meme.
--
-- Depend de 01 pour les comptes (Lea 2222).

grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;

\set contenu '{"skills": [{"id": "G042", "domain": "G", "domain_name": "Geometrie", "label": "Pythagore", "description": "d", "prerequisites": [], "difficulty": 3, "school_level": "3e", "validation_test": "t", "mastery_threshold": {"required": 2, "out_of": 3}, "exercise_ids": [], "mindmap_id": null, "programme_ref": []}], "exercises": [], "mindmaps": [], "sujets": [{"id": "TB-DNB-2018-MET-06-1", "examen": "dnb", "serie": "generale", "nature": "type", "school_level": "3e", "titre": "Sujet type", "duree_min": 120, "calculatrice": true, "parties": null, "total_points": 5, "consignes": "c", "source": {"statut_droits": "original"}, "inspire_de": "DNB-2018-MET-06", "programme_ref": "p", "notions_hors_dag": ["Latitude"], "review_status": "relu_agent", "exercices": [{"key": "1", "titre": "Le jardin", "points": 5, "images": [], "contexte": "Un jardin rectangulaire.", "questions": [{"key": "1", "enonce": "Montrer que BD = 5 m.", "points": 5, "skill_ids": ["G042"], "hors_dag": null, "corrige": ["BD au carre vaut 25, donc BD = 5 m."], "grille": [{"critere": "La propriete de Pythagore est citee", "points": 2}], "etapes": [{"key": "e1q1a", "skill_id": "G042", "statement": "Combien vaut BD au carre ?", "type": "numerique", "answer": {"value": 25, "unit": "m2"}, "points": 2, "solution_steps": ["9 + 16 = 25"]}, {"key": "e1q1b", "skill_id": "G042", "statement": "Quelle propriete ?", "type": "qcm", "choices": [{"key": "a", "text": "Pythagore", "misconception": null}, {"key": "b", "text": "Thales", "misconception": "Thales parle de droites paralleles."}], "answer": {"value": "a"}, "points": 1, "solution_steps": ["Le triangle est rectangle."]}]}]}]}]}'

set role service_role;
set request.jwt.claim.role = 'service_role';
select publier_contenu(:'contenu'::jsonb, 'sujet01');
reset role;

select 'TEST 299 la publication ecrit le sujet, ses cles, et le compte' as test,
       ((select count(*) from content_sujets) = 1
        and (select jsonb_array_length(etapes) from content_sujet_keys) = 2
        and (select nb_sujets from content_publications order by id desc limit 1) = 1) as ok;

select 'TEST 300 la partie lisible n a ni reponse, ni corrige, ni grille, ni erreur type' as test,
       (exercices::text not like '%"answer"%'
        and exercices::text not like '%corrige%'
        and exercices::text not like '%critere%'
        and exercices::text not like '%misconception%'
        and exercices::text not like '%solution_steps%'
        and (exercices->0->'questions'->0->>'points_grille')::integer = 2
        and exercices->0->'questions'->0->'etapes'->0->>'answer_unit' = 'm2') as ok
from content_sujets;

select 'TEST 301 les cles gardent reponses, corriges, grilles et erreurs types' as test,
       ((select etapes->0->'answer'->>'value' from content_sujet_keys) = '25'
        and (select etapes->1->'misconceptions'->>'b' from content_sujet_keys) like 'Thales%'
        and (select questions->0->'grille'->0->>'points' from content_sujet_keys) = '2') as ok;

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

select 'TEST 302 un eleve connecte lit l enonce du sujet' as test,
       ((select count(*) from content_sujets) = 1) as ok;

-- Sans politique de lecture, les cles ne rendent aucune ligne au navigateur
-- (et la migration retire en plus le droit de lecture).
select 'TEST 307 un eleve ne lit aucune cle de sujet' as test,
       ((select count(*) from content_sujet_keys) = 0) as ok;

\echo '--- Ecrire son passage depuis le client : refuse ---'
\set ON_ERROR_STOP off
insert into sujet_attempts (user_id, sujet_id, mode, points_corriges, total_corriges)
values ('22222222-2222-2222-2222-222222222222', 'TB-DNB-2018-MET-06-1', 'epreuve', 3, 3);
\set ON_ERROR_STOP on
reset role;

select 'TEST 303 aucun passage ecrit par le client' as test,
       ((select count(*) from sujet_attempts) = 0) as ok;

-- Le serveur ecrit un passage ; l eleve le relit, un autre eleve non.
insert into sujet_attempts (user_id, sujet_id, mode, points_corriges, total_corriges, total_auto)
values ('22222222-2222-2222-2222-222222222222', 'TB-DNB-2018-MET-06-1', 'epreuve', 3, 3, 2);

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'TEST 304 l eleve relit son passage' as test, ((select count(*) from sujet_attempts) = 1) as ok;
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'TEST 305 un autre eleve ne le voit pas' as test, ((select count(*) from sujet_attempts) = 0) as ok;
reset role;

\echo '--- Un mode guide sans exercice, ou des points au-dela du total : refuses ---'
\set ON_ERROR_STOP off
insert into sujet_attempts (user_id, sujet_id, mode, points_corriges, total_corriges)
values ('22222222-2222-2222-2222-222222222222', 'TB-DNB-2018-MET-06-1', 'guide', 1, 3);
insert into sujet_attempts (user_id, sujet_id, mode, points_corriges, total_corriges)
values ('22222222-2222-2222-2222-222222222222', 'TB-DNB-2018-MET-06-1', 'epreuve', 4, 3);
\set ON_ERROR_STOP on

select 'TEST 306 les contraintes du passage tiennent' as test, ((select count(*) from sujet_attempts) = 1) as ok;

select 'TEST FIN 32 le fichier est alle jusqu au bout' as test, true as ok;
