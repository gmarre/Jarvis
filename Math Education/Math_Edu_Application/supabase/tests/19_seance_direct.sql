-- Séance en temps réel (migration 0029) : le professeur du créneau pousse une
-- carte ou un exercice pendant la séance ; seuls lui et les inscrits la
-- voient ; les réponses ne s'écrivent que par le serveur, une par tour.
--
-- Depend de 01 (Marc 1111 professeur, Lea 2222 et Tom 3333 eleves).

grant usage on schema public to authenticated, service_role;
-- 01 donne tous les droits a authenticated sur le schema public ; en ligne,
-- la migration 0029 les retire. On remet ici l'etat en ligne.
revoke insert, update, delete on seances_direct, seance_reponses from authenticated;

-- Une carte et un exercice publies (les fichiers precedents republient un
-- contenu qui peut ne plus les contenir).
insert into content_skills (id, domain, domain_name, label, description, difficulty, school_level, validation_test, mastery_threshold)
values ('A001', 'A', 'Numeration', 'Compter', 'd', 1, 'CP', 't', '{"required": 2, "out_of": 3}')
on conflict (id) do nothing;
insert into content_mindmaps (id, title, domain, skill_ids, school_levels, markdown, review_status)
values ('MM-A-01', 'Compter', 'A', '{A001}', '{CP}', '# Compter', 'relu_agent')
on conflict (id) do nothing;
insert into content_exercises (id, skill_id, level, type, statement, review_status)
values ('EX-A001-D-01', 'A001', 'decouverte', 'numerique', 'Combien ?', 'relu_agent')
on conflict (id) do nothing;

-- Un créneau qui commence dans 5 min (séance ouverte), un dans 10 jours (fermée).
insert into availability_slots (id, prof_id, start_at, duree_min, capacite) values
  ('c0290000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', now() + interval '5 minutes', 90, 3),
  ('c0290000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', now() + interval '10 days', 90, 3);
insert into bookings (slot_id, eleve_id)
values ('c0290000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222');

-- --- Le professeur pousse ------------------------------------------------------------

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'TEST 225 le professeur montre une carte puis envoie un exercice' as test,
       (pousser_en_seance('c0290000-0000-0000-0000-000000000001', 'carte', 'MM-A-01') = 1
        and pousser_en_seance('c0290000-0000-0000-0000-000000000001', 'exercice', 'EX-A001-D-01') = 2) as ok;

\echo '--- Seance fermee dix jours avant le cours ---'
\set ON_ERROR_STOP off
select pousser_en_seance('c0290000-0000-0000-0000-000000000002', 'carte', 'MM-A-01');
\echo '--- Element inconnu ---'
select pousser_en_seance('c0290000-0000-0000-0000-000000000001', 'exercice', 'EX-A999-D-01');
select pousser_en_seance('c0290000-0000-0000-0000-000000000001', 'video', 'MM-A-01');
\set ON_ERROR_STOP on
\echo '--- Le professeur n ecrit pas la table directement ---'
\set ON_ERROR_STOP off
update seances_direct set element_id = 'MM-A-02' where slot_id = 'c0290000-0000-0000-0000-000000000001';
\set ON_ERROR_STOP on
reset role;

select 'TEST 226 rien n a change hors de pousser_en_seance' as test,
       ((select count(*) from seances_direct) = 1
        and (select element_id from seances_direct where slot_id = 'c0290000-0000-0000-0000-000000000001') = 'EX-A001-D-01'
        and (select tour from seances_direct where slot_id = 'c0290000-0000-0000-0000-000000000001') = 2) as ok;

-- --- Les eleves ----------------------------------------------------------------------

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
\echo '--- Un eleve ne pousse rien ---'
\set ON_ERROR_STOP off
select pousser_en_seance('c0290000-0000-0000-0000-000000000001', 'carte', 'MM-A-01');
\echo '--- Un eleve n ecrit pas son verdict ---'
insert into seance_reponses (slot_id, tour, eleve_id, exercise_id, reponse, juste)
values ('c0290000-0000-0000-0000-000000000001', 2, '22222222-2222-2222-2222-222222222222', 'EX-A001-D-01', 'a', true);
\set ON_ERROR_STOP on
select 'TEST 227 l eleve inscrit voit ce que montre le professeur' as test,
       ((select count(*) from seances_direct) = 1) as ok;
reset role;

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'TEST 228 un eleve non inscrit ne voit rien' as test,
       ((select count(*) from seances_direct) = 0) as ok;
reset role;

-- --- Reponses, ecrites par le serveur (fonction corriger) ------------------------------

insert into seance_reponses (slot_id, tour, eleve_id, exercise_id, reponse, juste)
values ('c0290000-0000-0000-0000-000000000001', 2, '22222222-2222-2222-2222-222222222222', 'EX-A001-D-01', 'a', false);
\echo '--- Une seule reponse par tour ---'
\set ON_ERROR_STOP off
insert into seance_reponses (slot_id, tour, eleve_id, exercise_id, reponse, juste)
values ('c0290000-0000-0000-0000-000000000001', 2, '22222222-2222-2222-2222-222222222222', 'EX-A001-D-01', 'b', true);
\set ON_ERROR_STOP on

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select 'TEST 229 le professeur voit la reponse et le verdict, une seule par tour' as test,
       ((select count(*) from seance_reponses) = 1
        and (select juste from seance_reponses) = false) as ok;
reset role;

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select 'TEST 230 un autre eleve ne lit pas les reponses' as test,
       ((select count(*) from seance_reponses) = 0) as ok;
reset role;

select 'TEST 231 ni un visiteur ni un client n ecrivent hors des fonctions' as test,
       (not has_function_privilege('anon', 'pousser_en_seance(uuid,text,text)', 'execute')
        and not has_table_privilege('authenticated', 'seance_reponses', 'insert')
        and not has_table_privilege('authenticated', 'seances_direct', 'update')) as ok;

select 'TEST FIN 19 le fichier est alle jusqu au bout' as test, true as ok;
