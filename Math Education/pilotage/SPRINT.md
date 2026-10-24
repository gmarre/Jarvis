# Sprint en cours : A4, étape 11, super exercices de fin de cycle et cartes défi transverses

> Ouvert le 24 octobre 2026. Bloc A (contenu). Plafond de ce fichier : 6 Ko ; à la clôture, le skill `cloture-sprint` le résume dans `pilotage/archive/sprints.md` et ouvre le suivant (A5, restes de contenu). Circuit : skill `etape-contenu`, depuis les modèles `modeles_agents/consigne_*_etape10.md`.

**But :** des super exercices de fin de cycle (CM2, 6e, 3e), transverses, sur la compréhension des énoncés et la convergence des notions ; des cartes défi pour tout le collège ; au moins 1 super exercice par classe et par domaine (viser 4 à 5, décision de Gauthier).

## Reste à faire

- [x] Arbitrage d'ouverture : délégation reconduite, statuts « brouillon » vérifiés d'abord (`DECISIONS.md`, 24/10).
- [x] Statuts : 337 cartes défi et 102 super exercices vérifiés dans les archives et passés en `relu_agent` ; `set_review_status.py --defis / --super`.
- [x] Inventaire : cartes défi complètes (4 à 6 pour les 331 compétences, J, K, L compris). Super exercices : 1 par compétence ; en comptant chaque domaine d'une question, 22 cases (classe, domaine) sous 4, surtout CE1 à 6e et K, L, E, C, D.
- [x] Volume et comptage tranchés : environ 150 nouveaux, comptés par domaine porteur, 3 à 4 domaines chacun (`DECISIONS.md`, 24/10).
- [x] Lot pilote S11P (8) : 1 bloquant de forme (12,5 %), aucun de fond ; consigne revue (10 leçons), fusionné (1ac87d4). Jugé sur le rapport du relecteur agent, sans relecture humaine (Gauthier, 24/10). Brief : `_travail/brief_super_etape11.md`, plan : `_travail/plan_super_etape11.json`.
- [x] Lots S11c2a à c (cycle 2, 27), S11c3a à h (cycle 3, 74, dont 12 de fin de cycle), S11c4a à e (cycle 4, 41, dont 6 façon brevet). Chaque lot : rédacteur, relecteur indépendant, fusion, recomptage. Fait le 25/10 : 150 fusionnés (S11c3d partagé en c3d et c3i), 3 bloquants sur 150 (2 %), aucune réponse fausse ; les 77 cases ont 5 super exercices au moins.
- [x] Bilan qualité (`qualite/11_etape11_super_exercices_convergence.md`), modèles `consigne_super_etape11.md` et `consigne_relecture_super_etape11.md`, `_travail/` archivé (8b1b03c).
- [ ] Publication (`scripts/publier.py --apply`), `node supabase/tests/comparer-correction.mjs` sur les domaines touchés, compteurs dans `ETAT.md` et `CLAUDE.md` ; clôture (skill `cloture-sprint`).

## Questions ouvertes pour Gauthier

Aucune.

## Blocages

- `scripts/publier.py --apply` refusé par le classifieur de sécurité (25/10) : Gauthier lance la publication lui-même ou l'autorise, puis `comparer-correction.mjs` et la clôture.
