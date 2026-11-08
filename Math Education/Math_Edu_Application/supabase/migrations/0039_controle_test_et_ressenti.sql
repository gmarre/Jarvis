-- 0039 : le controle de bout en bout (sprint C15, refonte de l'accueil du
-- 8 novembre 2026, PLAN_ACCUEIL.md §3).
--
-- Pourquoi :
--   1. Au premier Go d'un controle, l'eleve passe un test de 15 questions qui
--      descend jusqu'a la racine (decision de Gauthier). Son resultat (les
--      racines trouvees, chapitre par chapitre) fixe le plan jusqu'a la date :
--      il doit etre garde au serveur, pour suivre l'eleve d'un appareil a
--      l'autre et etre vu du parent et du professeur qui le suit.
--   2. Le lendemain du controle, l'application demande « Comment s'est passé
--      ton contrôle ? » (bien, moyen, difficile, et la note si l'eleve veut).
--      La politique de 0036 interdit de modifier un controle dont la date est
--      passee (pour ne pas en prevoir un pour hier) : le ressenti passe donc par
--      une fonction, qui n'ecrit que ces colonnes et seulement apres la date.
--
-- Rejouable : add column if not exists, create or replace, drop ... if exists.

-- --- 1. Les colonnes ---------------------------------------------------------------------

alter table controles_prevus add column if not exists test_fait_le timestamptz;
alter table controles_prevus add column if not exists test_resultat jsonb;
alter table controles_prevus add column if not exists ressenti text;
alter table controles_prevus add column if not exists note numeric(5, 1);
alter table controles_prevus add column if not exists note_sur smallint;
alter table controles_prevus add column if not exists ressenti_le timestamptz;

-- Le resultat du test : un objet court (des identifiants de competences), jamais
-- un texte libre ni un document volumineux.
alter table controles_prevus drop constraint if exists controles_prevus_test_resultat_borne;
alter table controles_prevus add constraint controles_prevus_test_resultat_borne check (
  test_resultat is null
  or (jsonb_typeof(test_resultat) = 'object' and pg_column_size(test_resultat) < 8000)
);
alter table controles_prevus drop constraint if exists controles_prevus_ressenti_valide;
alter table controles_prevus add constraint controles_prevus_ressenti_valide check (
  ressenti is null or ressenti in ('bien', 'moyen', 'difficile')
);
alter table controles_prevus drop constraint if exists controles_prevus_note_valide;
alter table controles_prevus add constraint controles_prevus_note_valide check (
  (note is null and note_sur is null)
  or (note_sur between 5 and 100 and note >= 0 and note <= note_sur)
);

-- --- 2. Le ressenti, apres la date --------------------------------------------------------

-- L'eleve seul, sur son controle, le jour meme ou apres : la date passee ne
-- se modifie plus par la politique de 0036, seul le ressenti s'ecrit ici.
create or replace function noter_controle(
  controle uuid,
  ressenti_choisi text,
  note_obtenue numeric default null,
  note_sur_choisie smallint default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update controles_prevus
     set ressenti = ressenti_choisi,
         note = note_obtenue,
         note_sur = case when note_obtenue is null then null else coalesce(note_sur_choisie, 20) end,
         ressenti_le = now()
   where id = controle
     and eleve_id = auth.uid()
     and date_controle <= current_date;
  if not found then
    raise exception 'Contrôle introuvable, ou pas encore passé' using errcode = '42501';
  end if;
end;
$$;

revoke execute on function noter_controle(uuid, text, numeric, smallint) from public, anon;
grant execute on function noter_controle(uuid, text, numeric, smallint) to authenticated;
