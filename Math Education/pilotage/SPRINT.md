# Sprint en cours : C6, parcours refondu

> Ouvert le 2 novembre 2026. Bloc C (application). Plafond de ce fichier : 6 Ko. Règles : `.claude/rules/app.md`, skill `migration`. Retours d'origine : n° 10, 17, 19, 20, 21 de `FEUILLE_DE_ROUTE.md`.

**But :** l'élève sait chaque jour quoi réviser (cartes défi d'abord), peut préparer un contrôle à une date donnée, et voit où il en est dans sa classe.

**Décisions d'ouverture (Gauthier, 2 novembre) :** la révision du jour reste dans /travail ; /parcours a trois onglets (Mon chemin, J'ai un contrôle, Ma classe) ; le contrôle se décrit par chapitres (cartes mentales de la classe), compétences décochables, plus la date ; il est gardé au serveur, vu du parent et du professeur qui suit l'élève ; jusqu'à la date, il passe avant tout dans le travail du jour.

## Cases

- [ ] **Un seul chemin actif** : choisir un chemin remplace l'actif, les autres restent en réserve (« Prendre ce chemin ») ; le chemin du jour suit l'actif (`lib/chemins.ts`, tests).
- [ ] **/parcours en trois onglets** : Mon chemin, J'ai un contrôle, Ma classe.
- [ ] **Ma classe** : par domaine de la classe, compétences acquises et à travailler, accès au graphe du domaine.
- [ ] **Résultat du test d'entrée par domaine** (même présentation que Ma classe), à la place de la seule lacune racine.
- [ ] **/travail, cartes défi d'abord** : bloc « Cartes défi du jour » en tête des révisions, nouvelles cartes des compétences en cours.
- [ ] **Migration 0036** `controles_prevus` (élève : écrire et lire ; parent rattaché et professeur d'un suivi actif : lire), tests SQL.
- [ ] **Révision ciblée** `lib/revisionCiblee.ts` (tests) : chaque jour des cartes défi des chapitres, puis des exercices des compétences non acquises, un super exercice la veille ; priorité du jour avant tout le reste ; vu sur /parent et la fiche élève du professeur.
- [ ] **Reprise du test d'entrée depuis le serveur** : session ouverte et réponses déjà en base rejouées, sans sauvegarde sur l'appareil.
- [ ] e2e des trois onglets et du contrôle ; tests manuels ajoutés ; Gauthier colle 0036.

## Questions ouvertes pour Gauthier

Aucune (quatre tranchées à l'ouverture, `DECISIONS.md`).

## Blocages

Aucun. En attente côté Gauthier, sans bloquer : réinstallation Android et tests manuels n° 25 à 27.
