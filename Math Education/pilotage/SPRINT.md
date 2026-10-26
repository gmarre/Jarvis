# Sprint en cours : C3, séance en temps réel, bilan mensuel, photo, Cron

> Ouvert le 26 octobre 2026. Bloc C (application), dernier sprint du bloc. Plafond de ce fichier : 6 Ko ; à la clôture, le skill `cloture-sprint` le résume dans `pilotage/archive/sprints.md` et ouvre le bloc D. Règles : `.claude/rules/app.md`, skills `migration` et `deployer-fonction`.

**But :** finir l'application avant le déploiement : la séance de cours en temps réel, le bilan mensuel, la photo du professeur, et le Cron qui fait tourner rappels, rapport du dimanche et suppression des comptes refusés.

## Reste à faire

- [x] Arbitrages d'ouverture : séance avec réponses en direct, page « Mon mois » (`DECISIONS.md`, 26/10).
- [x] **Cron** posé par Gauthier (26/10) : 3 tâches actives ; premier passage des rappels à 18 h, secret accepté (200) ; l'échec d'envoi vient de Resend sans domaine (bloc D). À vérifier : la tâche de 3 h (comptes refusés).
- [ ] Secret du Cron : il apparaît en clair dans les journaux Postgres (requête collée dans le SQL Editor). Le générer dans la base et le faire vérifier par une fonction SQL, sans variable d'environnement ni collage ; puis le changer.
- [ ] **Page « Séance » en temps réel** : le professeur choisit une carte ou un exercice, il s'affiche chez les élèves de la séance (Supabase Realtime) ; migration, RLS, tests.
- [x] **Bilan mensuel** : carte « Mon mois » (mois en cours ou précédent) sur /travail, dans l'espace parent et sur /prof/eleves/:id ; `lib/bilanMois` (4 tests). Les contrôles ne sont pas marqués en base : la carte montre exercices et super exercices réussis, et les compétences travaillées dans le mois et acquises aujourd'hui. Limite : 200 dernières réponses de l'élève.
- [ ] **Photo du profil professeur** (stockage Supabase) ; migration, RLS, tests.
- [ ] Revue de sécurité indépendante, tests, lint, build, `test:sql`, `test:e2e` ; mise en ligne.

## Questions ouvertes pour Gauthier

Aucune.

## Blocages

Aucun.
