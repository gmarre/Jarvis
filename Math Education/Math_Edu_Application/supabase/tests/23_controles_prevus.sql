-- Controles prevus (migration 0036) : l'eleve les ecrit, son parent et le
-- professeur qui le suit activement les lisent, personne d'autre.
--
-- Comptes propres a ce fichier : eleve Zoe (c1), autre eleve Max (c2), parent
-- de Zoe (c3), prof qui suit Zoe (c4), autre prof (c5), eleve au consentement
-- refuse (c6).

grant usage on schema public to authenticated, service_role;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('c6000000-0000-0000-0000-000000000001', 'zoe.eleve@test.fr', '{"role":"eleve","prenom":"Zoe"}'),
  ('c6000000-0000-0000-0000-000000000002', 'max.eleve@test.fr', '{"role":"eleve","prenom":"Max"}'),
  ('c6000000-0000-0000-0000-000000000003', 'parent.zoe@test.fr', '{"role":"parent","prenom":"Lou"}'),
  ('c6000000-0000-0000-0000-000000000004', 'suit.zoe@test.fr', '{"role":"prof","prenom":"Remi"}'),
  ('c6000000-0000-0000-0000-000000000005', 'autre.prof@test.fr', '{"role":"prof","prenom":"Ana"}'),
  ('c6000000-0000-0000-0000-000000000006', 'bloque.eleve@test.fr', '{"role":"eleve","prenom":"Bloque"}');
insert into suivis (prof_id, eleve_id, etat, accepte_le) values
  ('c6000000-0000-0000-0000-000000000004', 'c6000000-0000-0000-0000-000000000001', 'actif', now());

-- 0053 : messages, devoirs, objectifs et progression passent par un mentorat actif.
insert into mentorats (suivi_id, prof_id, eleve_id, etat, debut, accepte_le)
select id, prof_id, eleve_id, 'actif', current_date, now() from suivis
where prof_id = 'c6000000-0000-0000-0000-000000000004' and eleve_id = 'c6000000-0000-0000-0000-000000000001';
insert into parent_links (eleve_id, parent_id, email_parent, token_hash, expire_le, confirme_le) values
  ('c6000000-0000-0000-0000-000000000001', 'c6000000-0000-0000-0000-000000000003', 'parent.zoe@test.fr',
   'h-zoe-0036', now() + interval '7 days', now());
update profiles set consentement_refuse_le = now() - interval '1 day'
 where id = 'c6000000-0000-0000-0000-000000000006';
reset role;

-- --- L eleve prevoit son controle -----------------------------------------------------

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'c6000000-0000-0000-0000-000000000001';
insert into controles_prevus (eleve_id, date_controle, chapitres, competences)
values ('c6000000-0000-0000-0000-000000000001', current_date + 10, '{MM-C-03}', '{C012,C013}');
select 'TEST 251 l eleve prevoit un controle et le relit' as test,
       ((select count(*) from controles_prevus) = 1) as ok;

\set ON_ERROR_STOP off
-- Pour hier, pour un autre, avec un identifiant qui n'est pas du contenu.
insert into controles_prevus (eleve_id, date_controle, chapitres, competences)
values ('c6000000-0000-0000-0000-000000000001', current_date - 1, '{MM-C-03}', '{C012}');
insert into controles_prevus (eleve_id, date_controle, chapitres, competences)
values ('c6000000-0000-0000-0000-000000000002', current_date + 3, '{MM-C-03}', '{C012}');
insert into controles_prevus (eleve_id, date_controle, chapitres, competences)
values ('c6000000-0000-0000-0000-000000000001', current_date + 3, '{MM-C-03}', '{"<b>texte</b>"}');
\set ON_ERROR_STOP on
reset role;
select 'TEST 252 rien pour hier, pour un autre eleve, ni hors du contenu' as test,
       ((select count(*) from controles_prevus) = 1) as ok;

-- --- Qui le lit -----------------------------------------------------------------------

set role authenticated;
set request.jwt.claim.sub = 'c6000000-0000-0000-0000-000000000003';
select 'TEST 253 le parent lit le controle de son enfant' as test,
       ((select count(*) from controles_prevus) = 1) as ok;
set request.jwt.claim.sub = 'c6000000-0000-0000-0000-000000000004';
select 'TEST 254 le professeur qui suit l eleve le lit' as test,
       ((select count(*) from controles_prevus) = 1) as ok;
set request.jwt.claim.sub = 'c6000000-0000-0000-0000-000000000005';
select 'TEST 255 un autre professeur ne le voit pas' as test,
       ((select count(*) from controles_prevus) = 0) as ok;
set request.jwt.claim.sub = 'c6000000-0000-0000-0000-000000000002';
select 'TEST 256 un autre eleve ne le voit pas' as test,
       ((select count(*) from controles_prevus) = 0) as ok;

-- --- Qui le modifie ---------------------------------------------------------------------

-- Le parent et le professeur lisent sans pouvoir ecrire.
set request.jwt.claim.sub = 'c6000000-0000-0000-0000-000000000004';
update controles_prevus set date_controle = current_date + 20;
delete from controles_prevus;
set request.jwt.claim.sub = 'c6000000-0000-0000-0000-000000000003';
update controles_prevus set date_controle = current_date + 20;
delete from controles_prevus;
reset role;
select 'TEST 257 ni le parent ni le professeur ne le modifient' as test,
       ((select date_controle from controles_prevus) = current_date + 10) as ok;

set role authenticated;
set request.jwt.claim.sub = 'c6000000-0000-0000-0000-000000000001';
update controles_prevus set date_controle = current_date + 12;
reset role;
select 'TEST 258 l eleve deplace son controle' as test,
       ((select date_controle from controles_prevus) = current_date + 12) as ok;

set role authenticated;
set request.jwt.claim.sub = 'c6000000-0000-0000-0000-000000000001';
delete from controles_prevus;
reset role;
select 'TEST 259 l eleve retire son controle' as test,
       ((select count(*) from controles_prevus) = 0) as ok;

-- --- Compte bloque par le refus du consentement ------------------------------------------

set role authenticated;
set request.jwt.claim.sub = 'c6000000-0000-0000-0000-000000000006';
\set ON_ERROR_STOP off
insert into controles_prevus (eleve_id, date_controle, chapitres, competences)
values ('c6000000-0000-0000-0000-000000000006', current_date + 5, '{MM-C-03}', '{C012}');
\set ON_ERROR_STOP on
reset role;
select 'TEST 260 un compte bloque par le refus n ecrit pas de controle' as test,
       ((select count(*) from controles_prevus) = 0) as ok;

select 'TEST FIN 23 le fichier est alle jusqu au bout' as test, true as ok;
