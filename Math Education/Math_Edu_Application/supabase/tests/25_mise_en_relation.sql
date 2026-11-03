-- Mise en relation (migration 0038) : visible des professeurs (accord du
-- parent avant 15 ans), annuaire du professeur, suivi propose dans les deux
-- sens et ses garde-fous.
--
-- Comptes propres a ce fichier : prof verifie Anne (f1, enseigne la 4e), prof
-- non verifie Luc (f2), eleves Lina (f3, 16 ans, 4e), Sam (f4, 12 ans, 4e,
-- consentement donne), Zoe (f5, 12 ans, 4e, sans consentement), Max (f6,
-- 16 ans, 3e), Noa (f7, 16 ans, 4e) ; dix eleves de remplissage (f1xx).

grant usage on schema public to authenticated, service_role;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('d8000000-0000-0000-0000-0000000000f1', 'anne.prof@relation.fr', '{"role":"prof","prenom":"Anne"}'),
  ('d8000000-0000-0000-0000-0000000000f2', 'luc.prof@relation.fr', '{"role":"prof","prenom":"Luc"}'),
  ('d8000000-0000-0000-0000-0000000000f3', 'lina@relation.fr', '{"role":"eleve","prenom":"Lina"}'),
  ('d8000000-0000-0000-0000-0000000000f4', 'sam@relation.fr', '{"role":"eleve","prenom":"Sam"}'),
  ('d8000000-0000-0000-0000-0000000000f5', 'zoe@relation.fr', '{"role":"eleve","prenom":"Zoe"}'),
  ('d8000000-0000-0000-0000-0000000000f6', 'max@relation.fr', '{"role":"eleve","prenom":"Max"}'),
  ('d8000000-0000-0000-0000-0000000000f7', 'noa@relation.fr', '{"role":"eleve","prenom":"Noa"}');
insert into auth.users (id, email, raw_user_meta_data)
select ('d8000000-0000-0000-0000-000000000' || (100 + n)::text)::uuid, 'rempli' || n || '@relation.fr',
       '{"role":"eleve","prenom":"Rempli"}'
from generate_series(1, 10) as n;

update teachers set verifie_le = now(), niveaux = '{4e}' where id = 'd8000000-0000-0000-0000-0000000000f1';
update profiles set niveau_scolaire = '4e', date_naissance = current_date - interval '16 years 2 months'
 where id in ('d8000000-0000-0000-0000-0000000000f3', 'd8000000-0000-0000-0000-0000000000f7');
update profiles set niveau_scolaire = '4e', date_naissance = current_date - interval '12 years 2 months',
       email_parent = 'parent.sam@relation.fr', consentement_parental_at = now()
 where id = 'd8000000-0000-0000-0000-0000000000f4';
update profiles set niveau_scolaire = '4e', date_naissance = current_date - interval '12 years 2 months',
       visible_profs = true
 where id = 'd8000000-0000-0000-0000-0000000000f5';
update profiles set niveau_scolaire = '3e', date_naissance = current_date - interval '16 years 2 months',
       visible_profs = true
 where id = 'd8000000-0000-0000-0000-0000000000f6';
update profiles set visible_profs = true where id = 'd8000000-0000-0000-0000-0000000000f7';

insert into content_skills (id, domain, domain_name, label, description, difficulty, school_level, validation_test, mastery_threshold) values
  ('A950', 'A', 'Numeration', 'x', 'd', 1, '4e', 't', '{"required": 2, "out_of": 3}'),
  ('A951', 'A', 'Numeration', 'x', 'd', 1, '4e', 't', '{"required": 2, "out_of": 3}'),
  ('C950', 'C', 'Fractions', 'x', 'd', 1, '4e', 't', '{"required": 2, "out_of": 3}'),
  ('C951', 'C', 'Fractions', 'x', 'd', 1, '4e', 't', '{"required": 2, "out_of": 3}'),
  ('G950', 'G', 'Geometrie', 'x', 'd', 1, '4e', 't', '{"required": 2, "out_of": 3}')
on conflict (id) do nothing;
insert into skill_progress (user_id, skill_id, status) values
  ('d8000000-0000-0000-0000-0000000000f3', 'A950', 'mastered'),
  ('d8000000-0000-0000-0000-0000000000f3', 'A951', 'mastered'),
  ('d8000000-0000-0000-0000-0000000000f3', 'C950', 'mastered'),
  ('d8000000-0000-0000-0000-0000000000f3', 'C951', 'in_progress');
reset role;

-- --- Visible des professeurs ---------------------------------------------------------

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'd8000000-0000-0000-0000-0000000000f3';
update profiles set visible_profs = true where id = 'd8000000-0000-0000-0000-0000000000f3';
set request.jwt.claim.sub = 'd8000000-0000-0000-0000-0000000000f4';
\set ON_ERROR_STOP off
update profiles set visible_profs = true where id = 'd8000000-0000-0000-0000-0000000000f4';
\set ON_ERROR_STOP on
reset role;
select 'TEST 265 a 16 ans on se rend visible seul, a 12 ans non' as test,
       ((select visible_profs from profiles where id = 'd8000000-0000-0000-0000-0000000000f3')
        and not (select visible_profs from profiles where id = 'd8000000-0000-0000-0000-0000000000f4')) as ok;

-- L'accord du parent passe par la fonction accord-parental (cle du serveur).
set request.jwt.claim.role = 'service_role';
update profiles set visible_profs = true where id = 'd8000000-0000-0000-0000-0000000000f4';
reset role;

-- --- Annuaire du professeur ----------------------------------------------------------

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'd8000000-0000-0000-0000-0000000000f1';
select 'TEST 266 l annuaire montre les eleves visibles de ses classes, jamais sans consentement' as test,
       ((select array_agg(prenom order by prenom) from eleves_visibles()) = '{Lina,Noa,Sam}') as ok;
select 'TEST 267 domaines a travailler : les plus faibles, rien sans test d entree' as test,
       ((select domaines @> '{G,C}' and not 'A' = any (domaines) from eleves_visibles() where prenom = 'Lina')
        and (select domaines from eleves_visibles() where prenom = 'Sam') = '{}') as ok;
select 'TEST 268 une autre classe se demande' as test,
       ((select array_agg(prenom) from eleves_visibles('3e')) = '{Max}') as ok;
reset role;

set role authenticated;
set request.jwt.claim.sub = 'd8000000-0000-0000-0000-0000000000f2';
\set ON_ERROR_STOP off
select * from eleves_visibles();
select proposer_suivi('d8000000-0000-0000-0000-0000000000f3');
\set ON_ERROR_STOP on
set request.jwt.claim.sub = 'd8000000-0000-0000-0000-0000000000f3';
\set ON_ERROR_STOP off
select * from eleves_visibles();
select proposer_suivi('d8000000-0000-0000-0000-0000000000f7');
\set ON_ERROR_STOP on
reset role;
select 'TEST 269 ni prof non verifie ni eleve ne lisent l annuaire ou ne proposent' as test,
       ((select count(*) from suivis where eleve_id in ('d8000000-0000-0000-0000-0000000000f3',
                                                         'd8000000-0000-0000-0000-0000000000f7')) = 0) as ok;

-- --- Proposition du professeur ----------------------------------------------------------

set role authenticated;
set request.jwt.claim.sub = 'd8000000-0000-0000-0000-0000000000f1';
select proposer_suivi('d8000000-0000-0000-0000-0000000000f3');
\set ON_ERROR_STOP off
select proposer_suivi('d8000000-0000-0000-0000-0000000000f5');
select repondre_suivi((select id from suivis where eleve_id = 'd8000000-0000-0000-0000-0000000000f3'), true);
\set ON_ERROR_STOP on
reset role;
select 'TEST 270 proposition en attente ; pas a un eleve sans consentement ; le prof ne l accepte pas lui-meme' as test,
       ((select etat = 'demande' and demande_par = 'prof' from suivis where eleve_id = 'd8000000-0000-0000-0000-0000000000f3')
        and not exists (select 1 from suivis where eleve_id = 'd8000000-0000-0000-0000-0000000000f5')) as ok;

set role authenticated;
set request.jwt.claim.sub = 'd8000000-0000-0000-0000-0000000000f3';
select repondre_suivi((select id from suivis where eleve_id = 'd8000000-0000-0000-0000-0000000000f3'), true);
reset role;
select 'TEST 271 l eleve accepte la proposition' as test,
       ((select etat from suivis where eleve_id = 'd8000000-0000-0000-0000-0000000000f3') = 'actif') as ok;

set role authenticated;
set request.jwt.claim.sub = 'd8000000-0000-0000-0000-0000000000f1';
select proposer_suivi('d8000000-0000-0000-0000-0000000000f4');
set request.jwt.claim.sub = 'd8000000-0000-0000-0000-0000000000f4';
select repondre_suivi((select id from suivis where eleve_id = 'd8000000-0000-0000-0000-0000000000f4'), false);
set request.jwt.claim.sub = 'd8000000-0000-0000-0000-0000000000f1';
\set ON_ERROR_STOP off
select proposer_suivi('d8000000-0000-0000-0000-0000000000f4');
\set ON_ERROR_STOP on
reset role;
select 'TEST 272 refusee, la proposition ne se renvoie pas avant 30 jours' as test,
       ((select etat = 'refuse' and demande_par = 'prof' from suivis where eleve_id = 'd8000000-0000-0000-0000-0000000000f4')) as ok;

set role authenticated;
set request.jwt.claim.sub = 'd8000000-0000-0000-0000-0000000000f1';
select proposer_suivi('d8000000-0000-0000-0000-0000000000f6');
set request.jwt.claim.sub = 'd8000000-0000-0000-0000-0000000000f6';
select demander_suivi('d8000000-0000-0000-0000-0000000000f1');
set request.jwt.claim.sub = 'd8000000-0000-0000-0000-0000000000f4';
select demander_suivi('d8000000-0000-0000-0000-0000000000f1');
set request.jwt.claim.sub = 'd8000000-0000-0000-0000-0000000000f1';
select proposer_suivi('d8000000-0000-0000-0000-0000000000f4');
reset role;
select 'TEST 273 demande et proposition croisees ouvrent le suivi, dans les deux ordres' as test,
       ((select etat from suivis where eleve_id = 'd8000000-0000-0000-0000-0000000000f6') = 'actif'
        and (select etat from suivis where eleve_id = 'd8000000-0000-0000-0000-0000000000f4') = 'actif') as ok;

set role authenticated;
set request.jwt.claim.sub = 'd8000000-0000-0000-0000-0000000000f1';
select 'TEST 274 le professeur sait qui a demande' as test,
       ((select demande_par from suivis where eleve_id = 'd8000000-0000-0000-0000-0000000000f3') = 'prof'
        and (select demande_par from suivis where eleve_id = 'd8000000-0000-0000-0000-0000000000f4') = 'eleve') as ok;
reset role;

-- --- Garde-fou contre le demarchage ------------------------------------------------------

set request.jwt.claim.role = 'service_role';
insert into suivis (prof_id, eleve_id, demande_par)
select 'd8000000-0000-0000-0000-0000000000f1', ('d8000000-0000-0000-0000-000000000' || (100 + n)::text)::uuid, 'prof'
from generate_series(1, 10) as n;
reset role;
set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'd8000000-0000-0000-0000-0000000000f1';
\set ON_ERROR_STOP off
select proposer_suivi('d8000000-0000-0000-0000-0000000000f7');
\set ON_ERROR_STOP on
reset role;
select 'TEST 275 dix propositions par jour au plus' as test,
       (not exists (select 1 from suivis where eleve_id = 'd8000000-0000-0000-0000-0000000000f7')) as ok;

-- --- Se retirer --------------------------------------------------------------------------

set role authenticated;
set request.jwt.claim.sub = 'd8000000-0000-0000-0000-0000000000f7';
update profiles set visible_profs = false where id = 'd8000000-0000-0000-0000-0000000000f7';
set request.jwt.claim.sub = 'd8000000-0000-0000-0000-0000000000f4';
update profiles set email_parent = 'autre.parent@relation.fr' where id = 'd8000000-0000-0000-0000-0000000000f4';
reset role;
select 'TEST 276 se retirer est libre ; un autre parent retire l accord avant 15 ans' as test,
       (not (select visible_profs from profiles where id = 'd8000000-0000-0000-0000-0000000000f7')
        and not (select visible_profs from profiles where id = 'd8000000-0000-0000-0000-0000000000f4')
        and (select visible_profs from profiles where id = 'd8000000-0000-0000-0000-0000000000f3')) as ok;

select 'TEST FIN 25 le fichier est alle jusqu au bout' as test, true as ok;
