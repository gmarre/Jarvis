# Sprint en cours : C2, restes de l'application

> Ouvert le 25 octobre 2026. Bloc C (application). Plafond de ce fichier : 6 Ko ; à la clôture, le skill `cloture-sprint` le résume dans `pilotage/archive/sprints.md` et ouvre le bloc D. Règles : `.claude/rules/app.md`.

**But :** finir l'application avant le sprint final (bloc D) : ce qui reste utile aux élèves, aux professeurs et aux parents, sans rien d'inerte ni de mensonger.

## Reste à faire

- [ ] Arbitrages d'ouverture (questions ci-dessous) ; plan présenté avant de coder.
- [ ] Chemins trop longs (jusqu'à 90 compétences pour un élève très en retard) : n'afficher que les prochaines étapes.
- [ ] Photo du profil professeur (stockage de fichiers Supabase).
- [ ] Cron des rappels (`supabase/cron/rappels.sql`, `pg_cron`, secret `CRON_SECRET`), avec Gauthier.
- [ ] Ce que Gauthier retient parmi : page « Séance » en temps réel, propositions du sprint 5, refus du consentement.
- [ ] Tests, lint, build, `test:sql`, `test:e2e`.

## Questions ouvertes pour Gauthier

Voir `DECISIONS.md`, bloc C, produit : page « Séance », propositions du sprint 5, refus du consentement par le parent.

## Blocages

Aucun.
