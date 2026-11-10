-- 0043 : la maitrise revue (audit R4, decisions de Gauthier du 10 novembre
-- 2026, D2 a D4 ; regle dans supabase/functions/_shared/maitrise.ts).
--
-- Pourquoi :
-- 1. D2 : le niveau 5 vient des controles seuls, le sans-faute au grand
--    probleme n'est plus une condition. Les lignes restees a 4 apres tous
--    leurs controles, faute de sans-faute, passent a 5 : la nouvelle regle
--    les y aurait mises (comptes d'essai seulement, rien n'est deploye).
-- 2. D4 : une supposee du test se verifie par une reponse. La colonne
--    `suppose` (0033) n'etait pas remise a faux par le serveur : une ligne
--    rouverte (niveau 3 ou moins) ou reacquise par le travail (controle
--    programme) la gardait. On la remet a faux la ou elle ment. Une supposee
--    deja touchee mais jamais verifiee (niveau 4, sans controle) la garde :
--    c'est elle que Go fera verifier.
-- 3. La colonne `suppose` rejoint les colonnes que le navigateur ne peut pas
--    changer (trigger proteger_progression de 0021, audit R4, T10).
--
-- Rejouable : les deux mises a jour ne trouvent plus rien au second passage,
-- la fonction est remplacee.

-- 1. et 2. Ecritures du serveur : le trigger laisse passer ce role.
update skill_progress
   set suppose = false
 where suppose and (niveau < 4 or prochain_controle is not null);

update skill_progress
   set niveau = 5
 where niveau = 4
   and prochain_controle is null
   and not suppose
   and controles_reussis >= (case when valide_par_test then 2 else 3 end);

-- 3. Meme fonction que 0021, avec `suppose` en plus.
create or replace function proteger_progression()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;
  if (new.user_id, new.skill_id, new.status, new.recent, new.score, new.attempts,
      new.niveau, new.exercices_reussis, new.controles_reussis, new.prochain_controle,
      new.valide_par_test, new.suppose)
     is distinct from
     (old.user_id, old.skill_id, old.status, old.recent, old.score, old.attempts,
      old.niveau, old.exercices_reussis, old.controles_reussis, old.prochain_controle,
      old.valide_par_test, old.suppose)
  then
    raise exception 'progression ecrite par le serveur : seule la relecture des cartes se modifie ici'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function proteger_progression() from public, anon, authenticated;
