-- Photo du professeur et secret du Cron (migration 0028).
--
-- Depend de 01 (Marc 1111 professeur, Lea 2222 eleve).

grant usage on schema public to authenticated, service_role;
grant select, update on teachers to authenticated;

-- --- Photo : chacun son dossier, professeurs seulement ----------------------------------

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
insert into storage.objects (bucket_id, name)
values ('photos-profs', '11111111-1111-1111-1111-111111111111/1761480000000.jpg');

\echo '--- Un professeur n ecrit pas dans le dossier d un autre ---'
\set ON_ERROR_STOP off
insert into storage.objects (bucket_id, name)
values ('photos-profs', '22222222-2222-2222-2222-222222222222/1761480000000.jpg');
\set ON_ERROR_STOP on

update teachers set photo_attente = '11111111-1111-1111-1111-111111111111/1761480000000.jpg'
 where id = '11111111-1111-1111-1111-111111111111';

\echo '--- Le chemin de la photo pointe dans son propre dossier ---'
\set ON_ERROR_STOP off
update teachers set photo_attente = '22222222-2222-2222-2222-222222222222/1761480000000.jpg'
 where id = '11111111-1111-1111-1111-111111111111';
update teachers set photo_attente = '11111111-1111-1111-1111-111111111111/../autre.jpg'
 where id = '11111111-1111-1111-1111-111111111111';
\set ON_ERROR_STOP on
reset role;

select 'TEST 219 le professeur depose sa photo dans son dossier, pas ailleurs' as test,
       ((select count(*) from storage.objects where bucket_id = 'photos-profs') = 1
        and (select photo_attente from teachers where id = '11111111-1111-1111-1111-111111111111')
            = '11111111-1111-1111-1111-111111111111/1761480000000.jpg') as ok;

\echo '--- Un eleve ne depose pas de photo, meme dans son dossier ---'
set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
\set ON_ERROR_STOP off
insert into storage.objects (bucket_id, name)
values ('photos-profs', '22222222-2222-2222-2222-222222222222/1761480000000.jpg');
\set ON_ERROR_STOP on
-- Ni ne supprime celle du professeur.
delete from storage.objects where bucket_id = 'photos-profs';
reset role;

select 'TEST 220 un eleve ne depose ni ne supprime de photo' as test,
       ((select count(*) from storage.objects where bucket_id = 'photos-profs') = 1) as ok;

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
delete from storage.objects where bucket_id = 'photos-profs';
reset role;
select 'TEST 221 le professeur supprime son ancienne photo' as test,
       ((select count(*) from storage.objects where bucket_id = 'photos-profs') = 0) as ok;

-- --- Secret du Cron --------------------------------------------------------------------

insert into vault.secrets (name, secret)
values ('rappels_cron_secret', repeat('a1b2c3d4', 8));

set role service_role;
set request.jwt.claim.role = 'service_role';
select 'TEST 222 le bon secret passe, un autre non' as test,
       (verifier_secret_cron(repeat('a1b2c3d4', 8))
        and not verifier_secret_cron(repeat('a1b2c3d4', 7))
        and not verifier_secret_cron(null)) as ok;
reset role;

update vault.secrets set secret = 'court' where name = 'rappels_cron_secret';
set role service_role;
select 'TEST 223 un secret de moins de 32 caracteres ne vaut rien' as test,
       (not verifier_secret_cron('court')) as ok;
reset role;

select 'TEST 224 ni un client ni un visiteur n appellent la verification du secret' as test,
       (not has_function_privilege('authenticated', 'verifier_secret_cron(text)', 'execute')
        and not has_function_privilege('anon', 'verifier_secret_cron(text)', 'execute')) as ok;

select 'TEST FIN 18 le fichier est alle jusqu au bout' as test, true as ok;
