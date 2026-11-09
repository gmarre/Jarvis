-- Voie et maths du lycee (migration 0041) : l'eleve les choisit, parmi les
-- valeurs permises, et ne touche pas a celles des autres.
--
-- Comptes propres a ce fichier : eleve Zoe (e1), eleve Hugo (e2).

grant usage on schema public to authenticated, service_role;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('e8000000-0000-0000-0000-000000000001', 'zoe.eleve@test.fr', '{"role":"eleve","prenom":"Zoe"}'),
  ('e8000000-0000-0000-0000-000000000002', 'hugo.eleve@test.fr', '{"role":"eleve","prenom":"Hugo"}');
reset role;

select 'TEST 285 sans choix, pas de voie ni d option' as test,
       ((select voie_lycee is null and serie_techno is null and options_maths = '{}' from profiles where id = 'e8000000-0000-0000-0000-000000000001')) as ok;

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'e8000000-0000-0000-0000-000000000001';
update profiles set voie_lycee = 'generale', options_maths = array['specialite', 'expertes'] where id = 'e8000000-0000-0000-0000-000000000001';
reset role;
select 'TEST 286 l eleve choisit sa voie et ses maths' as test,
       ((select voie_lycee = 'generale' and options_maths = array['specialite', 'expertes'] from profiles where id = 'e8000000-0000-0000-0000-000000000001')) as ok;

set role authenticated;
set request.jwt.claim.sub = 'e8000000-0000-0000-0000-000000000001';
\set ON_ERROR_STOP off
update profiles set voie_lycee = 'pro' where id = 'e8000000-0000-0000-0000-000000000001';
update profiles set serie_techno = 'STMG' where id = 'e8000000-0000-0000-0000-000000000001';
update profiles set options_maths = array['expertes'] where id = 'e8000000-0000-0000-0000-000000000001';
update profiles set options_maths = array['specialite', 'complementaires'] where id = 'e8000000-0000-0000-0000-000000000001';
update profiles set options_maths = array['<b>x</b>'] where id = 'e8000000-0000-0000-0000-000000000001';
update profiles set voie_lycee = 'technologique', serie_techno = 'STMG' where id = 'e8000000-0000-0000-0000-000000000001';
\set ON_ERROR_STOP on
-- La ligne d'un autre : la politique la cache, rien n'est modifie.
update profiles set voie_lycee = 'generale' where id = 'e8000000-0000-0000-0000-000000000002';
reset role;
select 'TEST 287 ni valeur inconnue, ni melange impossible, ni le profil d un autre' as test,
       ((select voie_lycee = 'generale' and serie_techno is null and options_maths = array['specialite', 'expertes'] from profiles where id = 'e8000000-0000-0000-0000-000000000001')
        and (select voie_lycee is null from profiles where id = 'e8000000-0000-0000-0000-000000000002')) as ok;

set role authenticated;
set request.jwt.claim.sub = 'e8000000-0000-0000-0000-000000000001';
update profiles set voie_lycee = 'technologique', serie_techno = 'STI2D', options_maths = '{}' where id = 'e8000000-0000-0000-0000-000000000001';
reset role;
select 'TEST 288 passer en voie technologique avec sa serie' as test,
       ((select voie_lycee = 'technologique' and serie_techno = 'STI2D' and options_maths = '{}' from profiles where id = 'e8000000-0000-0000-0000-000000000001')) as ok;

select 'TEST FIN 28 le fichier est alle jusqu au bout' as test, true as ok;
