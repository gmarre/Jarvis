-- =============================================================================
-- 0034 : la classe d'un mineur se change avec l'accord de son parent
-- (decision de Gauthier du 27 octobre 2026), comme sa date de naissance et
-- son email (0011).
--
-- La classe fixe la fenetre du test d'entree (0033) : la revue du sprint C4 a
-- montre qu'un eleve de 6e qui se declarait en 3e le temps du test se faisait
-- supposer presque tout le programme, visible de son parent et de son
-- professeur. La premiere saisie, a l'inscription, reste libre. La demande
-- passe par la fonction `accord-parental` (champ « niveau_scolaire »).
--
-- A coller seul dans le SQL Editor. Rejouable.
-- =============================================================================

alter table modifications_profil drop constraint if exists modifications_profil_champ_check;
alter table modifications_profil add constraint modifications_profil_champ_check
  check (champ in ('date_naissance', 'email', 'niveau_scolaire'));

-- Reprise de 0011 a l'identique, plus la regle de la classe.
create or replace function proteger_colonnes_profil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Les appels serveur (service_role) ne sont pas concernes : c'est par eux
  -- que passent les modifications acceptees par le parent.
  if coalesce(auth.role(), '') <> 'authenticated' then
    return new;
  end if;

  -- Role : choisi une fois (0010).
  if new.role is distinct from old.role then
    if old.role_choisi_le is not null then
      raise exception 'Le role ne se modifie pas depuis le client'
        using errcode = 'insufficient_privilege';
    end if;
    new.role_choisi_le := now();
  elsif old.role_choisi_le is null
        and (new.role <> 'eleve' or new.niveau_scolaire is not null) then
    new.role_choisi_le := now();
  else
    new.role_choisi_le := old.role_choisi_le;
  end if;

  if new.consentement_parental_at is distinct from old.consentement_parental_at then
    raise exception 'Le consentement parental se confirme par le lien envoye au parent'
      using errcode = 'insufficient_privilege';
  end if;

  -- Date de naissance : la premiere saisie (/bienvenue) est libre ; ensuite un
  -- mineur passe par l'accord de son parent.
  if new.date_naissance is distinct from old.date_naissance
     and old.date_naissance is not null
     and age_en_annees(old.date_naissance) < 18 then
    raise exception 'La date de naissance d''un mineur se modifie avec l''accord du parent'
      using errcode = 'insufficient_privilege';
  end if;

  -- Classe : la premiere saisie (/bienvenue) est libre ; ensuite un mineur
  -- passe par l'accord de son parent (0034). Elle fixe la fenetre du test
  -- d'entree : un eleve qui se declarait en 3e se faisait supposer presque
  -- tout le programme (revue C4).
  if new.niveau_scolaire is distinct from old.niveau_scolaire
     and old.niveau_scolaire is not null
     and old.date_naissance is not null
     and age_en_annees(old.date_naissance) < 18 then
    raise exception 'La classe d''un mineur se modifie avec l''accord du parent'
      using errcode = 'insufficient_privilege';
  end if;

  -- Consentement a refaire : nouvelle date sous 15 ans, ou parent different.
  -- Retirer un consentement ne donne aucun droit : la base peut le faire seule.
  if new.date_naissance is distinct from old.date_naissance
     and new.date_naissance is not null
     and age_en_annees(new.date_naissance) < 15
     and (old.date_naissance is null or age_en_annees(old.date_naissance) >= 15) then
    new.consentement_parental_at := null;
  end if;
  if new.email_parent is distinct from old.email_parent then
    new.consentement_parental_at := null;
  end if;

  -- Ces trois colonnes sont silencieusement remises a leur valeur : le client
  -- les renvoie parfois sans intention de les changer.
  new.email := old.email;
  new.cree_le := old.cree_le;
  new.abonnement := old.abonnement;

  return new;
end;
$$;

revoke execute on function proteger_colonnes_profil() from public, anon, authenticated;
