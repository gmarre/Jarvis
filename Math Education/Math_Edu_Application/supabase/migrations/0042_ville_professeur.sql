-- 0042 : la ville du professeur (retours de Gauthier du 9 novembre 2026,
-- sprint R3 de PLAN_RETOURS_9NOV.md).
--
-- Pourquoi : avec beaucoup de professeurs, l'eleve veut choisir par ville
-- (un parent prefere parfois un professeur de sa region, meme en visio). Le
-- professeur l'ecrit dans son profil public ; elle est lisible par les eleves
-- comme le reste de la ligne (politique teachers_select_verifies de 0018).
--
-- Texte libre et court plutot qu'une liste : pas de referentiel des communes
-- a tenir. Vide par defaut, borne a 60 caracteres, sans balise.
--
-- Rejouable : add column if not exists, contrainte retiree puis reposee.

alter table teachers add column if not exists ville text not null default '';

alter table teachers drop constraint if exists teachers_ville_valide;
alter table teachers add constraint teachers_ville_valide
  check (char_length(ville) <= 60 and ville !~ '[<>]');
