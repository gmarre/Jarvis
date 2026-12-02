-- Huit ambiances (migration 0054) : les nouvelles se choisissent, Ocean
-- n'existe plus, une valeur inconnue reste refusee.
--
-- Comptes propres a ce fichier : eleve Lina (e1).

grant usage on schema public to authenticated, service_role;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('e4100000-0000-0000-0000-000000000001', 'lina.eleve@test.fr', '{"role":"eleve","prenom":"Lina"}');
reset role;

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'e4100000-0000-0000-0000-000000000001';
update profiles set theme = 'cahier' where id = 'e4100000-0000-0000-0000-000000000001';
reset role;
select 'TEST 370 une nouvelle ambiance (Cahier) se choisit' as test,
       ((select theme = 'cahier' from profiles where id = 'e4100000-0000-0000-0000-000000000001')) as ok;

set role authenticated;
set request.jwt.claim.sub = 'e4100000-0000-0000-0000-000000000001';
update profiles set theme = 'contraste' where id = 'e4100000-0000-0000-0000-000000000001';
update profiles set theme = 'ardoise' where id = 'e4100000-0000-0000-0000-000000000001';
update profiles set theme = 'lagon' where id = 'e4100000-0000-0000-0000-000000000001';
reset role;
select 'TEST 371 Contraste fort, Ardoise et Lagon aussi' as test,
       ((select theme = 'lagon' from profiles where id = 'e4100000-0000-0000-0000-000000000001')) as ok;

set role authenticated;
set request.jwt.claim.sub = 'e4100000-0000-0000-0000-000000000001';
\set ON_ERROR_STOP off
update profiles set theme = 'ocean' where id = 'e4100000-0000-0000-0000-000000000001';
update profiles set theme = 'fluo' where id = 'e4100000-0000-0000-0000-000000000001';
\set ON_ERROR_STOP on
reset role;
select 'TEST 372 Ocean, retiree, et une valeur inconnue sont refusees' as test,
       ((select theme = 'lagon' from profiles where id = 'e4100000-0000-0000-0000-000000000001')) as ok;

select 'TEST FIN 41 le fichier est alle jusqu au bout' as test, true as ok;
