# Sprint en cours : C2, élève, parent et suivi par le professeur

> Ouvert le 25 octobre 2026. Bloc C (application). Plafond de ce fichier : 6 Ko ; à la clôture, le skill `cloture-sprint` le résume dans `pilotage/archive/sprints.md` et ouvre C3 (séance en temps réel, bilan mensuel, photo du professeur, Cron). Règles : `.claude/rules/app.md`, skill `migration`. Décisions du 25/10 dans `DECISIONS.md`.

**But :** ce que l'élève, le parent et le professeur utilisent chaque semaine, prêt pour la bêta.

## Reste à faire

- [x] Arbitrages d'ouverture : séance en temps réel, devoirs, bilan mensuel, objectif et note privée retenus ; refus du parent : blocage puis suppression à 30 jours (25/10).
- [x] **Refus du consentement** (code) : migration 0026 (colonne protégée, `supprimer_comptes_refuses`, tests SQL 205 à 208), `accord-parental`, `corriger` et `rendre-super` refusent le travail, écran de blocage (sauf /profil), texte du parent, tâche quotidienne dans `cron/rappels.sql`. Mise en ligne en fin de C2 : 0026 AVANT les fonctions (sinon `corriger` casse). La suppression n'a lieu qu'une fois le Cron posé (C3, avant la bêta).
- [x] **Chemins trop longs** : `fenetreDuChemin` (lib/dag, 3 tests) ; /parcours montre le dernier acquis, l'étape en cours, les 5 suivantes et l'objectif, le reste replié avec « N autres étapes · tout afficher » ; résumé du test de positionnement replié aussi.
- [x] **Devoirs assignés** (code) : migration 0027 (table `devoirs`, RLS : prof d'un suivi actif, élève, parent), `lib/devoirs` (3 tests), priorité du plan du jour, carte « De la part de ton professeur » sur /travail et dans l'espace parent, formulaire sur /prof/eleves/:id.
- [x] **Objectif de période et note privée** (code) : tables `objectifs_periode` et `notes_prof` (0027), tests SQL 209 à 215 ; objectif lu par l'élève et le parent, note par ce professeur seul ; après la fin du suivi, relecture sans écriture.
- [x] Revue de sécurité indépendante (`_travail/revue_securite_C2.md`) ; corrigés : adresse du parent figée pendant le refus (un mineur la remplaçait par la sienne et confirmait lui-même), déclencheur qui refuse toute écriture d'un compte bloqué (9 tables), accord-parental écrit le profil avant le lien, « supprimé à partir du », devoirs et objectifs dans l'export ; tests SQL 216 et 217.
- Laissés (bas) : le prof retire encore devoirs et objectif après la fin du suivi ; il peut déplacer un devoir vers un autre de ses élèves suivis ; un devoir peut viser un élève bloqué ; le shim des tests SQL donne tous les droits à `authenticated` (à reprendre).
- [x] 15 ans entre le refus et la suppression : le refus ne s'applique plus, compte débloqué et gardé (Gauthier, 26/10) ; `refus_en_vigueur` (0026), serveur, écran ; tests SQL 218 et lib (5).
- [x] Migrations 0026 et 0027 collées par Gauthier, vérifiées en base (26/10).
- [ ] Redéploiement d'`accord-parental`, `corriger` et `rendre-super` : refusé par le classifieur (26/10), feu vert explicite de Gauthier attendu ; puis contrôle 401 et `comparer-correction.mjs`.

## Questions ouvertes pour Gauthier

Aucune.

## Blocages

Aucun.
