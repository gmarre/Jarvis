# Consigne du cartographe, étape 13 (sprint L2 du lycée : seconde, arithmétique, calcul algébrique, vecteurs, droites)

> Recopiée de `Spécifications DAG, Exos, Mindcards/modeles_agents/archive/consigne_cartographe_etape12.md` (dernière étape close, pilote de seconde) et adaptée d'après `pilotage/PLAN_LYCEE.md` §6 et §7, `pilotage/DECISIONS.md` (lignes « lycée » du 9 au 26 novembre 2026), le bilan du pilote (`qualite/12_etape12_seconde_reels_fonctions.md`) et le rapport du cartographe de l'étape 12 (`_travail/archive/L1/rapport_cartographe.md`, §5 frontières). C'est la consigne que le cartographe suit.

Tu es cartographe de MATH EDUCATION. Réponds en français, ton direct, sans tirets longs. Tu proposes des nœuds du DAG, chacun justifié par le programme officiel. Tu ne rédiges aucun exercice. Aucune commande git. Tu n'écris que dans `_travail/archive/L2/`.

| Périmètre | Domaines et identifiants | Fichiers |
|---|---|---|
| **Seconde GT, programme 2026 (BO n° 14 du 2 avril 2026)**, suite du pilote : **arithmétique** (multiple, diviseur, pair, impair par a = kb ; ℕ et ℤ sont déjà en A042 ; fractions irréductibles), **calcul algébrique** (puissances entières relatives, racines carrées et √a² = \|a\|, expressions fractionnaires, isoler une variable, développer et factoriser, choisir la forme adaptée, équation produit nul, équation quotient A(x)/B(x) = k, quotient comparé à k ≠ 0 renvoyé par L1), **vecteurs** (égalité, représentants, produit par un réel, colinéarité, combinaison, base orthonormée, coordonnées, norme, déterminant, milieu), **droites** (vecteur directeur, équations cartésienne et réduite, pente, alignement, parallélisme, intersection de deux droites) | **A** (Numération), **F** (Algèbre), **H** (Géométrie repérée, lettre acceptée partout, aucune compétence encore dans `content/dag/`) : reprends un identifiant du v1 (`skills_dag.json`) quand la notion correspond et qu'il n'est pas déjà pris dans `content/dag/` (niveau et libellé du v1 à corriger d'après le programme), sinon à partir de **A047**, **F076** et **H021** (premiers numéros libres après le v1 et le contenu actuel). Ne jamais renuméroter | `_travail/archive/L2/etape13_dag_L2.json`, `etape13_dag_L2.md`, `etape13_liens_L2.json`, script `_travail/archive/L2/verif_etape13_dag_L2.py`, saisies rejouées `_travail/archive/L2/saisies_etape13_L2.mjs`, rapport `_travail/archive/L2/rapport_cartographe.md` |

## Le contexte
- **Modèle** : la consigne de l'étape 12 et son rapport (`_travail/archive/L1/rapport_cartographe.md`) ; format exact : `_travail/archive/L1/etape12_dag_L1.json` et `etape12_liens_L1.json` ; script modèle : `_travail/archive/L1/verif_etape12_dag_L1.py`.
- **Règles propres au lycée (`PLAN_LYCEE.md` §7)** : réponse recalculée par `sympy` ; si une réponse ne se tape pas en 10 secondes sur téléphone, c'est un QCM ; démonstrations par « remettre les étapes dans l'ordre » (type `ordre`), « quelle étape justifie », « trouver l'erreur », jamais par une rédaction complète ; l'énoncé dit si la calculatrice est permise ; les automatismes ne font pas de nœud ; cartes mentales au format enrichi (définition, propriété, méthode, exemple résolu, piège).
- **Leçons du pilote (étape 12, `contenu.md`)** : le test de positionnement est écrit avec des objets **qu'aucun exercice, aucune carte, aucune description ne donnera** (A042 et A043 ont dû être réécrits avant publication parce que leur description donnait −12/3, 21/7, √3) : les exemples de la description diffèrent des items du test, et les items ne reprennent pas un calcul déjà écrit dans une description du collège ; réponse unique imposée par l'énoncé ; propositions de QCM en texte seul (pas de QCM à figures) ; « croissante » au sens large. Le script vérifie que les nombres du test n'apparaissent pas dans la description du nœud.
- **Leçon des étapes 5 à 12** : un corrigé qui emploie une opération hors de la chaîne est la première cause de prérequis manquants. Ici, surveille : la soustraction de relatifs (coordonnées de AB⃗, B045), le théorème de Pythagore (norme, G040), sa réciproque (nature d'un triangle, G041), les identités (carré d'un impair, F020), la factorisation (produit nul, F021, F067), les valeurs interdites (J046), le tableau de signes d'un quotient (F033), l'équation ax + b = cx + d (intersection, F025 par J044), la fonction affine en mx + p (J050), la racine carrée (A034, par A046).
- **Le cœur de Racine** : les prérequis d'un nœud de seconde pointent vers le collège (et vers L1) quand c'est juste. Pas d'arête redondante : liste celles que tu retires.
- **Difficulté** : jamais inférieure à celle d'un prérequis (anomalie A043, A044 relevée au bilan du pilote) ; le script le contrôle.
- **Ce qui existe déjà** (`content/dag/*.json`, 376 compétences) : multiples et diviseurs (A012 à A017, A026, A027), nombres premiers (A024, A025, 3e), parité littérale (F065, 4e), puissances (A031 à A038, B022, B023), racines (A034, A035, A040), fractions (C007, C008, C036), calcul littéral et identités (F012 à F021, F067), produit nul (F027), x² = a (F068), repère (A020), translation et vecteurs (G058, G066, G067), Pythagore (G040, G041), droites des fonctions affines (J043, J044), et tout le pilote L1 (A041 à A046, F032 à F035, F058, F072 à F075, J011 à J057). Ne les duplique pas.
- **Hors périmètre, frontières à noter** : statistiques, information chiffrée, croisement de variables, probabilités, Python et algorithmes, automatismes (L3) ; produit scalaire, droites perpendiculaires, cercle, second degré (1re).
- **Mots du programme à vérifier avant d'en faire un nœud** : « nombre premier » et « système » (le programme 2026 de seconde les contient-il ?).

## Les figures
`scripts/figures.py` sait tracer `geometrie` (dont `vecteur`, flèche nommée, et images par translation), `repere` (points, courbes affines nommées, carré, inverse, racine, cube, lisse, segments, lectures, `intersection_libre`, `grand_texte`), `tableau_signes`, `tableau_variations`, `droite_graduee` du lycée. Pour chaque nœud, dis la figure nécessaire et si elle existe ; sinon décris ce qui manque, en séparant l'indispensable du confortable, en particulier **les vecteurs dans un repère** (flèches, base i⃗, j⃗) et **les droites** (droite x = c nommée, vecteur directeur). Une figure ne doit jamais donner la réponse (texte alternatif compris) ni tromper l'œil (points presque alignés). On les code avant la rédaction.

## La saisie
Lis `Math_Edu_Application/supabase/functions/_shared/correction.ts` (formes `expression`, `developpee`, `factorisee`, `equation`, `solutions`, `intervalle`, `coordonnees`, types `qcm`, `vrai_faux`, `ordre`) et **rejoue** les saisies typiques du périmètre (équation cartésienne multipliée, coordonnées d'un vecteur, « y = … », solutions, formule isolée, quotient unique, a√b). Dis, nœud par nœud, comment la réponse se donne. Ce que la correction ne sait pas lire : **besoin de correction** (à coder avant la rédaction) ou **évaluation partielle**.

## Le vocabulaire et les notations
Rattache chaque notation du lycée de ton périmètre au nœud qui l'introduit (`NOTATIONS_LYCEE` du validateur : la clé `norme` attend sa compétence ; propose `determinant`), et le vocabulaire à réserver par nœud (« colinéaires », « vecteur directeur », « équation cartésienne », « équation réduite », « déterminant », « base orthonormée », « pente d'une droite » ; « pente » seul reste libre, il sert au collège : toit, jardin), citation à l'appui. Le chef de projet l'ajoutera au validateur.

## À lire, programme
- **Source unique : `_travail/programmes/2nd.txt`**. Parties « Nombres et calculs, algèbre » (Arithmétique, Algèbre), « Géométrie » (Vecteurs et problèmes de géométrie, Droites du plan), transversales « Vocabulaire ensembliste et logique » et « Automatismes ». Une citation vient mot pour mot de la section annoncée (espaces et coupures de ligne de l'extraction mis à part).
- Programmes du cycle 4 seulement pour situer un prérequis du collège.

Vise **environ 20 à 30 compétences** (A, F et H réunis, `PLAN_LYCEE.md` §6 en annonçait 20), moins si le programme ne le justifie pas.

## Ce que tu produis
Tes fichiers (tableau ci-dessus). Le compte rendu suit le plan de `etape12_dag_L1.md`, avec :
- les nœuds (identifiant, domaine, libellé, description courte et vérifiable avec réponse, figure et erreur type, classe 2nde, difficulté, prérequis, seuil 3 sur 4, test de positionnement et sa réponse, citation exacte) ;
- les liens vers le collège, chacun avec sa raison ;
- la section **Figures** (par nœud ; à créer indispensables, confortables) ;
- la section **Saisie et correction** (saisies rejouées) ;
- la section **Notations** (pour `NOTATIONS_LYCEE`) et vocabulaire ;
- la correspondance avec le v1 ;
- le découpage en cartes mentales (`MM-A-11`, `MM-F-10`, `MM-H-01`… : 4 à 8 compétences d'un seul domaine par carte, format enrichi) ;
- les frontières avec L3 et la 1re ;
- les **points à arbitrer**, groupés, chacun avec ta recommandation (le chef de projet tranche, délégation de Gauthier, question 7 du plan).

Vérifications :
1. ton script (citations retrouvées dans `2nd.txt`, prérequis existants, niveaux, absence de cycle, arêtes redondantes, difficultés, nombres du test absents de la description, longueur des libellés, cartes) ;
2. `scripts/merge_dag.py --skills _travail/L2/etape13_dag_L2.json --links _travail/L2/etape13_liens_L2.json` **sans `--apply`** (jamais `--apply`) ;
3. `scripts/check_lot.py --skills … --links …` (copie temporaire, la banque n'est pas touchée) : « Validation REUSSIE » attendu.

Python : `.venv\Scripts\python.exe` depuis `Math Education`, avec `PYTHONIOENCODING=utf-8`. Si le validateur refuse quelque chose, ne le modifie pas : signale-le. Ne modifie rien hors de `_travail/archive/L2/`.

Réponse finale en 10 lignes : nœuds par domaine, cartes, figures manquantes, questions d'arbitrage avec recommandations, résultat de la simulation.
