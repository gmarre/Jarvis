-- Ville du professeur (migration 0042) : il l'ecrit, un eleve la lit, un
-- autre ne la change pas.
--
-- Comptes propres a ce fichier : professeur Paul (f1), eleve Lina (f2).

grant usage on schema public to authenticated, service_role;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('f9000000-0000-0000-0000-000000000001', 'paul.prof@test.fr', '{"role":"prof","prenom":"Paul"}'),
  ('f9000000-0000-0000-0000-000000000002', 'lina.eleve@test.fr', '{"role":"eleve","prenom":"Lina"}');
update teachers set verifie_le = now() where id = 'f9000000-0000-0000-0000-000000000001';
reset role;

select 'TEST 289 sans saisie, la ville est vide' as test,
       ((select ville = '' from teachers where id = 'f9000000-0000-0000-0000-000000000001')) as ok;

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'f9000000-0000-0000-0000-000000000001';
update teachers set ville = 'Bordeaux' where id = 'f9000000-0000-0000-0000-000000000001';
\set ON_ERROR_STOP off
update teachers set ville = '<b>Lyon</b>' where id = 'f9000000-0000-0000-0000-000000000001';
update teachers set ville = repeat('x', 61) where id = 'f9000000-0000-0000-0000-000000000001';
\set ON_ERROR_STOP on
reset role;
select 'TEST 290 le professeur ecrit sa ville, sans balise ni texte trop long' as test,
       ((select ville = 'Bordeaux' from teachers where id = 'f9000000-0000-0000-0000-000000000001')) as ok;

set role authenticated;
set request.jwt.claim.sub = 'f9000000-0000-0000-0000-000000000002';
update teachers set ville = 'Paris' where id = 'f9000000-0000-0000-0000-000000000001';
create temp table vue_eleve as select ville from teachers where id = 'f9000000-0000-0000-0000-000000000001';
reset role;
select 'TEST 291 un eleve lit la ville et ne la change pas' as test,
       ((select ville = 'Bordeaux' from vue_eleve) and (select ville = 'Bordeaux' from teachers where id = 'f9000000-0000-0000-0000-000000000001')) as ok;

select 'TEST FIN 29 le fichier est alle jusqu au bout' as test, true as ok;
