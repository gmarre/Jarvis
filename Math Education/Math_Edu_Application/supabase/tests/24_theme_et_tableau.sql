-- Theme et tableau de bord (migration 0037) : chacun choisit les siens, parmi
-- les valeurs permises, et ne touche pas a ceux des autres.
--
-- Comptes propres a ce fichier : eleve Ines (d1), eleve Tom (d2).

grant usage on schema public to authenticated, service_role;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('d7000000-0000-0000-0000-000000000001', 'ines.eleve@test.fr', '{"role":"eleve","prenom":"Ines"}'),
  ('d7000000-0000-0000-0000-000000000002', 'tom.eleve@test.fr', '{"role":"eleve","prenom":"Tom"}');
reset role;

select 'TEST 261 sans choix, theme et tableau sont vides (defaut de l application)' as test,
       ((select theme is null and tableau is null from profiles where id = 'd7000000-0000-0000-0000-000000000001')) as ok;

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'd7000000-0000-0000-0000-000000000001';
update profiles set theme = 'nuit', tableau = 'semaine' where id = 'd7000000-0000-0000-0000-000000000001';
reset role;
select 'TEST 262 l eleve choisit son theme et son tableau' as test,
       ((select theme = 'nuit' and tableau = 'semaine' from profiles where id = 'd7000000-0000-0000-0000-000000000001')) as ok;

set role authenticated;
set request.jwt.claim.sub = 'd7000000-0000-0000-0000-000000000001';
\set ON_ERROR_STOP off
update profiles set theme = 'fluo' where id = 'd7000000-0000-0000-0000-000000000001';
update profiles set tableau = '<b>x</b>' where id = 'd7000000-0000-0000-0000-000000000001';
\set ON_ERROR_STOP on
-- La ligne d'un autre : la politique la cache, rien n'est modifie.
update profiles set theme = 'vif' where id = 'd7000000-0000-0000-0000-000000000002';
reset role;
select 'TEST 263 ni valeur inconnue, ni le profil d un autre' as test,
       ((select theme = 'nuit' and tableau = 'semaine' from profiles where id = 'd7000000-0000-0000-0000-000000000001')
        and (select theme is null from profiles where id = 'd7000000-0000-0000-0000-000000000002')) as ok;

set role authenticated;
set request.jwt.claim.sub = 'd7000000-0000-0000-0000-000000000001';
update profiles set theme = null, tableau = null where id = 'd7000000-0000-0000-0000-000000000001';
reset role;
select 'TEST 264 revenir au defaut' as test,
       ((select theme is null and tableau is null from profiles where id = 'd7000000-0000-0000-0000-000000000001')) as ok;

select 'TEST FIN 24 le fichier est alle jusqu au bout' as test, true as ok;
