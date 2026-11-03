# Sprint en cours : C9, thèmes, tableaux de bord, notifications

> Ouvert le 3 novembre 2026. Bloc C (application). Plafond de ce fichier : 6 Ko. Règles : `.claude/rules/app.md`. Retours d'origine : n° 6, 15, 16, 23, 24 de `FEUILLE_DE_ROUTE.md`.

**But :** l'élève choisit l'ambiance de son application (quatre thèmes), la disposition de son tableau de bord, et reçoit des notifications plus vivantes, dont l'alerte le jour où sa série est en jeu.

**Décisions déjà prises :** quatre thèmes, Racine clair (actuel, par défaut), Nuit, Vif et coloré (CP à CM2), Océan ou Forêt, maquettes d'abord (3 novembre) ; série : alerte le jour où elle est en jeu, message le lendemain d'une perte, une notification par jour au plus, jamais la nuit (2 novembre).

## Cases

- [ ] **Maquettes des quatre thèmes** (artefact) sur de vrais écrans : /travail, une question d'exercice, le graphe ; Gauthier choisit et ajuste avant tout code.
- [ ] **Jetons en variables CSS** : `tailwind.config.js` lit `var(--…)`, un jeu de valeurs par thème, posé sur `<html data-theme>` avant le premier affichage (pas d'éclair blanc en Nuit) ; `lib/couleurs.ts` suit le thème pour le SVG du graphe.
- [ ] **Contrastes vérifiés par un test** : texte sur fond au moins 4,5 dans chaque thème, et les états de maîtrise distinguables.
- [ ] **Choix du thème dans /profil**, avec un aperçu de chacun.
- [ ] **Tableaux de bord préconçus** pour /travail, au choix (2 ou 3 dispositions).
- [ ] **Notifications** (`lib/notificationsTelephone.ts`, testé) : textes retravaillés ; « ta flamme de N jours s'éteint ce soir » le second jour manqué (la série pardonne un jour) ; « relance-la » le lendemain d'une perte ; couleur Racine sur Android.
- [ ] Tests unitaires et e2e, test manuel n° 33.
- [ ] Gauthier essaie (n° 33) ; ses retours ferment le sprint.

## Questions ouvertes pour Gauthier

Posées à l'ouverture (3 novembre) : où garder le thème choisi, thème par défaut des plus jeunes, dispositions du tableau de bord, jours de l'alerte de série.

## Blocages

Aucun. En attente côté Gauthier, sans bloquer : test n° 31 (web, C8) ; réinstallation Android et tests sur téléphone (n° 25 à 29, n° 30 côté téléphone, n° 32).
