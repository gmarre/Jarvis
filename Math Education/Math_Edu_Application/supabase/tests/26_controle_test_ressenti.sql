-- Test du controle et ressenti du lendemain (migration 0039) : l'eleve garde
-- le resultat de son test sur son controle a venir, puis dit comment il s'est
-- passe, seulement une fois la date venue, et sur le sien seulement.
--
-- Comptes propres a ce fichier : eleve Ines (d1), autre eleve Theo (d2).

grant usage on schema public to authenticated, service_role;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('d7000000-0000-0000-0000-000000000001', 'ines.eleve@test.fr', '{"role":"eleve","prenom":"Ines"}'),
  ('d7000000-0000-0000-0000-000000000002', 'theo.eleve@test.fr', '{"role":"eleve","prenom":"Theo"}');
reset role;

-- --- Le resultat du test, sur le controle a venir ---------------------------------------

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'd7000000-0000-0000-0000-000000000001';
insert into controles_prevus (eleve_id, date_controle, chapitres, competences)
values ('d7000000-0000-0000-0000-000000000001', current_date + 5, '{MM-C-06}', '{C015,C036}');
update controles_prevus
   set test_fait_le = now(), test_resultat = '{"racines":["A027"],"reussies":["C015"],"ratees":["C036"]}'
 where eleve_id = 'd7000000-0000-0000-0000-000000000001';
reset role;
select 'TEST 277 l eleve garde le resultat de son test sur son controle' as test,
       ((select test_resultat -> 'racines' ->> 0 from controles_prevus where date_controle = current_date + 5) = 'A027') as ok;

set role authenticated;
set request.jwt.claim.sub = 'd7000000-0000-0000-0000-000000000001';
\set ON_ERROR_STOP off
update controles_prevus set test_resultat = '["pas", "un", "objet"]'
 where eleve_id = 'd7000000-0000-0000-0000-000000000001';
-- Trop tot : le controle n'a pas encore eu lieu.
select noter_controle((select id from controles_prevus where date_controle = current_date + 5), 'bien', null, null);
\set ON_ERROR_STOP on
reset role;
select 'TEST 278 le resultat reste un objet ; pas de ressenti avant la date' as test,
       ((select jsonb_typeof(test_resultat) from controles_prevus where date_controle = current_date + 5) = 'object'
        and (select ressenti from controles_prevus where date_controle = current_date + 5) is null) as ok;

-- --- Le ressenti, le lendemain -----------------------------------------------------------

-- Un controle d'hier (on ne peut plus en prevoir pour hier : il est pose ici
-- par le proprietaire de la table, comme s'il avait ete prevu avant).
insert into controles_prevus (eleve_id, date_controle, chapitres, competences)
values ('d7000000-0000-0000-0000-000000000001', current_date - 1, '{MM-C-05}', '{C013}');

set role authenticated;
set request.jwt.claim.sub = 'd7000000-0000-0000-0000-000000000001';
select noter_controle((select id from controles_prevus where date_controle = current_date - 1), 'bien', 15, 20::smallint);
reset role;
select 'TEST 279 le lendemain, l eleve dit comment s est passe son controle, avec sa note' as test,
       ((select ressenti from controles_prevus where date_controle = current_date - 1) = 'bien'
        and (select note from controles_prevus where date_controle = current_date - 1) = 15
        and (select note_sur from controles_prevus where date_controle = current_date - 1) = 20
        and (select ressenti_le from controles_prevus where date_controle = current_date - 1) is not null) as ok;

set role authenticated;
set request.jwt.claim.sub = 'd7000000-0000-0000-0000-000000000001';
select noter_controle((select id from controles_prevus where date_controle = current_date - 1), 'moyen', null, null);
reset role;
select 'TEST 280 sans note, le ressenti seul ; la note precedente s efface' as test,
       ((select ressenti from controles_prevus where date_controle = current_date - 1) = 'moyen'
        and (select note from controles_prevus where date_controle = current_date - 1) is null
        and (select note_sur from controles_prevus where date_controle = current_date - 1) is null) as ok;

-- Un autre eleve ne note pas le controle d'Ines ; des valeurs hors bornes sont refusees.
set role authenticated;
set request.jwt.claim.sub = 'd7000000-0000-0000-0000-000000000002';
\set ON_ERROR_STOP off
select noter_controle(
  (select id from controles_prevus where eleve_id = 'd7000000-0000-0000-0000-000000000001' and date_controle = current_date - 1),
  'difficile', null, null);
set request.jwt.claim.sub = 'd7000000-0000-0000-0000-000000000001';
select noter_controle((select id from controles_prevus where date_controle = current_date - 1), 'super', null, null);
select noter_controle((select id from controles_prevus where date_controle = current_date - 1), 'bien', 25, 20::smallint);
\set ON_ERROR_STOP on
reset role;
select 'TEST 281 ni un autre eleve, ni un ressenti inconnu, ni une note au-dessus du bareme' as test,
       ((select ressenti from controles_prevus where date_controle = current_date - 1) = 'moyen'
        and (select note from controles_prevus where date_controle = current_date - 1) is null) as ok;

select 'TEST FIN 26 le fichier est alle jusqu au bout' as test, true as ok;
