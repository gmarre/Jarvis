# Reprise : où en est le chef de projet (2 décembre 2026)

> À lire en premier à l'ouverture d'une nouvelle discussion. Détail : `PLAN_CONTENU.md` (cible **brevet de juin 2027**), `FEUILLE_DE_ROUTE.md`, `DECISIONS.md`, `git log`. Rien n’est poussé. Dernier commit : voir `git log`.

> **Liste permanente du 25/11/26 : `RETOURS_25NOV.md`** (70 cases, retours de Gauthier sur toute l'application et le lycée). Elle reste la référence même quand d'autres « reste à faire » viendront : compter son avancement à chaque session.

## Passation du 7 décembre 2026 : à lire en tout premier

- **Publié** : publication n° 68 (`f2fbae6`), 15 cartes mentales de 1re comprises.
- **Commité, pas encore publié** : cartes défi D1 (`ecdb6e6`, 37 cartes, 2 258 en tout ; 997 tests, lint et build verts). Prochain geste : `scripts/publier.py --apply`, vérifier le n° en base, reporter le n° et les compteurs dans `CLAUDE.md` §2 et `DECISIONS.md`. Accord de Gauthier du 5/12 (« Tu peux publier tout ce que tu peux et continuer le travail »).
- **D2 interrompu** (F083 à F086, F040, F041, F043, F044, K053 à K055) : première version de 38 cartes dans `_travail/L4/defis/defis_15_D2.json`, écrite **avant** la consigne revue. Le rédacteur, relancé le 7/12 au matin, s'est arrêté sur une erreur 529 du serveur après avoir écrit seulement `sonde_15_D2_idees.py`. Reste : passer les 38 cartes aux deux filtres des « Leçons du lot D1 » (exercices numériques, doublons par l'idée), contre-relecture à froid, contrôle neuf des correctifs, `rapport_defis_15_D2.md` ; puis relecture indépendante dans `relu_D2/`.
- **Ensuite** : D3, D4, D5 (même consigne), super exercices de 1re, réglages de la correction (DECISIONS des 4 et 5/12, banque rejouée et fonctions redéployées), bilan de l'étape 15, terminale, puis L7 à L9.
- **Agents** : le rédacteur et le relecteur cités plus bas appartiennent à l'ancienne discussion. S'ils ne répondent pas à SendMessage, lancer un rédacteur et un relecteur neufs ; tout leur contexte utile est dans `brief_defis_etape15.md` et les `relecture.md`. Deux agents en parallèle permis (Gauthier, 5/12).
- **Fusion des défis** : `merge_defis.py <copie>` (simulation), puis `--apply`, `validate_content.py`, `contenu.py export-app`, tests (`npx vitest run --maxWorkers=1 --minWorkers=1`), lint, build, commit, publication.
- **Gauthier** : installer la dernière version de l'application ; essais n° 82, 85, 87, 88, 89 et D7, avec le compte de Marion.

## 0. Dernière session (4 décembre 2026) : à lire d'abord

**Faits et commités (3 et 4 décembre)**
- Couleurs : huit ambiances (`188aa58`), 0054 en base. Espace parent élargi (`3379a05`). Compte de démonstration réel : **Marion (1re) rattachée au parent de test** (`_travail/demo/lier_marion_parent.sql`, collé).
- **Mentorat v2** (choix de Gauthier du 3/12 : option A, 1 à 3 objectifs, notion réussie au niveau 4, ressenti lu par le mentor et le parent, onglets Objectif, Cette semaine, Messages) : 0056 en base ; base et calcul (`5084e69`), onglets Objectif et Cette semaine, objectifs fixés par le mentor (`52a11a3`), bilan structuré (`f1de41a`). **Reste** : fil de messages refait (lot 2), deux colonnes sur ordinateur (lot 5). Essai n° 87 à faire par Gauthier (Marion).
- **1re (étape 15)** : spécialité ET tronc commun, affichage selon le parcours (décision du 3/12). DAG de 71 compétences fusionné (`649e4b9`) ; 0055 (colonne `parcours`) en base ; masque par parcours dans l'application (`4bbe9fb`) ; correction des écritures de 1re (`a07f00f`, puis « u3 = » : `corriger` v37, `rendre-super` v20, `rendre-sujet` v10). **Lot R1 (suites) fusionné** (`9fe8331`, relecture 12,1 %, leçons dans la consigne). Vocabulaire réservé de la 1re au validateur (`70ffb57`). Figures de la 1re codées : courbe exponentielle (`a281b3e`) et cercle trigonométrique (`df6e166`), format dans la consigne. **Lot R2 (second degré) fusionné** (`8048d61`, relecture 2,1 %). **Lot R3 (dérivation) fusionné** (`b0d0b5e`, relecture 9,1 %, leçons dans la consigne ; prime ′ lue, `corriger` v38). **Lot R4 (exponentielle et trigonométrie) fusionné** (relecture 7,4 % ; réglage de la correction cos, sin, exp reporté avant publication, DECISIONS). **Lot R5 (produit scalaire) fusionné** (relecture 9,3 % ; items de H033 et H013 à réécrire, réglages de la correction avant publication, DECISIONS). **Lots R1 à R6 publiés le 5/12 (n° 61, accord de Gauthier « publie tout ce que tu peux »)**. **Lot R6 (probabilités) fusionné** (relecture 5,0 % ; tests de H033 et H013 réécrits ; réglages de la correction avant publication, DECISIONS du 5/12). **Lot R7 (Python) fusionné et publié** (relecture 19 %). **Lot R8 (sans spécialité et techno) fusionné et publié** (relecture 11,1 %, aucune réponse fausse ; n° 63) : **les 426 exercices de 1re sont écrits.** Rédacteur `a890dff60129e8f53`, relecteur `a98ee8d9b42a7b0fb` (à relancer par SendMessage). **En cours : cartes mentales de 1re, lot C1** (MM-M-01, MM-M-02, MM-N-04 ; consigne `_travail/L4/brief_cartes_etape15.md`, 15 cartes en 5 lots C1 à C5, même rédacteur). L'application n'affiche que les parties `##` du parcours de l'élève (`lib/carteParParcours.ts`, fait). **C1 relu, fusionné et publié (n° 64, relecture 6,7 %) ** ; **C2 relu, fusionné et publié (n° 65, 8,1 %) ** ; **C3 relu, fusionné et publié (n° 66, 6,4 %)** ; **C4 relu, fusionné et publié (n° 67, 6,5 %)** ; **C5 relu, fusionné et publié (n° 68, 4,5 %) : les 15 cartes mentales de 1re sont publiées** ; **cartes défi de 1re : consigne `_travail/L4/brief_defis_etape15.md` (5 lots D1 à D5, mêmes regroupements que les cartes), D1 relu et fusionné (37 cartes, 21,7 % de bloquants avant relecture, consigne revue), D2 interrompu : voir « Passation du 7 décembre »** (accord de Gauthier pour deux agents en parallèle, 5/12). **Puis cartes défi et super exercices de 1re** (leçons de R7 et R8 dans `_travail/L4/brief_redacteurs_etape15.md` et `relu_R8/relecture.md` §5), puis le lot de réglages de la correction (DECISIONS des 4 et 5/12) et le bilan de l'étape 15.
- Avant de publier la 1re : mettre à jour `ceQueRacineSuit` (`lib/parcoursLycee.ts`), qui dit encore « les maths du tronc commun viendront plus tard ».

**Règle de Gauthier (3/12)** : quand il ne répond pas, avancer le contenu mathématique, pas l'interface. **Attention** : la limite d'utilisation hebdomadaire a été atteinte le 3/12 ; un agent à la fois.

**Questions ouvertes à Gauthier** : essais n° 82, 85, 87 (téléphone à brancher pour installer la dernière application) ; D7 avec le compte de Marion.

## 1. Où on en est

### Contenu : tout est en ligne, du CP à la 3e

| | État |
|---|---|
| Collège (6e à 3e) | 12 exercices par compétence, relus, en ligne |
| **Primaire (A10, CP à CM2)** | **terminé le 25/11** : 19 lots, 769 exercices neufs, toutes les copies relues fusionnées ; bloquants avant relecture de 0 % à 9,5 % (CP_B 7,1 %, CE1_PKD 7,1 %, CE2_BG 9,5 % au-dessus du seuil, leçons passées à la consigne) ; leçons dans `_travail/A10_primaire/lecons_vague1.md` |
| Lot « dettes de la banque » (autre discussion du 25/11) | relu (5,3 %, A013-M-02), fusionné et publié (`2c3a024`, `feb1c3c`) : 12 exercices, 4 super exercices, 2 cartes repris (A013 ramené dans les tables, P008-E-02, K037-M-03, B005-M-02, E036 tolérance, B052-M-02, courbes de L024, SX-E006-01 et SX-E010-01, recoupements SX-D018-01, EX-J038-E-02, MM-G-13, MM-C-01-A02) ; B004 prérequis de B043 et d'A013 (leurs descriptions demandent addition et soustraction avec retenue) ; dossier `_travail/dettes_banque/` |
| Réponses en liste | A027 (4 exercices) accepte la liste dans n'importe quel ordre (`f7224f0`) |
| En base | **405 compétences (dont 63 de seconde), 4 482 exercices**, 95 cartes mentales (1 026 « Voir autrement »), 2 129 cartes défi, 552 super exercices, 80 sujets ; publication du 1/12 vérifiée (commit `2314e40`) |
| Autres | « Voir autrement » sur les 79 leçons (A8), domaine Q complet, 29 devoirs blancs (A11), 9 examens blancs 2027 de 4 versions (D5), 98 problèmes d'annales |

### Base et fonctions

- Migrations **jusqu'à 0050 collées et vérifiées** (25/11) : 0049 comptes rendus et devoirs d'entraînement, 0050 mentorat.
- Fonctions : `corriger` v31, `rendre-super` v14, `rendre-sujet` v4 (30/11, ligne de commande, « Ø » et `formatExpected` embarqués, 401 vérifié). Déploiement désormais sans recopie : skill `deployer-fonction`.

### Application (retours de Gauthier du 23 novembre)

| Sprint | État |
|---|---|
| R7 accueil (révision et Go en tête, planning dessous ; lien « dessin complet » retiré) | fait (`3d615d9`) |
| R8 « Voir autrement » visible et graphique | parties 1 et 2 faites (bouton plein avec pictogramme, bandeau « Tout voir autrement », proposé après deux erreurs) ; partie 3 : figure `modele_barres` à morceaux inégaux (`751809c`) ; **reste : le lot d'explications Singapour (barres)** |
| R9 espace professeur v2 | **P1 à P8 faits** (24/11) : « Aujourd'hui », fiche élève sur 4 semaines, compte rendu de cours, devoirs d'entraînement, préparer un cours (`b405881`), messages types et « Mon activité » (`d2fd3fb`), entrée du mentorat ; à juger par Gauthier (essais n° 56 à 64). Reste : brancher les problèmes de la banque dans l'écran des devoirs (le schéma les accepte) |
| R10 visio | **on reste avec Jitsi pour l'instant** (Gauthier, 27/11) ; Digital Samba en attente |
| M1 mentorat, formule A | codé (onglet, page élève et mentor, objectifs, point de la semaine, bilans 3, 6, 9, accord du parent) ; 0050 collée ; essai n° 62 ; **reste : charte acceptée et datée dans l'application, vérification du mentor datée en base** |
| M2, M3 (méthode, Objectif brevet) ; M4 (entre pairs) | après M1 ; M4 plus tard |

## 2. Présentation commerciale (P0, demandée le 24/11)

Règle : **chiffres identiques partout**. Cours en petit groupe 20 € par élève les 1 h 30, dont 16 € au professeur (80 %), soit 48 € la séance à 3 élèves (32 €/h). Mentorat 29,99 €/mois, dont 18 € au mentor par élève et par mois pour environ 1 h (4 réponses, un rendez-vous visio de **30 minutes** par mois, bilan). Rien n'est encaissé pendant la bêta. Comparaison : agences de soutien scolaire, 15 à 33 € brut de l'heure (offres France Travail 2026).

| Artefact | Fichier | Lien (privé, à partager depuis la page) | Contenu |
|---|---|---|---|
| Le mentorat Racine (v2) | `Management de Projet/mentorat/mentorat_racine.html` | https://claude.ai/artifact/L8jBPSZZGua2uzfqL784gm | 9 semaines et 3 bilans, mentors vérifiés, le parent, formules, abonnements, recherche et sources ; **partie « Pour le mentor »** ajoutée le 24/11 (temps, gain, lien vers la page professeur) |
| Enseigner avec Racine (v2) | `Management de Projet/professeurs/professeurs_racine.html` | https://claude.ai/artifact/FK3ADpLM1Ar9CExjjLJb4k | trois façons de gagner, **calculateur** (cours, élèves, mentorés), échelle des taux horaires, outils avec leur état, cadre, bêta, questions |
| Kit de recrutement des mentors | `Management de Projet/professeurs/kit_recrutement_mentors.md` | (fichier) | message à envoyer, profil, entretien de 15 min, étapes jusqu'au premier élève, ce qu'on ne promet pas encore |
| Charte du mentor v1 | `Management de Projet/mentorat/charte_mentor.md` | (fichier) | **à valider par Gauthier** |

Les pages se republient depuis leur fichier (même chemin, même lien). **Suite : la partie parent, à la fin**, avec les mêmes chiffres.

Questions encore ouvertes, écrites « sera précisé » sur les pages : statut de paiement des professeurs (auto-entrepreneur ou autre) et contrat ; règle d'un cours à un seul inscrit (10,67 €/h) ; nombre d'élèves par mentor après la bêta (2 pendant).

## 3. À faire par Claude ensuite (dans l'ordre)

0. **Feuille de route validée le 1/12 (`FEUILLE_DE_ROUTE.md`, en tête) : les 21 cases restantes de la liste du 25/11 (77 cases, 56 cochées), deux pistes en parallèle.**
   - **Design (U1 à U7)** : audits rendus le 1/12, `_travail/design/U1_accueil/rapport.md` (maquettes `maquettes/index.html`) et `_travail/design/socle_technique/rapport.md`. **En attente de Gauthier** : socle A (durcir : échelle de texte, 3 hauteurs de bouton, grilles fixes, test contre les valeurs en dur) ; texte du téléphone jusqu'à 120 % ; accueil A ; Messages M2 (un écran Mentorat à trois onglets) ; notifications de devoir vers « Cette semaine » ; règles de finition partout. U5 et U6 codés (`8b0a9bc`), essai n° 82.
   - **Lycée, étape 14 (fin de la seconde)** : DAG fusionné le 2/12 (`3f3483c`, 24 compétences E, K, L, Q ; arbitrages du CP dans DECISIONS) ; avant rédaction faits : correction des probabilités (`2d4045a`, `corriger` v33, `rendre-super` v16, `rendre-sujet` v6), validateur (notations Card, Python, for, while, random), figure `histogramme` (`58c139a`). Consigne des rédacteurs `_travail/L3/brief_redacteurs_etape14.md` (lots R1 E et K, R2 L et K049, R3 Python). **Lot R1 en rédaction** ; puis relecture, R2, R3, cartes, défis, super exercices, publication.
   - Lot des dettes de leçons (34 points) relu et fusionné le 1/12 (`8117e65`), **non publié** : publication à demander à Gauthier.
0. **Retours du 25/11 (`RETOURS_25NOV.md`, ordre au §0), en tête de tout le reste :**
   - **R16 fait** (`22e7e4c`) : synthèse après un sujet, plan accepté suivi par Go, 0052 en base, essai n° 68.
   - R11 fait (`066937a`) ; **R12 fait** (`7f43cfb`) : 0051 (email du parent figé une fois confirmé) en base (26/11) ; `accord-parental` v8 en ligne (invitation à tout âge, adresse pré-remplie) ; synthèse et graphe en bulles dans l'espace parent, parent de démonstration (Claire) ; bulles côté professeur (G2). Essai n° 67.
   - **R13 et R14 : 0053 et premiers écrans faits le 26/11** (`fb90352`, TEST 349 à 365, essai n° 71) ; APK envoyée à Gauthier ; **0053 collée et vérifiée le 26/11**. Restent : listes « mes anciens profs / élèves » et « Proposer un mentorat » à un ancien élève (C1, P3), compte rendu enrichi (C3, P2), fiche synthèse et espace partagé du mentorat (M1 à M7), bannière (E3), notifications poussées (E4, Firebase : `enregistrer_appareil` est prêt en base). Puis : **R13 et R14 : plan écrit et tranché** (`PLAN_R13_MENTORAT.md`, une migration 0053 commune ; points de code relevés au §3 ; notifications poussées dès R14, Firebase à créer par Gauthier). Ancienne note : : aujourd'hui le mentorat se pose sur un « suivi » qui porte déjà messages, devoirs et objectifs. Cible : hors mentorat, un professeur et un ancien élève n'ont que le compte rendu de cours et la note sur 5 étoiles (moyenne publique, commentaire au seul professeur) ; messages, devoirs, objectifs et questions de l'élève passent sous le mentorat (migration : écritures de `messages_suivi`, `devoirs`, `objectifs_periode` réservées à un mentorat actif, anciens messages lisibles) ; « mes anciens profs » et « mes anciens élèves » d'après les cours passés ; fiche synthèse du mentorat à l'acceptation (premier contact, graphe, objectifs, point hebdomadaire, moyens de communication, bilans 3, 6, 9 semaines) ; créneaux ouverts aux mentorés, aux anciens élèves ou à tous.
   - **Lycée L1 (pilote 2nde) : contenu complet, relu et commité le 26/11 (`a8c1322`)** : 34 compétences, 204 exercices, 7 cartes (65 « Voir autrement »), 163 cartes défi, 34 super exercices. **Publié et vérifié en base le 26/11** (autorisation de Gauthier). Reste le bilan du pilote (`qualite/12_etape12_…md`, passage à 12 exercices par compétence, √2, A044) ; Ø dans la correction et le clavier fait le 27/11 (`8a61ad1`, à embarquer au prochain déploiement de `corriger`).
   - **Lycée L2 (étape 13, seconde suite) : DAG fusionné le 26/11** (`5916922`, 29 compétences, arithmétique, calcul, vecteurs, droites ; figures et notations prêtes ; consignes devenues modèles `modeles_agents/consigne_*_etape13.md`, travail archivé dans `_travail/archive/L2/`, 4 lots). **Lots R1 et R2 relus et fusionnés** (`7cfc6d3`, 96 exercices, 4,2 % et 12,5 %) ; **Avant la publication** : réécrire les items des tests de A047, H021, H022, H023 (DECISIONS du 26/11). R3 et R4 relus et fusionnés (5,6 % et 7,1 %) : les 174 exercices de l'étape 13 sont fusionnés, non publiés. **Tests de A047, H021, H022, H023, H008, H009 réécrits et fusionnés le 27/11** (`f950352`), puis F077, F082, H011 (`f388222`). **Les 6 cartes de l'étape 13 relues et fusionnées le 27/11** (`cc6ca4d`, `6d14fcb` ; 95 cartes en tout ; taux de bloquants des cartes 2 à 19 %, données reprises au signe et au miroir près). **Cartes défi relues et fusionnées le 30/11** (D1 58, D2 46 ; `e24f3d3`, `2ff63d6`) ; EX-H025-D-02 et EX-H026-M-02 repris. **Super exercices S1 (16) et S2 (13) relus et fusionnés le 1/12** (31,25 % et 15,4 % de bloquants avant relecture, tous des reprises). **Tout le contenu de l'étape 13 est publié et vérifié en base le 1/12 (`2314e40`) ; bilan fait (`qualite/13_etape13_seconde_vecteurs_droites.md`), travail archivé ; reste l'essai n° 81.**
1. **Dettes de code : faites le 25/11** : Go sert le « Cherche d'abord » de la partie de la compétence (`27582da`) ; `formatExpected` (`fe1a995`, non déployé, voir §1) ; `figures.py` option `meme_echelle` (`7326647` ; d'office, elle rendait minuscules les solides voisins, et P034-D-04 était déjà juste) ; `check_lot.py` figure du lot d'abord (`b3d91c6`) ; `recette.py` explication citée par son identifiant (`85fb5c6`) ; contrôle KaTeX des caractères de contrôle (`c12b9b7`, 24 251 formules passent). Décidé (CP) : les « Erreurs classiques » restent contrôlées à la plus petite classe de la carte (plus strict, jamais plus large) ; `verif_exemples_C.py` (outil de l'A7, close) abandonné. **Reste** : `validate_content.py` (mots réservés et données décimales dans « Voir autrement »), `figures.py` (face de solide aplatie), puis les problèmes de la banque dans l'écran des devoirs (fin de R9 P4).
2. **Visuels V1 et V2 (remplace R8 partie 4)** : une explication visuelle par partie de leçon, CP à 3e, lots VA à VD (`_travail/V_visuels/brief_visuels.md`, DECISIONS du 27/11). État du 27/11 au soir : **Les quatre lots VA à VD relus et fusionnés : 100 % des parties de leçon CP à 3e ont un visuel (1/12).** **Publiés le 1/12.** Reste : essai n° 80. **Lot des dettes de leçons relu (5,9 %) et fusionné le 1/12** (34 points, `_travail/dettes_lecons/`) ; reste la publication (accord de Gauthier). Schéma à 12 explications par carte (`e6ddac9`). Fusion : `merge_autrement.py <copie relue> --remplacer`, puis `mesure_visuels.py --ecrire`.
2 bis. Redéploiement de `corriger`, `rendre-super`, `rendre-sujet` : **fait le 30/11** (v31, v14, v4).
3. **M1 avant Google Play** : charte acceptée et datée dans l'application, vérification du mentor datée en base, signalement envoyé par email, détection des coordonnées dans les messages, politique de confidentialité, règles Familles de Google Play, classification, comptes de test.
4. R10 : en attente, Jitsi conservé (27/11).
5. **Présentation** : partie parent.
6. Lycée : le pilote L1 attend la clôture de L0b (essai n° 40) et le test avec cinq enfants.
7. Bloc D (déploiement, `GUIDE_DEPLOIEMENT.md`) en dernier, puis la bêta fermée (5 à 10 élèves). Séances mélangées de Go : après la bêta.

Rappels techniques : tests `npx vitest run --maxWorkers=1 --minWorkers=1`, `npm run lint`, `npm run build`, e2e `npx playwright test --config playwright.config.cjs --workers=1` (relancer `--last-failed` si la machine est chargée ; deux parcours dépendent de l'heure) ; Python `.venv/Scripts/python.exe -m unittest discover -s scripts -p "test_*.py"`. Agents : deux à la fois au plus, gabarits dans `_travail/A10_primaire/lancement_agents.md` ; une coupure de session les arrête, on les reprend par message. Écrire un antislash dans un fichier par `chr(92)`, jamais par heredoc. APK : `npm run build`, `npx cap sync android`, `android/gradlew.bat assembleDebug -q` avec `JAVA_HOME="C:/Program Files/Microsoft/jdk-21.0.12.101-hotspot"` **et `ANDROID_HOME="$LOCALAPPDATA/Android/Sdk"`** (sinon « SDK location not found »), puis `adb install -r`. Le 25/11, le HONOR branché n'exposait plus d'interface ADB (débogage USB coupé) : l'APK a été copié dans « Téléchargements » par le transfert de fichiers (Shell.Application, PowerShell) et installé à la main par Gauthier.

## 4. Dettes du contenu et du DAG

- Description de G023 : la propriété d'angles du trapèze rectangle n'a pas d'exercice possible sur une figure juste.
- « Choisir une unité adaptée » (programme du CM1) : portée par aucune compétence.
- Compétences au plafond des familles de tâches (on ne leur ajoute plus d'exercice) : E028, E029, L010, G023, D024, A026, B058.
- À la recette : G002 suit un code 4 fois sur 12 (accepté), A013-E-03 lit un quotient de table.
- Stock d'identités (x ± b)² et de décompositions entre 100 et 500 presque épuisé entre les sujets.
- Dettes des leçons relevées par les relecteurs des visuels : `_travail/V_visuels/VA/relu/relecture.md` §3 et `VB/relu/relecture.md`, `VC/relu/relecture.md` §8 (MM-A-07, MM-B-02, MM-B-05, MM-B-06 et 7 autres). Leçons MM-D-01 à MM-D-04 : elles écrivent les données et la réponse de leurs tests de positionnement (liste `_travail/V_visuels/VA/relu/relecture.md` §3) ; piscine de MM-E-02 contre SX-J038-01.
- Le validateur ne contrôle ni les mots réservés ni les données décimales reprises dans « Voir autrement » ; leçon A8 : chercher les données reprises dans tout le domaine.

## 5. À faire par Gauthier

0. **Essai n° 79 (E4, notifications sur le téléphone)** : application envoyée le 30/11 ; Firebase créé (`racine-27809`), jeton Supabase en place. Envoyer la capture de « Mon chemin » (H6) ; ranger les PDF de `_travail/lycee/a_ranger/`.
1. (Charte du mentor : plus à valider, le message du 25/11 fait foi, décision du 27/11.)
2. **Trouver 2 ou 3 mentors** (kit de recrutement). (Digital Samba en attente, Jitsi conservé.)
3. **Essais de `TESTS_MANUELS.md`** :
   - n° 40 sur téléphone, puis clôture du sprint L0b avec Claude ;
   - n° 41 à 55 (réinstaller l'application d'abord) ;
   - n° 56 à 64 : espace professeur et mentorat (compte rendu, devoirs, mentorat, messages types, « Mon activité », préparer un cours) ;
   - **n° 65 : relecture humaine du primaire**, 10 exercices tirés par lot (190 en tout).
4. Créer le mot de passe du compte Google dans Profil (ordinateur), pour se connecter au téléphone.
5. Trancher, quand il le voudra : statut de paiement des professeurs, cours à un seul inscrit, élèves par mentor après la bêta.
6. Ouvrir tôt le compte Google Play (25 $), décisions de `GUIDE_DEPLOIEMENT.md`.
