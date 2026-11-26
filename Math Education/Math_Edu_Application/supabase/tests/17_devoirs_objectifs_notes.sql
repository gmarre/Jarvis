-- Devoirs, objectif de periode, note privee (migration 0027).
--
-- Comptes propres a ce fichier : prof Paul (f1), autre prof Pia (f2), eleve
-- suivi Eva (f3), eleve non suivi Noa (f4), parent d'Eva (f5).

grant usage on schema public to authenticated, service_role;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('f1000000-0000-0000-0000-000000000001', 'paul.prof@test.fr', '{"role":"prof","prenom":"Paul"}'),
  ('f2000000-0000-0000-0000-000000000002', 'pia.prof@test.fr', '{"role":"prof","prenom":"Pia"}'),
  ('f3000000-0000-0000-0000-000000000003', 'eva.eleve@test.fr', '{"role":"eleve","prenom":"Eva"}'),
  ('f4000000-0000-0000-0000-000000000004', 'noa.eleve@test.fr', '{"role":"eleve","prenom":"Noa"}'),
  ('f5000000-0000-0000-0000-000000000005', 'parent.eva@test.fr', '{"role":"parent","prenom":"Ines"}');
insert into suivis (prof_id, eleve_id, etat, accepte_le) values
  ('f1000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000003', 'actif', now());

-- 0053 : messages, devoirs, objectifs et progression passent par un mentorat actif.
insert into mentorats (suivi_id, prof_id, eleve_id, etat, debut, accepte_le)
select id, prof_id, eleve_id, 'actif', current_date, now() from suivis
where prof_id = 'f1000000-0000-0000-0000-000000000001' and eleve_id = 'f3000000-0000-0000-0000-000000000003';
insert into parent_links (eleve_id, parent_id, email_parent, token_hash, expire_le, confirme_le) values
  ('f3000000-0000-0000-0000-000000000003', 'f5000000-0000-0000-0000-000000000005', 'parent.eva@test.fr',
   'h-eva-0027', now() + interval '7 days', now());
reset role;

-- --- Le prof de Eva --------------------------------------------------------------------

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'f1000000-0000-0000-0000-000000000001';
insert into devoirs (prof_id, eleve_id, skill_id, echeance)
values ('f1000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000003', 'C012', current_date + 7);
insert into objectifs_periode (prof_id, eleve_id, texte, echeance)
values ('f1000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000003', 'Maitriser les fractions', current_date + 30);
insert into notes_prof (prof_id, eleve_id, texte)
values ('f1000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000003', 'Bloque sur le sens de la fraction.');
select 'TEST 209 le prof d un suivi actif donne devoir, objectif et note' as test,
       ((select count(*) from devoirs) = 1 and (select count(*) from objectifs_periode) = 1
        and (select count(*) from notes_prof) = 1) as ok;

\echo '--- Pas de devoir a un eleve non suivi, ni pour hier ---'
\set ON_ERROR_STOP off
insert into devoirs (prof_id, eleve_id, skill_id, echeance)
values ('f1000000-0000-0000-0000-000000000001', 'f4000000-0000-0000-0000-000000000004', 'C012', current_date + 7);
insert into devoirs (prof_id, eleve_id, skill_id, echeance)
values ('f1000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000003', 'A001', current_date - 1);
insert into notes_prof (prof_id, eleve_id, texte)
values ('f1000000-0000-0000-0000-000000000001', 'f4000000-0000-0000-0000-000000000004', 'Note volee');
\set ON_ERROR_STOP on
select 'TEST 210 rien d ecrit pour un eleve non suivi ni pour une date passee' as test,
       ((select count(*) from devoirs) = 1 and (select count(*) from notes_prof) = 1) as ok;

-- --- L eleve, son parent, un autre prof ---------------------------------------------------

set request.jwt.claim.sub = 'f3000000-0000-0000-0000-000000000003';
select 'TEST 211 l eleve lit son devoir et son objectif, pas la note privee' as test,
       ((select count(*) from devoirs) = 1 and (select count(*) from objectifs_periode) = 1
        and (select count(*) from notes_prof) = 0) as ok;
\set ON_ERROR_STOP off
insert into devoirs (prof_id, eleve_id, skill_id, echeance)
values ('f1000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000003', 'A002', current_date + 3);
\set ON_ERROR_STOP on
update objectifs_periode set texte = 'Rien a faire';
delete from devoirs;
select 'TEST 212 l eleve ne cree, ne modifie ni ne retire rien' as test,
       ((select count(*) from devoirs) = 1
        and (select texte from objectifs_periode) = 'Maitriser les fractions') as ok;

set request.jwt.claim.sub = 'f5000000-0000-0000-0000-000000000005';
select 'TEST 213 le parent lit devoir et objectif, pas la note privee' as test,
       ((select count(*) from devoirs) = 1 and (select count(*) from objectifs_periode) = 1
        and (select count(*) from notes_prof) = 0) as ok;

set request.jwt.claim.sub = 'f2000000-0000-0000-0000-000000000002';
select 'TEST 214 un autre prof ne voit rien' as test,
       ((select count(*) from devoirs) = 0 and (select count(*) from objectifs_periode) = 0
        and (select count(*) from notes_prof) = 0) as ok;

-- --- Fin du suivi : plus d ecriture, l historique reste ---------------------------------

reset role;
update suivis set etat = 'termine', termine_le = now()
 where prof_id = 'f1000000-0000-0000-0000-000000000001' and eleve_id = 'f3000000-0000-0000-0000-000000000003';
set role authenticated;
set request.jwt.claim.sub = 'f1000000-0000-0000-0000-000000000001';
update notes_prof set texte = 'Modifiee apres la fin';
\set ON_ERROR_STOP off
insert into devoirs (prof_id, eleve_id, skill_id, echeance)
values ('f1000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000003', 'A002', current_date + 3);
\set ON_ERROR_STOP on
select 'TEST 215 suivi termine : le prof relit, mais n ecrit plus' as test,
       ((select count(*) from devoirs) = 1
        and (select texte from notes_prof) = 'Bloque sur le sens de la fraction.') as ok;
reset role;

select 'TEST FIN 17 le fichier est alle jusqu au bout' as test, true as ok;
