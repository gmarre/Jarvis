-- Test d'entree par domaine (migration 0033) : session a classe figee, deux
-- reponses retenues par domaine dans la fenetre de classes, acquis calcule
-- par le serveur (reussies du premier coup, prerequis des questions, tout ce
-- qui est sous la question la plus basse du domaine), jamais une competence
-- ratee ni ce qui en depend.
--
-- Comptes et competences crees ici : eleves de 6e e0d1 a e0d6 ; domaine L :
-- L900 (CP) -> L901 (CM1) -> L902 (CM2) -> L903 (6e), L904 (CE2) a part,
-- L909 (4e) -> L910 (3e).

grant usage on schema public to authenticated, service_role;
-- 01 donne tous les droits a authenticated ; en ligne, 0033 ne lui laisse que la lecture.
revoke insert, update, delete on placement_sessions from authenticated;

insert into content_skills (id, domain, domain_name, label, description, prerequisites, difficulty, school_level, validation_test, mastery_threshold) values
  ('L900', 'L', 'Probabilites', 'CP', 'd', '{}',     1, 'CP',  't', '{"required": 2, "out_of": 3}'),
  ('L901', 'L', 'Probabilites', 'CM1', 'd', '{L900}', 1, 'CM1', 't', '{"required": 2, "out_of": 3}'),
  ('L902', 'L', 'Probabilites', 'CM2', 'd', '{L901}', 1, 'CM2', 't', '{"required": 2, "out_of": 3}'),
  ('L903', 'L', 'Probabilites', '6e', 'd', '{L902}', 1, '6e',  't', '{"required": 2, "out_of": 3}'),
  ('L904', 'L', 'Probabilites', 'CE2', 'd', '{}',    1, 'CE2', 't', '{"required": 2, "out_of": 3}'),
  ('L909', 'L', 'Probabilites', '4e', 'd', '{}',     1, '4e',  't', '{"required": 2, "out_of": 3}'),
  ('L910', 'L', 'Probabilites', '3e', 'd', '{L909}', 1, '3e',  't', '{"required": 2, "out_of": 3}')
on conflict (id) do nothing;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('e0d10000-0000-0000-0000-000000000001', 'sixieme.un@test.fr', '{"role":"eleve","prenom":"Un"}'),
  ('e0d20000-0000-0000-0000-000000000002', 'sixieme.deux@test.fr', '{"role":"eleve","prenom":"Deux"}'),
  ('e0d30000-0000-0000-0000-000000000003', 'sixieme.trois@test.fr', '{"role":"eleve","prenom":"Trois"}'),
  ('e0d40000-0000-0000-0000-000000000004', 'sixieme.quatre@test.fr', '{"role":"eleve","prenom":"Quatre"}'),
  ('e0d50000-0000-0000-0000-000000000005', 'sixieme.cinq@test.fr', '{"role":"eleve","prenom":"Cinq"}'),
  ('e0d60000-0000-0000-0000-000000000006', 'sixieme.six@test.fr', '{"role":"eleve","prenom":"Six"}');
update profiles set niveau_scolaire = '6e', date_naissance = '2015-01-10', consentement_parental_at = now()
 where id::text like 'e0d%';
reset role;

-- Chaque eleve ouvre sa session de test (classe figee : 6e).
set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'e0d10000-0000-0000-0000-000000000001';
select 'TEST 238 le test s ouvre en 6e et rend les exercices deja vus' as test,
       (commencer_positionnement() ->> 'niveau' = '6e') as ok;
set request.jwt.claim.sub = 'e0d20000-0000-0000-0000-000000000002';
select commencer_positionnement() is not null as session_deux;
set request.jwt.claim.sub = 'e0d30000-0000-0000-0000-000000000003';
select commencer_positionnement() is not null as session_trois;
set request.jwt.claim.sub = 'e0d40000-0000-0000-0000-000000000004';
select commencer_positionnement() is not null as session_quatre;
set request.jwt.claim.sub = 'e0d50000-0000-0000-0000-000000000005';
select commencer_positionnement() is not null as session_cinq;
reset role;

-- La fonction `corriger` garde les reponses (cle service_role).
insert into placement_reponses (user_id, exercise_id, skill_id, juste, created_at) values
  -- Un : CM2 rate, puis CM1 juste du premier coup.
  ('e0d10000-0000-0000-0000-000000000001', 'EX-L902-E-01', 'L902', false, now() + interval '1 second'),
  ('e0d10000-0000-0000-0000-000000000001', 'EX-L901-E-01', 'L901', true,  now() + interval '2 seconds'),
  -- Deux : CM2 rate, puis CM1 rate.
  ('e0d20000-0000-0000-0000-000000000002', 'EX-L902-E-01', 'L902', false, now() + interval '1 second'),
  ('e0d20000-0000-0000-0000-000000000002', 'EX-L901-E-01', 'L901', false, now() + interval '2 seconds'),
  -- Trois : des reponses de 3e, hors de la fenetre d'un 6e (envoyees expres).
  ('e0d30000-0000-0000-0000-000000000003', 'EX-L910-E-01', 'L910', false, now() + interval '1 second'),
  ('e0d30000-0000-0000-0000-000000000003', 'EX-L910-E-02', 'L910', false, now() + interval '2 seconds'),
  -- Quatre : CM2 et 6e justes, puis une troisieme reponse du domaine, ignoree.
  ('e0d40000-0000-0000-0000-000000000004', 'EX-L902-E-01', 'L902', true,  now() + interval '1 second'),
  -- Meme reponse renvoyee apres une erreur reseau : ne prend pas la place de la seconde question.
  ('e0d40000-0000-0000-0000-000000000004', 'EX-L902-E-01', 'L902', true,  now() + interval '1500 milliseconds'),
  ('e0d40000-0000-0000-0000-000000000004', 'EX-L903-E-01', 'L903', true,  now() + interval '2 seconds'),
  ('e0d40000-0000-0000-0000-000000000004', 'EX-L901-E-01', 'L901', false, now() + interval '3 seconds');

-- Cinq : sa classe passe en 3e pendant le test, puis il rate du 3e.
update profiles set niveau_scolaire = '3e' where id = 'e0d50000-0000-0000-0000-000000000005';
insert into placement_reponses (user_id, exercise_id, skill_id, juste, created_at) values
  ('e0d50000-0000-0000-0000-000000000005', 'EX-L910-E-01', 'L910', false, now() + interval '1 second');

set role authenticated;
set request.jwt.claim.role = 'authenticated';

set request.jwt.claim.sub = 'e0d10000-0000-0000-0000-000000000001';
select 'TEST 239 rate en CM2, juste en CM1 : CM1 reussie, dessous suppose, CM2 et 6e non' as test,
       (r @> array['L901', 'L900', 'L904'] and not (r && array['L902', 'L903'])) as ok
from (select terminer_positionnement('{}', 'L902', 3) as r) x;

set request.jwt.claim.sub = 'e0d20000-0000-0000-0000-000000000002';
select 'TEST 240 faux puis faux : la competence ratee n est pas acquise, ce qui est dessous l est' as test,
       (terminer_positionnement('{}', 'L902', 3) @> array['L900', 'L904']
        and not exists (select 1 from skill_progress
                        where user_id = 'e0d20000-0000-0000-0000-000000000002' and skill_id in ('L901', 'L902', 'L903'))) as ok;

set request.jwt.claim.sub = 'e0d30000-0000-0000-0000-000000000003';
\echo '--- Des reponses hors de la fenetre de classes : refuse, rien n est retenu ---'
\set ON_ERROR_STOP off
select terminer_positionnement('{}', 'L902', 3);
\set ON_ERROR_STOP on

set request.jwt.claim.sub = 'e0d40000-0000-0000-0000-000000000004';
select 'TEST 242 au-dela de deux reponses par domaine, la suivante est ignoree' as test,
       (terminer_positionnement('{}', 'L903', 3) @> array['L903', 'L902', 'L901', 'L900']) as ok;

set request.jwt.claim.sub = 'e0d50000-0000-0000-0000-000000000005';
\echo '--- Classe changee pendant le test : la fenetre reste celle de 6e, rien n est retenu ---'
\set ON_ERROR_STOP off
select terminer_positionnement('{}', 'L902', 3);
\set ON_ERROR_STOP on
reset role;
select 'TEST 241 des reponses hors de la fenetre ne valident rien, meme apres un changement de classe' as test,
       (not exists (select 1 from skill_progress where user_id in ('e0d30000-0000-0000-0000-000000000003', 'e0d50000-0000-0000-0000-000000000005'))
        and not exists (select 1 from placement_results where user_id in ('e0d30000-0000-0000-0000-000000000003', 'e0d50000-0000-0000-0000-000000000005'))) as ok;
set role authenticated;
set request.jwt.claim.role = 'authenticated';

\echo '--- Terminer sans test en cours : refuse ---'
set request.jwt.claim.sub = 'e0d60000-0000-0000-0000-000000000006';
\set ON_ERROR_STOP off
select terminer_positionnement('{}', 'L902', 3);
\set ON_ERROR_STOP on
reset role;

select 'TEST 244 reussie au test : controle a J+14 ; supposee : marquee, sans controle' as test,
       ((select not suppose and prochain_controle is not null from skill_progress
         where user_id = 'e0d10000-0000-0000-0000-000000000001' and skill_id = 'L901')
        and (select suppose and prochain_controle is null and niveau = 4 from skill_progress
             where user_id = 'e0d10000-0000-0000-0000-000000000001' and skill_id = 'L900')) is true as ok;

-- Une session de plus de 7 jours ne se termine plus.
set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'e0d60000-0000-0000-0000-000000000006';
select commencer_positionnement() is not null as session_six;
reset role;
update placement_sessions set debut = now() - interval '8 days'
 where user_id = 'e0d60000-0000-0000-0000-000000000006';
set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'e0d60000-0000-0000-0000-000000000006';
\echo '--- Session de plus de 7 jours : refusee ---'
\set ON_ERROR_STOP off
select terminer_positionnement('{}', 'L902', 3);
\set ON_ERROR_STOP on
reset role;
select 'TEST 245 une session ancienne ou absente n ecrit rien' as test,
       (not exists (select 1 from placement_results where user_id = 'e0d60000-0000-0000-0000-000000000006')) as ok;

select 'TEST 246 ni un visiteur ni un client n ecrivent une session' as test,
       (not has_function_privilege('anon', 'terminer_positionnement(text[],text,integer)', 'execute')
        and not has_function_privilege('anon', 'commencer_positionnement()', 'execute')
        and not has_table_privilege('authenticated', 'placement_sessions', 'insert')) as ok;

-- --- La classe d'un mineur se change avec l'accord du parent (0034) --------------------

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'e0d60000-0000-0000-0000-000000000006';
\echo '--- Un mineur ne change pas sa classe seul ---'
\set ON_ERROR_STOP off
update profiles set niveau_scolaire = '3e' where id = 'e0d60000-0000-0000-0000-000000000006';
\set ON_ERROR_STOP on
reset role;
select 'TEST 247 un mineur ne change pas sa classe sans son parent' as test,
       ((select niveau_scolaire from profiles where id = 'e0d60000-0000-0000-0000-000000000006') = '6e') as ok;
-- Accord du parent : la fonction accord-parental ecrit avec la cle service_role.
set request.jwt.claim.role = 'service_role';
update profiles set niveau_scolaire = '5e' where id = 'e0d60000-0000-0000-0000-000000000006';
reset role;
select 'TEST 248 avec l accord du parent, la classe change' as test,
       ((select niveau_scolaire from profiles where id = 'e0d60000-0000-0000-0000-000000000006') = '5e') as ok;

select 'TEST FIN 21 le fichier est alle jusqu au bout' as test, true as ok;
