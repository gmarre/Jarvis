-- =============================================================================
-- 0032 : on ne s'inscrit plus à un cours déjà commencé (décision de Gauthier
-- du 26 octobre 2026). Jusqu'ici, rien ne l'empêchait côté base : un élève
-- pouvait réserver un créneau en cours, ou passé, et entrer dans la séance en
-- direct en cours de route.
--
-- A coller seul dans le SQL Editor. Rejouable.
-- =============================================================================

create or replace function refuser_reservation_commencee()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if exists (select 1 from availability_slots s where s.id = new.slot_id and s.start_at <= now()) then
    raise exception 'Cours deja commence : inscription fermee'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke execute on function refuser_reservation_commencee() from public, anon, authenticated;

drop trigger if exists bookings_avant_debut on bookings;
create trigger bookings_avant_debut
  before insert on bookings
  for each row execute function refuser_reservation_commencee();
