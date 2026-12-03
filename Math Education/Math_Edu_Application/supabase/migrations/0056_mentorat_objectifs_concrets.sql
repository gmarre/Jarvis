-- 0056 : espace Mentorat v2, des objectifs concrets et mesurés (essai n° 85,
-- décisions de Gauthier du 3 décembre 2026 ; maquettes et rapport dans
-- `_travail/design/U3_mentorat_v2/`, option A).
--
-- « Plus de clarté sur le prochain objectif fixé, un objectif concret dans le
-- programme de l'élève, de sa classe ou de sa classe antérieure, avec un taux
-- de complétion, de réussite ; des bilans à 3, 6 et 9 semaines pour savoir si
-- on a réussi, sinon pourquoi, et on se remet en cause. » Choix de Gauthier :
-- 1 à 3 objectifs à la fois ; une notion compte comme réussie au niveau 4 sur
-- 5 ; le ressenti de l'élève est lu par le mentor et par le parent ; onglets
-- Objectif, Cette semaine, Messages.
--
-- Ce que fait cette migration :
--   1. un objectif se rattache au graphe : la notion visée, les notions à
--      travailler (1 à 6), un titre en mots d'élève, un état et ses dates ;
--      les anciens objectifs en texte restent lisibles tels quels ;
--   2. la semaine reçoit l'avancée de l'élève, son ressenti (1 à 4) et, aux
--      semaines 3, 6 et 9, son avis avant le bilan ;
--   3. le bilan reçoit un verdict par objectif, des raisons choisies dans une
--      liste fixe (elles se comptent) et la suite décidée ; l'avancement est
--      figé au moment du bilan.
-- Le taux de réussite aux exercices se calcule sur exercise_attempts, déjà
-- lisible par le mentor et le parent : rien à stocker.
--
-- Toute écriture passe par une fonction security definer : le client garde
-- la lecture seule sur ces tables (0050). Rejouable.

-- --- 1. Objectifs rattachés au graphe ----------------------------------------------------

alter table mentorat_objectifs add column if not exists skill_id text;
alter table mentorat_objectifs add column if not exists notions text[];
alter table mentorat_objectifs add column if not exists titre text;
alter table mentorat_objectifs add column if not exists etat text not null default 'en_cours';
alter table mentorat_objectifs add column if not exists fixe_le timestamptz;
alter table mentorat_objectifs add column if not exists atteint_le timestamptz;

alter table mentorat_objectifs drop constraint if exists mentorat_objectifs_skill_valide;
alter table mentorat_objectifs add constraint mentorat_objectifs_skill_valide
  check (skill_id is null or skill_id ~ '^[A-Q][0-9]{3}$');
alter table mentorat_objectifs drop constraint if exists mentorat_objectifs_notions_valides;
alter table mentorat_objectifs add constraint mentorat_objectifs_notions_valides
  check (notions is null or (cardinality(notions) between 1 and 6));
alter table mentorat_objectifs drop constraint if exists mentorat_objectifs_titre_valide;
alter table mentorat_objectifs add constraint mentorat_objectifs_titre_valide
  check (titre is null or char_length(btrim(titre)) between 1 and 80);
alter table mentorat_objectifs drop constraint if exists mentorat_objectifs_etat_valide;
alter table mentorat_objectifs add constraint mentorat_objectifs_etat_valide
  check (etat in ('en_cours', 'atteint', 'en_partie', 'pas_atteint', 'abandonne'));

-- Le mentor fixe (ou remplace) l'objectif d'un rang, 1 à 3, pendant un
-- mentorat proposé ou actif. Les notions existent dans le contenu publié.
create or replace function fixer_objectif_mentorat(
  mentorat uuid, numero integer, visee text, a_travailler text[], titre_eleve text, pourquoi text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  inconnues text[];
begin
  if not exists (select 1 from mentorats where id = mentorat and prof_id = auth.uid() and etat in ('propose', 'actif')) then
    raise exception 'Mentorat : seul le mentor fixe les objectifs, pendant le mentorat' using errcode = 'insufficient_privilege';
  end if;
  if numero is null or numero not between 1 and 3 then
    raise exception 'Mentorat : objectif 1, 2 ou 3' using errcode = 'check_violation';
  end if;
  if a_travailler is null or cardinality(a_travailler) not between 1 and 6 then
    raise exception 'Mentorat : de 1 a 6 notions par objectif' using errcode = 'check_violation';
  end if;
  if visee is null or not (visee = any (a_travailler)) then
    raise exception 'Mentorat : la notion visee fait partie des notions de l objectif' using errcode = 'check_violation';
  end if;
  select array_agg(n) into inconnues from unnest(a_travailler) as n
   where not exists (select 1 from content_skills s where s.id = n);
  if inconnues is not null then
    raise exception 'Mentorat : notions inconnues (%)', array_to_string(inconnues, ', ') using errcode = 'check_violation';
  end if;
  insert into mentorat_objectifs (mentorat_id, rang, texte, skill_id, notions, titre, etat, fixe_le, atteint_le)
  values (mentorat, numero, coalesce(nullif(btrim(pourquoi), ''), btrim(titre_eleve)), visee, a_travailler,
          btrim(titre_eleve), 'en_cours', now(), null)
  on conflict (mentorat_id, rang) do update
    set texte = excluded.texte, skill_id = excluded.skill_id, notions = excluded.notions,
        titre = excluded.titre, etat = 'en_cours', fixe_le = now(), atteint_le = null;
end;
$$;

revoke execute on function fixer_objectif_mentorat(uuid, integer, text, text[], text, text) from public, anon;
grant execute on function fixer_objectif_mentorat(uuid, integer, text, text[], text, text) to authenticated;

-- Le mentor retire un objectif ; il en reste toujours un au moins.
create or replace function retirer_objectif_mentorat(mentorat uuid, numero integer)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not exists (select 1 from mentorats where id = mentorat and prof_id = auth.uid() and etat in ('propose', 'actif')) then
    raise exception 'Mentorat : seul le mentor retire un objectif, pendant le mentorat' using errcode = 'insufficient_privilege';
  end if;
  if (select count(*) from mentorat_objectifs where mentorat_id = mentorat) <= 1 then
    raise exception 'Mentorat : un objectif au moins' using errcode = 'check_violation';
  end if;
  delete from mentorat_objectifs where mentorat_id = mentorat and rang = numero;
end;
$$;

revoke execute on function retirer_objectif_mentorat(uuid, integer) from public, anon;
grant execute on function retirer_objectif_mentorat(uuid, integer) to authenticated;

-- --- 2. La semaine de l'élève : avancée, ressenti, avis avant le bilan ---------------------

alter table mentorat_semaines add column if not exists avancee text;
alter table mentorat_semaines add column if not exists ressenti integer;
alter table mentorat_semaines add column if not exists avis_verdict text;
alter table mentorat_semaines add column if not exists avis_texte text;
alter table mentorat_semaines add column if not exists semaine_le timestamptz;

alter table mentorat_semaines drop constraint if exists mentorat_semaines_avancee_valide;
alter table mentorat_semaines add constraint mentorat_semaines_avancee_valide
  check (avancee is null or avancee in ('bien', 'un_peu', 'bloque'));
alter table mentorat_semaines drop constraint if exists mentorat_semaines_ressenti_valide;
alter table mentorat_semaines add constraint mentorat_semaines_ressenti_valide
  check (ressenti is null or ressenti between 1 and 4);
alter table mentorat_semaines drop constraint if exists mentorat_semaines_avis_valide;
alter table mentorat_semaines add constraint mentorat_semaines_avis_valide
  check ((avis_verdict is null or avis_verdict in ('atteint', 'en_partie', 'pas_atteint'))
     and (avis_texte is null or char_length(btrim(avis_texte)) between 1 and 300));

-- L'élève écrit sa semaine en une fois ; une valeur nulle garde l'ancienne.
-- L'avis avant le bilan ne s'écrit qu'aux semaines 3, 6 et 9.
create or replace function ecrire_semaine_mentorat(
  mentorat uuid, son_avancee text, son_ressenti integer, son_point text, son_avis text, son_avis_texte text
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  m mentorats%rowtype;
  cette_semaine integer;
begin
  select * into m from mentorats where id = mentorat;
  if not found or m.eleve_id is distinct from auth.uid() or m.etat <> 'actif' then
    raise exception 'Mentorat : seul l eleve ecrit sa semaine, pendant le mentorat' using errcode = 'insufficient_privilege';
  end if;
  cette_semaine := semaine_du_mentorat(mentorat);
  if cette_semaine is null then
    raise exception 'Mentorat : en dehors des 9 semaines' using errcode = 'check_violation';
  end if;
  if son_avis is not null and cette_semaine not in (3, 6, 9) then
    raise exception 'Mentorat : l avis avant le bilan se donne aux semaines 3, 6 et 9' using errcode = 'check_violation';
  end if;
  insert into mentorat_semaines (mentorat_id, semaine, avancee, ressenti, point, point_le, avis_verdict, avis_texte, semaine_le)
  values (mentorat, cette_semaine, son_avancee, son_ressenti, nullif(btrim(son_point), ''),
          case when nullif(btrim(son_point), '') is not null then now() end,
          son_avis, nullif(btrim(son_avis_texte), ''), now())
  on conflict (mentorat_id, semaine) do update set
    avancee = coalesce(excluded.avancee, mentorat_semaines.avancee),
    ressenti = coalesce(excluded.ressenti, mentorat_semaines.ressenti),
    point = coalesce(excluded.point, mentorat_semaines.point),
    point_le = coalesce(excluded.point_le, mentorat_semaines.point_le),
    avis_verdict = coalesce(excluded.avis_verdict, mentorat_semaines.avis_verdict),
    avis_texte = coalesce(excluded.avis_texte, mentorat_semaines.avis_texte),
    semaine_le = now();
  return cette_semaine;
end;
$$;

revoke execute on function ecrire_semaine_mentorat(uuid, text, integer, text, text, text) from public, anon;
grant execute on function ecrire_semaine_mentorat(uuid, text, integer, text, text, text) to authenticated;

-- --- 3. Le bilan : verdict par objectif, raisons, suite, avancement figé -------------------

alter table mentorat_bilans add column if not exists verdicts jsonb;
alter table mentorat_bilans add column if not exists raisons text[];
alter table mentorat_bilans add column if not exists suite text;
alter table mentorat_bilans add column if not exists avancements jsonb;

alter table mentorat_bilans drop constraint if exists mentorat_bilans_raisons_valides;
alter table mentorat_bilans add constraint mentorat_bilans_raisons_valides
  check (raisons is null or raisons <@ array['classe_ancienne', 'moins_de_temps', 'trop_difficile', 'pas_assez_exercices', 'objectif_trop_large', 'autre']);
alter table mentorat_bilans drop constraint if exists mentorat_bilans_suite_valide;
alter table mentorat_bilans add constraint mentorat_bilans_suite_valide
  check (suite is null or suite in ('garder', 'passer', 'reduire', 'rythme'));

-- Le bilan structuré. `verdicts` : {"1": "atteint", "2": "en_partie"} ;
-- `avancements` : {"1": 100, "2": 56}, figés par l'application au moment du
-- bilan. Le verdict d'un objectif met à jour son état. L'ancien appel
-- ecrire_bilan_mentorat(mentorat, numero, texte) reste valide.
create or replace function ecrire_bilan_mentorat(
  mentorat uuid, numero integer, texte text, ses_verdicts jsonb, ses_raisons text[], sa_suite text, ses_avancements jsonb
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  en_cours integer;
  cle text;
  valeur text;
begin
  if not exists (select 1 from mentorats where id = mentorat and prof_id = auth.uid() and etat = 'actif') then
    raise exception 'Mentorat : seul le mentor ecrit les bilans, pendant le mentorat' using errcode = 'insufficient_privilege';
  end if;
  en_cours := semaine_du_mentorat(mentorat);
  if numero not in (3, 6, 9) or en_cours is null or en_cours < numero then
    raise exception 'Mentorat : bilan des semaines 3, 6 ou 9, une fois la semaine atteinte' using errcode = 'check_violation';
  end if;
  for cle, valeur in select key, value #>> '{}' from jsonb_each(coalesce(ses_verdicts, '{}'::jsonb)) loop
    if valeur not in ('atteint', 'en_partie', 'pas_atteint') then
      raise exception 'Mentorat : verdict inconnu (%)', valeur using errcode = 'check_violation';
    end if;
    update mentorat_objectifs
       set etat = valeur, atteint_le = case when valeur = 'atteint' then coalesce(atteint_le, now()) end
     where mentorat_id = mentorat and rang = cle::integer;
  end loop;
  insert into mentorat_bilans (mentorat_id, semaine, texte, verdicts, raisons, suite, avancements)
  values (mentorat, numero, btrim(texte), ses_verdicts, ses_raisons, sa_suite, ses_avancements)
  on conflict (mentorat_id, semaine) do update
    set texte = excluded.texte, verdicts = excluded.verdicts, raisons = excluded.raisons,
        suite = excluded.suite, avancements = excluded.avancements, ecrit_le = now();
end;
$$;

revoke execute on function ecrire_bilan_mentorat(uuid, integer, text, jsonb, text[], text, jsonb) from public, anon;
grant execute on function ecrire_bilan_mentorat(uuid, integer, text, jsonb, text[], text, jsonb) to authenticated;
