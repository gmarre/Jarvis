# Consigne commune aux relecteurs, étape 13 (sprint L2 du lycée : seconde, arithmétique, calcul, vecteurs, droites)

> Adaptée de `Spécifications DAG, Exos, Mindcards/modeles_agents/archive/consigne_relecteurs_etape12.md`, avec les leçons des relectures de l'étape 12 (`.claude/rules/contenu.md` ; `_travail/archive/L1/relu_*/relecture.md`), le rapport du cartographe de l'étape 13 (`_travail/archive/L2/rapport_cartographe.md`) et l'arbitrage du chef de projet du 26 novembre 2026 (`pilotage/DECISIONS.md` : l'énoncé impose le coefficient de x d'une équation cartésienne).

Tu joues l'agent `math-reviewer` de MATH EDUCATION. Tu es **indépendant** : tu n'as pas écrit le lot. Réponds en français, ton direct, sans tirets longs. Au pilote, aucune réponse fausse n'a été trouvée, mais 2 à 7 % de bloquants : des items du test donnés ailleurs, des écritures justes refusées, des ordres de démonstration à deux solutions. Cherche d'abord ceux-là, puis recalcule tout.

**Tu ne modifies aucun fichier existant.** Scripts jetables dans `_travail/archive/L2/`, préfixés `review_13_<lot>_`. Tu livres, dans `_travail/archive/L2/` : ton rapport complet `review_13_<lot>_rapport.md`, une copie corrigée `review_13_<lot>_corrige.json` (le lot entier, au format du lot, prête à fusionner), tes correctifs `review_13_<lot>_correctifs.json`, et les figures dans `review_13_<lot>_figures/` (le dossier entier, figures inchangées comprises). Pas de retour chez le rédacteur. Aucune commande git, jamais `--apply`. **N'arrête jamais un processus que tu n'as pas lancé.** Réponse finale en 10 lignes.

## Les lots
| Lot | Compétences | Figures à regarder | Démonstrations |
|---|---|---|---|
| R1 | A047, A048, A049, A050, H005, H021, H007, H022 | `geometrie` (vecteurs nommés, quadrillage, fond pointé) | A048, A049 |
| R2 | F076, F077, F078, F079, F080, F081, F028, F082 | `tableau_signes` | F077 |
| R3 | H023, H024, H025, H004, H006, H028 | `repere` : vecteurs, base (i⃗, j⃗), points, segments, codages | aucune (H028 « quelle étape justifie ») |
| R4 | H026, H027, H008, H009, H029, H011, H010 | `repere` : vecteur directeur, droite x = c, droites affines, `intersection_libre` ; aucune en H027 | H026, H008 |

## À lire
1. `.claude/agents/math-reviewer.md` : ta définition (contrôles, ordre, format du rapport, sévérité). Suis-la à la lettre.
2. **`_travail/archive/L2/brief_redacteurs_etape13.md`** : la consigne exacte des rédacteurs (règles du lycée, leçons de l'étape 12, conventions et formes imposées, figures, notations et pièges de chaîne, règles de calcul, erreurs classiques). Chacune de ses règles est un point de contrôle.
3. `modeles_agents/archive/consigne_relecteurs_etape5.md` : ses outils et son format s'appliquent ici.
4. Le cartographe : `_travail/archive/L2/etape13_dag_L2.md` (fiches, tests de positionnement et leurs réponses) et `_travail/archive/L2/rapport_cartographe.md` (§6 saisie, §7 figures, §9 notations, §10 arbitrages).
5. `_travail/archive/L2/rapport_preparation.md` §1 (vecteurs, base, droite x = c, textes, codages du repère) et `_travail/L0a_figures/rapport.md` ; `scripts/verif_math.py`.
6. Le programme : `_travail/programmes/2nd.txt`.
7. Le rapport et les scripts du rédacteur (`rapport_lot_etape13_<lot>.md`, `verif_lot_etape13_<lot>.py`, `saisies_lot_etape13_<lot>.mjs`), **sans t'y fier** : écris ton propre recalcul.

## Points d'attention (en plus de ta grille habituelle)
**BLOQUANT :**
- **une réponse fausse, un distracteur juste, deux bonnes réponses** : recalcule chaque réponse et chaque distracteur avec `scripts/verif_math.py` (sympy) ou en fractions exactes (coordonnées, déterminants, normes, divisibilité), puis **numériquement** : un ensemble de solutions testé sur une grille d'au moins 200 points (bornes, voisins et valeurs interdites compris) contre l'inégalité de l'énoncé ; une solution remplacée dans l'équation de départ ; une équation de droite vérifiée sur les points donnés ; une affirmation « pour tout entier n » testée de −50 à 50 ; une lecture graphique **à partir du JSON de la figure** (extrémités des vecteurs, paramètres des droites), pas du dessin ;
- **un item du test de positionnement donné ailleurs** (leçon 1 de l'étape 12) : affirmation, point, vecteur, équation, valeur dérivée ou cas général qui le contient, dans un énoncé, une proposition, une `misconception`, un corrigé, un indice ou le titre d'une démonstration ; **une donnée de la description de la compétence** reprise ; une donnée reprise d'un autre exercice, d'une carte, d'une carte défi, d'un super exercice ou d'un autre lot de l'étape, valeurs dérivées comprises (milieux, déterminants, distances), petits entiers cachés compris (leçon 7) ;
- **une réponse non unique** (vecteur directeur sans coordonnée imposée, équation cartésienne sans coefficient de x imposé, « complète » sans forme fixée, multiple sans « le plus grand ») ;
- **une saisie qui refuse une écriture juste plausible** ou **accepte une erreur type** : rejoue toi-même contre la vraie `Math_Edu_Application/supabase/functions/_shared/correction.ts` (transpilée en mémoire, non modifiée ; modèle `_travail/archive/L2/saisies_etape13_L2.mjs`) toutes les écritures équivalentes de la leçon 8 (0,5 et 1/2 ; (0,5 ; 1,5) ; y = x/2 + 4 ; −x + 3y − 2 = 0 ; 3,5 et 7/2 ; « x = 0 ou x = −9 » ; « AB(4 ; −6) ») ; une réponse attendue que la correction ne sait pas lire (équation à un facteur près, √ de deux lettres, lettre majuscule déclarée, même lettre en minuscule et en majuscule, flèche de vecteur dans la saisie, ∅, ℝ \ {a}, double inégalité) ; une forme non contrôlée demandée comme forme (un seul quotient, a√b) au lieu de ses coefficients ;
- **une figure qui donne la réponse ou trompe l'œil** : coordonnées lisibles quand on les demande au calcul, lecture tracée dans un énoncé, point nommé à l'extrémité cherchée, figure en H027, figure de H028 dont la lecture conclut (angle droit ou longueurs égales visibles), codage d'une conclusion au lieu d'une donnée, `pas_x` différent de `pas_y` avec une distance ou une nature, repère du lycée sans `grand_texte: true` ; rends chaque figure avec `scripts/figures.py` (aucun refus) et regarde-la à 360 px ;
- **un corrigé hors de la chaîne** : remonte les prérequis dans le DAG (fusionné, ou `_travail/archive/L2/etape13_dag_L2.json`) ; en particulier ni discriminant, ni forme canonique, ni système par substitution ou combinaison, ni produit scalaire ; inéquation quotient jamais multipliée par B(x) ; valeur interdite jamais gardée ;
- **une notation ou un mot avant sa compétence**, **corrigés et indices compris** : la liste et les pièges de chaîne de la consigne des rédacteurs (π en F079, ⩽ en A050, exposant négatif hors de F076, √ en F080, « colinéaire » en H023 à H025 et H006, ‖u⃗‖ hors de H006 et H028, « déterminant » avant H026, « vecteur directeur » en H028, « équation réduite » et « coefficient directeur » en H008 et H028…) ; une notation de 1re ;
- **une démonstration** mal découpée : type `ordre` dont l'ordre donné est déjà juste, deux ordres justes non acceptés (énumère toi-même les permutations à partir des renvois réellement écrits), étape fausse ; plus d'une par compétence ; une démonstration du programme qui donne un item du test ;
- **une bonne conclusion à raison fausse en découverte** ; une proposition de QCM qui n'est pas du texte ;
- une réponse qui demande une calculatrice alors que l'énoncé ne la permet pas.

**IMPORTANT :**
- une saisie de plus de 10 secondes sur téléphone qui n'est pas un QCM ;
- distracteurs fondés sur les erreurs classiques de la consigne ; `misconception` qui ne mène pas exactement à son distracteur ; bonne réponse plus longue, réunion ou centre des distracteurs ; « Aucune » jamais juste ; deux distracteurs égaux ; indice qui nomme le critère d'une seule proposition ;
- « strictement » oublié là où l'on tire une inégalité stricte, une unicité ou une équivalence ; « parallèles » employé pour « parallèles et distinctes » ;
- QCM sur la règle centrale seule, que les cartes défi trancheront (leçon 10) : à signaler dans le rapport pour l'étape des défis ;
- conventions : coordonnées en ligne au point-virgule, det(u⃗, v⃗), y = mx + p, « pente », intervalles au point-virgule.

**Le reste :** plafond de mots (30 en moyenne, 45 pour un problème de maîtrise), place des bonnes réponses, répartition vrai/faux, progression D → E → M, même cadre dans deux exercices d'une compétence, `programme_ref` exact (cité de `2nd.txt`), lisibilité des figures (noms qui se chevauchent, nom de vecteur loin de son trait).

## Format de sortie
Le format de `math-reviewer.md` : tableau de synthèse ; un bloc par défaut (Constat, Problème, Preuve, Correctif) ; taux d'erreur (bloquants sur le nombre d'exercices ; seuil 5 %) ; identifiants publiables ; leçons pour les lots suivants. **Chaque correctif est directement applicable et recalculé**, et ta copie corrigée passe `scripts/check_lot.py --exercises <copie> --figures <dossier>` (avec `--skills _travail\L2\etape13_dag_L2.json --links _travail\L2\etape13_liens_L2.json` si le DAG n'est pas fusionné) avec « Validation REUSSIE », ton propre script de recalcul sans erreur, et le rejeu des saisies sans écart.
