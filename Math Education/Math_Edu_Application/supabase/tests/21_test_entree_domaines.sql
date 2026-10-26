-- Test d'entree par domaine (migration 0033) : sous une competence ratee
-- pendant le test, les prerequis sont supposes acquis, si elle n'est pas
-- au-dessus de la classe de l'eleve ; la competence ratee reste refusee.
--
-- Comptes et competences crees ici : deux eleves de 6e (e0d1, e0d2) ; un
-- chemin L900 (CP) -> L901 (CM1) -> L902 (CM2), et L909 -> L910 (3e).

grant usage on schema public to authenticated, service_role;

insert into content_skills (id, domain, domain_name, label, description, prerequisites, difficulty, school_level, validation_test, mastery_threshold) values
  ('L900', 'L', 'Probabilites', 'Bas', 'd', '{}',     1, 'CP',  't', '{"required": 2, "out_of": 3}'),
  ('L901', 'L', 'Probabilites', 'Milieu', 'd', '{L900}', 1, 'CM1', 't', '{"required": 2, "out_of": 3}'),
  ('L902', 'L', 'Probabilites', 'Haut', 'd', '{L901}', 1, 'CM2', 't', '{"required": 2, "out_of": 3}'),
  ('L909', 'L', 'Probabilites', 'Avant 3e', 'd', '{}', 1, '4e', 't', '{"required": 2, "out_of": 3}'),
  ('L910', 'L', 'Probabilites', 'Troisieme', 'd', '{L909}', 1, '3e', 't', '{"required": 2, "out_of": 3}')
on conflict (id) do nothing;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('e0d10000-0000-0000-0000-000000000001', 'sixieme.un@test.fr', '{"role":"eleve","prenom":"Un"}'),
  ('e0d20000-0000-0000-0000-000000000002', 'sixieme.deux@test.fr', '{"role":"eleve","prenom":"Deux"}');
update profiles set niveau_scolaire = '6e', date_naissance = '2015-01-10', consentement_parental_at = now()
 where id in ('e0d10000-0000-0000-0000-000000000001', 'e0d20000-0000-0000-0000-000000000002');
reset role;

-- La fonction `corriger` garde les reponses : chacun rate une question.
insert into placement_reponses (user_id, exercise_id, skill_id, juste) values
  ('e0d10000-0000-0000-0000-000000000001', 'EX-L902-E-01', 'L902', false),
  ('e0d20000-0000-0000-0000-000000000002', 'EX-L910-E-01', 'L910', false);

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'e0d10000-0000-0000-0000-000000000001';
\echo '--- La competence ratee elle-meme : refusee ---'
\set ON_ERROR_STOP off
select enregistrer_positionnement(array['L902'], 1, array['L902'], 'L902', 3);
\set ON_ERROR_STOP on
select 'TEST 238 sous une competence ratee de CM2, ses prerequis sont supposes acquis' as test,
       (enregistrer_positionnement(array['L901', 'L900'], 1, array['L902'], 'L902', 3) = 2) as ok;
reset role;

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'e0d20000-0000-0000-0000-000000000002';
\echo '--- Sous une competence de 3e ratee par un 6e : rien de suppose ---'
\set ON_ERROR_STOP off
select enregistrer_positionnement(array['L909'], 1, array['L910'], 'L902', 3);
\set ON_ERROR_STOP on
reset role;
select 'TEST 239 rater une question au-dessus de sa classe ne valide rien' as test,
       (not exists (select 1 from skill_progress where user_id = 'e0d20000-0000-0000-0000-000000000002')
        and not exists (select 1 from placement_results where user_id = 'e0d20000-0000-0000-0000-000000000002')) as ok;
select 'TEST 240 la competence ratee n est pas ecrite comme acquise' as test,
       (not exists (select 1 from skill_progress
                    where user_id = 'e0d10000-0000-0000-0000-000000000001' and skill_id = 'L902')) as ok;

select 'TEST FIN 21 le fichier est alle jusqu au bout' as test, true as ok;
