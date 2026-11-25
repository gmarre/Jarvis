-- =============================================================================
-- 0051 : l'email du parent ne se change plus une fois le parent rattache
--
-- Retours de Gauthier du 25 novembre 2026 (pilotage/RETOURS_25NOV.md, A5) :
-- « les eleves peuvent modifier l'adresse mail de leurs parents. Evidemment
-- que non, sinon ils vont changer l'adresse et les parents n'auront plus acces
-- a ce qu'ils font. »
--
-- Regle : des qu'un parent a confirme le lien envoye a son adresse (ligne de
-- parent_links confirmee pour l'adresse en cours), l'eleve ne peut plus
-- changer ni effacer email_parent depuis l'application. Avant la confirmation,
-- il peut encore corriger une faute de frappe : sinon un lien parti a une
-- mauvaise adresse bloquerait son compte pour toujours.
--
-- L'ecran n'a pas besoin de lire parent_links : consentement_parental_at
-- n'est pose que par la confirmation du parent (fonction accord-parental, y
-- compris l'invitation a 15 ans et plus) et retombe des que l'adresse change.
--
-- Trigger a part, plutot qu'une reprise de proteger_colonnes_profil (0038) :
-- la regle se lit seule, et la fonction de 0038 reste telle qu'en ligne. Les
-- appels du serveur (service_role) restent libres, comme dans 0038.
--
-- A coller seul dans le SQL Editor. Rejouable.
-- =============================================================================

create or replace function verrouiller_email_parent()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') <> 'authenticated' then
    return new;
  end if;
  if new.email_parent is distinct from old.email_parent
     and old.email_parent is not null
     and exists (
       select 1 from parent_links l
       where l.eleve_id = old.id
         and l.confirme_le is not null
         and lower(l.email_parent) = lower(old.email_parent)
     ) then
    raise exception 'Ton parent a confirme son adresse : elle ne se change plus depuis ton compte'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;

revoke execute on function verrouiller_email_parent() from public, anon, authenticated;

drop trigger if exists profiles_email_parent_verrouille on profiles;
create trigger profiles_email_parent_verrouille
  before update on profiles
  for each row execute function verrouiller_email_parent();
