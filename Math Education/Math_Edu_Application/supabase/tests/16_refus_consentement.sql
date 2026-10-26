-- Refus du consentement parental (migration 0026) : la colonne est protegee
-- du client, et seuls les comptes refuses depuis plus de 30 jours, toujours
-- sans accord, sont supprimes.
--
-- Comptes crees ici (e0a1, e0a2, e0a3), propres a ce fichier.

grant usage on schema public to authenticated, service_role;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('e0a10000-0000-0000-0000-000000000001', 'refus.ancien@test.fr', '{"role":"eleve","prenom":"Ancien"}'),
  ('e0a20000-0000-0000-0000-000000000002', 'refus.recent@test.fr', '{"role":"eleve","prenom":"Recent"}'),
  ('e0a30000-0000-0000-0000-000000000003', 'refus.puis.accord@test.fr', '{"role":"eleve","prenom":"Accord"}'),
  ('e0a40000-0000-0000-0000-000000000004', 'refus.quinze.ans@test.fr', '{"role":"eleve","prenom":"Quinze"}');

-- Refus il y a 31 jours ; refus d'hier ; refus ancien suivi d'un accord.
update profiles set consentement_refuse_le = now() - interval '31 days'
 where id = 'e0a10000-0000-0000-0000-000000000001';
update profiles set consentement_refuse_le = now() - interval '1 day'
 where id = 'e0a20000-0000-0000-0000-000000000002';
update profiles set consentement_refuse_le = now() - interval '40 days', consentement_parental_at = now()
 where id = 'e0a30000-0000-0000-0000-000000000003';
-- Refus il y a 40 jours, mais 15 ans depuis hier : plus de refus en vigueur.
update profiles set consentement_refuse_le = now() - interval '40 days',
                    date_naissance = (current_date - interval '15 years' - interval '1 day')::date
 where id = 'e0a40000-0000-0000-0000-000000000004';
reset role;

-- --- Le client ne retire pas son propre refus ----------------------------------------

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'e0a20000-0000-0000-0000-000000000002';
\set ON_ERROR_STOP off
update profiles set consentement_refuse_le = null where id = 'e0a20000-0000-0000-0000-000000000002';
\set ON_ERROR_STOP on
reset role;
select 'TEST 205 l eleve ne retire pas le refus de son parent' as test,
       ((select consentement_refuse_le from profiles where id = 'e0a20000-0000-0000-0000-000000000002') is not null) as ok;

-- Revue C2 (H1) : l adresse du parent est figee pendant le refus.
set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'e0a20000-0000-0000-0000-000000000002';
\set ON_ERROR_STOP off
update profiles set email_parent = 'moi.meme@test.fr' where id = 'e0a20000-0000-0000-0000-000000000002';
\set ON_ERROR_STOP on
reset role;
select 'TEST 216 l eleve bloque ne change pas l adresse de son parent' as test,
       ((select coalesce(email_parent, '') from profiles where id = 'e0a20000-0000-0000-0000-000000000002') <> 'moi.meme@test.fr') as ok;

-- Revue C2 (M1) : aucune ecriture pour le compte bloque, meme par le serveur.
\set ON_ERROR_STOP off
insert into exercise_attempts (user_id, exercise_id, skill_id, answer, is_correct)
values ('e0a20000-0000-0000-0000-000000000002', 'EX-A001-D-01', 'A001', '5', true);
\set ON_ERROR_STOP on
insert into exercise_attempts (user_id, exercise_id, skill_id, answer, is_correct)
values ('e0a30000-0000-0000-0000-000000000003', 'EX-A001-D-01', 'A001', '5', true);
select 'TEST 217 rien d ecrit pour le compte bloque, l accord ulterieur rouvre' as test,
       ((select count(*) from exercise_attempts where user_id = 'e0a20000-0000-0000-0000-000000000002') = 0
        and (select count(*) from exercise_attempts where user_id = 'e0a30000-0000-0000-0000-000000000003') = 1) as ok;

\echo '--- Un client n appelle pas la suppression ---'
set role authenticated;
\set ON_ERROR_STOP off
select supprimer_comptes_refuses();
\set ON_ERROR_STOP on
reset role;

-- --- Suppression a 30 jours ------------------------------------------------------------

select 'TEST 206 un seul compte supprime : refuse depuis plus de 30 jours, sans accord' as test,
       (supprimer_comptes_refuses() = 1) as ok;
select 'TEST 207 le compte refuse depuis 31 jours a disparu, profil compris' as test,
       ((select count(*) from auth.users where id = 'e0a10000-0000-0000-0000-000000000001') = 0
        and (select count(*) from profiles where id = 'e0a10000-0000-0000-0000-000000000001') = 0) as ok;
select 'TEST 208 le refus d hier et le refus suivi d un accord restent' as test,
       ((select count(*) from profiles where id in ('e0a20000-0000-0000-0000-000000000002',
                                                     'e0a30000-0000-0000-0000-000000000003')) = 2) as ok;
select 'TEST 218 a 15 ans, le compte refuse n est ni supprime ni bloque' as test,
       ((select count(*) from profiles where id = 'e0a40000-0000-0000-0000-000000000004') = 1) as ok;
insert into exercise_attempts (user_id, exercise_id, skill_id, answer, is_correct)
values ('e0a40000-0000-0000-0000-000000000004', 'EX-A001-D-01', 'A001', '5', true);

select 'TEST FIN 16 le fichier est alle jusqu au bout' as test, true as ok;
