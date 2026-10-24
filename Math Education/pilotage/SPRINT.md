# Sprint en cours : A3, étape 10 (domaines K et L), statistiques et probabilités

> Ouvert le 24 octobre 2026. Bloc A (contenu). Plafond de ce fichier : 6 Ko ; à la clôture, le skill `cloture-sprint` le résume dans `pilotage/archive/sprints.md` et ouvre le suivant (A4, étape 11). Circuit : skill `etape-contenu`, depuis les modèles `modeles_agents/consigne_*_etape9.md`.

**But :** l'étape 10 (statistiques et probabilités, du cycle 3 au cycle 4) rédigée, relue, publiée, avec les nœuds de lecture de tableaux et de courbes du cycle 3 raccordés à J036 et J040.

## Reste à faire

- [x] Arbitrage d'ouverture avec Gauthier : délégation reconduite (24/10).
- [x] Repérage (fait par le cartographe) : programme (`_travail/programmes/5eme.txt`, `6eme-cm1-cm2.txt`, `3eme-4eme.txt` si besoin), nœuds K et L du v1 (mémoire seulement).
- [x] Générateurs dans `scripts/figures.py` : `diagramme_barres`, `diagramme_circulaire`, `arbre` ; 13 cas de refus vérifiés ; 643 figures existantes identiques (24/10).
- [x] Brief et cartographe (`_travail/etape10_dag_KL.*`, 34 compétences), arbitrages en délégation, fusion du DAG, vocabulaire au validateur (24/10).
- [x] Avant la rédaction de K013 et K043 (24/10) : générateurs de boîte à moustaches et d'axe tronqué volontaire ; texte alternatif de l'arbre sans nombre d'issues ; 12 bâtons (arbitrage 10).
- [x] Exercices : 7 lots (R1 à R7), 204 exercices rédigés, relus, fusionnés, `relu_agent` (24/10) ; 17 bloquants (8,3 %), surtout des données reprises, leçons ajoutées au brief.
- [x] Cartes mentales : MM-K-01 à MM-K-04, MM-L-01 à MM-L-03 rédigées, relues (1 bloquant), fusionnées (24/10).
- [x] Cartes défi : D10a à D10c, 188 cartes, relues (5 bloquants), fusionnées (24/10). Super exercices : S10a à S10e, 34, relus (7 avec bloquant), fusionnés (24/10). Lien L036 ← A011.
- [x] Bilan `qualite/10_etape10_statistiques_probabilites.md`, briefs en modèles (`consigne_*_etape10.md`, étape 9 archivée), `_travail/` archivé ; outil `supabase/tests/comparer-correction.mjs` (24/10).
- [ ] Déploiement vérifié de `corriger` et `rendre-super` (comparaison au code local). Codé, **pas encore déployé** : « 2, 4, 6 » et « 1,2,3 » lus comme des listes dans la forme `solutions`.
- [ ] Publication (`scripts/publier.py --apply`), puis `node supabase/tests/comparer-correction.mjs --domaines K,L` et sur un échantillon d'anciens domaines ; compteurs dans `ETAT.md` et `CLAUDE.md` ; clôture (skill `cloture-sprint`).

## Questions ouvertes pour Gauthier

Aucune (délégation).

## Blocages

- **Déploiement de `corriger` et `rendre-super` refusé par le classifieur de sécurité** (« Production Deploy », 24/10) : il faut l'accord de Gauthier, ou une règle de permission pour `mcp__claude_ai_Supabase__deploy_edge_function`. La publication attend ce déploiement.
