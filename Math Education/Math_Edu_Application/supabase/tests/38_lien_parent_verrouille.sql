-- L'email du parent verrouille apres sa confirmation (migration 0051, A5).
--
-- Comptes propres a ce fichier : eleve de 12 ans Noe (e1), parent confirme ;
-- eleve de 16 ans Lia (e2), lien envoye mais pas confirme ; eleve de 13 ans
-- Tom (e3), sans parent.

grant usage on schema public to authenticated, service_role;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('e1000000-0000-0000-0000-000000000001', 'noe.eleve@test.fr', '{"role":"eleve","prenom":"Noe"}'),
  ('e2000000-0000-0000-0000-000000000002', 'lia.eleve@test.fr', '{"role":"eleve","prenom":"Lia"}'),
  ('e3000000-0000-0000-0000-000000000003', 'tom.eleve@test.fr', '{"role":"eleve","prenom":"Tom"}');
update profiles set date_naissance = current_date - interval '12 years', email_parent = 'parent.noe@test.fr'
  where id = 'e1000000-0000-0000-0000-000000000001';
update profiles set date_naissance = current_date - interval '16 years', email_parent = 'parent.lia@test.fr'
  where id = 'e2000000-0000-0000-0000-000000000002';
update profiles set date_naissance = current_date - interval '13 years'
  where id = 'e3000000-0000-0000-0000-000000000003';
insert into parent_links (eleve_id, email_parent, token_hash, expire_le, confirme_le) values
  ('e1000000-0000-0000-0000-000000000001', 'Parent.Noe@test.fr', 'h-noe-0051', now() + interval '7 days', now()),
  ('e2000000-0000-0000-0000-000000000002', 'parent.lia@test.fr', 'h-lia-0051', now() + interval '7 days', null);
reset role;

set role authenticated;
set request.jwt.claim.role = 'authenticated';

-- Noe : parent confirme (adresse comparee sans la casse).
set request.jwt.claim.sub = 'e1000000-0000-0000-0000-000000000001';
\set ON_ERROR_STOP off
update profiles set email_parent = 'autre.adresse@test.fr' where id = 'e1000000-0000-0000-0000-000000000001';
update profiles set email_parent = null where id = 'e1000000-0000-0000-0000-000000000001';
\set ON_ERROR_STOP on
-- Le reste du profil se modifie toujours.
update profiles set prenom = 'Noé' where id = 'e1000000-0000-0000-0000-000000000001';
reset role;
select 'TEST 340 parent confirme : l eleve ne change ni n efface son adresse, le reste du profil oui' as test,
       ((select email_parent from profiles where id = 'e1000000-0000-0000-0000-000000000001') = 'parent.noe@test.fr'
        and (select prenom from profiles where id = 'e1000000-0000-0000-0000-000000000001') = 'Noé') as ok;

-- Lia : lien pas encore confirme, la faute de frappe se corrige.
set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'e2000000-0000-0000-0000-000000000002';
update profiles set email_parent = 'parent.lia2@test.fr' where id = 'e2000000-0000-0000-0000-000000000002';
-- Tom : premiere saisie libre.
set request.jwt.claim.sub = 'e3000000-0000-0000-0000-000000000003';
update profiles set email_parent = 'parent.tom@test.fr' where id = 'e3000000-0000-0000-0000-000000000003';
reset role;
select 'TEST 341 sans parent confirme : l adresse se corrige, la premiere saisie est libre' as test,
       ((select email_parent from profiles where id = 'e2000000-0000-0000-0000-000000000002') = 'parent.lia2@test.fr'
        and (select email_parent from profiles where id = 'e3000000-0000-0000-0000-000000000003') = 'parent.tom@test.fr') as ok;

-- Le serveur (accord du parent, suppression de compte) reste libre.
set request.jwt.claim.role = 'service_role';
update profiles set email_parent = 'nouveau.parent.noe@test.fr' where id = 'e1000000-0000-0000-0000-000000000001';
reset role;
select 'TEST 342 le serveur change encore l adresse d un parent confirme' as test,
       ((select email_parent from profiles where id = 'e1000000-0000-0000-0000-000000000001') = 'nouveau.parent.noe@test.fr') as ok;

select 'TEST FIN 38 le fichier est alle jusqu au bout' as test, true as ok;
