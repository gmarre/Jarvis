-- Mentorat, formule A (migration 0050, M1).
--
-- Comptes propres a ce fichier : mentor Theo (d1, verifie), prof non verifie
-- Ugo (d2), eleve de 12 ans Lou (d3), eleve de 16 ans Max (d4), parent de Lou
-- (d5), eleve de 13 ans Ana (d6), un autre eleve Zia (d7).

grant usage on schema public to authenticated, service_role;
-- Un fichier precedent ouvre toutes les tables en ecriture : on remet les droits
-- de la migration, ceux de la base en ligne.
revoke all on mentorats, mentorat_objectifs, mentorat_semaines, mentorat_bilans from authenticated;
grant select on mentorats, mentorat_objectifs, mentorat_semaines, mentorat_bilans to authenticated;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('d1000000-0000-0000-0000-000000000001', 'theo.prof@test.fr', '{"role":"prof","prenom":"Theo"}'),
  ('d2000000-0000-0000-0000-000000000002', 'ugo.prof@test.fr', '{"role":"prof","prenom":"Ugo"}'),
  ('d3000000-0000-0000-0000-000000000003', 'lou.eleve@test.fr', '{"role":"eleve","prenom":"Lou"}'),
  ('d4000000-0000-0000-0000-000000000004', 'max.eleve@test.fr', '{"role":"eleve","prenom":"Max"}'),
  ('d5000000-0000-0000-0000-000000000005', 'parent.lou@test.fr', '{"role":"parent","prenom":"Rose"}'),
  ('d6000000-0000-0000-0000-000000000006', 'ana.eleve@test.fr', '{"role":"eleve","prenom":"Ana"}'),
  ('d7000000-0000-0000-0000-000000000007', 'zia.eleve@test.fr', '{"role":"eleve","prenom":"Zia"}');
update profiles set date_naissance = current_date - interval '12 years' where id = 'd3000000-0000-0000-0000-000000000003';
update profiles set date_naissance = current_date - interval '16 years' where id = 'd4000000-0000-0000-0000-000000000004';
update profiles set date_naissance = current_date - interval '13 years' where id = 'd6000000-0000-0000-0000-000000000006';
insert into teachers (id, nom_court) values ('d1000000-0000-0000-0000-000000000001', 'M. Theo')
on conflict (id) do update set nom_court = excluded.nom_court;
update teachers set verifie_le = now() where id = 'd1000000-0000-0000-0000-000000000001';
insert into teachers (id, nom_court) values ('d2000000-0000-0000-0000-000000000002', 'M. Ugo')
on conflict (id) do update set nom_court = excluded.nom_court;
insert into suivis (id, prof_id, eleve_id, etat, accepte_le) values
  ('5d000000-0000-0000-0000-000000000003', 'd1000000-0000-0000-0000-000000000001', 'd3000000-0000-0000-0000-000000000003', 'actif', now()),
  ('5d000000-0000-0000-0000-000000000004', 'd1000000-0000-0000-0000-000000000001', 'd4000000-0000-0000-0000-000000000004', 'actif', now()),
  ('5d000000-0000-0000-0000-000000000006', 'd1000000-0000-0000-0000-000000000001', 'd6000000-0000-0000-0000-000000000006', 'actif', now()),
  ('5d000000-0000-0000-0000-000000000002', 'd2000000-0000-0000-0000-000000000002', 'd7000000-0000-0000-0000-000000000007', 'actif', now());
insert into parent_links (eleve_id, parent_id, email_parent, token_hash, expire_le, confirme_le) values
  ('d3000000-0000-0000-0000-000000000003', 'd5000000-0000-0000-0000-000000000005', 'parent.lou@test.fr',
   'h-lou-0050', now() + interval '7 days', now());
reset role;

set role authenticated;
set request.jwt.claim.role = 'authenticated';

-- --- Proposer -------------------------------------------------------------------------------

set request.jwt.claim.sub = 'd1000000-0000-0000-0000-000000000001';
select proposer_mentorat('5d000000-0000-0000-0000-000000000003', array['Les fractions egales', 'La division posee']);
select proposer_mentorat('5d000000-0000-0000-0000-000000000004', array['Le calcul litteral']);
\set ON_ERROR_STOP off
-- Un troisieme eleve : au-dela de deux par mentor.
select proposer_mentorat('5d000000-0000-0000-0000-000000000006', array['Les aires']);
-- Le meme eleve deux fois.
select proposer_mentorat('5d000000-0000-0000-0000-000000000003', array['Encore']);
\set ON_ERROR_STOP on
select 'TEST 329 le mentor propose a deux eleves suivis, pas trois, pas deux fois le meme' as test,
       ((select count(*) from mentorats) = 2
        and (select count(*) from mentorat_objectifs) = 3) as ok;

set request.jwt.claim.sub = 'd2000000-0000-0000-0000-000000000002';
\set ON_ERROR_STOP off
select proposer_mentorat('5d000000-0000-0000-0000-000000000002', array['Les aires']);
\set ON_ERROR_STOP on
reset role;
select 'TEST 330 un professeur non verifie ne propose pas de mentorat' as test,
       ((select count(*) from mentorats where prof_id = 'd2000000-0000-0000-0000-000000000002') = 0
        -- D'autres fichiers posent aussi des mentorats depuis 0053 : on ne compte que ceux du mentor d1.
        and (select count(*) from mentorats where prof_id = 'd1000000-0000-0000-0000-000000000001') = 2) as ok;
set role authenticated;
set request.jwt.claim.role = 'authenticated';

-- --- Accepter : le parent avant 15 ans, l'eleve ensuite --------------------------------------

set request.jwt.claim.sub = 'd3000000-0000-0000-0000-000000000003';
\set ON_ERROR_STOP off
select repondre_mentorat((select id from mentorats where eleve_id = 'd3000000-0000-0000-0000-000000000003'), true);
\set ON_ERROR_STOP on
select 'TEST 331 a 12 ans, l eleve n accepte pas lui-meme' as test,
       ((select etat from mentorats where eleve_id = 'd3000000-0000-0000-0000-000000000003') = 'propose') as ok;

set request.jwt.claim.sub = 'd5000000-0000-0000-0000-000000000005';
select repondre_mentorat((select id from mentorats where eleve_id = 'd3000000-0000-0000-0000-000000000003'), true);
select 'TEST 332 le parent accepte : le mentorat commence aujourd hui' as test,
       ((select etat from mentorats where eleve_id = 'd3000000-0000-0000-0000-000000000003') = 'actif'
        and (select debut from mentorats where eleve_id = 'd3000000-0000-0000-0000-000000000003') = current_date
        and semaine_du_mentorat((select id from mentorats where eleve_id = 'd3000000-0000-0000-0000-000000000003')) = 1) as ok;

set request.jwt.claim.sub = 'd4000000-0000-0000-0000-000000000004';
select repondre_mentorat((select id from mentorats where eleve_id = 'd4000000-0000-0000-0000-000000000004'), true);
select 'TEST 333 a 16 ans, l eleve accepte lui-meme' as test,
       ((select etat from mentorats where eleve_id = 'd4000000-0000-0000-0000-000000000004') = 'actif') as ok;

-- --- La semaine -------------------------------------------------------------------------------

set request.jwt.claim.sub = 'd3000000-0000-0000-0000-000000000003';
select ecrire_point_mentorat((select id from mentorats where eleve_id = 'd3000000-0000-0000-0000-000000000003'), 'J ai fait les exercices de C006, la bande unite me bloque.');
\set ON_ERROR_STOP off
insert into mentorat_semaines (mentorat_id, semaine, point) values ((select id from mentorats limit 1), 2, 'Triche');
update mentorats set etat = 'termine';
\set ON_ERROR_STOP on
select 'TEST 334 l eleve ecrit son point par la fonction, jamais directement' as test,
       ((select count(*) from mentorat_semaines) = 1
        and (select etat from mentorats where eleve_id = 'd3000000-0000-0000-0000-000000000003') = 'actif') as ok;

set request.jwt.claim.sub = 'd1000000-0000-0000-0000-000000000001';
select repondre_point_mentorat((select id from mentorats where eleve_id = 'd3000000-0000-0000-0000-000000000003'), 1, 'Regarde la carte en image, puis refais E-03.');
\set ON_ERROR_STOP off
select ecrire_point_mentorat((select id from mentorats where eleve_id = 'd3000000-0000-0000-0000-000000000003'), 'Le mentor ne peut pas');
-- Bilan de la semaine 3 trop tot.
select ecrire_bilan_mentorat((select id from mentorats where eleve_id = 'd3000000-0000-0000-0000-000000000003'), 3, 'Trop tot');
\set ON_ERROR_STOP on
select 'TEST 335 le mentor repond ; il n ecrit ni le point de l eleve ni un bilan avant la semaine 3' as test,
       ((select reponse from mentorat_semaines) = 'Regarde la carte en image, puis refais E-03.'
        and (select count(*) from mentorat_bilans) = 0) as ok;

-- Trois semaines plus tard (date de debut reculee en proprietaire).
reset role;
update mentorats set debut = current_date - 15 where eleve_id = 'd3000000-0000-0000-0000-000000000003';
set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'd1000000-0000-0000-0000-000000000001';
select ecrire_bilan_mentorat((select id from mentorats where eleve_id = 'd3000000-0000-0000-0000-000000000003'), 3, 'Fractions egales acquises ; la division reste a travailler.');
select 'TEST 336 en semaine 3, le mentor ecrit le premier bilan' as test,
       ((select count(*) from mentorat_bilans) = 1
        and semaine_du_mentorat((select id from mentorats where eleve_id = 'd3000000-0000-0000-0000-000000000003')) = 3) as ok;

-- --- Lecture ------------------------------------------------------------------------------------

set request.jwt.claim.sub = 'd5000000-0000-0000-0000-000000000005';
select 'TEST 337 le parent lit le mentorat de son enfant : objectifs, point, reponse, bilan' as test,
       ((select count(*) from mentorats) = 1 and (select count(*) from mentorat_objectifs) = 2
        and (select count(*) from mentorat_semaines) = 1 and (select count(*) from mentorat_bilans) = 1) as ok;

set request.jwt.claim.sub = 'd7000000-0000-0000-0000-000000000007';
select 'TEST 338 un autre eleve ne lit rien' as test,
       ((select count(*) from mentorats) = 0 and (select count(*) from mentorat_bilans) = 0) as ok;

-- --- Arreter ------------------------------------------------------------------------------------

set request.jwt.claim.sub = 'd4000000-0000-0000-0000-000000000004';
select terminer_mentorat((select id from mentorats where eleve_id = 'd4000000-0000-0000-0000-000000000004'));
set request.jwt.claim.sub = 'd1000000-0000-0000-0000-000000000001';
select proposer_mentorat('5d000000-0000-0000-0000-000000000006', array['Les aires']);
select 'TEST 339 l eleve arrete quand il veut ; la place libre sert a un autre eleve' as test,
       ((select etat from mentorats where eleve_id = 'd4000000-0000-0000-0000-000000000004') = 'termine'
        and (select etat from mentorats where eleve_id = 'd6000000-0000-0000-0000-000000000006') = 'propose') as ok;
reset role;

select 'TEST FIN 37 le fichier est alle jusqu au bout' as test, true as ok;
