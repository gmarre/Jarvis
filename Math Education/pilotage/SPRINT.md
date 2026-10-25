# Sprint en cours : C1, failles de sécurité du sprint 6

> Ouvert le 25 octobre 2026. Bloc C (application). Plafond de ce fichier : 6 Ko ; à la clôture, le skill `cloture-sprint` le résume dans `pilotage/archive/sprints.md` et ouvre C2. Règles : `.claude/rules/app.md`, skill `migration` (Gauthier colle la migration dans le SQL Editor).

**But :** fermer les 3 failles relevées par la revue de sécurité du 21 octobre 2026, avant tout vrai élève.

## Reste à faire

- [x] Arbitrages d'ouverture : les 3 recommandations retenues (`DECISIONS.md`, 25/10).
- [x] Corrigés du parent : migration 0025 (exercices tentés en exercice ou au positionnement par un enfant au lien confirmé), tests SQL 147, 200 à 202.
- [x] Exercice refait : réussite comptée du premier coup ou 24 h après le dernier échec, positionnement compris ; message à l'écran ; tests.
- [x] Super exercice : 24 h entre deux passages (fonction et déclencheur avec verrou de 0025, tests SQL 203 et 204), sans-faute au tout premier passage ; écran qui dit quand repasser ; tests.
- [x] Revue de sécurité indépendante (`_travail/revue_securite_C1.md`) ; corrigés : correction seule réservée aux relecteurs du contenu (un compte « prof » ou « parent » lisait toutes les réponses), échecs du positionnement comptés, contrôle compté à son échéance seulement (trois réponses justes donnaient le niveau 5), `pg_temp`, positionnement visible du parent.
- [ ] Gauthier : coller `supabase/migrations/0025_corriges_parent_faits.sql` dans le SQL Editor ; vérification en base.
- [ ] Redéploiement de `corriger` et `rendre-super` (skill `deployer-fonction`), contrôle 401, `comparer-correction.mjs`.
- Limites acceptées : un second compte élève voit ses propres corrigés (structurel) ; deux réponses d'exercice simultanées peuvent encore passer la règle des 24 h (fenêtre de quelques millisecondes).

## Questions ouvertes pour Gauthier

Aucune (sans-faute au tout premier passage, tranché le 25/10).

## Blocages

- Redéploiement de `corriger` et `rendre-super` refusé par le classifieur de sécurité (25/10) : feu vert de Gauthier attendu (ou une règle d'autorisation pour `deploy_edge_function`).
- Migration 0025 à coller par Gauthier.
