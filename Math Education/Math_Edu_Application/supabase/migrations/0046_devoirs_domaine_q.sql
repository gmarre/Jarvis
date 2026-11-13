-- =============================================================================
-- 0046 : devoirs blancs (etape A11) et domaine Q « Programmation » (etape A12)
--
-- A appliquer dans Supabase : SQL Editor -> New query -> coller -> Run.
-- Rejouable. Ne touche pas publier_contenu (0045 reste la derniere version).
--
-- Pourquoi.
--   1. A11 (plan du contenu du 10 novembre 2026, decision 20) : un devoir blanc
--      par chapitre du college. Un devoir est un sujet (meme format, meme
--      correction par `rendre-sujet`, ne change pas les niveaux) avec
--      examen = 'devoir'. Son chapitre (une a trois lettres de domaine) va
--      dans `serie`, deja copiee par publier_contenu : pas de nouvelle colonne.
--   2. A12 (decision 16) : un petit domaine « pensee informatique » (Scratch).
--      Les lettres A a P sont toutes prises (lycee compris), il prend Q. Toutes
--      les contraintes et les deux fonctions du test d'entree qui ne
--      connaissaient que A a P acceptent desormais Q.
--
-- Ensuite : python scripts/publier.py --apply (Claude s'en charge).
-- =============================================================================

-- --- 1. Devoirs blancs --------------------------------------------------------

alter table content_sujets drop constraint if exists content_sujets_examen_check;
alter table content_sujets add constraint content_sujets_examen_check
  check (examen in ('dnb', 'eam', 'bac', 'devoir'));

-- Un devoir est toujours un sujet de college sur 20 points, ecrit par Racine,
-- rattache a un chapitre (une a trois lettres de domaine, petits chapitres
-- regroupes). coalesce : un check dont le resultat est NULL passe, un devoir
-- sans chapitre serait accepte sans lui (constate par le TEST 313).
alter table content_sujets drop constraint if exists content_sujets_devoir_chapitre;
alter table content_sujets add constraint content_sujets_devoir_chapitre
  check (examen <> 'devoir'
         or (coalesce(serie, '') ~ '^[A-Q]{1,3}$'
             and school_level in ('6e', '5e', '4e', '3e')
             and total_points = 20
             and nature = 'type'));

-- --- 2. Domaine Q : contraintes -----------------------------------------------

-- Chaque contrainte qui ne connait que A a P (identifiants de competences,
-- d'exercices, de cartes, de defis, de super exercices, et les progressions
-- qui les citent) est reecrite a l'identique avec A a Q. Au second passage,
-- il n'en reste aucune : le bloc ne fait rien.
do $$
declare
  c record;
begin
  for c in
    select n.nspname as schema_name, t.relname as table_name, k.conname as nom,
           pg_get_constraintdef(k.oid) as def
    from pg_constraint k
    join pg_class t on t.oid = k.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where k.contype = 'c'
      and n.nspname = 'public'
      and pg_get_constraintdef(k.oid) like '%A-P%'
  loop
    execute format('alter table %I.%I drop constraint %I', c.schema_name, c.table_name, c.nom);
    execute format('alter table %I.%I add constraint %I %s', c.schema_name, c.table_name, c.nom,
                   replace(c.def, 'A-P', 'A-Q'));
  end loop;
end $$;

-- Les chemins choisis du profil sont une liste de lettres, pas un motif.
alter table profiles drop constraint if exists profiles_chemins_choisis_format;
alter table profiles add constraint profiles_chemins_choisis_format
  check (chemins_choisis <@ array['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q']::text[]);

-- --- 3. Domaine Q : fonctions du test d'entree --------------------------------

-- Les deux fonctions refusent un objectif qui ne verifie pas ^[A-P][0-9]{3}$.
-- Le test d'entree peut viser une competence Q (la plus exigeante de la
-- classe) : on reecrit leur definition avec [A-Q], sans recopier leur corps.
-- create or replace garde les droits deja poses.
do $$
declare
  f text;
  def text;
begin
  foreach f in array array[
    'public.terminer_positionnement(text[],text,integer)',
    'public.enregistrer_positionnement(text[],integer,text[],text,integer)'
  ] loop
    if to_regprocedure(f) is not null then
      def := pg_get_functiondef(to_regprocedure(f));
      if position('[A-P]' in def) > 0 then
        execute replace(def, '[A-P]', '[A-Q]');
      end if;
    end if;
  end loop;
end $$;
