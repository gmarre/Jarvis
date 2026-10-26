# Sprint en cours : C3, séance en temps réel, bilan mensuel, photo, Cron

> Ouvert le 26 octobre 2026. Bloc C (application), dernier sprint du bloc. Plafond de ce fichier : 6 Ko ; à la clôture, le skill `cloture-sprint` le résume dans `pilotage/archive/sprints.md` et ouvre le bloc D. Règles : `.claude/rules/app.md`, skills `migration` et `deployer-fonction`.

**But :** finir l'application avant le déploiement : la séance de cours en temps réel, le bilan mensuel, la photo du professeur, et le Cron qui fait tourner rappels, rapport du dimanche et suppression des comptes refusés.

## Reste à faire

- [ ] Arbitrages d'ouverture (questions ci-dessous) ; plan présenté avant de coder.
- [ ] **Cron** avec Gauthier : extension `pg_cron`, secret `CRON_SECRET`, `supabase/cron/rappels.sql` (rappels, rapport du dimanche, comptes refusés) ; vérifier après la première nuit.
- [ ] **Page « Séance » en temps réel** : le professeur choisit une carte ou un exercice, il s'affiche chez les élèves de la séance (Supabase Realtime) ; migration, RLS, tests.
- [ ] **Bilan mensuel** dans l'application (élève, parent, professeur) ; par email après le bloc D.
- [ ] **Photo du profil professeur** (stockage Supabase) ; migration, RLS, tests.
- [ ] Revue de sécurité indépendante, tests, lint, build, `test:sql`, `test:e2e` ; mise en ligne.

## Questions ouvertes pour Gauthier

À poser à l'ouverture (voir le message de clôture de C2).

## Blocages

Aucun.
