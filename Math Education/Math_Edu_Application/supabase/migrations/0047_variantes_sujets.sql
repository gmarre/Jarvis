-- =============================================================================
-- 0047 : sujets assembles exercice par exercice (decision D5, etape A12)
--
-- A appliquer dans Supabase : SQL Editor -> New query -> coller -> Run.
-- Rejouable. Ne touche pas publier_contenu (0045 reste la derniere version).
-- A coller AVANT de deployer `rendre-sujet` v3, qui lit et ecrit la colonne.
--
-- Pourquoi. Un « modele » est l'ensemble des sujets freres (meme examen,
-- nature « type », meme `inspire_de`), qui ont les memes exercices, questions
-- et etapes (controle par scripts/controle_sujets.py). L'application assemble
-- un sujet neuf en prenant chaque exercice dans un frere (`/sujet/<base>?v=…`) ;
-- `rendre-sujet` corrige chaque etape avec les cles de son frere. Le passage
-- garde donc, en plus du sujet de base (`sujet_id`), d'ou vient chaque
-- exercice : sans cela, l'auto-evaluation (qui relit les grilles) et la
-- relecture d'une copie se feraient sur les mauvais corriges.
--
-- composition : {"ex1": "TB-DNB-2018-MET-06-3", "ex2": "TB-DNB-2018-MET-06-1", ...}
-- Nulle pour un sujet servi tel quel. Seulement en mode epreuve : en mode
-- guide, l'application envoie directement le sujet d'ou vient l'exercice.
-- Ecrite par la fonction seulement (service_role) : 0045 a deja retire au
-- client tout droit d'ecriture sur sujet_attempts.
-- =============================================================================

alter table sujet_attempts add column if not exists composition jsonb;

alter table sujet_attempts drop constraint if exists sujet_attempts_composition_valide;
alter table sujet_attempts add constraint sujet_attempts_composition_valide
  check (composition is null or (jsonb_typeof(composition) = 'object' and mode = 'epreuve'));
