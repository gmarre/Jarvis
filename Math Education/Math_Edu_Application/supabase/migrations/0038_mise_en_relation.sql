-- =============================================================================
-- 0038 : mise en relation entre eleves et professeurs (sprint C10)
--
-- Retours de Gauthier n° 13 et 14 : un eleve trouve un professeur, un
-- professeur trouve des eleves d'un niveau, et la demande de suivi part dans
-- les deux sens. Decisions du 2 novembre 2026 : seuls les eleves « visibles
-- des professeurs » sont montres, avec l'accord du parent avant 15 ans ;
-- prenom, classe et domaines a travailler, ni nom, ni photo, ni graphe avant
-- que l'eleve accepte. Arbitrages du chef de projet du 3 novembre (garde-fous
-- contre le demarchage) dans pilotage/DECISIONS.md.
--
--   1. profiles.visible_profs : coche seul a 15 ans et plus ; avant, par
--      l'accord du parent (fonction accord-parental, champ « visible_profs »,
--      ecrit avec la cle du serveur) ; decocher est toujours libre.
--   2. suivis.demande_par : l'eleve demande ou le professeur propose, l'autre
--      repond. Si l'un demande pendant que l'autre a deja propose, le suivi
--      s'ouvre.
--   3. proposer_suivi : professeur verifie, eleve visible, 10 propositions par
--      24 h au plus, pas de relance avant 30 jours apres un refus de l'eleve.
--   4. eleves_visibles : l'annuaire du professeur, sans nom ni photo.
--
-- A coller seul dans le SQL Editor. Rejouable.
-- =============================================================================

-- --- 1. Visible des professeurs ----------------------------------------------------

alter table profiles add column if not exists visible_profs boolean not null default false;

alter table modifications_profil drop constraint if exists modifications_profil_champ_check;
alter table modifications_profil add constraint modifications_profil_champ_check
  check (champ in ('date_naissance', 'email', 'niveau_scolaire', 'visible_profs'));

-- Reprise de 0034 a l'identique, plus la regle de visible_profs.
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

  -- Visible des professeurs (0038) : seul a 15 ans et plus, avec l'accord du
  -- parent avant. Se retirer de l'annuaire ne donne aucun droit : toujours libre.
  if new.visible_profs and not old.visible_profs
     and (old.date_naissance is null or age_en_annees(old.date_naissance) < 15) then
    raise exception 'Avant 15 ans, etre visible des professeurs demande l''accord du parent'
      using errcode = 'insufficient_privilege';
  end if;

  -- Consentement a refaire : nouvelle date sous 15 ans, ou parent different.
  -- Retirer un consentement ne donne aucun droit : la base peut le faire seule.
  -- L'accord d'etre visible des professeurs tombe avec lui.
  if new.date_naissance is distinct from old.date_naissance
     and new.date_naissance is not null
     and age_en_annees(new.date_naissance) < 15
     and (old.date_naissance is null or age_en_annees(old.date_naissance) >= 15) then
    new.consentement_parental_at := null;
    new.visible_profs := false;
  end if;
  if new.email_parent is distinct from old.email_parent then
    new.consentement_parental_at := null;
    if old.date_naissance is null or age_en_annees(old.date_naissance) < 15 then
      new.visible_profs := false;
    end if;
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

-- Un eleve que l'annuaire des professeurs peut montrer : visible, compte non
-- bloque par un refus du parent, et consentement donne avant 15 ans.
create or replace function eleve_visible(eleve uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from profiles p
    where p.id = eleve
      and p.role = 'eleve'
      and p.visible_profs
      and p.consentement_refuse_le is null
      and p.date_naissance is not null
      and (age_en_annees(p.date_naissance) >= 15 or p.consentement_parental_at is not null)
  );
$$;

revoke execute on function eleve_visible(uuid) from public, anon, authenticated;

-- --- 2. Demande dans les deux sens --------------------------------------------------

alter table suivis add column if not exists demande_par text not null default 'eleve';
alter table suivis drop constraint if exists suivis_demande_par_valide;
alter table suivis add constraint suivis_demande_par_valide check (demande_par in ('eleve', 'prof'));

-- Demande de l'eleve, a un professeur verifie. Une demande refusee ou un suivi
-- termine peut etre redemande ; une proposition du professeur en attente est
-- acceptee par la demande (0038).
create or replace function demander_suivi(prof uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  existant suivis%rowtype;
  id_suivi uuid;
begin
  if role_actuel() is distinct from 'eleve' then
    raise exception 'Seul un eleve demande un suivi' using errcode = 'insufficient_privilege';
  end if;
  if not prof_verifie(prof) then
    raise exception 'Professeur inconnu' using errcode = 'insufficient_privilege';
  end if;

  select * into existant from suivis where prof_id = prof and eleve_id = auth.uid() for update;
  if found then
    if existant.etat = 'demande' and existant.demande_par = 'prof' then
      update suivis set etat = 'actif', accepte_le = now() where id = existant.id;
    elsif existant.etat in ('refuse', 'termine') then
      update suivis
         set etat = 'demande', demande_par = 'eleve', demande_le = now(), accepte_le = null, termine_le = null
       where id = existant.id;
    end if;
    return existant.id;
  end if;

  insert into suivis (prof_id, eleve_id, demande_par) values (prof, auth.uid(), 'eleve')
  returning id into id_suivi;
  return id_suivi;
end;
$$;

revoke execute on function demander_suivi(uuid) from public, anon;
grant execute on function demander_suivi(uuid) to authenticated;

-- Proposition du professeur a un eleve visible (0038).
create or replace function proposer_suivi(eleve uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  existant suivis%rowtype;
  id_suivi uuid;
begin
  if role_actuel() is distinct from 'prof' or not prof_verifie(auth.uid()) then
    raise exception 'Seul un professeur verifie propose un suivi' using errcode = 'insufficient_privilege';
  end if;
  if not eleve_visible(eleve) then
    raise exception 'Eleve introuvable' using errcode = 'insufficient_privilege';
  end if;

  select * into existant from suivis where prof_id = auth.uid() and eleve_id = eleve for update;
  if found then
    if existant.etat = 'actif' or (existant.etat = 'demande' and existant.demande_par = 'prof') then
      return existant.id;
    end if;
    if existant.etat = 'demande' then
      -- L'eleve avait deja demande : la proposition vaut acceptation.
      update suivis set etat = 'actif', accepte_le = now() where id = existant.id;
      return existant.id;
    end if;
    if existant.etat = 'refuse' and existant.demande_par = 'prof'
       and existant.demande_le > now() - interval '30 days' then
      raise exception 'Cet eleve a refuse il y a moins de 30 jours' using errcode = 'check_violation';
    end if;
  end if;

  -- Contre le demarchage : 10 propositions par 24 h au plus.
  if (select count(*) from suivis
       where prof_id = auth.uid() and demande_par = 'prof' and demande_le > now() - interval '24 hours') >= 10 then
    raise exception 'Dix propositions par jour au plus' using errcode = 'check_violation';
  end if;

  if existant.id is not null then
    update suivis
       set etat = 'demande', demande_par = 'prof', demande_le = now(), accepte_le = null, termine_le = null
     where id = existant.id;
    return existant.id;
  end if;

  insert into suivis (prof_id, eleve_id, demande_par) values (auth.uid(), eleve, 'prof')
  returning id into id_suivi;
  return id_suivi;
end;
$$;

revoke execute on function proposer_suivi(uuid) from public, anon;
grant execute on function proposer_suivi(uuid) to authenticated;

-- Reponse a une demande : le professeur a celle de l'eleve, l'eleve a la
-- proposition du professeur.
create or replace function repondre_suivi(suivi uuid, accepte boolean)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  nouvel_etat text := case when accepte then 'actif' else 'refuse' end;
begin
  update suivis
     set etat = nouvel_etat, accepte_le = case when accepte then now() else null end
   where id = suivi and etat = 'demande'
     and ((demande_par = 'eleve' and prof_id = auth.uid())
          or (demande_par = 'prof' and eleve_id = auth.uid()));
  if not found then
    raise exception 'Demande introuvable' using errcode = 'insufficient_privilege';
  end if;
  return nouvel_etat;
end;
$$;

revoke execute on function repondre_suivi(uuid, boolean) from public, anon;
grant execute on function repondre_suivi(uuid, boolean) to authenticated;

-- mes_suivis_prof (0020) garde sa forme : la rejouer apres 0038 doit rester
-- possible. Le professeur lit demande_par dans suivis, que la politique de
-- 0020 lui ouvre deja.

-- --- 3. Annuaire du professeur ------------------------------------------------------

-- Eleves visibles d'une classe (par defaut, celles que le professeur
-- enseigne), avec leurs trois domaines les plus faibles sur leur classe. Ni
-- nom, ni photo, ni graphe : ils viennent avec le suivi accepte.
drop function if exists eleves_visibles(text);
create function eleves_visibles(classe text default null)
returns table (eleve_id uuid, prenom text, niveau_scolaire text, domaines text[], etat_suivi text, demande_par text)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  classes text[];
begin
  if role_actuel() is distinct from 'prof' or not prof_verifie(auth.uid()) then
    raise exception 'Reserve aux professeurs verifies' using errcode = 'insufficient_privilege';
  end if;
  if classe is not null then
    classes := array[classe];
  else
    select nullif(t.niveaux, '{}') into classes from teachers t where t.id = auth.uid();
  end if;

  return query
  select p.id, p.prenom, p.niveau_scolaire::text,
         coalesce((
           select array_agg(d.domain order by d.ratio, d.total desc, d.domain)
           from (
             select cs.domain,
                    count(*) as total,
                    count(sp.skill_id) filter (where sp.status = 'mastered')::numeric / count(*) as ratio
             from content_skills cs
             left join skill_progress sp on sp.user_id = p.id and sp.skill_id = cs.id
             where cs.school_level = p.niveau_scolaire::text
             group by cs.domain
             having count(sp.skill_id) filter (where sp.status = 'mastered') < count(*)
             order by ratio, total desc, cs.domain
             limit 3
           ) d
           -- Sans test d'entree, rien a dire de ses domaines.
           where exists (select 1 from skill_progress x where x.user_id = p.id)
         ), '{}'),
         s.etat, s.demande_par
  from profiles p
  left join suivis s on s.eleve_id = p.id and s.prof_id = auth.uid()
  where eleve_visible(p.id)
    and (classes is null or p.niveau_scolaire::text = any (classes))
  order by p.niveau_scolaire, p.prenom
  limit 200;
end;
$$;

revoke execute on function eleves_visibles(text) from public, anon;
grant execute on function eleves_visibles(text) to authenticated;
