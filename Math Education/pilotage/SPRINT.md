# Sprint en cours : C2, élève, parent et suivi par le professeur

> Ouvert le 25 octobre 2026. Bloc C (application). Plafond de ce fichier : 6 Ko ; à la clôture, le skill `cloture-sprint` le résume dans `pilotage/archive/sprints.md` et ouvre C3 (séance en temps réel, bilan mensuel, photo du professeur, Cron). Règles : `.claude/rules/app.md`, skill `migration`. Décisions du 25/10 dans `DECISIONS.md`.

**But :** ce que l'élève, le parent et le professeur utilisent chaque semaine, prêt pour la bêta.

## Reste à faire

- [x] Arbitrages d'ouverture : séance en temps réel, devoirs, bilan mensuel, objectif et note privée retenus ; refus du parent : blocage puis suppression à 30 jours (25/10).
- [ ] **Refus du consentement** : travail bloqué dès le refus (écran qui l'explique), suppression du compte au bout de 30 jours sauf nouvel accord ; migration, tests SQL.
- [ ] **Chemins trop longs** : n'afficher que les prochaines étapes (jusqu'à 90 compétences aujourd'hui).
- [ ] **Devoirs assignés** : le professeur choisit des compétences et une échéance pour un élève suivi ; elles passent en tête du plan du jour ; migration, RLS, tests.
- [ ] **Objectif de période et note privée** : objectif fixé ensemble, visible de l'élève, du parent et du professeur ; note visible du seul professeur ; migration, RLS, tests.
- [ ] Revue de sécurité indépendante (nouvelles tables, RLS), tests, lint, build, `test:sql`, `test:e2e`.

## Questions ouvertes pour Gauthier

Aucune.

## Blocages

Aucun.
