-- Sujets assembles (migration 0047, decision D5) : le passage garde d'ou vient
-- chaque exercice ; seule la fonction l'ecrit, l'eleve le relit, un autre non.
--
-- Depend de 01 pour les comptes (Lea 2222, et 3333).

grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;

-- Le fichier 32 a laisse un passage a Lea : on repart d'une table vide pour
-- que les comptes ci-dessous ne dependent que de ce fichier.
delete from sujet_attempts;

-- Le serveur ecrit un passage assemble (en proprietaire, comme le fichier 32 :
-- `rendre-sujet` ecrit avec la cle de service, qui passe la RLS).
insert into sujet_attempts (user_id, sujet_id, mode, points_corriges, total_corriges, composition)
values ('22222222-2222-2222-2222-222222222222', 'TB-DNB-2018-MET-06-1', 'epreuve', 40, 98,
        '{"ex1": "TB-DNB-2018-MET-06-3", "ex2": "TB-DNB-2018-MET-06-1"}');

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

select 'TEST 314 l eleve relit la composition de son sujet assemble' as test,
       ((select composition->>'ex1' from sujet_attempts where sujet_id = 'TB-DNB-2018-MET-06-1')
        = 'TB-DNB-2018-MET-06-3') as ok;

\echo '--- Le client ne change pas la composition de son passage ---'
\set ON_ERROR_STOP off
update sujet_attempts set composition = '{"ex1": "TB-DNB-2018-MET-06-2"}'
where sujet_id = 'TB-DNB-2018-MET-06-1';
insert into sujet_attempts (user_id, sujet_id, mode, points_corriges, total_corriges, composition)
values ('22222222-2222-2222-2222-222222222222', 'TB-DNB-2018-MET-06-2', 'epreuve', 98, 98, '{"ex1": "TB-DNB-2018-MET-06-2"}');
\set ON_ERROR_STOP on

select 'TEST 315 la composition reste celle ecrite par le serveur' as test,
       ((select count(*) from sujet_attempts) = 1
        and (select composition->>'ex1' from sujet_attempts) = 'TB-DNB-2018-MET-06-3') as ok;

set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'TEST 316 un autre eleve ne voit ni le passage ni sa composition' as test,
       ((select count(*) from sujet_attempts) = 0) as ok;
reset role;

\echo '--- Une composition qui n est pas un objet, ou en mode guide : refusee ---'
\set ON_ERROR_STOP off
insert into sujet_attempts (user_id, sujet_id, mode, points_corriges, total_corriges, composition)
values ('22222222-2222-2222-2222-222222222222', 'TB-DNB-2018-MET-06-1', 'epreuve', 1, 3, '["TB-DNB-2018-MET-06-2"]');
insert into sujet_attempts (user_id, sujet_id, mode, exercice, points_corriges, total_corriges, composition)
values ('22222222-2222-2222-2222-222222222222', 'TB-DNB-2018-MET-06-1', 'guide', 'ex1', 1, 3, '{"ex1": "TB-DNB-2018-MET-06-2"}');
\set ON_ERROR_STOP on
-- Un sujet servi tel quel garde une composition nulle, comme avant 0047.
insert into sujet_attempts (user_id, sujet_id, mode, exercice, points_corriges, total_corriges)
values ('22222222-2222-2222-2222-222222222222', 'TB-DNB-2018-MET-06-2', 'guide', 'ex1', 1, 3);

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select 'TEST 317 seules une composition objet en epreuve, ou nulle, sont acceptees' as test,
       ((select count(*) from sujet_attempts) = 2
        and (select count(*) from sujet_attempts where composition is null) = 1
        and (select count(*) from sujet_attempts where jsonb_typeof(composition) = 'object' and mode = 'epreuve') = 1) as ok;
reset role;

select 'TEST FIN 34 le fichier est alle jusqu au bout' as test, true as ok;
