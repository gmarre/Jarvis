-- Corrections de la revue de securite du sprint C3 (migration 0030).
--
-- Depend de 01 (Marc 1111 professeur, verifie en 02 ; Lea 2222 eleve) et de
-- 19 (contenu MM-A-01). Compte cree ici : un professeur non verifie (e0c3).

grant usage on schema public to authenticated, service_role;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('e0c30000-0000-0000-0000-000000000001', 'prof.non.verifie@test.fr', '{"role":"prof","prenom":"Nouveau"}');
reset role;
insert into availability_slots (id, prof_id, start_at, duree_min, capacite) values
  ('c0300000-0000-0000-0000-000000000001', 'e0c30000-0000-0000-0000-000000000001', now() + interval '5 minutes', 90, 3);

-- --- Un eleve ne se fait pas professeur ----------------------------------------------

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
\echo '--- Un eleve ne cree pas de ligne teachers ---'
\set ON_ERROR_STOP off
insert into teachers (id, nom_court) values ('22222222-2222-2222-2222-222222222222', 'Pirate');
\set ON_ERROR_STOP on
reset role;
select 'TEST 232 un eleve ne se cree pas de profil de professeur' as test,
       ((select count(*) from teachers where id = '22222222-2222-2222-2222-222222222222') = 0) as ok;

-- --- Depot de photos : nom impose, 3 fichiers au plus ---------------------------------

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
\echo '--- Un nom libre est refuse ---'
\set ON_ERROR_STOP off
insert into storage.objects (bucket_id, name)
values ('photos-profs', '11111111-1111-1111-1111-111111111111/page.html');
insert into storage.objects (bucket_id, name)
values ('photos-profs', '11111111-1111-1111-1111-111111111111/sous/1.jpg');
\set ON_ERROR_STOP on
insert into storage.objects (bucket_id, name) values
  ('photos-profs', '11111111-1111-1111-1111-111111111111/1.jpg'),
  ('photos-profs', '11111111-1111-1111-1111-111111111111/2.jpg'),
  ('photos-profs', '11111111-1111-1111-1111-111111111111/3.jpg');
\echo '--- Un quatrieme fichier est refuse ---'
\set ON_ERROR_STOP off
insert into storage.objects (bucket_id, name)
values ('photos-profs', '11111111-1111-1111-1111-111111111111/4.jpg');
\set ON_ERROR_STOP on
reset role;
select 'TEST 233 seuls des noms en chiffres .jpg, et 3 fichiers au plus' as test,
       ((select count(*) from storage.objects where bucket_id = 'photos-profs') = 3) as ok;
delete from storage.objects where bucket_id = 'photos-profs';

-- --- Seance : professeur verifie seulement ---------------------------------------------

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'e0c30000-0000-0000-0000-000000000001';
\echo '--- Un professeur non verifie ne pousse rien ---'
\set ON_ERROR_STOP off
select pousser_en_seance('c0300000-0000-0000-0000-000000000001', 'carte', 'MM-A-01');
\set ON_ERROR_STOP on
reset role;
select 'TEST 234 un professeur non verifie ne pousse rien en seance' as test,
       ((select count(*) from seances_direct where slot_id = 'c0300000-0000-0000-0000-000000000001') = 0) as ok;

-- --- Photo validee par l'administrateur (0031) -----------------------------------------

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
update teachers set photo_attente = '11111111-1111-1111-1111-111111111111/5.jpg',
                    photo_chemin = '11111111-1111-1111-1111-111111111111/5.jpg'
 where id = '11111111-1111-1111-1111-111111111111';
reset role;
select 'TEST 235 le professeur propose une photo, il ne la valide pas lui-meme' as test,
       ((select photo_attente from teachers where id = '11111111-1111-1111-1111-111111111111')
          = '11111111-1111-1111-1111-111111111111/5.jpg'
        and (select photo_chemin from teachers where id = '11111111-1111-1111-1111-111111111111') is null) as ok;

-- L'administrateur valide (SQL Editor, hors session : pas de role authenticated
-- dans le JWT) ; le professeur peut la retirer.
set request.jwt.claim.role = 'service_role';
update teachers set photo_chemin = photo_attente, photo_attente = null
 where id = '11111111-1111-1111-1111-111111111111';
select 'TEST 236a l administrateur valide la photo' as test,
       ((select photo_chemin from teachers where id = '11111111-1111-1111-1111-111111111111')
          = '11111111-1111-1111-1111-111111111111/5.jpg') is true as ok;
set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
update teachers set photo_chemin = null where id = '11111111-1111-1111-1111-111111111111';
reset role;
select 'TEST 236 validee par l administrateur, retiree par le professeur' as test,
       ((select photo_chemin from teachers where id = '11111111-1111-1111-1111-111111111111') is null) as ok;

-- --- Pas d'inscription a un cours commence (0032) ----------------------------------------

insert into availability_slots (id, prof_id, start_at, duree_min, capacite) values
  ('c0320000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', now() - interval '10 minutes', 90, 3);
set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
\echo '--- Inscription a un cours commence ---'
\set ON_ERROR_STOP off
insert into bookings (slot_id, eleve_id)
values ('c0320000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222');
\set ON_ERROR_STOP on
reset role;
select 'TEST 237 on ne s inscrit pas a un cours deja commence' as test,
       ((select count(*) from bookings where slot_id = 'c0320000-0000-0000-0000-000000000001') = 0) as ok;

select 'TEST FIN 20 le fichier est alle jusqu au bout' as test, true as ok;
