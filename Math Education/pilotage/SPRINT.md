# Sprint en cours : L0b, le lycée côté application

> Ouvert le 9 novembre 2026. Bloc L (lycée), partie application. Plafond de ce fichier : 6 Ko. Source : `PLAN_LYCEE.md` §5 (L0b) et les décisions du 9 novembre (`DECISIONS.md`). Règles : `.claude/rules/app.md`.

**But :** l'application sait afficher, saisir et corriger un exercice de lycée avant qu'on en écrive un seul. Un commit par fonctionnalité ; tests, lint et build verts avant chaque commit.

## Cases

**Type « remettre les étapes dans l'ordre » (décision 5)**
- [ ] Correction partagée (`correction.ts`, type `ordre`, ordres acceptés), schéma, validateur (étapes jamais rangées dans l'ordre juste), écran (toucher les étapes dans l'ordre, sans glisser), corrigé.
- [ ] Migration 0040 (type `ordre` accepté en base), testée sous PGlite, à coller par Gauthier ; `corriger` et `rendre-super` redéployés.

**Correction des notations du lycée**
- [ ] `e`, `exp`, `ln`, `sin`, `cos`, `tan`, `n!`, `∞` ; formes `intervalle` (réunions comprises) et `coordonnees` ; `f'(x) = …`, `u_n = …` ; tests ; redéploiement.

**Saisie et affichage**
- [ ] Clavier de maths sur téléphone (x, ², √, π, e, ln, ^, parenthèses, ∞, ;, crochets) avec aperçu de la formule.
- [ ] Bloc de code dans `RichText` (Python en lecture).

**Domaines et classes du lycée**
- [ ] Domaines H, I, M, N, O : noms, ordre, couleurs dans les cinq ambiances, contrastes.
- [ ] Test d'entrée et chemins vérifiés sur des élèves simulés de 2nde, 1re, Tle ; phrase « Racine suit la spécialité maths » ; libellé « Terminale » au téléphone.
- [ ] Parcours e2e d'un élève de terminale.

**Fin**
- [ ] 20 exercices d'essai rejoués contre la correction ; ligne dans `TESTS_MANUELS.md` (15 minutes sur téléphone).

## Questions ouvertes pour Gauthier

Aucune (tranchées le 9 novembre). À faire de son côté, sans urgence : la vérification Eduscol de `PLAN_LYCEE.md` §3.3 (10 minutes).

## Blocages

Aucun.

## En attente de clôture

- **Refonte (C14 à C20)** : tests manuels n° 38 et 39 ; test avec cinq enfants ; reste listé dans `FEUILLE_DE_ROUTE.md`.
- **C11** : essai n° 36 (retour Android). **C10** : essais n° 35 et n° 33 refait. Sans bloquer : n° 31 ; tests sur téléphone n° 25 à 30, 32, 34.
