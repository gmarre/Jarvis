-- Maitrise revue (migration 0043, audit R4) : rattrapage du niveau 5 et de
-- la colonne `suppose`, que le navigateur ne change plus.
--
-- Compte propre a ce fichier : eleve Nora (f3). Les migrations passent avant
-- ce fichier : les deux mises a jour de 0043 sont rejouees ici, a l'identique,
-- sur des lignes posees pour l'occasion.

grant usage on schema public to authenticated, service_role;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('f9000000-0000-0000-0000-000000000003', 'nora.eleve@test.fr', '{"role":"eleve","prenom":"Nora"}');
reset role;

-- A001 : 4 apres ses trois controles, sans sans-faute -> 5.
-- A002 : validee au test, deux controles faits -> 5.
-- A003 : 4 avec un controle encore prevu -> reste 4.
-- A004 : supposee jamais touchee -> reste supposee, a 4.
-- A005 : supposee rouverte (niveau 3) -> plus supposee.
-- A006 : supposee reacquise par le travail (controle prevu) -> plus supposee, reste 4.
insert into skill_progress (user_id, skill_id, status, niveau, controles_reussis, prochain_controle, valide_par_test, suppose) values
  ('f9000000-0000-0000-0000-000000000003', 'A001', 'mastered', 4, 3, null, false, false),
  ('f9000000-0000-0000-0000-000000000003', 'A002', 'mastered', 4, 2, null, true, false),
  ('f9000000-0000-0000-0000-000000000003', 'A003', 'mastered', 4, 1, now() + interval '10 days', false, false),
  ('f9000000-0000-0000-0000-000000000003', 'A004', 'mastered', 4, 0, null, true, true),
  ('f9000000-0000-0000-0000-000000000003', 'A005', 'in_progress', 3, 0, null, true, true),
  ('f9000000-0000-0000-0000-000000000003', 'A006', 'mastered', 4, 0, now() + interval '3 days', false, true);

update skill_progress
   set suppose = false
 where suppose and (niveau < 4 or prochain_controle is not null);

update skill_progress
   set niveau = 5
 where niveau = 4
   and prochain_controle is null
   and not suppose
   and controles_reussis >= (case when valide_par_test then 2 else 3 end);

select 'TEST 292 controles faits sans le sans-faute : niveau 5 (D2)' as test,
       ((select niveau = 5 from skill_progress where user_id = 'f9000000-0000-0000-0000-000000000003' and skill_id = 'A001')
        and (select niveau = 5 from skill_progress where user_id = 'f9000000-0000-0000-0000-000000000003' and skill_id = 'A002')
        and (select niveau = 4 from skill_progress where user_id = 'f9000000-0000-0000-0000-000000000003' and skill_id = 'A003')) as ok;

select 'TEST 293 suppose reste vraie seulement sur la supposee jamais verifiee (D4)' as test,
       ((select suppose and niveau = 4 from skill_progress where user_id = 'f9000000-0000-0000-0000-000000000003' and skill_id = 'A004')
        and (select not suppose from skill_progress where user_id = 'f9000000-0000-0000-0000-000000000003' and skill_id = 'A005')
        and (select not suppose and niveau = 4 from skill_progress where user_id = 'f9000000-0000-0000-0000-000000000003' and skill_id = 'A006')) as ok;

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'f9000000-0000-0000-0000-000000000003';
\set ON_ERROR_STOP off
update skill_progress set suppose = false
 where user_id = 'f9000000-0000-0000-0000-000000000003' and skill_id = 'A004';
\set ON_ERROR_STOP on
-- La relecture de la carte reste permise.
update skill_progress set review_box = 2, next_review_at = now() + interval '3 days', updated_at = now()
 where user_id = 'f9000000-0000-0000-0000-000000000003' and skill_id = 'A004';
reset role;

select 'TEST 294 le navigateur ne change plus suppose, mais relit toujours sa carte' as test,
       ((select suppose and review_box = 2 from skill_progress
          where user_id = 'f9000000-0000-0000-0000-000000000003' and skill_id = 'A004')) as ok;

select 'TEST FIN 30 le fichier est alle jusqu au bout' as test, true as ok;
