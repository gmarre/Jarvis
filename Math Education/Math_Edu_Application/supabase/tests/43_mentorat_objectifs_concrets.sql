-- Espace Mentorat v2 (migration 0056) : objectifs rattachés au graphe,
-- semaine de l'élève (avancée, ressenti, avis), bilan structuré.
--
-- Comptes propres a ce fichier : mentor Ines (e1, verifiee), autre prof Paul
-- (e2), eleve de 16 ans Noe (e3).

grant usage on schema public to authenticated, service_role;
revoke all on mentorats, mentorat_objectifs, mentorat_semaines, mentorat_bilans from authenticated;
grant select on mentorats, mentorat_objectifs, mentorat_semaines, mentorat_bilans to authenticated;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('e4300000-0000-0000-0000-000000000001', 'ines.prof@test.fr', '{"role":"prof","prenom":"Ines"}'),
  ('e4300000-0000-0000-0000-000000000002', 'paul.prof@test.fr', '{"role":"prof","prenom":"Paul"}'),
  ('e4300000-0000-0000-0000-000000000003', 'noe.eleve@test.fr', '{"role":"eleve","prenom":"Noe"}');
update profiles set date_naissance = current_date - interval '16 years' where id = 'e4300000-0000-0000-0000-000000000003';
insert into teachers (id, nom_court) values ('e4300000-0000-0000-0000-000000000001', 'Mme Ines')
on conflict (id) do update set nom_court = excluded.nom_court;
update teachers set verifie_le = now() where id = 'e4300000-0000-0000-0000-000000000001';
insert into teachers (id, nom_court) values ('e4300000-0000-0000-0000-000000000002', 'M. Paul')
on conflict (id) do update set nom_court = excluded.nom_court;
insert into suivis (id, prof_id, eleve_id, etat, accepte_le) values
  ('5e430000-0000-0000-0000-000000000003', 'e4300000-0000-0000-0000-000000000001', 'e4300000-0000-0000-0000-000000000003', 'actif', now());
-- Trois notions publiees, pour rattacher l'objectif au graphe.
insert into content_skills (id, domain, domain_name, label, description, prerequisites, difficulty, school_level,
                            validation_test, mastery_threshold, exercise_ids, mindmap_id, programme_ref)
values
  ('C910', 'C', 'Fractions', 'Fractions egales', 'd', '{}', 4, '5e', 't', '{"required": 3, "out_of": 4}', '{}', null, '[]'),
  ('C911', 'C', 'Fractions', 'Comparer des fractions', 'd', '{C910}', 4, '5e', 't', '{"required": 3, "out_of": 4}', '{}', null, '[]'),
  ('C912', 'C', 'Fractions', 'Additionner des fractions', 'd', '{C911}', 5, '4e', 't', '{"required": 3, "out_of": 4}', '{}', null, '[]')
on conflict (id) do nothing;
reset role;

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'e4300000-0000-0000-0000-000000000001';
select proposer_mentorat('5e430000-0000-0000-0000-000000000003', array['Les fractions']);
set request.jwt.claim.sub = 'e4300000-0000-0000-0000-000000000003';
select repondre_mentorat((select id from mentorats where eleve_id = 'e4300000-0000-0000-0000-000000000003'), true);
reset role;
-- Le mentorat a commence il y a 2 semaines et 1 jour : semaine 3.
update mentorats set debut = current_date - 15 where eleve_id = 'e4300000-0000-0000-0000-000000000003';

-- --- Objectif concret ------------------------------------------------------------------------

set role authenticated;
set request.jwt.claim.sub = 'e4300000-0000-0000-0000-000000000001';
select fixer_objectif_mentorat((select id from mentorats where eleve_id = 'e4300000-0000-0000-0000-000000000003'),
  1, 'C912', array['C910', 'C911', 'C912'], 'Additionner des fractions', 'Pour les equations de 4e');
select fixer_objectif_mentorat((select id from mentorats where eleve_id = 'e4300000-0000-0000-0000-000000000003'),
  2, 'C911', array['C911'], 'Comparer des fractions', null);
reset role;
select 'TEST 376 le mentor rattache ses objectifs au graphe (1 a 3)' as test,
       ((select notions from mentorat_objectifs o join mentorats m on m.id = o.mentorat_id
          where m.eleve_id = 'e4300000-0000-0000-0000-000000000003' and o.rang = 1) = array['C910', 'C911', 'C912']
        and (select count(*) from mentorat_objectifs o join mentorats m on m.id = o.mentorat_id
          where m.eleve_id = 'e4300000-0000-0000-0000-000000000003' and o.etat = 'en_cours' and o.titre is not null) = 2) as ok;

set role authenticated;
set request.jwt.claim.sub = 'e4300000-0000-0000-0000-000000000001';
\set ON_ERROR_STOP off
-- Notion inconnue, notion visee hors des notions, plus de six notions, rang 4.
select fixer_objectif_mentorat((select id from mentorats where eleve_id = 'e4300000-0000-0000-0000-000000000003'),
  3, 'Z999', array['Z999'], 'Rien', null);
select fixer_objectif_mentorat((select id from mentorats where eleve_id = 'e4300000-0000-0000-0000-000000000003'),
  3, 'C912', array['C910'], 'Rien', null);
select fixer_objectif_mentorat((select id from mentorats where eleve_id = 'e4300000-0000-0000-0000-000000000003'),
  3, 'C910', array['C910', 'C911', 'C912', 'C910', 'C911', 'C912', 'C910'], 'Trop', null);
select fixer_objectif_mentorat((select id from mentorats where eleve_id = 'e4300000-0000-0000-0000-000000000003'),
  4, 'C910', array['C910'], 'Quatrieme', null);
\set ON_ERROR_STOP on
set request.jwt.claim.sub = 'e4300000-0000-0000-0000-000000000002';
\set ON_ERROR_STOP off
select fixer_objectif_mentorat((select id from mentorats where eleve_id = 'e4300000-0000-0000-0000-000000000003'),
  3, 'C910', array['C910'], 'Pas mon eleve', null);
\set ON_ERROR_STOP on
reset role;
select 'TEST 377 notion inconnue, notion visee absente, plus de six notions, rang 4, autre prof : refuses' as test,
       ((select count(*) from mentorat_objectifs o join mentorats m on m.id = o.mentorat_id
          where m.eleve_id = 'e4300000-0000-0000-0000-000000000003') = 2) as ok;

-- --- La semaine de l'eleve ------------------------------------------------------------------

set role authenticated;
set request.jwt.claim.sub = 'e4300000-0000-0000-0000-000000000003';
select ecrire_semaine_mentorat((select id from mentorats where eleve_id = 'e4300000-0000-0000-0000-000000000003'),
  'un_peu', 3, null, null, null);
select ecrire_semaine_mentorat((select id from mentorats where eleve_id = 'e4300000-0000-0000-0000-000000000003'),
  null, null, 'J ai fait les exercices', 'en_partie', 'Je bloque sur la comparaison');
\set ON_ERROR_STOP off
select ecrire_semaine_mentorat((select id from mentorats where eleve_id = 'e4300000-0000-0000-0000-000000000003'),
  'tres_bien', 7, null, null, null);
\set ON_ERROR_STOP on
reset role;
select 'TEST 378 l eleve ecrit sa semaine en plusieurs fois (avancee, ressenti, point, avis), valeurs inconnues refusees' as test,
       ((select avancee = 'un_peu' and ressenti = 3 and point is not null and avis_verdict = 'en_partie'
           from mentorat_semaines s join mentorats m on m.id = s.mentorat_id
          where m.eleve_id = 'e4300000-0000-0000-0000-000000000003' and s.semaine = 3)) as ok;

-- --- Le bilan structure ---------------------------------------------------------------------

set role authenticated;
set request.jwt.claim.sub = 'e4300000-0000-0000-0000-000000000001';
select ecrire_bilan_mentorat((select id from mentorats where eleve_id = 'e4300000-0000-0000-0000-000000000003'),
  3, 'Bonne periode', '{"1": "en_partie", "2": "atteint"}'::jsonb, array['classe_ancienne'], 'garder', '{"1": 56, "2": 100}'::jsonb);
\set ON_ERROR_STOP off
select ecrire_bilan_mentorat((select id from mentorats where eleve_id = 'e4300000-0000-0000-0000-000000000003'),
  3, 'Mauvais', '{"1": "fini"}'::jsonb, array['paresse'], 'garder', null);
\set ON_ERROR_STOP on
reset role;
select 'TEST 379 le bilan donne un verdict par objectif et met son etat a jour ; raison ou verdict inconnus refuses' as test,
       ((select o.etat from mentorat_objectifs o join mentorats m on m.id = o.mentorat_id
          where m.eleve_id = 'e4300000-0000-0000-0000-000000000003' and o.rang = 2) = 'atteint'
        and (select o.atteint_le is not null from mentorat_objectifs o join mentorats m on m.id = o.mentorat_id
          where m.eleve_id = 'e4300000-0000-0000-0000-000000000003' and o.rang = 2)
        and (select o.etat from mentorat_objectifs o join mentorats m on m.id = o.mentorat_id
          where m.eleve_id = 'e4300000-0000-0000-0000-000000000003' and o.rang = 1) = 'en_partie'
        and (select raisons from mentorat_bilans b join mentorats m on m.id = b.mentorat_id
          where m.eleve_id = 'e4300000-0000-0000-0000-000000000003') = array['classe_ancienne']) as ok;

-- --- Retirer un objectif : il en reste un au moins -------------------------------------------

set role authenticated;
set request.jwt.claim.sub = 'e4300000-0000-0000-0000-000000000001';
select retirer_objectif_mentorat((select id from mentorats where eleve_id = 'e4300000-0000-0000-0000-000000000003'), 2);
\set ON_ERROR_STOP off
select retirer_objectif_mentorat((select id from mentorats where eleve_id = 'e4300000-0000-0000-0000-000000000003'), 1);
\set ON_ERROR_STOP on
reset role;
select 'TEST 380 le mentor retire un objectif, jamais le dernier' as test,
       ((select count(*) from mentorat_objectifs o join mentorats m on m.id = o.mentorat_id
          where m.eleve_id = 'e4300000-0000-0000-0000-000000000003') = 1) as ok;

select 'TEST FIN 43 le fichier est alle jusqu au bout' as test, true as ok;
