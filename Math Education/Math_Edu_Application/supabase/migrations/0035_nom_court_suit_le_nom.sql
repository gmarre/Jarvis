-- =============================================================================
-- 0035 : le nom affiche d'un professeur suit son prenom et son nom
-- (demande de Gauthier du 2 novembre 2026 : le nom de famille est maintenant
-- demande a l'inscription et modifiable depuis /profil).
--
-- `teachers.nom_court` (« Marc B. ») n'etait calcule qu'a la creation de la
-- ligne (0002). Un professeur inscrit sans nom de famille restait « Marc »
-- pour toujours, meme apres l'avoir renseigne. Le declencheur ne remplace
-- `nom_court` que s'il vaut encore la valeur par defaut de l'ancien nom : un
-- nom affiche choisi a la main n'est jamais ecrase.
--
-- A coller seul dans le SQL Editor. Rejouable.
-- =============================================================================

create or replace function maj_nom_court_prof()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.teachers
     set nom_court = public.nom_court_par_defaut(new.prenom, new.nom)
   where id = new.id
     and nom_court = public.nom_court_par_defaut(old.prenom, old.nom);
  return new;
end;
$$;

revoke execute on function maj_nom_court_prof() from public, anon;

drop trigger if exists profiles_nom_court_prof on profiles;
create trigger profiles_nom_court_prof
  after update of prenom, nom on profiles
  for each row
  when (new.role = 'prof' and (new.prenom is distinct from old.prenom or new.nom is distinct from old.nom))
  execute function maj_nom_court_prof();

-- Rattrapage : professeurs dont le nom affiche est reste le prenom seul alors
-- que leur nom de famille est connu.
update teachers t
   set nom_court = nom_court_par_defaut(p.prenom, p.nom)
  from profiles p
 where p.id = t.id
   and p.role = 'prof'
   and coalesce(trim(p.nom), '') <> ''
   and t.nom_court = nom_court_par_defaut(p.prenom, '');
