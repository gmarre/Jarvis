# Reprise : où en est le chef de projet (23 novembre 2026, soir)

> À lire en premier à l'ouverture d'une nouvelle discussion. Suivi détaillé : `PLAN_CONTENU.md` (cible **brevet de juin 2027**). Historique des livraisons : `DECISIONS.md` et `git log`. Rien n'est poussé.

## 1. Où on en est

- **Collège complet** (12 exercices par compétence), « Voir autrement » sur les 79 leçons (A8), domaine Q « Programmation » complet, 29 devoirs blancs (A11), 9 examens blancs 2027 de 4 versions (D5), banque de 98 problèmes d'annales : tout est relu, fusionné et **en ligne**. Migrations jusqu'à 0048 collées ; `corriger` v30, `rendre-super` v13, `rendre-sujet` v3.
- **A10 primaire en cours** (consigne `_travail/A10_primaire/consigne_primaire.md`, 18 lots) :
  - pilote CP_B et vague 1 (CP_PA, CP_GP, CE1_AC, CE1_BG, CE1_CB) relus et **en ligne** (dernier commit `bdda9d6`) ; leçons dans `_travail/A10_primaire/lecons_vague1.md` ;
  - vague 2 terminée et **en ligne le 24/11** : CE2_BG (9,5 %, copie relue), CE2_GACDK (2,1 %), CE2_PB (0 %), CE1_PKD (7,1 %, copie relue) ; 3 745 exercices en base (commit `94e6f70`) ;
  - vague 3 : CM1_D, CM1_DG, CM1_GB en rédaction (relancés le 24/11) ; CM1_BAC, CM1_CPE, CM1_FKL et les 3 lots de CM2 pas lancés.
- **Application (24/11)** : R7 fait (`3d615d9`) ; R8 partie 1 faite (`ec896cf` : bouton « Voir autrement » plein avec pictogramme, figure en tête, bandeau « Tout voir autrement ») ; reste de R8 : proposé après deux erreurs, figure en barres étendue, lot Singapour. R9 P1 et P2 faits (`ad9cc1b`, « Aujourd'hui » du professeur ; fiche élève dans le temps) ; ensuite P3 (compte rendu de cours) et P4 (devoirs enrichis), qui demandent chacun une migration. Essais n° 56 à 59 ajoutés.
- **Arrêt du 15 novembre** : limite hebdomadaire atteinte, 7 agents coupés. État exact et gabarits de relance : `_travail/A10_primaire/lancement_agents.md`.

## 2. À faire par Claude ensuite (dans l'ordre)

1. Relire CM1_D, CM1_DG, CM1_GB dès qu'ils rendent. Si une discussion neuve trouve des agents coupés, relancer des agents neufs avec `lancement_agents.md` (ils repartent de leur dossier), 4 au plus à la fois.
2. À chaque relecture rendue : fusion de la copie relue (simulation puis `--apply`), export, **tests dans un appel séparé et lus avant le commit**, commit, publication, leçons ajoutées à `lecons_vague1.md`.
3. Puis les rédacteurs CM1 (vague 3), relus de même, puis CM2 (vague 4). Fin du primaire : cocher A10 dans `PLAN_CONTENU.md`, ligne dans DECISIONS, tirage n° 49.
4. **En parallèle, côté application (retours du 23 novembre, `FEUILLE_DE_ROUTE.md` §« Retours de Gauthier du 23 novembre »)** : R7 fait (accueil, lien du dessin complet) ; ensuite R8 « Voir autrement » visible et graphique, R9 espace professeur v2 (propositions puis code), R10 visio sans Jitsi (Digital Samba retenu le 23/11 pour la protection des données ; compte à ouvrir par Gauthier, DPA à vérifier), puis M1 mentorat (les 12 réponses de Gauthier sont dans DECISIONS, 23/11), M2 et M3. Avant Google Play : la liste « mentorat et mineurs » de la feuille de route.
4 bis. Le bloc D (déploiement) en dernier (`GUIDE_DEPLOIEMENT.md`), puis la bêta fermée (5 à 10 élèves, à planifier avec Gauthier). Séances mélangées de Go : reportées après la bêta.
5. Réinstaller l'APK si le code web change : `npm run build`, `npx cap sync android`, `android/gradlew.bat assembleDebug -q` avec `JAVA_HOME="C:/Program Files/Microsoft/jdk-21.0.12.101-hotspot"`, `gradlew --stop`, puis `"$LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe" install -r Math_Edu_Application/android/app/build/outputs/apk/debug/app-debug.apk`.
6. Tests : `npx vitest run --maxWorkers=1 --minWorkers=1`, `npm run lint`, `npm run build`, e2e si un écran change ; Python `.venv/Scripts/python.exe -m unittest discover -s scripts -p "test_*.py"`. `comparer-correction.mjs` : `--max 12000`, deux appels si plusieurs gros domaines.

## 3. Dettes

Petites dettes : P008-E-02 de la banque convertit 1 h 10 min en 70 min (tâche de P014, CE2) et K037-E-03, M-03 sont une même tâche (relecteur CE1_PKD, 24/11) ; la banque de B043 soustrait (D-02, E-02, M-01) alors que sa chaîne n'a pas de soustraction (relecteur CE2_BG, 24/11) ; à la recette, B005-M-02 de la banque est un problème mixte (objectif de B038) et G002 suit un code 4 fois sur 12 ; Go sert le premier « Cherche d'abord » d'une carte, même s'il appartient à la partie d'une autre compétence (MM-Q-03 : celui de Q007 avant Q008 et Q010, hors de leur chaîne) : servir celui de la partie de la compétence quand il existe ; stock d'identités (x ± b)² et de décompositions entre 100 et 500 presque épuisé entre les sujets (règle commune à prévoir pour la banque d'annales) ; `formatExpected` affiche un prix exact à 3 décimales arrondi à 2 au corrigé (relecteur 6e d'A11) ; recoupements des cartes avec leurs propres sources, relevés par les relecteurs A8 (MM-D-01 et SX-D018-01 q2, MM-J-04 et EX-J038-E-02, MM-G-13 et le triangle 20-21-29 du test de G041 ; détail dans `_travail/A8_pedagogies/lot3/relecture_*.md`) ; courbes de fréquences de L024 invraisemblables (jusqu'à 7,7 écarts types sur un paquet : EX-L024-D-04, SX-L024-02) ; le validateur applique aux « Erreurs classiques » la plus petite classe de la carte ; `modele_barres` limité à 12 morceaux ; `figures.py` met chaque solide d'une figure à sa propre échelle (deux cylindres « de même rayon » dessinés différents, P034-D-04 de 5e) ; E036-E-01 et E036-M-01 sans tolérance sur un pourcentage arrondi ; B052-M-02 fait tout pas à pas (leçon 48), à reprendre ; `verif_exemples_C.py` ne connaît pas `modele_barres` ; `recette.py` ne vise pas une explication par son identifiant ; `check_lot.py` vérifie la figure de la banque quand une figure du lot porte le même nom ; « 1 sur 1 » de MM-C-01-A02 et la charte §4 (exemple MM-C-02-A06) à mettre à jour ; `figures.py` pourrait refuser une face de solide aplatie (leçon 14) ; `modele_barres` ne sait pas mettre bout à bout des morceaux inégaux (x + 14 = 39), ce qui ouvrirait 4 à 6 explications `barres` de plus en E et F ; deux lignes de cartes donnent la réponse ou la méthode d'un super exercice (MM-E-02 « 2,4 km = 2 400 m » et SX-E006-01 q3 ; MM-E-03 « 10 % de 380 font 38 » et SX-E010-01 q3), à corriger côté super exercice ; leçon A8 : chercher les données reprises dans tout le domaine, énoncés en mots compris ; le validateur ne contrôle pas les mots réservés à une compétence dans les explications « Voir autrement », ni les données décimales reprises ; le contrôle KaTeX ne voit pas une tabulation née d'un `\t` mal échappé (`validate_content.py` le voit pour la banque, pas `verif_katex.mjs`).

## 4. À faire par Gauthier

1. (Fait : application installée.)
2. (Fait le 13/11 : 0046, 0047 et 0048 collées et vérifiées.)
3. Créer le mot de passe de son compte Google dans Profil (ordinateur), pour se connecter au téléphone.
4. Essais de `TESTS_MANUELS.md` : n° 41 à 55 (téléphone à réinstaller d'abord ; fractions KaTeX à regarder sur le portable).
5 bis. Essai n° 40 sur téléphone, puis clôture du sprint L0b (skill `cloture-sprint`, avec Claude).
6. (Fait le 23/11 : réponses au mentorat M1.) Ouvrir le compte Digital Samba (visio, R10, retenu le 23/11) et transmettre la clé API au CP sans la coller dans un fichier commité ; trouver 2 ou 3 mentors dans son entourage.
7. Ouvrir tôt le compte Google Play (25 $), décisions de `GUIDE_DEPLOIEMENT.md`.
5. (Tranché le 14/11 : longueurs à l'échelle, seuls les angles calculés hors mesure, voir DECISIONS.)
