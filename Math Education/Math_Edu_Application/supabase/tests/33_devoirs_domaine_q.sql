-- Devoirs blancs et domaine Q (migration 0046, etapes A11 et A12) : un devoir
-- est un sujet de college sur 20 points rattache a un chapitre, et la lettre
-- Q est acceptee partout ou A a P l'etaient, test d'entree compris.
--
-- Depend de 01 pour les comptes (Lea 2222).

grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;

\set contenu '{"skills": [{"id": "G042", "domain": "G", "domain_name": "Geometrie", "label": "Pythagore", "description": "d", "prerequisites": [], "difficulty": 3, "school_level": "5e", "validation_test": "t", "mastery_threshold": {"required": 2, "out_of": 3}, "exercise_ids": [], "mindmap_id": null, "programme_ref": []}, {"id": "Q001", "domain": "Q", "domain_name": "Programmation", "label": "Lire un programme", "description": "d", "prerequisites": [], "difficulty": 2, "school_level": "6e", "validation_test": "t", "mastery_threshold": {"required": 2, "out_of": 3}, "exercise_ids": [], "mindmap_id": null, "programme_ref": []}], "exercises": [], "mindmaps": [], "sujets": [{"id": "DB-5E-G-01", "examen": "devoir", "serie": "G", "nature": "type", "school_level": "5e", "titre": "Devoir blanc de 5e : geometrie", "duree_min": 50, "calculatrice": true, "parties": null, "total_points": 20, "consignes": "c", "source": {"statut_droits": "original"}, "inspire_de": null, "programme_ref": "p", "notions_hors_dag": [], "review_status": "relu_agent", "exercices": [{"key": "1", "titre": "Le jardin", "points": 20, "images": [], "contexte": "Un jardin.", "questions": [{"key": "1", "enonce": "Calculer BD.", "points": 20, "skill_ids": ["G042"], "hors_dag": null, "corrige": ["BD = 5 m."], "grille": [], "etapes": [{"key": "e1q1a", "skill_id": "G042", "statement": "Combien vaut BD ?", "type": "numerique", "answer": {"value": 5, "unit": "m"}, "points": 20, "solution_steps": ["25 = 5 au carre"]}]}]}]}]}'

\set devoir_19 '{"skills": [], "exercises": [], "mindmaps": [], "sujets": [{"id": "DB-5E-G-02", "examen": "devoir", "serie": "G", "nature": "type", "school_level": "5e", "titre": "Devoir", "duree_min": 50, "calculatrice": true, "parties": null, "total_points": 19, "consignes": "c", "source": {}, "inspire_de": null, "programme_ref": "p", "notions_hors_dag": [], "review_status": "relu_agent", "exercices": [{"key": "1", "titre": "T", "points": 20, "images": [], "contexte": "c", "questions": [{"key": "1", "enonce": "e", "points": 20, "skill_ids": ["G042"], "hors_dag": null, "corrige": ["c"], "grille": [], "etapes": [{"key": "e1q1a", "skill_id": "G042", "statement": "s", "type": "numerique", "answer": {"value": 5}, "points": 20, "solution_steps": ["s"]}]}]}]}]}'

\set devoir_sans_chapitre '{"skills": [], "exercises": [], "mindmaps": [], "sujets": [{"id": "DB-5E-G-03", "examen": "devoir", "serie": null, "nature": "type", "school_level": "5e", "titre": "Devoir", "duree_min": 50, "calculatrice": true, "parties": null, "total_points": 20, "consignes": "c", "source": {}, "inspire_de": null, "programme_ref": "p", "notions_hors_dag": [], "review_status": "relu_agent", "exercices": [{"key": "1", "titre": "T", "points": 20, "images": [], "contexte": "c", "questions": [{"key": "1", "enonce": "e", "points": 20, "skill_ids": ["G042"], "hors_dag": null, "corrige": ["c"], "grille": [], "etapes": [{"key": "e1q1a", "skill_id": "G042", "statement": "s", "type": "numerique", "answer": {"value": 5}, "points": 20, "solution_steps": ["s"]}]}]}]}]}'

set role service_role;
set request.jwt.claim.role = 'service_role';
select publier_contenu(:'contenu'::jsonb, 'devoir01');
reset role;

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

select 'TEST 308 un eleve lit le devoir publie, son chapitre et sa classe' as test,
       ((select count(*) from content_sujets where examen = 'devoir' and serie = 'G' and school_level = '5e') = 1) as ok;

select 'TEST 309 une competence du domaine Q se publie et se lit' as test,
       ((select domain from content_skills where id = 'Q001') = 'Q') as ok;

select 'TEST 310 aucune contrainte limitee a A-P, au moins 18 jusqu a Q' as test,
       (not exists (select 1 from pg_constraint where pg_get_constraintdef(oid) like '%A-P%')
        and (select count(*) from pg_constraint where pg_get_constraintdef(oid) like '%A-Q%') >= 18) as ok;

select 'TEST 311 les deux fonctions du test d entree acceptent un objectif Q' as test,
       (pg_get_functiondef('public.terminer_positionnement(text[],text,integer)'::regprocedure) like '%[A-Q][0-9]{3}%'
        and pg_get_functiondef('public.terminer_positionnement(text[],text,integer)'::regprocedure) not like '%[A-P]%'
        and pg_get_functiondef('public.enregistrer_positionnement(text[],integer,text[],text,integer)'::regprocedure) like '%[A-Q][0-9]{3}%'
        and pg_get_functiondef('public.enregistrer_positionnement(text[],integer,text[],text,integer)'::regprocedure) not like '%[A-P]%') as ok;

-- L'eleve choisit le chemin Programmation sur /parcours.
update profiles set chemins_choisis = array['Q', 'G'] where id = '22222222-2222-2222-2222-222222222222';
select 'TEST 312 le chemin Q se choisit dans le profil' as test,
       ((select chemins_choisis from profiles where id = '22222222-2222-2222-2222-222222222222') = array['Q', 'G']) as ok;
reset role;

\echo '--- Un devoir a 19 points, ou sans chapitre : refuses ---'
set role service_role;
set request.jwt.claim.role = 'service_role';
\set ON_ERROR_STOP off
select publier_contenu(:'devoir_19'::jsonb, 'devoir02');
select publier_contenu(:'devoir_sans_chapitre'::jsonb, 'devoir03');
\set ON_ERROR_STOP on
reset role;

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'TEST 313 un devoir hors format est refuse et la publication precedente reste' as test,
       ((select count(*) from content_sujets) = 1
        and (select id from content_sujets) = 'DB-5E-G-01') as ok;
reset role;

select 'TEST FIN 33 le fichier est alle jusqu au bout' as test, true as ok;
