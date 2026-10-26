# Sprint en cours : C3, séance en temps réel, bilan mensuel, photo, Cron

> Ouvert le 26 octobre 2026. Bloc C (application), dernier sprint du bloc. Plafond de ce fichier : 6 Ko ; à la clôture, le skill `cloture-sprint` le résume dans `pilotage/archive/sprints.md` et ouvre le bloc D. Règles : `.claude/rules/app.md`, skills `migration` et `deployer-fonction`.

**But :** finir l'application avant le déploiement : la séance de cours en temps réel, le bilan mensuel, la photo du professeur, et le Cron qui fait tourner rappels, rapport du dimanche et suppression des comptes refusés.

## Reste à faire

- [x] Arbitrages d'ouverture : séance avec réponses en direct, page « Mon mois » (`DECISIONS.md`, 26/10).
- [ ] **Cron** avec Gauthier : extension `pg_cron`, secret `CRON_SECRET`, `supabase/cron/rappels.sql` (rappels, rapport du dimanche, comptes refusés) ; vérifier après la première nuit.
- [ ] **Page « Séance » en temps réel** : le professeur choisit une carte ou un exercice, il s'affiche chez les élèves de la séance (Supabase Realtime) ; migration, RLS, tests.
- [ ] **Bilan mensuel** : page « Mon mois » pour l'élève, son parent et ses professeurs (compétences acquises, jours de travail, contrôles réussis, devoirs faits), calculée à l'affichage ; par email au bloc D.
- [ ] **Photo du profil professeur** (stockage Supabase) ; migration, RLS, tests.
- [ ] Revue de sécurité indépendante, tests, lint, build, `test:sql`, `test:e2e` ; mise en ligne.

## Questions ouvertes pour Gauthier

Aucune.

## Blocages

Aucun.
