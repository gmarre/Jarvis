# Sprint en cours : C9, thèmes, tableaux de bord, notifications

> Ouvert le 3 novembre 2026. Bloc C (application). Plafond de ce fichier : 6 Ko. Règles : `.claude/rules/app.md`. Retours d'origine : n° 6, 15, 16, 23, 24 de `FEUILLE_DE_ROUTE.md`.

**But :** l'élève choisit l'ambiance de son application (quatre thèmes), la disposition de son tableau de bord, et reçoit des notifications plus vivantes, dont l'alerte le jour où sa série est en jeu.

**Décisions déjà prises :** cinq ambiances après les maquettes, Racine clair, Nuit, Vif et coloré (CP à CM2), Océan, Forêt, réglables en haut à droite (3 novembre) ; thème et tableau de bord gardés sur le compte (0037), Vif et coloré par défaut du CP au CM2 ; quatre tableaux de bord (Complet, Essentiel, Progrès, Semaine) ; alerte de série tout jour dès 3 jours (3 novembre) ; série : alerte le jour où elle est en jeu, message le lendemain d'une perte, une notification par jour au plus, jamais la nuit (2 novembre).

## Cases

- [x] **Maquettes** (artefact) : cinq ambiances sur /travail, un exercice, le graphe, et les quatre tableaux de bord ; Gauthier les garde toutes.
- [x] **Jetons en variables CSS** : `tailwind.config.js` lit `var(--…)`, un jeu de valeurs par thème, posé sur `<html data-theme>` avant le premier affichage (pas d'éclair blanc en Nuit) ; `lib/couleurs.ts` suit le thème pour le SVG du graphe.
- [x] **Contrastes vérifiés par un test** : texte sur fond au moins 4,5 dans chaque thème, et les états de maîtrise distinguables.
- [x] **Migration 0037** : thème et tableau de bord sur le profil (valeurs permises, vide = défaut selon la classe), TEST 261 à 264.
- [ ] Gauthier colle 0037 dans le SQL Editor (avant, le choix part en erreur de synchronisation).
- [x] **Réglage « Apparence » en haut à droite** (et non dans /profil, Gauthier le 3 novembre), aperçu réel de chaque ambiance.
- [x] **Quatre tableaux de bord** pour /travail, au choix : Complet (l'actuel), Essentiel (la tâche du jour et la série), Progrès (série, progression, aperçu du graphe), Semaine (jours de travail, contrôles, devoirs, cours).
- [x] **Notifications** (`lib/notificationsTelephone.ts`, testé) : textes retravaillés ; « ta flamme de N jours s'éteint ce soir » le second jour manqué (la série pardonne un jour), tout jour dès 3 jours de série, à la place du rappel ; « relance-la » le lendemain d'une perte ; couleur Racine sur Android.
- [x] Tests (580 unitaires, 20 parcours e2e, SQL jusqu'au TEST 264), tests manuels n° 33 (web) et 34 (téléphone).
- [ ] Gauthier essaie (n° 33) ; ses retours ferment le sprint.

## Questions ouvertes pour Gauthier

Aucune (réponses du 3 novembre dans `DECISIONS.md`). Les maquettes appelleront son choix.

## Blocages

Aucun. En attente côté Gauthier, sans bloquer : test n° 31 (web, C8) ; réinstallation Android et tests sur téléphone (n° 25 à 29, n° 30 côté téléphone, n° 32).
