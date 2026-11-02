-- Nom affiche d'un professeur (migration 0035) : il suit le prenom et le nom
-- du profil, sauf s'il a ete choisi a la main.
--
-- Depend de 01 (Marc 1111 professeur, nom_court « M. Marc » pose a la main).

grant usage on schema public to authenticated, service_role;

-- Le nom affiche choisi a la main (« M. Marc ») n'est pas ecrase.
set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
update profiles set nom = 'Bernard' where id = '11111111-1111-1111-1111-111111111111';
reset role;
select 'TEST 249 un nom affiche choisi a la main n est pas ecrase' as test,
       ((select nom_court from teachers where id = '11111111-1111-1111-1111-111111111111') = 'M. Marc') as ok;

-- Revenu a la valeur par defaut, il suit ensuite le nom.
update teachers set nom_court = 'Marc B.' where id = '11111111-1111-1111-1111-111111111111';
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
update profiles set nom = 'Durand' where id = '11111111-1111-1111-1111-111111111111';
reset role;
select 'TEST 250 le nom affiche par defaut suit le nom de famille' as test,
       ((select nom_court from teachers where id = '11111111-1111-1111-1111-111111111111') = 'Marc D.') as ok;

select 'TEST FIN 22 le fichier est alle jusqu au bout' as test, true as ok;
