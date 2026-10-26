-- =============================================================================
-- 0031 : la photo d'un professeur est validée par l'administrateur avant
-- d'être visible (décision de Gauthier du 26 octobre 2026, revue de sécurité
-- du sprint C3) : elle s'affiche devant des mineurs, comme le profil, qui
-- n'est visible qu'une fois vérifié.
--
--   - photo_attente : la photo que le professeur vient d'envoyer. Il l'écrit
--     lui-même ; elle n'est montrée qu'à lui.
--   - photo_chemin : la photo validée, seule affichée aux élèves. Le client
--     ne peut que la retirer (null) ; la remplir est réservé à
--     l'administrateur, dans le SQL Editor :
--       update teachers set photo_chemin = photo_attente, photo_attente = null
--       where id = (select id from profiles where email = '...');
--
-- A coller seul dans le SQL Editor. Rejouable.
-- =============================================================================

alter table teachers add column if not exists photo_attente text;

alter table teachers drop constraint if exists teachers_photo_attente_format;
alter table teachers add constraint teachers_photo_attente_format
  check (photo_attente is null or photo_attente ~ ('^' || id::text || '/[0-9]{1,16}\.jpg$'));

-- Reprise de 0018 : vérification, note et nombre de cours protégés, et
-- désormais la photo validée.
create or replace function proteger_colonnes_prof()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') <> 'authenticated' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.verifie_le := null;
    new.note := null;
    new.nb_cours := 0;
    new.photo_chemin := null;
  else
    new.verifie_le := old.verifie_le;
    new.note := old.note;
    new.nb_cours := old.nb_cours;
    -- Le professeur peut retirer sa photo validée, pas en poser une.
    if new.photo_chemin is not null then
      new.photo_chemin := old.photo_chemin;
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function proteger_colonnes_prof() from public, anon, authenticated;
