-- =============================================================================
-- 0037 : theme et tableau de bord choisis par l'utilisateur (sprint C9)
--
-- Decisions de Gauthier du 3 novembre 2026 : cinq ambiances (Racine clair,
-- Nuit, Vif et colore, Ocean, Foret) et quatre tableaux de bord pour /travail
-- (Complet, Essentiel, Progres, Semaine), reglables en haut a droite de
-- l'application. Le choix est garde sur le compte pour etre le meme sur le
-- telephone et l'ordinateur.
--
-- Vide = le defaut : Vif et colore du CP au CM2, Racine clair ensuite ;
-- tableau Complet. Le defaut se calcule dans l'application, pour qu'un eleve
-- qui change de classe suive son nouveau defaut tant qu'il n'a rien choisi.
--
-- Simple confort d'affichage : la politique profiles_update_soi suffit (chacun
-- ne modifie que sa ligne), aucune regle des mineurs ne s'applique.
--
-- A coller seul dans le SQL Editor. Rejouable.
-- =============================================================================

alter table profiles add column if not exists theme text
  constraint profiles_theme_valide check (theme in ('clair', 'nuit', 'vif', 'ocean', 'foret'));

alter table profiles add column if not exists tableau text
  constraint profiles_tableau_valide check (tableau in ('complet', 'essentiel', 'progres', 'semaine'));
