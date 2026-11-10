-- « Voir autrement » et etiquette « methode » (migration 0044, etapes A7 et A8) :
-- la publication les ecrit, un eleve connecte les relit, et un contenu sans
-- ces cles reste publiable (les 79 cartes d'avant A8).
--
-- Depend de 01 pour les comptes (Lea 2222).

grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;

\set avec '{"skills": [{"id": "C001", "domain": "C", "domain_name": "Fractions", "label": "Partager", "description": "d", "prerequisites": [], "difficulty": 1, "school_level": "CM1", "validation_test": "t", "mastery_threshold": {"required": 2, "out_of": 3}, "exercise_ids": ["EX-C001-D-01"], "mindmap_id": "MM-C-01", "programme_ref": []}], "exercises": [{"id": "EX-C001-D-01", "skill_id": "C001", "level": "decouverte", "type": "numerique", "statement": "Combien de quarts dans une unite ?", "answer": {"value": "4"}, "solution_steps": ["4 quarts."], "estimated_duration_s": 60, "review_status": "relu_agent", "programme_ref": "p", "methode": "barres"}], "mindmaps": [{"id": "MM-C-01", "title": "Fractions", "domain": "C", "skill_ids": ["C001"], "school_levels": ["CM1"], "markdown": "# Fractions\n## Partager\n### Une fraction partage l unite", "review_status": "relu_agent", "programme_ref": "p", "autrement": [{"id": "MM-C-01-A01", "idee": "Une fraction partage l unite", "methode": "barres", "titre": "Avec une barre", "texte": "Coupe une barre en 4 parts egales.", "image": null, "reponse": null, "review_status": "relu_agent"}]}], "flashcards": [{"id": "FC-C001-01", "skill_id": "C001", "recto": "Un demi, c est combien de quarts ?", "verso": "2", "review_status": "relu_agent", "methode": "mots"}]}'

\set sans '{"skills": [{"id": "C001", "domain": "C", "domain_name": "Fractions", "label": "Partager", "description": "d", "prerequisites": [], "difficulty": 1, "school_level": "CM1", "validation_test": "t", "mastery_threshold": {"required": 2, "out_of": 3}, "exercise_ids": [], "mindmap_id": "MM-C-01", "programme_ref": []}], "exercises": [], "mindmaps": [{"id": "MM-C-01", "title": "Fractions", "domain": "C", "skill_ids": ["C001"], "school_levels": ["CM1"], "markdown": "# Fractions", "review_status": "relu_agent", "programme_ref": "p"}], "flashcards": [{"id": "FC-C001-01", "skill_id": "C001", "recto": "r", "verso": "v", "review_status": "relu_agent"}]}'

set role service_role;
set request.jwt.claim.role = 'service_role';
select publier_contenu(:'sans'::jsonb, 'autrement01');
reset role;

select 'TEST 295 un contenu sans explication se publie : autrement vide, methode nulle' as test,
       ((select autrement from content_mindmaps where id = 'MM-C-01') = '[]'::jsonb
        and (select methode from content_flashcards where id = 'FC-C001-01') is null) as ok;

set role service_role;
set request.jwt.claim.role = 'service_role';
select publier_contenu(:'avec'::jsonb, 'autrement02');
reset role;

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

select 'TEST 296 un eleve lit les explications de la carte' as test,
       ((select jsonb_array_length(autrement) from content_mindmaps where id = 'MM-C-01') = 1
        and (select autrement->0->>'methode' from content_mindmaps where id = 'MM-C-01') = 'barres') as ok;

select 'TEST 297 un eleve lit la methode d un exercice et d une carte defi' as test,
       ((select methode from content_exercises where id = 'EX-C001-D-01') = 'barres'
        and (select methode from content_flashcards where id = 'FC-C001-01') = 'mots') as ok;

\echo '--- Ecrire une explication depuis le client : refuse ---'
\set ON_ERROR_STOP off
update content_mindmaps set autrement = '[]'::jsonb where id = 'MM-C-01';
\set ON_ERROR_STOP on
reset role;

select 'TEST 298 le client n a pas change les explications' as test,
       ((select jsonb_array_length(autrement) from content_mindmaps where id = 'MM-C-01') = 1) as ok;

select 'TEST FIN 31 le fichier est alle jusqu au bout' as test, true as ok;
