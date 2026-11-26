-- Compte rendu de cours et devoirs d'entrainement (migration 0049, R9 P3 et P4).
--
-- Comptes propres a ce fichier : prof Remi (c1), autre prof Sam (c2), eleve
-- inscrite Ines (c3), eleve non inscrit Tao (c4), parent d'Ines (c5).

grant usage on schema public to authenticated, service_role;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('c1000000-0000-0000-0000-000000000001', 'remi.prof@test.fr', '{"role":"prof","prenom":"Remi"}'),
  ('c2000000-0000-0000-0000-000000000002', 'sam.prof@test.fr', '{"role":"prof","prenom":"Sam"}'),
  ('c3000000-0000-0000-0000-000000000003', 'ines.eleve@test.fr', '{"role":"eleve","prenom":"Ines"}'),
  ('c4000000-0000-0000-0000-000000000004', 'tao.eleve@test.fr', '{"role":"eleve","prenom":"Tao"}'),
  ('c5000000-0000-0000-0000-000000000005', 'parent.ines@test.fr', '{"role":"parent","prenom":"Lina"}');
insert into teachers (id, nom_court) values ('c1000000-0000-0000-0000-000000000001', 'M. Remi')
on conflict (id) do update set nom_court = excluded.nom_court;
update teachers set verifie_le = now() where id = 'c1000000-0000-0000-0000-000000000001';
-- Un cours deja commence (inscription faite avant), un cours a venir.
insert into availability_slots (id, prof_id, start_at, capacite) values
  ('cc000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', now() + interval '1 day', 3),
  ('cc000000-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000001', now() + interval '3 days', 3);
insert into bookings (slot_id, eleve_id) values
  ('cc000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-000000000003'),
  ('cc000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000003');
update availability_slots set start_at = now() - interval '2 hours' where id = 'cc000000-0000-0000-0000-000000000001';
insert into parent_links (eleve_id, parent_id, email_parent, token_hash, expire_le, confirme_le) values
  ('c3000000-0000-0000-0000-000000000003', 'c5000000-0000-0000-0000-000000000005', 'parent.ines@test.fr',
   'h-ines-0049', now() + interval '7 days', now());
insert into suivis (prof_id, eleve_id, etat, accepte_le) values
  ('c1000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-000000000003', 'actif', now());

-- 0053 : messages, devoirs, objectifs et progression passent par un mentorat actif.
insert into mentorats (suivi_id, prof_id, eleve_id, etat, debut, accepte_le)
select id, prof_id, eleve_id, 'actif', current_date, now() from suivis
where prof_id = 'c1000000-0000-0000-0000-000000000001' and eleve_id = 'c3000000-0000-0000-0000-000000000003';
reset role;

-- --- P3 : le professeur du creneau ------------------------------------------------------

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'c1000000-0000-0000-0000-000000000001';
insert into comptes_rendus (slot_id, prof_id, travaille, a_revoir, devoir)
values ('cc000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001',
        'Fractions egales sur la bande unite.', 'Simplifier une fraction.', 'Trois exercices de C006.');
\set ON_ERROR_STOP off
-- Pas avant le cours, pas vide.
insert into comptes_rendus (slot_id, prof_id, travaille)
values ('cc000000-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000001', 'Trop tot');
update comptes_rendus set travaille = '   ' where slot_id = 'cc000000-0000-0000-0000-000000000001';
\set ON_ERROR_STOP on
select 'TEST 319 le professeur ecrit le compte rendu d un cours commence, jamais avant ni vide' as test,
       ((select count(*) from comptes_rendus) = 1
        and (select travaille from comptes_rendus) = 'Fractions egales sur la bande unite.') as ok;

update comptes_rendus set a_revoir = 'Simplifier, puis comparer.', cree_le = now() - interval '9 days'
where slot_id = 'cc000000-0000-0000-0000-000000000001';
select 'TEST 320 une modification date modifie_le, sans toucher cree_le' as test,
       ((select a_revoir from comptes_rendus) = 'Simplifier, puis comparer.'
        and (select cree_le > now() - interval '1 hour' from comptes_rendus)
        and (select modifie_le >= cree_le from comptes_rendus)) as ok;

-- --- Les autres --------------------------------------------------------------------------

set request.jwt.claim.sub = 'c3000000-0000-0000-0000-000000000003';
update comptes_rendus set travaille = 'Rien';
\set ON_ERROR_STOP off
insert into comptes_rendus (slot_id, prof_id, travaille)
values ('cc000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000003', 'Faux');
\set ON_ERROR_STOP on
select 'TEST 321 l inscrite lit le compte rendu, ne l ecrit ni ne le modifie' as test,
       ((select count(*) from comptes_rendus) = 1
        and (select travaille from comptes_rendus) = 'Fractions egales sur la bande unite.') as ok;

set request.jwt.claim.sub = 'c5000000-0000-0000-0000-000000000005';
select 'TEST 322 le parent d une inscrite lit le compte rendu' as test,
       ((select count(*) from comptes_rendus) = 1) as ok;

set request.jwt.claim.sub = 'c4000000-0000-0000-0000-000000000004';
select 'TEST 323 un eleve non inscrit ne lit rien' as test, ((select count(*) from comptes_rendus) = 0) as ok;

set request.jwt.claim.sub = 'c2000000-0000-0000-0000-000000000002';
delete from comptes_rendus;
select 'TEST 324 un autre professeur ne lit ni ne retire rien' as test,
       ((select count(*) from comptes_rendus) = 0) as ok;
reset role;
select 'TEST 325 le compte rendu est toujours la apres la tentative de retrait' as test,
       ((select count(*) from comptes_rendus) = 1) as ok;

-- --- P4 : devoirs d'entrainement ---------------------------------------------------------

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'c1000000-0000-0000-0000-000000000001';
insert into devoirs (prof_id, eleve_id, sujet_id, echeance)
values ('c1000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-000000000003', 'DB-5E-C', current_date + 7);
insert into devoirs (prof_id, eleve_id, sujet_id, exercice, echeance)
values ('c1000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-000000000003', 'TB-BANQUE-2025-MET', 'ex2', current_date + 7);
insert into devoirs (prof_id, eleve_id, skill_id, echeance)
values ('c1000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-000000000003', 'C006', current_date + 7);
select 'TEST 326 un devoir peut etre une competence, un sujet ou un probleme de la banque' as test,
       ((select count(*) from devoirs where eleve_id = 'c3000000-0000-0000-0000-000000000003') = 3) as ok;

\set ON_ERROR_STOP off
-- Ni les deux cibles, ni aucune, ni un identifiant mal forme, ni le meme sujet deux fois.
insert into devoirs (prof_id, eleve_id, skill_id, sujet_id, echeance)
values ('c1000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-000000000003', 'C007', 'DB-5E-D', current_date + 7);
insert into devoirs (prof_id, eleve_id, echeance)
values ('c1000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-000000000003', current_date + 7);
insert into devoirs (prof_id, eleve_id, sujet_id, echeance)
values ('c1000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-000000000003', 'db 5e; drop', current_date + 7);
insert into devoirs (prof_id, eleve_id, sujet_id, echeance)
values ('c1000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-000000000003', 'DB-5E-C', current_date + 9);
-- Pas pour un eleve non suivi.
insert into devoirs (prof_id, eleve_id, sujet_id, echeance)
values ('c1000000-0000-0000-0000-000000000001', 'c4000000-0000-0000-0000-000000000004', 'DB-5E-C', current_date + 7);
\set ON_ERROR_STOP on
select 'TEST 327 une cible et une seule, bien formee, une fois, a un eleve suivi' as test,
       ((select count(*) from devoirs where prof_id = 'c1000000-0000-0000-0000-000000000001') = 3) as ok;

set request.jwt.claim.sub = 'c5000000-0000-0000-0000-000000000005';
select 'TEST 328 le parent lit les devoirs d entrainement' as test,
       ((select count(*) from devoirs where sujet_id is not null) = 2) as ok;
reset role;

select 'TEST FIN 36 le fichier est alle jusqu au bout' as test, true as ok;
