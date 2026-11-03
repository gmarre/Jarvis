# Sprint en cours : C7, graphe v2 (identité de l'application)

> Ouvert le 2 novembre 2026. Bloc C (application). Plafond de ce fichier : 6 Ko. Règles : `.claude/rules/app.md`. Retour d'origine : n° 11 de `FEUILLE_DE_ROUTE.md`.

**But :** le graphe des compétences devient l'image de Racine : plus grand, coloré, interactif, didactique ; on y voit les liens entre domaines et ce qui est acquis ou non. Itératif : maquettes d'abord, code ensuite.

**Matière :** 331 compétences, 698 liens de prérequis dont 262 entre deux domaines (les plus nombreux : calcul vers grandeurs, décimaux vers grandeurs, numération vers calcul).

## Cases

- [x] **Trois maquettes interactives** en artefact (https://claude.ai/artifact/SCnYTmRBc8uAMnEUPo3hf7), sur le vrai graphe et une élève de 5e fictive : constellation, métro, arbre à racines.
- [x] Gauthier garde les trois, au choix de l'élève, dans un onglet « Mon graphe » ; tout le programme par défaut ; lien depuis /travail (`DECISIONS.md`, 3 novembre).
- [ ] **Deuxième aller-retour** dans l'application (couleurs, densité, téléphone).
- [x] **Code** du graphe retenu : zoom et déplacement au doigt, couleurs par domaine, liens qui s'allument au toucher, acquises pleines et non acquises en creux, animation à la réussite ; onglet « Mon graphe », choix du dessin, filtre « Ma classe et ses racines », panneau de la compétence avec ses actions.
- [x] Tests du placement (`lib/grapheVues.test.ts`), e2e (16 parcours), test manuel n° 30.
- [ ] Gauthier essaie sur ordinateur et sur le téléphone Android (fluidité du zoom au doigt), test manuel n° 30 ; ses retours font le deuxième aller-retour.

## Questions ouvertes pour Gauthier

Aucune (tranchées le 3 novembre).

## Blocages

Aucun. En attente côté Gauthier, sans bloquer : réinstallation Android et tests manuels n° 25 à 29.
