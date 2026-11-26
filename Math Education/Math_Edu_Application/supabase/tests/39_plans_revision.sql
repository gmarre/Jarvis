-- Plan de revision apres un sujet (migration 0052, B3 et B4).
--
-- Comptes propres a ce fichier : eleve Ines (f1), son parent (f2), un autre
-- eleve Paul (f3), un professeur (f4).

grant usage on schema public to authenticated, service_role;
revoke insert, update, delete on plans_revision from authenticated;
grant select on plans_revision to authenticated;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('39100000-0000-0000-0000-000000000039', 'ines.eleve@test.fr', '{"role":"eleve","prenom":"Ines"}'),
  ('39200000-0000-0000-0000-000000000039', 'parent.ines@test.fr', '{"role":"parent","prenom":"Lise"}'),
  ('39300000-0000-0000-0000-000000000039', 'paul.eleve@test.fr', '{"role":"eleve","prenom":"Paul"}'),
  ('39400000-0000-0000-0000-000000000039', 'zoe.prof@test.fr', '{"role":"prof","prenom":"Zoe"}');
update profiles set niveau_scolaire = '3e' where id in ('39100000-0000-0000-0000-000000000039', '39300000-0000-0000-0000-000000000039');
insert into parent_links (eleve_id, parent_id, email_parent, token_hash, expire_le, confirme_le) values
  ('39100000-0000-0000-0000-000000000039', '39200000-0000-0000-0000-000000000039', 'parent.ines@test.fr',
   'h-ines-0052', now() + interval '7 days', now());
insert into content_skills (id, domain, domain_name, label, description, difficulty, school_level, validation_test, mastery_threshold)
values ('A001', 'A', 'Numeration', 'Compter', 'd', 1, 'CP', 't', '{"required": 2, "out_of": 3}'),
       ('B002', 'B', 'Calcul', 'Additionner', 'd', 1, 'CP', 't', '{"required": 2, "out_of": 3}')
on conflict (id) do nothing;
insert into sujet_attempts (id, user_id, sujet_id, mode, points_corriges, total_corriges) values
  ('a5000000-0000-0000-0000-000000000001', '39100000-0000-0000-0000-000000000039', 'TB-DNB-2018-MET-06-1', 'epreuve', 3, 8),
  ('a5000000-0000-0000-0000-000000000003', '39300000-0000-0000-0000-000000000039', 'TB-DNB-2018-MET-06-1', 'epreuve', 5, 8);
reset role;

set role authenticated;
set request.jwt.claim.role = 'authenticated';

-- Ines accepte un plan, puis un second : le premier se clot.
set request.jwt.claim.sub = '39100000-0000-0000-0000-000000000039';
select accepter_plan_revision('a5000000-0000-0000-0000-000000000001', array['A001', 'B002'], 2);
select accepter_plan_revision('a5000000-0000-0000-0000-000000000001', array['B002'], 1);
select 'TEST 343 un seul plan en cours : le nouveau clot l ancien' as test,
       ((select count(*) from plans_revision where termine_le is null) = 1
        and (select etapes from plans_revision where termine_le is null) = array['B002']
        and (select count(*) from plans_revision) = 2) as ok;

\set ON_ERROR_STOP off
-- Le passage d'un autre eleve ; une competence inconnue ; une ecriture directe.
select accepter_plan_revision('a5000000-0000-0000-0000-000000000003', array['A001'], 2);
select accepter_plan_revision('a5000000-0000-0000-0000-000000000001', array['Z999'], 2);
insert into plans_revision (eleve_id, sujet_id, etapes, notions_par_semaine)
  values ('39100000-0000-0000-0000-000000000039', 'TB-DNB-2018-MET-06-1', array['A001'], 2);
\set ON_ERROR_STOP on
select 'TEST 344 ni le passage d un autre, ni une competence inconnue, ni une ecriture directe' as test,
       ((select count(*) from plans_revision) = 2) as ok;

-- Le parent lit le plan ; Paul ne lit rien ; le professeur sans suivi non plus.
set request.jwt.claim.sub = '39200000-0000-0000-0000-000000000039';
select 'TEST 345 le parent rattache lit le plan de son enfant' as test,
       ((select count(*) from plans_revision where termine_le is null) = 1) as ok;
set request.jwt.claim.sub = '39300000-0000-0000-0000-000000000039';
select 'TEST 346 un autre eleve ne lit rien' as test, ((select count(*) from plans_revision) = 0) as ok;
\set ON_ERROR_STOP off
select accepter_plan_revision('a5000000-0000-0000-0000-000000000001', array['A001'], 2);
\set ON_ERROR_STOP on
set request.jwt.claim.sub = '39400000-0000-0000-0000-000000000039';
\set ON_ERROR_STOP off
select accepter_plan_revision('a5000000-0000-0000-0000-000000000001', array['A001'], 2);
\set ON_ERROR_STOP on
select 'TEST 347 un professeur sans suivi ne lit ni n ecrit de plan' as test, ((select count(*) from plans_revision) = 0) as ok;

-- Ines arrete son plan.
set request.jwt.claim.sub = '39100000-0000-0000-0000-000000000039';
select terminer_plan_revision();
select 'TEST 348 l eleve arrete son plan' as test, ((select count(*) from plans_revision where termine_le is null) = 0) as ok;
reset role;

select 'TEST FIN 39 le fichier est alle jusqu au bout' as test, true as ok;
