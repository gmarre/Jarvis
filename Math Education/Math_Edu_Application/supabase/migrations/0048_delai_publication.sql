-- =============================================================================
-- 0048 : delai de la publication du contenu (service_role)
--
-- A appliquer dans Supabase : SQL Editor -> New query -> coller -> Run.
-- Rejouable.
--
-- Pourquoi. L'API (PostgREST) applique a chaque requete le statement_timeout
-- du role qu'elle emprunte ; service_role n'en a pas de propre et herite des
-- 8 s d'`authenticator`. Depuis le 13 novembre 2026 (domaine Q, 29 devoirs
-- blancs : 15 Mo de contenu), `publier_contenu`, appelee par
-- scripts/publier.py avec la cle de service, depasse 8 s et la base l'annule
-- (code 57014), deux fois de suite. La publication remplace tout le contenu
-- dans une seule transaction, on ne peut pas la decouper sans perdre cette
-- garantie.
--
-- On donne 120 s au seul role service_role, employe uniquement par les
-- scripts locaux et les Edge Functions (jamais par le navigateur). Les eleves
-- (`authenticated`, 8 s) et les visiteurs (`anon`, 3 s) ne changent pas.
-- Un statement_timeout pose dans la fonction elle-meme ne servirait a rien :
-- le minuteur est arme au debut de la requete.
-- =============================================================================

alter role service_role set statement_timeout = '120s';

-- PostgREST relit les reglages des roles a ce signal.
notify pgrst, 'reload config';
