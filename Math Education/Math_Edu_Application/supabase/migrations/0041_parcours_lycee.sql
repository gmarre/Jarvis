-- 0041 : voie et maths de l'eleve en 1re et en terminale (retours de Gauthier
-- du 9 novembre 2026, Q5).
--
-- Pourquoi : Racine couvrira tout le lycee (specialite, maths expertes, maths
-- complementaires, series technologiques). L'eleve doit dire exactement ou il
-- en est des l'inscription, pour que l'ecran lui dise honnetement ce que
-- Racine suit pour lui, et plus tard pour lui servir le bon programme. Revient
-- sur la decision 3 de PLAN_LYCEE.md (« pas de nouveau champ »).
--
-- Trois colonnes, libres pour l'eleve (ce ne sont pas des donnees sensibles,
-- pas de passage par le parent) :
--   voie_lycee    'generale' ou 'technologique', null avant la 1re ;
--   serie_techno  la serie en voie technologique, null sinon ;
--   options_maths 'specialite', 'expertes', 'complementaires' (generale seulement).
-- La coherence avec la classe (rien en 2nde, expertes seulement en terminale)
-- est tenue par l'application (lib/parcoursLycee.ts) : la base refuse
-- seulement les valeurs inconnues et les melanges impossibles.
--
-- Rejouable : add column if not exists, contraintes retirees puis reposees.

alter table profiles add column if not exists voie_lycee text;
alter table profiles add column if not exists serie_techno text;
alter table profiles add column if not exists options_maths text[] not null default '{}';

alter table profiles drop constraint if exists profiles_voie_lycee_valide;
alter table profiles add constraint profiles_voie_lycee_valide
  check (voie_lycee is null or voie_lycee in ('generale', 'technologique'));

alter table profiles drop constraint if exists profiles_serie_techno_valide;
alter table profiles add constraint profiles_serie_techno_valide
  check (
    serie_techno is null
    or (voie_lycee = 'technologique'
        and serie_techno in ('STMG', 'STI2D', 'STL', 'ST2S', 'STD2A', 'STHR', 'S2TMD', 'STAV'))
  );

alter table profiles drop constraint if exists profiles_options_maths_valides;
alter table profiles add constraint profiles_options_maths_valides
  check (
    options_maths <@ array['specialite', 'expertes', 'complementaires']::text[]
    and (cardinality(options_maths) = 0 or voie_lycee = 'generale')
    -- Expertes s'ajoute a la specialite ; complementaires la remplace.
    and (not ('expertes' = any(options_maths)) or 'specialite' = any(options_maths))
    and not ('complementaires' = any(options_maths) and 'specialite' = any(options_maths))
  );
