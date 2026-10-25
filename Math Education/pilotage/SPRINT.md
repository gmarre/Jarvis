# Sprint en cours : B1, test de Capacitor sur Android

> Ouvert le 25 octobre 2026. Bloc B (mobile). Plafond de ce fichier : 6 Ko ; à la clôture, le skill `cloture-sprint` le résume dans `pilotage/archive/sprints.md` et ouvre le suivant (bloc C). Règles de l'application : `.claude/rules/app.md`. Décision du 25/10 dans `DECISIONS.md`.

**But :** décider sur pièce si l'application React actuelle, emballée par Capacitor, est assez confortable sur téléphone pour être publiée telle quelle sur les stores. Rien n'est publié dans ce sprint.

## Reste à faire

- [x] Gauthier : Android Studio, téléphone Honor Magic8 Lite (Android 16) en débogage USB ; Node 24 ; JDK 21 pour Gradle (25/10).
- [x] Capacitor 8.5.3 ajouté (`capacitor.config.ts`, `android/`) ; application compilée et installée par câble (25/10).
- [x] Parcours de test par Gauthier sur son téléphone : aucun problème (25/10).
- [x] Même parcours par Marius sur son téléphone : confirmé (25/10).
- [ ] Notifications programmées sur le téléphone (`@capacitor/local-notifications`) : au plus une par jour, jours de travail et jours de contrôle, 7 h 30 à 19 h, 14 jours d'avance, reprogrammées à chaque changement ; avant 15 ans, après l'accord du parent pour les rappels ; réglage dans « Mon rythme », visible dans l'application seulement. Code et tests faits, installé ; reste l'essai de Gauthier.
- [ ] Verdict noté dans `DECISIONS.md` : Capacitor, ou React Native pour les écrans qui pèchent. Ce qui reste pour les stores (connexion Google native, notifications push, liens qui rouvrent l'app, icônes) part dans `FEUILLE_DE_ROUTE.md`, avec le bloc D.
- [ ] Tests, lint, build : le site web ne doit pas changer.

## Questions ouvertes pour Gauthier

Aucune.

## Blocages

- Installation d'Android Studio et réglage du téléphone, par Gauthier.
