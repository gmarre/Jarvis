# Reprise : où en est le chef de projet (11 novembre 2026, début d'après-midi)

> À lire en premier à l'ouverture d'une nouvelle discussion. Suivi détaillé : `PLAN_CONTENU.md` (plan validé le 10 novembre, cible **brevet de juin 2027**). Rien n'est poussé.

## 1. Ce qui est fait le 11 novembre

- **Fonctions** : `corriger` v29, `rendre-super` v12, `rendre-sujet` v2 ; 401 sans compte vérifié ; correction en ligne identique au code (P et E : 5 430 saisies ; A et G : 8 184 ; après la 6e, P et G : 8 940, B, C, D, K, L : 10 578).
- **0044 et 0045 collées par Gauthier**, vérifiées en base.
- **En ligne : 2 427 exercices (6e et 3e complètes), 51 explications « Voir autrement », 14 sujets d'examen (10 au format 2027).**
  - 3e : lots A (7,1 % de bloquants avant relecture), G1 (2,8 %), G2 (10 %) ; leçons 14 à 20 ajoutées à `_travail/A10_3e/consigne_redacteur.md`.
  - 6e : lots P (2,4 %), G (0 %), mixte (0 %) ; consigne `_travail/A10_6e/consigne_6e.md`.
  - A12 : 8 examens blancs tirés des annales 2019 à 2026 (`_travail/A12_annales/annales_2027/`, relus : 1,6 % et 0 %), `statut_droits: "a_verifier"`.
- **Décision de Gauthier** : lettre au ministère réputée acceptée ; annales transformées en examens blancs (`DECISIONS.md`, 11/11). Arbitrages du CP notés le même jour (géométrie à l'échelle, B015, D009 sans tolérance).
- Essai n° 49 : tirage de 10 exercices par lot complété pour les 6 lots du jour ; essai n° 48 élargi aux 14 sujets.
- **APK reconstruit à 12 h 41** avec tout ce qui précède ; **pas installé : aucun téléphone branché**.

## 2. En cours

- **A8, lot 2 « Voir autrement », domaines E et F** (13 cartes, choix du CP : ce qui pèse le plus au brevet) : consigne `_travail/A8_pedagogies/lot2_EF/consigne_lot2.md` ; rédigés (56 explications E, 65 F, étiquettes de 72 exercices et 66 défis) ; deux relecteurs en cours (`*_relu.json`, `relecture_E_M.md`, `relecture_F.md`). Ensuite (modèle `relecture_A8.md`, copies `_relu`), `merge_autrement.py --apply`, statut, export, tests, commit, publication, essai n° 47 élargi, APK.

## 3. À faire par Claude ensuite

1. Installer l'APK dès que le téléphone est branché : `"$LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe" install -r Math_Edu_Application/android/app/build/outputs/apk/debug/app-debug.apk`. Si le contenu a changé depuis 12 h 41 : `npm run build`, `npx cap sync android`, `android/gradlew.bat assembleDebug -q` avec `JAVA_HOME="C:/Program Files/Microsoft/jdk-21.0.12.101-hotspot"`, puis `gradlew --stop`.
2. **Suite du plan** (`PLAN_CONTENU.md`) : A10 **4e** (54 compétences, 324 exercices, en lots de 6 à 8 compétences par domaine, même circuit : rédacteur, relecteur, fusion, publication, comparaison en ligne, tirage n° 49), puis 5e (450) ; A12 : domaine « pensée informatique » (Scratch), variantes par exercice, banque d'exercices tirés des annales ; A8 : « Voir autrement » sur les 73 autres leçons ; A11 : un devoir blanc par chapitre (débloqué : la 6e est finie).
3. Tests : `npx vitest run --maxWorkers=1 --minWorkers=1` (`npm test` manque de mémoire avec plusieurs processus). `comparer-correction.mjs` : `--max 12000` et deux appels si plusieurs gros domaines (plus de 10 minutes sinon).

Petites dettes : `verif_exemples_C.py` ne connaît pas `modele_barres` ; `recette.py` ne vise pas une explication par son identifiant ; `check_lot.py` vérifie la figure de la banque quand une figure du lot porte le même nom ; « 1 sur 1 » de MM-C-01-A02 et la charte §4 (exemple MM-C-02-A06) à mettre à jour ; `figures.py` pourrait refuser une face de solide aplatie (leçon 14) ; `modele_barres` ne sait pas mettre bout à bout des morceaux inégaux (x + 14 = 39), ce qui ouvrirait 4 à 6 explications `barres` de plus en E et F ; le validateur ne contrôle pas les mots réservés à une compétence dans les explications « Voir autrement », ni les données décimales reprises ; le contrôle KaTeX ne voit pas une tabulation née d'un `\t` mal échappé (`validate_content.py` le voit pour la banque, pas `verif_katex.mjs`).

## 4. À faire par Gauthier

1. Brancher le téléphone (débogage USB) pour l'installation.
2. Créer le mot de passe de son compte Google dans Profil (ordinateur), pour se connecter au téléphone.
3. Essais de `TESTS_MANUELS.md` : n° 41 à 46 (en attente), **47** (Voir autrement), **48** (14 sujets d'examen), **49** (10 exercices tirés par lot, 3e et 6e).
4. Facultatif : géométrie « pas en vraie grandeur » plutôt qu'à l'échelle ? (arbitrage du CP du 11/11, à revoir s'il le souhaite).
