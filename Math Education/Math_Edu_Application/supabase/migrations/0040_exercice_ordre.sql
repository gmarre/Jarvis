-- 0040 : le type d'exercice « ordre » (lycee, sprint L0b, decision du 9 novembre 2026).
--
-- Pourquoi : au lycee, une demonstration ne se corrige pas automatiquement.
-- Gauthier a retenu un type « remettre les etapes dans l'ordre » : les etapes
-- sont les propositions (`choices`, deja publiques, rangees dans le desordre),
-- la reponse la suite de leurs cles (« c,a,d,b »), gardee dans
-- content_exercise_keys comme celle d'un QCM. Seule la contrainte du type
-- bloquait : publier_contenu copie deja `choices` quel que soit le type, et
-- les questions des super exercices sont en jsonb, sans contrainte de type.
--
-- Rejouable : la contrainte est retiree puis reposee.

alter table content_exercises drop constraint if exists content_exercises_type_check;
alter table content_exercises add constraint content_exercises_type_check
  check (type in ('numerique', 'qcm', 'texte', 'vrai_faux', 'ordre'));
