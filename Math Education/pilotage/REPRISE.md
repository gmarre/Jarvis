# Reprise : où en est le chef de projet (13 novembre 2026)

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
- **APK reconstruit à 12 h 41** avec tout ce qui précède ; **installé sur le téléphone de Gauthier le 11 novembre après-midi**.

## 2. Fait l'après-midi du 11 novembre

- **A8, lot 2 « Voir autrement », E et F** : 121 explications sur 13 leçons, 20 figures, étiquette méthode sur 80 exercices et 65 défis ; bloquantes avant relecture 1,8 % et 1,5 % ; en ligne (commit `962e662`, 172 explications sur 19 cartes en base). Règle tranchée par le relecteur : `exemple_resolu` quand l'objet montre une démarche ou un résultat faux né d'une erreur type, une affirmation juste sans démarche reste classique. L'APK de 12 h 41 reste à jour (contenu lu en base).

- **A10, 4e complète** : 7 lots (C, F, G, AJ, BP, E, KL), 324 exercices, 30 figures, bloquants avant relecture de 0 à 4,2 % (tous sous 5 %) ; en ligne (commit `9206780`, 2 751 exercices en base), correction en ligne identique au code sur 28 136 saisies ; tirage n° 49 complété ; APK installé sur le téléphone.

- **A10, 5e complète (12/11)** : 10 lots, 450 exercices, 140 figures ; bloquants avant relecture de 0 à 4,8 %, sauf A1 (5,6 %) et B (9,3 %), copies relues fusionnées et leçons 43 à 52 ajoutées à `_travail/A10_5e/consigne_5e.md` ; 11 petits problèmes repris après coup (`_travail/A10_5e/audit_l48/`) ; en ligne (commit `8cab337`, 3 201 exercices en base), correction en ligne identique sur 32 980 saisies ; tirage n° 49 complété. **Le collège est complet à 12 exercices par compétence.**

- **A8 terminé (13/11)** : lot 3, 60 leçons (A, B, D, G, J, K, L, P), 547 explications, 116 figures, étiquette méthode sur 629 exercices et 261 défis ; bloquantes avant relecture de 1,1 % à 2,9 %, sauf A (8,4 %, données reprises : copie relue fusionnée, leçon 11 ajoutée à la consigne) ; étiquettes fausses avant relecture 3,1 % (M1) et 4,7 % (M2). Charte §5 : critère `image` (2 bis) et patron plié en `concret` (2 ter). **« Voir autrement » sur les 79 leçons, 719 explications, en ligne.**

## 3. À faire par Claude ensuite

1. Réinstaller l'APK si le code web change : `npm run build`, `npx cap sync android`, `android/gradlew.bat assembleDebug -q` avec `JAVA_HOME="C:/Program Files/Microsoft/jdk-21.0.12.101-hotspot"`, `gradlew --stop`, puis `"$LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe" install -r Math_Edu_Application/android/app/build/outputs/apk/debug/app-debug.apk`.
2. **A11 et A12 Q en cours (13/11)** : migration 0046 écrite et testée (devoirs blancs, lettre Q partout), validateur des devoirs, page « Devoirs blancs » et raccourci du Cartable, domaine Q dans l'application (commits `03bbe2e` à `f3251d5`). Consigne `_travail/A11_devoirs/consigne_redacteur.md` (29 devoirs, chapitres regroupés) ; **les 29 devoirs sont relus et fusionnés** dans `content/sujets/devoir/` (13/11 ; bloquants avant relecture 0 à 4,1 %, sauf 5e_a 10,2 %, une seule cause : fractions en texte ; leçons 10 à 14 à la consigne), e2e `devoirs.spec.cjs`, essai n° 50. **En ligne depuis le 13/11** (0046 collée, publication du commit `207b858`). Figure `scratch` faite (`1bd921b`) ; DAG Q tranché (`_travail/A12_scratch/cartographe/dag_Q.json`, fusionné avec ses exercices seulement) ; **domaine Q fusionné (13/11)** : 11 compétences, 132 exercices relus (5,6 %, 0 %, 4,2 %, 2,8 %), 3 cartes mentales relues (9,5 %, copie relue fusionnée), essai n° 51 ; test d'entrée à 24 questions au plus (à confirmer par Gauthier, DECISIONS). 0046 vérifiée en base ; `corriger` v30 et `rendre-super` v13 redéployés (401 vérifié) ; correction Q identique en ligne et en local sur 767 saisies. **Suivant : variantes par exercice (D5)**, code en cours (`_travail/A12_variantes/`), migration 0047 à venir. Reste pour Q, plus tard : cartes défi, super exercices, « Voir autrement » des 3 cartes. Ensuite : variantes par exercice, banque d'exercices tirés des annales, A10 primaire. (B045 ajouté aux prérequis de B023 le 13/11, commit `a8a5f94`, en ligne.)
3. Tests : `npx vitest run --maxWorkers=1 --minWorkers=1` (`npm test` manque de mémoire avec plusieurs processus). `comparer-correction.mjs` : `--max 12000` et deux appels si plusieurs gros domaines (plus de 10 minutes sinon).

Petites dettes : `figures.py` mesure 340 px pour un programme `scratch` sans marges ni numéros (l'image entière peut dépasser un peu, l'application la réduit) ; `formatExpected` affiche un prix exact à 3 décimales arrondi à 2 au corrigé (relecteur 6e d'A11) ; recoupements des cartes avec leurs propres sources, relevés par les relecteurs A8 (MM-D-01 et SX-D018-01 q2, MM-J-04 et EX-J038-E-02, MM-G-13 et le triangle 20-21-29 du test de G041 ; détail dans `_travail/A8_pedagogies/lot3/relecture_*.md`) ; courbes de fréquences de L024 invraisemblables (jusqu'à 7,7 écarts types sur un paquet : EX-L024-D-04, SX-L024-02) ; le validateur applique aux « Erreurs classiques » la plus petite classe de la carte ; `modele_barres` limité à 12 morceaux ; `figures.py` met chaque solide d'une figure à sa propre échelle (deux cylindres « de même rayon » dessinés différents, P034-D-04 de 5e) ; E036-E-01 et E036-M-01 sans tolérance sur un pourcentage arrondi ; B052-M-02 fait tout pas à pas (leçon 48), à reprendre ; `verif_exemples_C.py` ne connaît pas `modele_barres` ; `recette.py` ne vise pas une explication par son identifiant ; `check_lot.py` vérifie la figure de la banque quand une figure du lot porte le même nom ; « 1 sur 1 » de MM-C-01-A02 et la charte §4 (exemple MM-C-02-A06) à mettre à jour ; `figures.py` pourrait refuser une face de solide aplatie (leçon 14) ; `modele_barres` ne sait pas mettre bout à bout des morceaux inégaux (x + 14 = 39), ce qui ouvrirait 4 à 6 explications `barres` de plus en E et F ; deux lignes de cartes donnent la réponse ou la méthode d'un super exercice (MM-E-02 « 2,4 km = 2 400 m » et SX-E006-01 q3 ; MM-E-03 « 10 % de 380 font 38 » et SX-E010-01 q3), à corriger côté super exercice ; leçon A8 : chercher les données reprises dans tout le domaine, énoncés en mots compris ; le validateur ne contrôle pas les mots réservés à une compétence dans les explications « Voir autrement », ni les données décimales reprises ; le contrôle KaTeX ne voit pas une tabulation née d'un `\t` mal échappé (`validate_content.py` le voit pour la banque, pas `verif_katex.mjs`).

## 4. À faire par Gauthier

1. (Fait : application installée.)
2. (Fait le 13/11 : 0046 collée, vérifiée ; test d'entrée à 24 questions confirmé.)
3. Créer le mot de passe de son compte Google dans Profil (ordinateur), pour se connecter au téléphone.
4. Essais de `TESTS_MANUELS.md` : n° 41 à 46 (en attente), **47** (Voir autrement), **48** (14 sujets d'examen), **49** (10 exercices tirés par lot, 3e et 6e).
5. Facultatif : géométrie « pas en vraie grandeur » plutôt qu'à l'échelle ? (arbitrage du CP du 11/11, à revoir s'il le souhaite).
