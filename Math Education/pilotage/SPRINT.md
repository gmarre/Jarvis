# Sprint en cours : A5, restes de contenu

> Ouvert le 25 octobre 2026. Bloc A (contenu), dernier sprint du bloc. Plafond de ce fichier : 6 Ko ; à la clôture, le skill `cloture-sprint` le résume dans `pilotage/archive/sprints.md` et ouvre le suivant (bloc B ou C, selon la question du déploiement, `DECISIONS.md`). Circuit : skill `etape-contenu`, pour les corrections relues par un agent.

**But :** solder en une seule passe les restes de contenu relevés aux étapes 1 à 11, pour clore le bloc A.

## Reste à faire

- [x] Arbitrages d'ouverture : `<` et `>` autorisés au CP, délégation reconduite (`DECISIONS.md`, 25/10).
- [x] `<` et `>` au CP : règle A006 retirée du validateur (permis dès le CP, donc partout ; aucun contenu à reprendre).
- [x] **MM-A-01** scindée : MM-A-01 (CP, CE1, 8 compétences) et MM-A-09 (CE2, CM1, 4).
- [x] **EX-C030-D-01, E-03, M-02** en `texte` : décimal refusé, fraction doublée et « 1 + 8/5 » acceptées.
- [x] **MM-C-03** (C011) : nouvel exemple 4/15 + 7/20 = 37/60, irréductible (la simplification vient en 4e).
- [x] Lot 1 relu par un agent indépendant : 0 bloquant, 0 important, 5 mineurs corrigés (`_travail/relecture_A5_lot1.md`).
- [x] Dessins (lot 2) : pictogrammes dans les 6 plans de G001 ; éléments `equerre` et `regle` de `geometrie`, 4 exercices repris (EX-G004-D-01, EX-G009-E-02, EX-G009-M-01, EX-G016-E-01). Patron du pavé (G072) et vues d'un empilement (G070) : déjà faits à l'étape 8. 772 figures anciennes identiques ; relu par un agent : 0 bloquant, 0 important, mineurs corrigés (`_travail/relecture_A5_lot2.md`). `merge_lot.py --remplacer` reprend aussi la figure.
- Mineurs laissés : G004 a deux vrai/faux à réponse Faux (passer E-02 à Vrai à une reprise) ; le pictogramme du tableau ressemble à un écran ; l'écart sous la règle de G004-D-01 est fin, à surveiller en recette.
- [ ] Relecture par un agent, validateur, tests ; publication (`scripts/publier.py --apply`, par Gauthier), `comparer-correction.mjs` sur les domaines touchés, compteurs dans `ETAT.md` et `CLAUDE.md` ; clôture.

## Questions ouvertes pour Gauthier

Aucune.

## Blocages

Aucun.
