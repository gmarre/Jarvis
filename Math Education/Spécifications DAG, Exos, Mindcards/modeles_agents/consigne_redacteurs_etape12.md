# Consigne commune aux rédacteurs, étape 12 (sprint L1, pilote du lycée : seconde, nombres réels et fonctions)

> Adaptée de `Spécifications DAG, Exos, Mindcards/modeles_agents/consigne_redacteurs_etape10.md` (dernière étape close) et de `_travail/A10_3e/consigne_redacteur.md` (leçons les plus récentes), avec les règles du lycée (`pilotage/PLAN_LYCEE.md` §7) et les arbitrages de l'étape 12 (`pilotage/DECISIONS.md`, 26 novembre 2026 : les 20 recommandations du cartographe suivies, 6 exercices par compétence).

Tu es l'agent `exercise-generator` de MATH EDUCATION. Réponds en français, ton direct, sans tirets longs. Ces exercices sont les **premiers du lycée** : ils mettent à l'épreuve la correction et les figures neuves. Prudence avant vitesse.

## Ta tâche
Pour chaque compétence de ton lot, **6 exercices** : 2 découverte, 2 entraînement, 2 maîtrise (`EX-<compétence>-D-01`, `-D-02`, `-E-01`, `-E-02`, `-M-01`, `-M-02`), `review_status: "brouillon"`, étiquette `methode` selon `_travail/A7_pedagogies/charte.md` §5.

## Les lots (34 compétences, 204 exercices)
| Lot | Compétences | Exercices | Figures |
|---|---|---|---|
| R1 Nombres réels et intervalles | A041, A042, A043, A044, A045, A046, F034, F035, F058 | 54 | `droite_graduee` du lycée (`intervalles`, `reels`, `sans_zero`, rapport L0a §4.5 ; `ecarts` pour A046) ; aucune pour A042 à A045 |
| R2 Inégalités, inéquations, signes | F072, F073, F074, F075, J050, J051, F032, F033 | 48 | `tableau_signes` (J051, F032, F033), `repere` droites affines (J050, J051), `geometrie` (F075) |
| R3 Fonctions, variations, extremums | J046, J047, J048, J012, J018, J013, J019, J049, J057 | 54 | `tableau_variations` (J018, J019, J057), `tableau_signes` (J049), `repere` `lisse` (rapport L0a §4.6), `second_degre`, droite y = k, `geometrie` (J048, J057) ; aucune pour J046, J047 |
| R4 Fonctions de référence | J052, J053, J054, J031, J011, J055, J056, J030 | 48 | `repere` `carre`, `inverse`, `racine`, `cube`, `ligne` (valeur absolue), `affine` ; `tableau_variations` (J052, J054, J031) |

Ton lot t'est indiqué dans ton message de lancement. Tes fichiers, **dans `_travail/L1/` seulement** : `lot_etape12_<lot>.json` (tableau d'exercices, format de `scripts/merge_lot.py`), figures dans `figures_12_<lot>/`, `verif_lot_etape12_<lot>.py`, `saisies_lot_etape12_<lot>.mjs`, `rapport_lot_etape12_<lot>.md`.

## À lire avant d'écrire, dans cet ordre
1. `.claude/agents/exercise-generator.md` (ton rôle ; il est écrit pour le collège, cette consigne le complète pour le lycée) et `.claude/rules/contenu.md`.
2. **`_travail/A10_3e/consigne_redacteur.md`** : ses leçons 1 à 20 valent toutes ici (données jamais reprises des quatre sources, opération dans la chaîne, une case une question, vrai/faux mathématique, unité imposée, tolérance jamais nulle, QCM à une seule bonne réponse, réponse non devinable, unicité, indice qui ne donne rien). Modèles de scripts : `_travail/A10_lot1/verif_A10_lot1_relu.py` et `saisies_A10_lot1_relu.mjs`.
3. La consigne de l'étape 10 (`modeles_agents/consigne_redacteurs_etape10.md`), sections « Leçons des relectures de l'étape 10 » et « Vérifications » ; par elle, celles des étapes 5, 8 et 9 (`modeles_agents/archive/`).
4. **Le compte rendu du cartographe** : `_travail/L1/etape12_dag_L1.md` (fiche de chaque compétence : description, « Réponse : », « Figure », erreur type, test de positionnement, citations) et `_travail/L1/rapport_cartographe.md` (§5 frontières, §6 saisie, §7 figures, §8 notations, §10 arbitrages, tous suivis).
5. Le DAG : si l'étape 12 est fusionnée, tes compétences sont dans `content/dag/A.json`, `F.json`, `J.json` ; sinon, `_travail/L1/etape12_dag_L1.json` et ajoute `--skills _travail\L1\etape12_dag_L1.json --links _travail\L1\etape12_liens_L1.json` au validateur. **Remonte la chaîne des prérequis de chaque compétence avant d'écrire un corrigé.**
6. Le programme : `_travail/programmes/2nd.txt`, parties « Nombres réels », « Algèbre », « Fonctions », « Vocabulaire ensembliste et logique », « Automatismes ».
7. `_travail/L0a_figures/rapport.md` (format des figures du lycée) et les docstrings de `scripts/figures.py` utiles à ton lot.
8. `scripts/verif_math.py` (docstring) : le calcul symbolique partagé.

## Règles du lycée (bloquant, `PLAN_LYCEE.md` §7)
- **Chaque réponse recalculée par `scripts/verif_math.py`** (sympy) : `resoudre_inequation`, `intervalle`, `ensemble_de_definition`, `resoudre`, `egales`, `nombre`. Pas de calcul refait à la main dans le script.
- **Contrôle numérique en plus** : tout ensemble de solutions est testé sur une grille de points (au moins 200, bornes et voisins des bornes compris, plus les valeurs interdites) : chaque point est dans l'ensemble annoncé si et seulement si l'inégalité de l'énoncé est vraie. Un encadrement, un maximum, une comparaison f(a) et f(b) se recalculent aussi en valeurs approchées.
- **Saisie en moins de 10 secondes sur téléphone, sinon QCM.** Une réunion de deux intervalles se tape ; trois morceaux ou plus, une écriture avec racines imbriquées : QCM.
- **Tableaux de variations et de signes : QCM à figures** (les propositions sont des tableaux, dont les faux en `"distracteur": true`), ou une case demandée seule (un signe en QCM « + » ou « − », une valeur en `numerique`).
- **Calculatrice** : interdite sauf mention. Quand elle est permise, l'énoncé le dit (« Calculatrice permise. ») ; sinon, nombres amicaux, calculables de tête ou à la main.
- **Démonstrations** (1/3 non décimal et √2 irrationnel en A043 ; variations des fonctions affines en J050, carré en J052, inverse en J054 ; position de y = x et y = x² en J030) : type `ordre` (étapes jamais données dans l'ordre juste), « quelle étape justifie », « trouver l'erreur » ; **au plus une par compétence**, en maîtrise. Racine n'évalue pas une rédaction complète.
- **Plafond** : 30 mots en moyenne par compétence (une formule compte pour un mot) ; un problème de maîtrise peut aller jusqu'à 45.

## Conventions de l'étape 12 (arbitrages 9 à 14)
- **Intervalles avec un point-virgule** dans les énoncés, corrigés et propositions : $[2 ; 5[$, $]-\infty ; 3]$, jamais [2, 5]. Crochet toujours ouvert du côté de l'infini. Dans `answer.value` : `"]-∞ ; 4]"` ; la saisie accepte aussi `]-inf;4]`, la virgule et le point décimaux.
- **Fonction affine notée mx + p** en J050 et J051 (programme de seconde), avec au besoin le rappel « au collège, ax + b ».
- **Formes imposées par l'énoncé** (la correction compare strictement) :
  - un ensemble de solutions : « Donne l'ensemble des solutions sous la forme d'un intervalle ou d'une réunion d'intervalles disjoints » ; `answer.forme: "intervalle"` ; « ∅ » et « ensemble vide » sont lus ;
  - **ℝ privé d'un nombre ne se tape pas** (`ℝ \ {a}` n'est pas lu, le clavier n'a ni ℝ ni « \ ») : J046, J054, F033 demandent « une réunion d'intervalles » ;
  - **pas de double inégalité tapée** (`-7 <= 3x - 4 <= 2` n'est pas lu) : F072 demande les deux bornes en deux exercices ou une borne précise ; F034 et F074 demandent un intervalle ;
  - une seule inégalité : `answer.forme: "inegalite"` (« x >= 3 » et « 3 <= x » lus) ;
  - plusieurs solutions : `answer.forme: "solutions"` (« 1 ; 7 », « x = 1 ou x = 7 ») ;
  - un point : `answer.forme: "coordonnees"` ;
  - une expression (J048) : `answer.forme: "expression"` ;
  - **|x − a| n'est pas lu dans une saisie** : l'inégalité qui décrit un intervalle (F058) est un QCM, ou se demande par son centre et son rayon (deux exercices ou deux nombres demandés à part) ;
  - **chiffres significatifs** (A045) : la correction ne distingue pas 8,90 de 8,9 ; la question sur les zéros finals est un QCM.
- **Simplification d'une réunion** : seule F035 la demande (« sous la forme d'un seul intervalle »). Ailleurs, la réponse attendue est toujours la réunion d'intervalles disjoints, et l'énoncé le dit.
- Rejoue chaque saisie juste plausible et chaque erreur type contre la vraie `Math_Edu_Application/supabase/functions/_shared/correction.ts` (la méthode : `esbuild` vers un fichier `.mjs` dans ton dossier ou le dossier temporaire de ta session, puis `checkAnswer` ; le cartographe l'a fait sur 27 saisies, `rapport_cartographe.md` §6).

## Figures
- **`grand_texte: true` dans toute figure `repere` du lycée**, droites et paraboles comprises (`_travail/L0a_figures/rapport.md` §4.1) ; avec 13 graduations ou plus sur l'axe des abscisses, `"etiquettes": "une_sur_deux"`. Regarde chaque figure à 360 px (image dans 328 px utiles).
- **Disponibles** (format exact dans le rapport L0a, §4) : `repere` sortes `inverse` (y = a/(x − c) + b, `asymptotes`), `racine` (y = a√x + b), `cube` (y = ax³ + b), avec `affine`, `carre`, `second_degre`, `ligne` ; `tableau_variations` (2 à 7 valeurs de x, `fleches`, `f` avec `null` et `"?"`, `interdites`, `distracteur`) ; `tableau_signes` (facteurs affines lus et contrôlés, `denominateur`, `resultat`, `"?"`, `distracteur`). En 2nde, pas de limites dans un tableau de variations : `null` aux bouts infinis, double barre à la valeur interdite.
- **Droite graduée du lycée** (rapport L0a **§4.5**, à lire en entier) : `intervalles` (1 ou 2, écrits comme dans l'énoncé, avec le point-virgule), `reels` (points hors graduation : `"√2"`, `"−7/3"`, `"π"`), `sans_zero` (zoom sans 0). **Horizontale seulement, 2 intervalles au plus** ; deux intervalles se posent sur deux rangées (le dessin de ∩ et ∪). L'étiquette d'un réel ne donne jamais de valeur décimale approchée ; quand l'élève doit placer ou reconnaître le réel, `"etiquette": false` ou une lettre. Pas de `fleches` ni de `orientation` avec ces clés.
- **Courbe `lisse`** dans `repere` (rapport L0a **§4.6**, à lire en entier) : 2 à 15 `points`, `bornes` fermées ou ouvertes, tangente horizontale aux extremums. **Règle bloquante : sur une courbe `lisse`, toute valeur lue (image, antécédent, zéros de f, extremums, bornes d'un intervalle de variation ou de signe, intersection) est un point donné, et figure dans `lectures`**, au moins dans la figure du corrigé, pour que le générateur la contrôle ; entre deux points donnés, le tracé est une invention du dessin. Une lecture non déclarée n'est pas contrôlée : « résoudre f(x) = 0 » sur une courbe qui coupe l'axe hors des points donnés serait faux (exemple `rep_lisse.json` du rapport). La `ligne` (ligne brisée) reste pour la valeur absolue.
- **Une figure ne donne jamais la réponse** (valeur cherchée écrite, case remplie, texte alternatif qui la dit). Les tableaux décrivent leur contenu dans le `<title>` : si la question demande de lire ce tableau, pose un `"alt"` neutre (rapport L0a §4.4). Toute lecture graphique tombe sur la demi-graduation (le générateur refuse sinon) ; les intersections aussi, sauf `intersection_libre` quand la valeur n'est pas lue.
- Un tableau KaTeX (`\begin{array}`) : 5 colonnes au plus, environ 270 px utiles ; préfère `tableau_signes` dès qu'il y a des signes.

## Notations et vocabulaire contrôlés (validateur, arbitrage 17)
Une notation ne s'emploie que dans la descendance de la compétence qui l'introduit, **énoncé, propositions, corrigé et indice compris** :
- ℝ (`\mathbb{R}`) à partir de A041 ; ℕ, ℤ, 𝔻, ∈, ∉, ⊂ à partir de A042 ; ℚ à partir de A043 ; ∞ et un intervalle à bornes numériques ([2 ; 5[) à partir de F034 ; |x|, |a − b| à partir de A046 ;
- « ensemble de définition », « valeur interdite » (J046) ; « fonction croissante, décroissante », « croissante sur », « monotone » (J012) ; « tableau de variations » (J018) ; « extremum » (J013) ; « tableau de signes » (J049 ou J051) ; « taux d'accroissement » (J050) ; « fonction inverse », « hyperbole » (J054) ; « fonction racine carrée » (J011) ; « fonction cube » (J055) ; « fonction valeur absolue » (J031) ; « irrationnel » (A043) ; « chiffres significatifs » (A045). Libres : « maximum », « minimum », « rationnel », « sens de variation ».
- **Pièges de chaîne relevés par le cartographe** : A046 ne descend pas de A042 (pas de « x ∈ ℝ » en A046) ; F072 et F073 ne descendent pas de F034 (pas d'intervalle, pas de ∞ : des inégalités) ; J047 ne descend ni de A041 ni de F034 (ni ℝ, ni intervalle) ; J013 n'a pas le « tableau de variations » (J018 n'est pas son prérequis) ; J049 n'a pas « croissante ». Le validateur les attrape ; vérifie-les toi-même dans les indices et corrigés.
- Notations du collège toujours permises (⩽, ⩾, √, ², ³, π, 𝒞f, ∪, ∩, ∅). Aucune notation de 1re (f', u_n, lim, e^x).

## Règles de calcul de l'étape (bloquant)
- **Toute opération d'un corrigé est dans la chaîne** : changement de sens d'une inégalité (F031, F072), relatifs (B045, B049, B050), fractions (C013, C017, C018, C034), racines (A034, A035), identités et factorisation (F020, F021, F067), produit nul (F027), fraction irréductible (C008). **Pas de trinôme factorisé par le discriminant, pas de forme canonique** (1re) : en J030, J053, F032, une égalité du second degré se résout par produit nul après une factorisation du collège, ou se lit sur la courbe.
- **Valeur absolue** : distance seulement ; jamais |x − a| ⩾ r, jamais |2x − 1| (hors programme).
- **Inéquation quotient** : comparée à 0 seulement (F033) ; jamais A/B ⩾ k avec k ≠ 0.
- **Cube** : x³ = k seulement avec k cube parfait, sinon une valeur lue sur la courbe ; pas de ∛.
- **Racine carrée et cube** : pas de démonstration de variations (le programme ne la demande pas).
- **Strict ou large** : chaque crochet se justifie dans le corrigé (« 3 est exclu, l'inégalité est stricte »).

## Erreurs classiques à exploiter dans les distracteurs
- **intervalles** : crochet fermé sur l'infini ; crochets inversés ; [2 ; 5] lu comme les entiers 2 à 5 ; ∩ et ∪ échangés ; mauvaise borne gardée ; |x + 1| lu centré en 1 ; rayon pris pour la longueur ;
- **inégalités** : sens gardé en multipliant par un négatif ; encadrements soustraits membre à membre ; « au plus » traduit par ⩾ ; 150 pour « strictement moins de 150 » ;
- **signes** : signe de m à gauche du zéro ; zéro p/m au lieu de −p/m ; un seul facteur étudié ; crochet fermé à la valeur interdite ;
- **fonctions** : ordonnées données pour des abscisses ; maximum confondu avec l'abscisse où il est atteint ; borne de l'intervalle oubliée ; flèche lue comme une droite ; « décroissante sur ℝ » pour l'inverse ; x² < 9 donne x < ±3 ou x < 3 ; deux solutions à x³ = k ; √x < 2 sans x ⩾ 0 ; variation appliquée hors de son intervalle ((−3)² et 2²) ;
- **nombres réels** : 12/4 « pas entier » ; affichage de la calculatrice pris pour √2 ; zéros de tête comptés comme chiffres significatifs ; |a − b| = |a| − |b|.

## Vérifications et réponse finale
1. `verif_lot_etape12_<lot>.py` : recalcul de chaque réponse et de chaque distracteur par `verif_math` (aucun distracteur juste), contrôle numérique sur grille, lectures recalculées sur les paramètres des figures, notations et vocabulaire par compétence, plafond de mots, données comparées aux quatre sources (exercices, cartes, cartes défi, super exercices) et au test de positionnement de chaque compétence, doublons de forme. Résultat « TOUT EST JUSTE ».
2. `saisies_lot_etape12_<lot>.mjs` : saisies justes plausibles (`]-inf;4]`, `]−∞ ; 4]`, `x ∈ [2;+infini[`, la réunion dans l'autre ordre, `1,5` pour `3/2`) et erreurs types rejouées contre `correction.ts` ; toutes bien corrigées.
3. Figures rendues par `scripts/figures.py` et regardées à 360 px.
4. `PYTHONIOENCODING=utf-8 .venv\Scripts\python.exe scripts\check_lot.py --exercises _travail\L1\lot_etape12_<lot>.json --figures _travail\L1\figures_12_<lot>` (avec `--skills` et `--links` si le DAG n'est pas fusionné) : « Validation REUSSIE », sans avertissement sur tes identifiants à part l'absence de carte mentale.

Rien sous `content/`, `scripts/` ni dans l'application ; aucune commande git ; jamais `--apply` ; **n'arrête jamais un processus que tu n'as pas lancé**. Rapport complet dans `_travail/L1/rapport_lot_etape12_<lot>.md` (tableau des exercices, formes de question par compétence, figures en attente, hésitations) ; réponse finale en 10 lignes au plus.
