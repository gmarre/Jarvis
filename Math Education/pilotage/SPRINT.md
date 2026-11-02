# Sprint en cours : C6, parcours refondu

> Ouvert le 2 novembre 2026. Bloc C (application). Plafond de ce fichier : 6 Ko. Règles : `.claude/rules/app.md`, skill `migration`. Retours d'origine : n° 10, 17, 19, 20, 21 de `FEUILLE_DE_ROUTE.md`.

**But :** l'élève sait chaque jour quoi réviser (cartes défi d'abord), peut préparer un contrôle à une date donnée, et voit où il en est dans sa classe.

**Décisions d'ouverture (Gauthier, 2 novembre) :** la révision du jour reste dans /travail ; /parcours a trois onglets (Mon chemin, J'ai un contrôle, Ma classe) ; le contrôle se décrit par chapitres (cartes mentales de la classe), compétences décochables, plus la date ; il est gardé au serveur, vu du parent et du professeur qui suit l'élève ; jusqu'à la date, il passe avant tout dans le travail du jour.

## Cases

- [x] **Un seul chemin actif** : choisir un chemin remplace l'actif, les autres restent en réserve (« Prendre ce chemin ») ; le chemin du jour suit l'actif (`lib/chemins.ts`, tests).
- [x] **/parcours en trois onglets** : Mon chemin, J'ai un contrôle, Ma classe.
- [x] **Ma classe** : par domaine de la classe, compétences acquises et à travailler, accès au graphe du domaine.
- [x] **Résultat du test d'entrée par domaine** (même présentation que Ma classe), à la place de la seule lacune racine.
- [x] **/travail, cartes défi d'abord** : cartes défi en tête des révisions, bouton « Cartes défi » sur la priorité du jour.
- [x] **Migration 0036** `controles_prevus` (élève : écrire et lire ; parent rattaché et professeur d'un suivi actif : lire), TEST 251 à 260.
- [x] **Révision ciblée** `lib/revisionCiblee.ts` (tests) : chaque jour des cartes défi des chapitres, puis des exercices des compétences non acquises, un super exercice la veille ; priorité du jour avant tout le reste ; vu sur /parent et la fiche élève du professeur.
- [x] **Reprise du test d'entrée depuis le serveur** : session ouverte et réponses déjà en base rejouées, sans sauvegarde sur l'appareil.
- [x] e2e des trois onglets et du contrôle (14 parcours verts) ; tests manuels n° 28 et 29.
- [ ] Gauthier colle **0036** dans le SQL Editor, puis vérification en ligne et `ETAT.md`.
- [ ] Gauthier essaie les écrans (test manuel n° 28) ; ses retours ferment le sprint.

**Corrigé en passant :** en démonstration, réserver remettait à zéro les places des autres élèves (deux tests échouaient selon l'heure).

## Questions ouvertes pour Gauthier

Aucune (quatre tranchées à l'ouverture, `DECISIONS.md`).

## Blocages

Aucun. En attente côté Gauthier, sans bloquer : réinstallation Android et tests manuels n° 25 à 27.
