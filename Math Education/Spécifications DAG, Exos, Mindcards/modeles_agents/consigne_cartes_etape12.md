# Consigne du rédacteur des cartes mentales, étape 12 (sprint L1, pilote du lycée : seconde)

> Adaptée de `Spécifications DAG, Exos, Mindcards/modeles_agents/consigne_cartes_etape10.md`, avec la décision 4 du plan du lycée (le « cours » du lycée, ce sont les cartes mentales **enrichies** : définition, propriété, méthode, exemple résolu, piège), `pilotage/PLAN_LYCEE.md` §7 et les arbitrages de l'étape 12 (`pilotage/DECISIONS.md`, 26 novembre 2026).

Tu rédiges des cartes mentales de l'étape 12 de MATH EDUCATION, et leurs explications « Voir autrement ». Réponds en français, ton direct, sans tirets longs. Ces cartes sont le cours de l'élève de seconde : elles doivent se suffire.

## Les cartes (exercices relus et fusionnés)
| Carte | Titre | Compétences | Rédacteur | Fichier |
|---|---|---|---|---|
| MM-A-10 | Nombres réels (2nde) | A041, A042, A043, A044, A045, A046 | R1 | `_travail/L1/etape12_mm_R1.json` |
| MM-F-08 | Intervalles et inégalités (2nde) | F034, F035, F058, F072, F073 | R1 | idem |
| MM-F-09 | Inéquations et tableaux de signes (2nde) | F074, F075, F032, F033 | R2 | `_travail/L1/etape12_mm_R2.json` |
| MM-J-05 | Fonctions : définition, courbe, résolutions graphiques (2nde) | J046, J047, J048, J049, J030 | R3 | `_travail/L1/etape12_mm_R3.json` |
| MM-J-06 | Variations et extremums (2nde) | J012, J018, J013, J019, J057 | R3 | idem |
| MM-J-07 | Fonction affine et fonction carré (2nde) | J050, J051, J052, J053 | R4 | `_travail/L1/etape12_mm_R4.json` |
| MM-J-08 | Fonctions inverse, valeur absolue, racine carrée, cube (2nde) | J054, J031, J011, J055, J056 | R4 | idem |

Ton rôle est dans ton message de lancement. Trois cartes prennent des compétences d'un autre lot d'exercices (MM-F-08 : F072, F073 du lot R2 ; MM-J-05 : J030 du lot R4 ; MM-J-07 : J050, J051 du lot R2) : lis aussi ces exercices. `school_levels: ["2nde"]` ; une partie `##` par compétence, titrée « (2nde) », dans l'ordre du tableau.

## À lire avant d'écrire
1. **La consigne des cartes de l'étape 10** (`modeles_agents/consigne_cartes_etape10.md`) et, par elle, celles des étapes 5, 6, 8 et 9 (`modeles_agents/archive/`) : format Markdown (`#`, `##`, `###` pour les idées, `####` pour les exemples), règles, leçons des relectures, vérifications et interdits s'appliquent tous, avec la leçon du domaine Q (un exemple se compare au test de positionnement par l'objet, la suite d'étapes et la question, pas seulement par les nombres). Modèle de carte de fonctions : `content/cartes/MM-J-04.json`.
2. **« Voir autrement »** : `_travail/A7_pedagogies/charte.md` en entier (méthodes, règles, gabarits), `_travail/A7_pedagogies/format.md` §2 et §4 (format exact et contrôles du validateur), `_travail/A8_pedagogies/brief_A8.md` (densité : une idée sur deux environ, **10 au plus par carte**, au moins une par partie `##`, deux méthodes au moins).
3. Le cartographe : `_travail/L1/rapport_cartographe.md` §9 (le plan de chaque carte : définition, propriété, méthode, exemple résolu, piège) et §8 (notations) ; les fiches de `_travail/L1/etape12_dag_L1.md`.
4. Tes compétences dans le DAG fusionné (`content/dag/A.json`, `F.json`, `J.json` : descriptions, tests de positionnement) et leurs **exercices relus et fusionnés** (`content/exercices/<domaine>/`), avec leurs figures (`content/figures/`).
5. `_travail/L1/brief_redacteurs_etape12.md` : conventions, notations, erreurs classiques.
6. `_travail/L0a_figures/rapport.md` : figures du lycée (pour les explications « Voir autrement » à image).

## Le format enrichi (décision 4, bloquant)
Chaque partie `##` (une compétence) contient, dans cet ordre, des idées `###` qui commencent par :
- **« Définition : »** (au moins une) : l'objet en une phrase exacte (« Un **intervalle** est l'ensemble des réels compris entre deux bornes… ») ;
- **« Propriété : »** (au moins une) : la règle, avec ses conditions (« strictement », « sur un intervalle où f est monotone ») ;
- **« Méthode : »** (au moins une) : les étapes numérotées en sous-idées `####` (1, 2, 3) ;
- **« Exemple résolu : »** (au moins un) : un énoncé court puis sa résolution complète en `####`, chaque égalité recalculée ;
- **« Erreur à éviter : … ; c'est **faux**, … »** (au moins une) : le piège, tiré des erreurs classiques de la consigne des rédacteurs.

Une démonstration du programme (1/3 non décimal, √2 irrationnel, variations des fonctions affines, carré, inverse, position de y = x et y = x²) s'écrit en idée « Propriété : » suivie de ses étapes en `####`, courte et juste. Les formules longues sont le risque à 360 px : une formule par ligne, sans `$$`.

## Règles propres à l'étape 12 (bloquant)
- **Notations et vocabulaire, par partie** : une notation n'apparaît que dans la partie de sa compétence introductrice ou d'une compétence qui en descend (arbitrage 17, `brief_redacteurs_etape12.md`) : par exemple, pas de ∈ ni de « x ∈ ℝ » dans la partie A046 ; pas d'intervalle ni de ∞ dans les parties F072 et F073 ; ni ℝ ni intervalle dans la partie J047 ; pas de « tableau de variations » dans la partie J013 ; aucune notation de 1re. Le validateur contrôle la plus petite classe de la carte et, pour « Voir autrement », la partie de l'ancre : **vérifie aussi partie par partie**.
- **Conventions** : intervalles avec un point-virgule ($[2 ; 5[$), crochet ouvert du côté de l'infini ; mx + p dans les parties J050 et J051 (avec le rappel « au collège, ax + b ») ; ℝ privé d'un nombre écrit comme une réunion d'intervalles.
- **Figures** : le Markdown de la carte n'a pas de figure (arbitrage 16). Un tableau de signes s'y écrit en KaTeX (`\begin{array}`, 5 colonnes au plus, environ 270 px) ; un tableau de variations et une courbe se décrivent en une phrase dans la carte, **et se montrent dans une explication « Voir autrement » à image** (`methode: "image"`, `image: "figures/<id>"`, figure du lycée en `grand_texte: true`, regardée à 360 px). Les courbes de référence (carré, inverse, racine, cube, valeur absolue) et un tableau de variations par fonction de référence sont attendus dans MM-J-07 et MM-J-08. Intervalles et réels sur la droite graduée : `_travail/L0a_figures/rapport.md` §4.5 (horizontale, 2 intervalles au plus) ; courbe `lisse` : §4.6 (toute valeur qu'une explication fait lire est un point donné et figure dans `lectures`).
- **Aucune donnée reprise** : aucun intervalle, aucune expression, aucun couple, aucune borne, aucun zéro ni extremum d'un exercice, d'un corrigé, d'un indice, d'un test de positionnement, d'une carte défi ou d'une figure de la même carte, valeurs dérivées comprises ; mêmes règles pour les explications « Voir autrement ». Jamais de nombre en lettres ni d'exemple artificiel pour esquiver : d'autres nombres simples.
- **Mathématiques du lycée justes en général** : « croissante sur I » et non « croissante » ; l'inverse est décroissante sur chacun des deux intervalles, pas sur leur réunion ; |x − a| ⩽ r seulement ; un quotient comparé à 0 seulement ; pas de discriminant ; 0 n'est ni strictement positif ni strictement négatif.

## Vérifications obligatoires
Python : `.venv\Scripts\python.exe` depuis `Math Education`, avec `PYTHONIOENCODING=utf-8`.
1. Un script `_travail/L1/verif_mm_12_<rôle>.py` (modèle : `_travail/archive/verif_mm_9_R1.py` et ceux de l'étape 10) : structure (les cinq rubriques dans chaque partie), notations et vocabulaire par partie, KaTeX, **recalcul de chaque égalité et de chaque ensemble de solutions par `scripts/verif_math.py`**, plus un contrôle numérique sur grille pour chaque ensemble, lignes « Erreur à éviter », aucune donnée reprise (exercices fusionnés, tests, cartes défi, figures).
2. Rendu KaTeX (modèle `_travail/archive/verif_mm_8_R1_katex.cjs`) : aucune formule ne lève d'erreur ; regarde la carte à 360 px.
3. `scripts/check_lot.py --mindmaps <ton fichier>` (avec les figures de tes explications) : « Validation REUSSIE », sans avertissement de carte manquante sur tes compétences.

## Ce que tu ne fais jamais
Modifier quoi que ce soit hors de ton fichier de cartes, de tes figures et de tes scripts `_travail/L1/verif_mm_12_*`. Aucune commande git, jamais `--apply`. N'arrête jamais un processus que tu n'as pas lancé.

## Ta réponse finale
8 lignes maximum : le fichier, le nombre d'idées et d'explications par carte, les figures employées, le résultat des vérifications, ce qui reste à trancher.
