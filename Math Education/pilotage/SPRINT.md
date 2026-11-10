# Sprint en cours : L0b, le lycée côté application

> Ouvert le 9 novembre 2026. Bloc L (lycée), partie application. Plafond de ce fichier : 6 Ko. Source : `PLAN_LYCEE.md` §5 (L0b) et les décisions du 9 novembre (`DECISIONS.md`). Règles : `.claude/rules/app.md`.

**But :** l'application sait afficher, saisir et corriger un exercice de lycée avant qu'on en écrive un seul. Un commit par fonctionnalité ; tests, lint et build verts avant chaque commit.

## Cases

**Type « remettre les étapes dans l'ordre » (décision 5)**
- [x] Correction partagée (`correction.ts`, type `ordre`, ordres acceptés), schéma, validateur (étapes jamais rangées dans l'ordre juste), écran (toucher les étapes dans l'ordre, sans glisser), corrigé (1d9430b).
- [x] Migration 0040 (type `ordre` accepté en base), testée sous PGlite (TEST 282 à 284).
- [x] 0040 collée par Gauthier, vérifiée en base (contrainte du type).
- [x] `corriger` v26 et `rendre-super` v10 redéployés, 401 sans compte ; banque entière comparée en ligne et en local : 25 530 saisies identiques. Application réinstallée sur le téléphone de Gauthier.

**Correction des notations du lycée**
- [x] `e`, `exp`, `ln`, `sin`, `cos`, `tan`, `n!`, `∞` ; formes `intervalle` (réunions comprises) et `coordonnees` ; `f'(x) = …`, `u_n = …` ; 17 tests (ba487db).

**Saisie et affichage**
- [x] Clavier de maths (x, ², √, π, e, ln, ^, parenthèses, ∞, ;, crochets, ∪) avec aperçu « Tu as écrit : » ; algèbre dès la 5e, touches du lycée dès la 2nde.
- [x] Bloc de code dans `RichText` (Python en lecture, 6d8004e).

**Domaines et classes du lycée**
- [x] Domaines H, I, M, N, O : noms, ordre, couleurs dans les cinq ambiances, contrastes ; source unique `lib/domaines.ts` (6c9ace8).
- [x] Test d'entrée et graphe vérifiés sur des élèves simulés de 2nde, 1re, Tle ; phrase « Racine suit la spécialité maths » ; « 1re » écrit en clair partout (af10baf).
- [x] Parcours e2e d'un élève de terminale (inscription, test d'entrée, clavier).

**Fin**
- [x] 20 exercices d'essai rejoués contre la correction (`src/lib/essaisLycee.test.ts`, 242fc81) : un bug trouvé et corrigé (une borne infinie « égalait » tout nombre).
- [x] Ligne n° 40 dans `TESTS_MANUELS.md`. Tests : 772 unitaires, lint, build, 58 parcours e2e, SQL jusqu'au TEST 284.
- [ ] Essai de Gauthier sur téléphone (n° 40), puis clôture de L0b.

## Questions ouvertes pour Gauthier

Aucune. La vérification Eduscol est faite (`PLAN_LYCEE.md` §3, 9 novembre).

## Blocages

Aucun.

## Hors sprint : retours de validation du 9 novembre (R0, `PLAN_RETOURS_9NOV.md`)

- [x] Test d'entrée : verdict après chaque question, questions qui varient, « Retour à l'accueil ».
- [x] Graphe : domaine ouvert d'office, niveau sur 5 dans les points et la fiche, pastilles « 1/2 », `/graphe/dessin` sans les anciens onglets, « à débloquer » sur une ligne.
- [x] Réserver un cours : onglet en haut (ordinateur), tous les professeurs et leurs filtres, calendrier même vide.
- [x] Réponses de Gauthier aux questions Q1 à Q6 (9 novembre au soir).
- [x] Session autonome (9 et 10 novembre, `PLAN_RETOURS_9NOV.md` §7 et §8) : verdict au test du contrôle, onglet Calendrier, voie du lycée (0041), ville du professeur et filtres (0042), textes faux de la maîtrise, grand problème suivant, défauts d'écran R5 et palier tablette, maquettes R1, audits R4 et R5, A10 lot 1 fusionné, pilotes A12 et A7, propositions M1, outillage L0a.
- [x] R1 tranché (leçon recto-verso ; accueil A et trois colonnes) ; R4 tranché (D1 à D5) et codé : règle partagée, `corriger` et `rendre-super`, Go, écran d'exercice, migration 0043 (TEST 292 à 294).
- [x] 0041, 0042 et 0043 collées par Gauthier (10 novembre), vérifiées en base ; application réinstallée sur son téléphone.
- [ ] Gauthier : essais n° 41 à 43 ; trancher le reste du §8 du plan.
- [x] P6, niveau affiché partout (a458ec6) ; R2, leçon en cartes avec sommaire, « Je vérifie » et carte mentale au bouton (essai n° 44).
- [x] R6 : accueil A (« Ma séance », « Mes 7 derniers jours ») au téléphone, trois colonnes sur ordinateur avec « Mes cours » (essai n° 45). « Mon prof » ajouté sur ordinateur (professeur, objectif, dernier message, proposition).
- [x] P5 (niveaux 1 et 2 sur les marches, `corriger` v28) ; compte Google : « Créer un mot de passe » pour l'application du téléphone (essai n° 46).

## En attente de clôture

- **Refonte (C14 à C20)** : tests manuels n° 38 et 39 ; test avec cinq enfants ; reste listé dans `FEUILLE_DE_ROUTE.md`.
- **C11** : essai n° 36 (retour Android). **C10** : essais n° 35 et n° 33 refait. Sans bloquer : n° 31 ; tests sur téléphone n° 25 à 30, 32, 34.
