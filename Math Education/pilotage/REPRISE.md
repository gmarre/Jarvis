# Reprise : où en est le chef de projet (11 novembre 2026, fin de matinée)

> À lire en premier à l'ouverture d'une nouvelle discussion. Suivi détaillé : `PLAN_CONTENU.md` (plan validé le 10 novembre, cible **brevet de juin 2027**). Rien n'est poussé.

## 1. Ce qui est fait le 11 novembre

- **Fonctions** : `corriger` v29, `rendre-super` v12, `rendre-sujet` v2 (redéployées le 10 au soir par l'agent coupé) ; 401 sans compte vérifié ; correction en ligne identique au code (P et E : 5 430 saisies ; A et G : 8 184).
- **0044 et 0045 collées par Gauthier**, vérifiées en base ; contenu republié : 51 explications « Voir autrement », 6 sujets en ligne.
- **3e complète** : lots A (7,1 % de bloquants avant relecture), G1 (2,8 %), G2 (10 %) relus, corrigés, fusionnés, publiés (commit `79a5639`, 2 302 exercices). Leçons 14 à 20 ajoutées à `_travail/A10_3e/consigne_redacteur.md`. Tirage de l'essai n° 49 complété (lots A, G1, G2).
- **Décision de Gauthier** : lettre au ministère réputée acceptée ; les annales sont reprises et transformées en examens blancs 2027 (`DECISIONS.md`, 11/11).
- **APK reconstruit** (11 h 18, `Math_Edu_Application/android/app/build/outputs/apk/debug/app-debug.apk`) avec tout ce qui précède ; **pas installé : aucun téléphone branché**.

## 2. En cours (agents lancés le 11 novembre)

- **A12, 8 examens blancs 2027 tirés d'annales** : consigne `_travail/A12_annales/annales_2027/consigne_redacteur.md` ; rédacteur 1 (`redacteur_1/`, TB-DNB-2027-03 à 06, Métropole 2019, 2021, 2022, 2023), rédacteur 2 (`redacteur_2/`, 07 à 10, Métropole 2024, 2025, 2026, Amérique du Nord 2025). Ensuite : un relecteur par rédacteur (sur le modèle de `format_2027/relu/relecture.md`), fusion dans `content/sujets/dnb/`, `controle_sujets.py`, publication, essai n° 48 élargi.
- **A10, reste de la 6e** : consigne `_travail/A10_6e/consigne_6e.md` ; lots P (P021 à P027, 42), G (G025 à G030, 36), M (B040, C032, D006, D009, D025, K042, L006, L037 ; 47). Ensuite : un relecteur par lot (`consigne_relecteur.md` avec la différence de la consigne 6e), fusion, statut, export, tests (`npx vitest run --maxWorkers=1 --minWorkers=1` : `npm test` manque de mémoire avec plusieurs processus), commit, publication, comparaison en ligne, 10 exercices par lot dans l'essai n° 49.

Si un agent a été coupé : regarder ce qu'il a laissé dans son dossier, puis relancer en lui disant de reprendre.

## 3. À faire par Claude ensuite

1. Installer l'APK dès que le téléphone est branché : `"$LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe" install -r Math_Edu_Application/android/app/build/outputs/apk/debug/app-debug.apk` (reconstruire avant si le contenu a changé depuis : procédure dans l'ancienne fiche, `JAVA_HOME="C:/Program Files/Microsoft/jdk-21.0.12.101-hotspot"`, `npm run build`, `npx cap sync android`, `android/gradlew.bat assembleDebug -q`, `gradlew --stop`).
2. Suite du plan : 4e (324 exercices), puis 5e ; A12 : domaine « pensée informatique » (Scratch), variantes par exercice ; A8 : « Voir autrement » sur les 73 autres leçons ; A11 devoirs blancs après la 6e.

Petites dettes : `verif_exemples_C.py` ne connaît pas `modele_barres` ; `recette.py` ne vise pas une explication par son identifiant ; `check_lot.py` vérifie la figure de la banque quand une figure du lot porte le même nom ; « 1 sur 1 » de MM-C-01-A02 et la charte §4 (exemple MM-C-02-A06) à mettre à jour ; `figures.py` pourrait refuser une face de solide aplatie (leçon 14).

## 4. À faire par Gauthier

1. Brancher le téléphone (débogage USB) pour l'installation.
2. Créer le mot de passe de son compte Google dans Profil (ordinateur), pour se connecter au téléphone.
3. Essais de `TESTS_MANUELS.md` : n° 41 à 46 (en attente), **47** (Voir autrement), **48** (annales), **49** (10 exercices tirés par lot de 3e).
