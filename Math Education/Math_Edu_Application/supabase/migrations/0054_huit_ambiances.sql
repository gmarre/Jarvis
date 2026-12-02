-- 0054 : huit ambiances (U8, decision de Gauthier du 2 decembre 2026,
-- `_travail/design/U8_couleurs/`).
--
-- Gauthier garde les huit palettes proposees : Racine (clair), Nuit, Vif et
-- colore, Lagon (qui remplace Ocean), Foret, Cahier, Ardoise et Contraste
-- fort. La contrainte de 0037 n'acceptait que les cinq anciennes : on la
-- remplace. Un eleve qui avait choisi Ocean passe a Lagon, sa remplacante
-- (memes intentions, eau claire), au lieu de retomber sur le defaut.
--
-- Rejouable : la contrainte est retiree avant d'etre reposee, et la mise a
-- jour ne touche plus rien au second passage.

alter table profiles drop constraint if exists profiles_theme_valide;

update profiles set theme = 'lagon' where theme = 'ocean';

alter table profiles add constraint profiles_theme_valide
  check (theme in ('clair', 'nuit', 'vif', 'lagon', 'foret', 'cahier', 'ardoise', 'contraste'));
