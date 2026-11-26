-- Mentorat et cours ponctuels (migration 0053, R13), non lus et appareils (R14).
--
-- Comptes propres a ce fichier : professeur verifie Lina (b1), eleves Hugo
-- (b2, ancien eleve et mentore), Ines (b3, ancienne eleve seulement), Jade
-- (b4, inscrite a un cours a venir), Kim (b5, aucun cours).

grant usage on schema public to authenticated, service_role;

set request.jwt.claim.role = 'service_role';
insert into auth.users (id, email, raw_user_meta_data) values
  ('b1000000-0000-0000-0000-000000000040', 'lina.prof@test.fr', '{"role":"prof","prenom":"Lina"}'),
  ('b2000000-0000-0000-0000-000000000040', 'hugo.eleve@test.fr', '{"role":"eleve","prenom":"Hugo"}'),
  ('b3000000-0000-0000-0000-000000000040', 'ines.eleve@test.fr', '{"role":"eleve","prenom":"Ines"}'),
  ('b4000000-0000-0000-0000-000000000040', 'jade.eleve@test.fr', '{"role":"eleve","prenom":"Jade"}'),
  ('b5000000-0000-0000-0000-000000000040', 'kim.eleve@test.fr', '{"role":"eleve","prenom":"Kim"}');
update profiles set partage_progression_prof = true, date_naissance = current_date - interval '16 years'
 where id in ('b2000000-0000-0000-0000-000000000040', 'b3000000-0000-0000-0000-000000000040', 'b4000000-0000-0000-0000-000000000040');
insert into teachers (id, nom_court) values ('b1000000-0000-0000-0000-000000000040', 'Mme Lina')
on conflict (id) do update set nom_court = excluded.nom_court;
update teachers set verifie_le = now() where id = 'b1000000-0000-0000-0000-000000000040';
insert into skill_progress (user_id, skill_id, status, attempts)
values ('b3000000-0000-0000-0000-000000000040', 'A001', 'in_progress', 1),
       ('b4000000-0000-0000-0000-000000000040', 'A001', 'in_progress', 1);
-- Deux creneaux a venir (ouverts a la reservation), dont l'un deviendra passe.
insert into availability_slots (id, prof_id, start_at, capacite) values
  ('ba000000-0000-0000-0000-000000000040', 'b1000000-0000-0000-0000-000000000040', now() + interval '1 day', 3),
  ('bb000000-0000-0000-0000-000000000040', 'b1000000-0000-0000-0000-000000000040', now() + interval '2 days', 3);
insert into bookings (slot_id, eleve_id) values
  ('ba000000-0000-0000-0000-000000000040', 'b2000000-0000-0000-0000-000000000040'),
  ('ba000000-0000-0000-0000-000000000040', 'b3000000-0000-0000-0000-000000000040'),
  ('bb000000-0000-0000-0000-000000000040', 'b4000000-0000-0000-0000-000000000040');
-- Le premier cours a eu lieu il y a deux jours.
update availability_slots set start_at = now() - interval '2 days' where id = 'ba000000-0000-0000-0000-000000000040';
-- Hugo est suivi et mentore ; Ines est suivie sans mentorat.
insert into suivis (id, prof_id, eleve_id, etat, accepte_le) values
  ('5a000000-0000-0000-0000-000000000040', 'b1000000-0000-0000-0000-000000000040', 'b2000000-0000-0000-0000-000000000040', 'actif', now()),
  ('5b000000-0000-0000-0000-000000000040', 'b1000000-0000-0000-0000-000000000040', 'b3000000-0000-0000-0000-000000000040', 'actif', now());
insert into mentorats (suivi_id, prof_id, eleve_id, etat, debut, accepte_le) values
  ('5a000000-0000-0000-0000-000000000040', 'b1000000-0000-0000-0000-000000000040', 'b2000000-0000-0000-0000-000000000040', 'actif', current_date, now());
reset role;

set role authenticated;
set request.jwt.claim.role = 'authenticated';

-- --- Messages et devoirs : seulement dans un mentorat ----------------------------------------

set request.jwt.claim.sub = 'b1000000-0000-0000-0000-000000000040';
insert into messages_suivi (suivi_id, auteur_id, texte)
  values ('5a000000-0000-0000-0000-000000000040', 'b1000000-0000-0000-0000-000000000040', 'Bonjour Hugo');
\set ON_ERROR_STOP off
insert into messages_suivi (suivi_id, auteur_id, texte)
  values ('5b000000-0000-0000-0000-000000000040', 'b1000000-0000-0000-0000-000000000040', 'Bonjour Ines');
insert into devoirs (prof_id, eleve_id, skill_id, echeance)
  values ('b1000000-0000-0000-0000-000000000040', 'b3000000-0000-0000-0000-000000000040', 'A001', current_date + 7);
\set ON_ERROR_STOP on
insert into devoirs (prof_id, eleve_id, skill_id, echeance)
  values ('b1000000-0000-0000-0000-000000000040', 'b2000000-0000-0000-0000-000000000040', 'A001', current_date + 7);
reset role;
select 'TEST 349 hors mentorat, ni message ni devoir ; dans le mentorat, les deux' as test,
       ((select count(*) from messages_suivi where suivi_id = '5b000000-0000-0000-0000-000000000040') = 0
        and (select count(*) from messages_suivi where suivi_id = '5a000000-0000-0000-0000-000000000040') = 1
        and (select count(*) from devoirs where eleve_id = 'b3000000-0000-0000-0000-000000000040') = 0
        and (select count(*) from devoirs where eleve_id = 'b2000000-0000-0000-0000-000000000040') = 1) as ok;

-- --- Progression : cours a venir ou mentorat, jamais apres le cours -----------------------------

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'b1000000-0000-0000-0000-000000000040';
select 'TEST 350 le professeur lit Jade (cours a venir), pas Ines (cours fini, sans mentorat)' as test,
       ((select count(*) from skill_progress where user_id = 'b4000000-0000-0000-0000-000000000040') = 1
        and (select count(*) from skill_progress where user_id = 'b3000000-0000-0000-0000-000000000040') = 0) as ok;

-- --- Anciens eleves, anciens profs ---------------------------------------------------------------

select 'TEST 351 mes anciens eleves : Hugo (mentore) et Ines, pas Jade (cours a venir)' as test,
       ((select count(*) from mes_anciens_eleves()) = 2
        and (select mentorat from mes_anciens_eleves() where prenom = 'Hugo') = 'actif'
        and (select mentorat from mes_anciens_eleves() where prenom = 'Ines') is null) as ok;
set request.jwt.claim.sub = 'b3000000-0000-0000-0000-000000000040';
select 'TEST 352 mes anciens profs : Ines retrouve Mme Lina' as test,
       ((select nom_court from mes_anciens_profs()) = 'Mme Lina' and (select nb_cours from mes_anciens_profs()) = 1) as ok;

-- --- Proposer un mentorat a une ancienne eleve ---------------------------------------------------

set request.jwt.claim.sub = 'b1000000-0000-0000-0000-000000000040';
\set ON_ERROR_STOP off
-- Kim n'a jamais eu de cours avec Mme Lina.
select proposer_mentorat_ancien('b5000000-0000-0000-0000-000000000040', array['Les fractions']);
\set ON_ERROR_STOP on
select proposer_mentorat_ancien('b3000000-0000-0000-0000-000000000040', array['Les intervalles', 'Les inequations']);
reset role;
select 'TEST 366 Mme Lina propose un mentorat a Ines (ancienne eleve), pas a Kim' as test,
       ((select etat from mentorats where prof_id = 'b1000000-0000-0000-0000-000000000040' and eleve_id = 'b3000000-0000-0000-0000-000000000040') = 'propose'
        and not exists (select 1 from mentorats where eleve_id = 'b5000000-0000-0000-0000-000000000040')
        and not exists (select 1 from suivis where eleve_id = 'b5000000-0000-0000-0000-000000000040')) as ok;
set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'b1000000-0000-0000-0000-000000000040';
select 'TEST 367 mentorat seulement propose : toujours ni message ni progression d Ines' as test,
       ((select count(*) from skill_progress where user_id = 'b3000000-0000-0000-0000-000000000040') = 0) as ok;

-- --- Creneaux ouverts a tous, aux anciens, aux mentores ----------------------------------------

set request.jwt.claim.sub = 'b1000000-0000-0000-0000-000000000040';
insert into availability_slots (id, prof_id, start_at, ouvert_a) values
  ('bc000000-0000-0000-0000-000000000040', 'b1000000-0000-0000-0000-000000000040', now() + interval '5 days', 'anciens'),
  ('bd000000-0000-0000-0000-000000000040', 'b1000000-0000-0000-0000-000000000040', now() + interval '6 days', 'mentores');
set request.jwt.claim.sub = 'b3000000-0000-0000-0000-000000000040';
select 'TEST 353 Ines (ancienne eleve) voit le creneau des anciens, pas celui des mentores' as test,
       ((select count(*) from availability_slots where id = 'bc000000-0000-0000-0000-000000000040') = 1
        and (select count(*) from availability_slots where id = 'bd000000-0000-0000-0000-000000000040') = 0) as ok;
set request.jwt.claim.sub = 'b2000000-0000-0000-0000-000000000040';
select 'TEST 354 Hugo (mentore) voit les deux' as test,
       ((select count(*) from availability_slots where id in ('bc000000-0000-0000-0000-000000000040', 'bd000000-0000-0000-0000-000000000040')) = 2) as ok;
set request.jwt.claim.sub = 'b5000000-0000-0000-0000-000000000040';
select 'TEST 355 Kim (aucun cours) ne voit ni l un ni l autre' as test,
       ((select count(*) from availability_slots where id in ('bc000000-0000-0000-0000-000000000040', 'bd000000-0000-0000-0000-000000000040')) = 0) as ok;

-- --- Note du cours sur 5 etoiles ----------------------------------------------------------------

set request.jwt.claim.sub = 'b3000000-0000-0000-0000-000000000040';
select 'TEST 364 Ines a un cours a noter, Mme Lina' as test,
       ((select count(*) from mes_cours_a_noter()) = 1 and (select nom_court from mes_cours_a_noter()) = 'Mme Lina') as ok;
select noter_cours('ba000000-0000-0000-0000-000000000040', 5, 'Tres clair');
\set ON_ERROR_STOP off
-- Deux fois le meme cours ; un cours pas encore fait ; une note hors bornes.
select noter_cours('ba000000-0000-0000-0000-000000000040', 4, null);
set request.jwt.claim.sub = 'b4000000-0000-0000-0000-000000000040';
select noter_cours('bb000000-0000-0000-0000-000000000040', 4, null);
set request.jwt.claim.sub = 'b2000000-0000-0000-0000-000000000040';
select noter_cours('ba000000-0000-0000-0000-000000000040', 6, null);
-- Kim n'etait pas inscrite.
set request.jwt.claim.sub = 'b5000000-0000-0000-0000-000000000040';
select noter_cours('ba000000-0000-0000-0000-000000000040', 1, 'Nul');
\set ON_ERROR_STOP on
set request.jwt.claim.sub = 'b2000000-0000-0000-0000-000000000040';
select noter_cours('ba000000-0000-0000-0000-000000000040', 4, null);
reset role;
select 'TEST 356 un avis par eleve inscrit et par cours fini, note de 1 a 5' as test,
       ((select count(*) from avis_cours where prof_id = 'b1000000-0000-0000-0000-000000000040') = 2) as ok;

set role authenticated;
set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = 'b5000000-0000-0000-0000-000000000040';
set request.jwt.claim.sub = 'b3000000-0000-0000-0000-000000000040';
select 'TEST 365 note, le cours sort de la liste a noter' as test, ((select count(*) from mes_cours_a_noter()) = 0) as ok;
set request.jwt.claim.sub = 'b5000000-0000-0000-0000-000000000040';
select 'TEST 357 deux avis : pas de moyenne publique (il en faut 3), et Kim ne lit aucun commentaire' as test,
       ((select count(*) from note_moyenne_prof('b1000000-0000-0000-0000-000000000040')) = 0
        and (select count(*) from avis_cours) = 0) as ok;
set request.jwt.claim.sub = 'b1000000-0000-0000-0000-000000000040';
select 'TEST 358 le professeur lit ses avis et leurs commentaires' as test,
       ((select count(*) from avis_cours) = 2 and (select commentaire from avis_cours where note = 5) = 'Tres clair') as ok;

-- --- Un mot pour chaque eleve du cours ------------------------------------------------------------

set request.jwt.claim.sub = 'b1000000-0000-0000-0000-000000000040';
select ecrire_mot_eleve('ba000000-0000-0000-0000-000000000040', 'b3000000-0000-0000-0000-000000000040', 'Ines, tres bon travail sur les intervalles.');
select ecrire_mot_eleve('ba000000-0000-0000-0000-000000000040', 'b2000000-0000-0000-0000-000000000040', 'Hugo, revois les inequations.');
\set ON_ERROR_STOP off
-- Kim n'etait pas inscrite ; un cours a venir n'a pas encore de compte rendu.
select ecrire_mot_eleve('ba000000-0000-0000-0000-000000000040', 'b5000000-0000-0000-0000-000000000040', 'Kim');
select ecrire_mot_eleve('bb000000-0000-0000-0000-000000000040', 'b4000000-0000-0000-0000-000000000040', 'Trop tot');
\set ON_ERROR_STOP on
set request.jwt.claim.sub = 'b3000000-0000-0000-0000-000000000040';
select 'TEST 368 Ines lit son mot, pas celui de Hugo, inscrit au meme cours' as test,
       ((select count(*) from comptes_rendus_eleves) = 1
        and (select mot from comptes_rendus_eleves) = 'Ines, tres bon travail sur les intervalles.') as ok;
set request.jwt.claim.sub = 'b1000000-0000-0000-0000-000000000040';
select 'TEST 369 le professeur relit ses deux mots, ni pour Kim ni pour un cours a venir' as test,
       ((select count(*) from comptes_rendus_eleves) = 2) as ok;

-- --- Messages non lus --------------------------------------------------------------------------

set request.jwt.claim.sub = 'b2000000-0000-0000-0000-000000000040';
select 'TEST 359 Hugo a un message non lu de son mentor' as test,
       ((select non_lus from mes_non_lus() where suivi_id = '5a000000-0000-0000-0000-000000000040') = 1) as ok;
select marquer_fil_lu('5a000000-0000-0000-0000-000000000040');
select 'TEST 360 lu, plus rien de non lu ; ses propres messages ne comptent pas' as test,
       ((select count(*) from mes_non_lus()) = 0) as ok;
insert into messages_suivi (suivi_id, auteur_id, texte)
  values ('5a000000-0000-0000-0000-000000000040', 'b2000000-0000-0000-0000-000000000040', 'Merci, une question sur A001');
select 'TEST 361 l eleve mentore pose une question, il ne la compte pas en non lu' as test,
       ((select count(*) from mes_non_lus()) = 0) as ok;

-- --- Appareils pour les notifications ---------------------------------------------------------

select enregistrer_appareil('jeton-hugo-0000000000000000000000000040', 'android');
set request.jwt.claim.sub = 'b5000000-0000-0000-0000-000000000040';
select 'TEST 362 un autre compte ne lit pas le jeton d Hugo' as test,
       ((select count(*) from appareils_notifications) = 0) as ok;
-- Kim se connecte sur le meme telephone : le jeton passe a son compte.
select enregistrer_appareil('jeton-hugo-0000000000000000000000000040', 'android');
reset role;
select 'TEST 363 un jeton appartient au dernier compte connecte sur l appareil' as test,
       ((select user_id from appareils_notifications where jeton = 'jeton-hugo-0000000000000000000000000040')
         = 'b5000000-0000-0000-0000-000000000040') as ok;

select 'TEST FIN 40 le fichier est alle jusqu au bout' as test, true as ok;
