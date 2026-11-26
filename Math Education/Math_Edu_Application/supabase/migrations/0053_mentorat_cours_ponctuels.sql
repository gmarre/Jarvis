-- =============================================================================
-- 0053 : mentorat et cours ponctuels (R13), messages non lus et appareils (R14)
--
-- Retours de Gauthier du 25 novembre 2026 (pilotage/RETOURS_25NOV.md, §1 a
-- §3) et decisions du 25 et du 26 novembre (pilotage/DECISIONS.md,
-- pilotage/PLAN_R13_MENTORAT.md) :
--   - messages, devoirs et objectifs reserves a un MENTORAT ACTIF ; hors
--     mentorat, un professeur et un ancien eleve n'ont que le compte rendu de
--     cours et la note ; les anciens messages restent lisibles ;
--   - le professeur ne lit la progression d'un eleve que pour un cours a
--     venir ou en cours ou il est inscrit, ou dans un mentorat actif (jamais
--     apres le cours) ; le prenom des inscrits passe toujours par
--     inscrits_du_creneau (0046), le compte rendu (0049) n'en depend pas ;
--   - un creneau s'ouvre a tous, aux anciens eleves ou aux mentores ;
--   - « mes anciens eleves » et « mes anciens profs », d'apres les cours finis ;
--   - l'eleve note un cours fini sur 5 etoiles, une fois, dans les 14 jours ;
--     moyenne publique a partir de 3 avis, commentaire au seul professeur ;
--   - messages non lus par fil (icone Messages, R14) ;
--   - jetons d'appareil pour les notifications poussees (R14, Firebase).
--
-- A coller seul dans le SQL Editor, apres 0052. Rejouable.
-- =============================================================================

-- --- 1. Mentorat actif entre deux comptes -----------------------------------------

create or replace function mentorat_actif_entre(prof uuid, eleve uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  -- Le suivi qui porte le mentorat doit etre actif aussi : un suivi termine
  -- ferme tout, comme avant 0053.
  select exists (
    select 1 from mentorats m join suivis s on s.id = m.suivi_id
    where m.prof_id = prof and m.eleve_id = eleve and m.etat = 'actif' and s.etat = 'actif'
  );
$$;

revoke execute on function mentorat_actif_entre(uuid, uuid) from public, anon;
grant execute on function mentorat_actif_entre(uuid, uuid) to authenticated;

-- Devoirs, objectifs (0027) et lecture des controles prevus (0036) passent
-- tous par suit_activement : la redefinir sur le mentorat change les trois.
create or replace function suit_activement(eleve uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select mentorat_actif_entre(auth.uid(), eleve);
$$;

revoke execute on function suit_activement(uuid) from public, anon;
grant execute on function suit_activement(uuid) to authenticated;

-- --- 2. Messages : ecrire seulement dans un mentorat actif ---------------------------

drop policy if exists messages_suivi_insert on messages_suivi;
create policy messages_suivi_insert on messages_suivi
  for insert to authenticated
  with check (
    auteur_id = auth.uid()
    and signale_le is null
    and participe_au_suivi(suivi_id)
    and exists (
      select 1 from suivis s
      where s.id = suivi_id and s.etat = 'actif' and mentorat_actif_entre(s.prof_id, s.eleve_id)
    )
  );

-- --- 3. Progression lue par le professeur : cours a venir ou mentorat ----------------

create or replace function est_prof_de(eleve uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from profiles p
    where p.id = eleve and p.partage_progression_prof
      and (
        exists (
          select 1 from bookings b join availability_slots s on s.id = b.slot_id
          where b.eleve_id = eleve and s.prof_id = auth.uid()
            and s.start_at + make_interval(mins => s.duree_min) >= now()
        )
        or mentorat_actif_entre(auth.uid(), eleve)
      )
  );
$$;

revoke execute on function est_prof_de(uuid) from public, anon, authenticated;

-- --- 4. Creneaux ouverts a tous, aux anciens eleves ou aux mentores -------------------

alter table availability_slots add column if not exists ouvert_a text not null default 'tous';
alter table availability_slots drop constraint if exists availability_slots_ouvert_a_valide;
alter table availability_slots add constraint availability_slots_ouvert_a_valide
  check (ouvert_a in ('tous', 'anciens', 'mentores'));
-- Les creneaux « reserves aux suivis » (0020) deviennent « mentores ».
update availability_slots set ouvert_a = 'mentores' where reserve_suivi and ouvert_a = 'tous';

-- L'application d'avant 0053 envoie encore reserve_suivi : il vaut « mentores ».
create or replace function creneau_ouvert_a_compat()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.reserve_suivi and new.ouvert_a = 'tous' then
    new.ouvert_a := 'mentores';
  end if;
  return new;
end;
$$;

drop trigger if exists availability_slots_ouvert_a_compat on availability_slots;
create trigger availability_slots_ouvert_a_compat
  before insert or update on availability_slots
  for each row execute function creneau_ouvert_a_compat();

-- Un ancien eleve : au moins un cours fini avec ce professeur.
create or replace function est_ancien_eleve_de(prof uuid, eleve uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from bookings b join availability_slots s on s.id = b.slot_id
    where s.prof_id = prof and b.eleve_id = eleve
      and s.start_at + make_interval(mins => s.duree_min) < now()
  );
$$;

revoke execute on function est_ancien_eleve_de(uuid, uuid) from public, anon;
grant execute on function est_ancien_eleve_de(uuid, uuid) to authenticated;

create or replace function peut_voir_creneau_ouvert(p_prof uuid, p_ouvert text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_prof = auth.uid()
      or (prof_verifie(p_prof)
          and (p_ouvert = 'tous'
               or (p_ouvert = 'anciens' and (est_ancien_eleve_de(p_prof, auth.uid()) or mentorat_actif_entre(p_prof, auth.uid())))
               or (p_ouvert = 'mentores' and mentorat_actif_entre(p_prof, auth.uid()))));
$$;

revoke execute on function peut_voir_creneau_ouvert(uuid, text) from public, anon;
grant execute on function peut_voir_creneau_ouvert(uuid, text) to authenticated;

drop policy if exists availability_slots_select_verifies on availability_slots;
create policy availability_slots_select_verifies on availability_slots
  for select to authenticated
  using (peut_voir_creneau_ouvert(prof_id, ouvert_a));

-- Reserver : la meme regle, lue depuis la reservation.
create or replace function peut_voir_creneau(creneau uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from availability_slots s
    where s.id = creneau and peut_voir_creneau_ouvert(s.prof_id, s.ouvert_a)
  );
$$;

revoke execute on function peut_voir_creneau(uuid) from public, anon;
grant execute on function peut_voir_creneau(uuid) to authenticated;

-- --- 5. Anciens eleves, anciens profs ------------------------------------------------

-- Pour le professeur : ses anciens eleves, sans nom de famille ni photo.
create or replace function mes_anciens_eleves()
returns table (eleve_id uuid, prenom text, niveau_scolaire text, nb_cours bigint, dernier_cours timestamptz, mentorat text)
language sql
stable
security definer
set search_path = public
as $$
  select b.eleve_id, p.prenom, p.niveau_scolaire::text, count(*), max(s.start_at),
         (select m.etat from mentorats m where m.prof_id = auth.uid() and m.eleve_id = b.eleve_id
          order by m.propose_le desc limit 1)
  from bookings b
  join availability_slots s on s.id = b.slot_id
  join profiles p on p.id = b.eleve_id
  where s.prof_id = auth.uid() and s.start_at + make_interval(mins => s.duree_min) < now()
  group by b.eleve_id, p.prenom, p.niveau_scolaire
  order by max(s.start_at) desc;
$$;

revoke execute on function mes_anciens_eleves() from public, anon;
grant execute on function mes_anciens_eleves() to authenticated;

-- Pour l'eleve : ses anciens professeurs.
create or replace function mes_anciens_profs()
returns table (prof_id uuid, nom_court text, nb_cours bigint, dernier_cours timestamptz, mentorat text)
language sql
stable
security definer
set search_path = public
as $$
  select s.prof_id, t.nom_court, count(*), max(s.start_at),
         (select m.etat from mentorats m where m.prof_id = s.prof_id and m.eleve_id = auth.uid()
          order by m.propose_le desc limit 1)
  from bookings b
  join availability_slots s on s.id = b.slot_id
  join teachers t on t.id = s.prof_id
  where b.eleve_id = auth.uid() and s.start_at + make_interval(mins => s.duree_min) < now()
  group by s.prof_id, t.nom_court
  order by max(s.start_at) desc;
$$;

revoke execute on function mes_anciens_profs() from public, anon;
grant execute on function mes_anciens_profs() to authenticated;

-- Proposer un mentorat a un ancien eleve (C1, P3) : le suivi est le support
-- technique du mentorat (0050) ; il s'ouvre ou se rouvre ici. Il ne donne rien
-- par lui-meme depuis 0053 : messages, devoirs et progression attendent que le
-- mentorat soit accepte (le parent avant 15 ans, l'eleve ensuite, 0050).
create or replace function proposer_mentorat_ancien(eleve uuid, objectifs text[])
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  le_suivi uuid;
begin
  if not est_ancien_eleve_de(auth.uid(), eleve) then
    raise exception 'Mentorat : seulement pour un eleve qui a deja eu un cours avec toi' using errcode = 'insufficient_privilege';
  end if;
  select id into le_suivi from suivis where prof_id = auth.uid() and eleve_id = eleve;
  if le_suivi is null then
    insert into suivis (prof_id, eleve_id, etat, accepte_le, demande_par)
    values (auth.uid(), eleve, 'actif', now(), 'prof')
    returning id into le_suivi;
  else
    update suivis set etat = 'actif', accepte_le = coalesce(accepte_le, now()), termine_le = null
     where id = le_suivi and etat <> 'actif';
  end if;
  return proposer_mentorat(le_suivi, objectifs);
end;
$$;

revoke execute on function proposer_mentorat_ancien(uuid, text[]) from public, anon;
grant execute on function proposer_mentorat_ancien(uuid, text[]) to authenticated;

-- --- 6. Note du cours sur 5 etoiles ------------------------------------------------------

create table if not exists avis_cours (
  id           uuid        primary key default gen_random_uuid(),
  creneau_id   uuid        not null references availability_slots (id) on delete cascade,
  eleve_id     uuid        not null references profiles (id) on delete cascade,
  prof_id      uuid        not null references profiles (id) on delete cascade,
  note         integer     not null check (note between 1 and 5),
  commentaire  text        check (commentaire is null or char_length(btrim(commentaire)) between 1 and 500),
  cree_le      timestamptz not null default now(),
  unique (creneau_id, eleve_id)
);

create index if not exists avis_cours_prof_idx on avis_cours (prof_id, cree_le desc);

alter table avis_cours enable row level security;

-- L'eleve relit ses avis ; le professeur lit les siens (commentaire compris).
drop policy if exists avis_cours_lecture on avis_cours;
create policy avis_cours_lecture on avis_cours
  for select to authenticated
  using (eleve_id = auth.uid() or prof_id = auth.uid());

revoke insert, update, delete on avis_cours from authenticated, anon;
grant select on avis_cours to authenticated;

create or replace function noter_cours(creneau uuid, note integer, commentaire text default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  s availability_slots%rowtype;
  nouveau uuid;
begin
  select * into s from availability_slots where id = creneau;
  if not found or not exists (select 1 from bookings b where b.slot_id = creneau and b.eleve_id = auth.uid()) then
    raise exception 'Avis : seul un eleve inscrit note le cours' using errcode = 'insufficient_privilege';
  end if;
  if s.start_at + make_interval(mins => s.duree_min) > now() then
    raise exception 'Avis : le cours n''est pas encore fini' using errcode = 'check_violation';
  end if;
  if s.start_at + make_interval(mins => s.duree_min) < now() - interval '14 days' then
    raise exception 'Avis : un cours se note dans les 14 jours' using errcode = 'check_violation';
  end if;
  insert into avis_cours (creneau_id, eleve_id, prof_id, note, commentaire)
  values (creneau, auth.uid(), s.prof_id, note, nullif(btrim(coalesce(commentaire, '')), ''))
  returning id into nouveau;
  return nouveau;
end;
$$;

revoke execute on function noter_cours(uuid, integer, text) from public, anon;
grant execute on function noter_cours(uuid, integer, text) to authenticated;

-- Les cours finis depuis moins de 14 jours que l'eleve n'a pas encore notes
-- (la carte « Note ton cours » de l'accueil ; le catalogue ne garde que les
-- creneaux a venir).
create or replace function mes_cours_a_noter()
returns table (creneau_id uuid, prof_id uuid, nom_court text, start_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select s.id, s.prof_id, t.nom_court, s.start_at
  from bookings b
  join availability_slots s on s.id = b.slot_id
  join teachers t on t.id = s.prof_id
  where b.eleve_id = auth.uid()
    and s.start_at + make_interval(mins => s.duree_min) < now()
    and s.start_at + make_interval(mins => s.duree_min) >= now() - interval '14 days'
    and not exists (select 1 from avis_cours a where a.creneau_id = s.id and a.eleve_id = auth.uid())
  order by s.start_at desc;
$$;

revoke execute on function mes_cours_a_noter() from public, anon;
grant execute on function mes_cours_a_noter() to authenticated;

-- Moyenne publique, seulement a partir de 3 avis (decision du 25 novembre 2026).
create or replace function note_moyenne_prof(prof uuid)
returns table (moyenne numeric, nombre bigint)
language sql
stable
security definer
set search_path = public
as $$
  select round(avg(note)::numeric, 1), count(*)
  from avis_cours where prof_id = prof
  having count(*) >= 3;
$$;

revoke execute on function note_moyenne_prof(uuid) from public, anon;
grant execute on function note_moyenne_prof(uuid) to authenticated;

-- --- 6 bis. Un mot du professeur pour chaque eleve du cours (C3, P2) -------------------------
-- « Chaque eleve a son petit compte rendu apres son cours » : en plus du compte
-- rendu commun du creneau (0049), un mot personnel par inscrit, lu par cet
-- eleve et son parent seulement (jamais par les autres inscrits).

create table if not exists comptes_rendus_eleves (
  slot_id     uuid        not null references availability_slots (id) on delete cascade,
  eleve_id    uuid        not null references profiles (id) on delete cascade,
  prof_id     uuid        not null references profiles (id) on delete cascade,
  mot         text        not null check (char_length(btrim(mot)) between 1 and 400),
  cree_le     timestamptz not null default now(),
  modifie_le  timestamptz not null default now(),
  primary key (slot_id, eleve_id)
);

create or replace function voit_le_mot(eleve uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() = eleve or est_parent_de(eleve);
$$;

revoke execute on function voit_le_mot(uuid) from public, anon;
grant execute on function voit_le_mot(uuid) to authenticated;

alter table comptes_rendus_eleves enable row level security;
drop policy if exists comptes_rendus_eleves_lecture on comptes_rendus_eleves;
create policy comptes_rendus_eleves_lecture on comptes_rendus_eleves
  for select to authenticated
  using (prof_id = auth.uid() or voit_le_mot(eleve_id));
revoke insert, update, delete on comptes_rendus_eleves from authenticated, anon;
grant select on comptes_rendus_eleves to authenticated;

create or replace function ecrire_mot_eleve(creneau uuid, eleve uuid, mot text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not peut_ecrire_compte_rendu(creneau) then
    raise exception 'Compte rendu : seul le professeur du cours, une fois commence' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from bookings b where b.slot_id = creneau and b.eleve_id = eleve) then
    raise exception 'Compte rendu : cet eleve n''etait pas inscrit' using errcode = 'insufficient_privilege';
  end if;
  insert into comptes_rendus_eleves (slot_id, eleve_id, prof_id, mot)
  values (creneau, eleve, auth.uid(), btrim(mot))
  on conflict (slot_id, eleve_id) do update set mot = btrim(excluded.mot), modifie_le = now();
end;
$$;

revoke execute on function ecrire_mot_eleve(uuid, uuid, text) from public, anon;
grant execute on function ecrire_mot_eleve(uuid, uuid, text) to authenticated;

-- --- 7. Messages non lus (R14) --------------------------------------------------------------

create table if not exists lectures_fil (
  user_id      uuid        not null references profiles (id) on delete cascade,
  suivi_id     uuid        not null references suivis (id) on delete cascade,
  lu_jusqu_au  timestamptz not null default now(),
  primary key (user_id, suivi_id)
);

alter table lectures_fil enable row level security;
drop policy if exists lectures_fil_les_miennes on lectures_fil;
create policy lectures_fil_les_miennes on lectures_fil
  for select to authenticated
  using (user_id = auth.uid());
revoke insert, update, delete on lectures_fil from authenticated, anon;
grant select on lectures_fil to authenticated;

create or replace function marquer_fil_lu(suivi uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not participe_au_suivi(suivi) then
    raise exception 'Fil introuvable' using errcode = 'insufficient_privilege';
  end if;
  insert into lectures_fil (user_id, suivi_id, lu_jusqu_au) values (auth.uid(), suivi, now())
  on conflict (user_id, suivi_id) do update set lu_jusqu_au = now();
end;
$$;

revoke execute on function marquer_fil_lu(uuid) from public, anon;
grant execute on function marquer_fil_lu(uuid) to authenticated;

-- Messages des autres, arrives apres la derniere lecture, par fil.
create or replace function mes_non_lus()
returns table (suivi_id uuid, non_lus bigint)
language sql
stable
security definer
set search_path = public
as $$
  select m.suivi_id, count(*)
  from messages_suivi m
  left join lectures_fil l on l.suivi_id = m.suivi_id and l.user_id = auth.uid()
  where participe_au_suivi(m.suivi_id)
    and m.auteur_id is distinct from auth.uid()
    and m.cree_le > coalesce(l.lu_jusqu_au, '-infinity'::timestamptz)
  group by m.suivi_id;
$$;

revoke execute on function mes_non_lus() from public, anon;
grant execute on function mes_non_lus() to authenticated;

-- --- 8. Appareils pour les notifications poussees (R14, Firebase) -------------------------

create table if not exists appareils_notifications (
  jeton       text        primary key check (char_length(jeton) between 20 and 4096),
  user_id     uuid        not null references profiles (id) on delete cascade,
  plateforme  text        not null check (plateforme in ('android', 'ios', 'web')),
  cree_le     timestamptz not null default now(),
  vu_le       timestamptz not null default now()
);

create index if not exists appareils_notifications_user_idx on appareils_notifications (user_id);

alter table appareils_notifications enable row level security;
drop policy if exists appareils_les_miens on appareils_notifications;
create policy appareils_les_miens on appareils_notifications
  for select to authenticated
  using (user_id = auth.uid());
revoke insert, update, delete on appareils_notifications from authenticated, anon;
grant select on appareils_notifications to authenticated;

-- Un jeton change de compte si un autre utilisateur se connecte sur le telephone.
create or replace function enregistrer_appareil(jeton text, plateforme text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into appareils_notifications (jeton, user_id, plateforme)
  values (jeton, auth.uid(), plateforme)
  on conflict (jeton) do update set user_id = auth.uid(), plateforme = excluded.plateforme, vu_le = now();
$$;

create or replace function oublier_appareil(jeton text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from appareils_notifications a where a.jeton = oublier_appareil.jeton and a.user_id = auth.uid();
$$;

revoke execute on function enregistrer_appareil(text, text) from public, anon;
grant execute on function enregistrer_appareil(text, text) to authenticated;
revoke execute on function oublier_appareil(text) from public, anon;
grant execute on function oublier_appareil(text) to authenticated;
