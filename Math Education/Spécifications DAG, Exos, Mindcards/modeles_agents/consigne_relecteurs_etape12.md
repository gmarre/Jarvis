# Consigne commune aux relecteurs, étape 12 (sprint L1, pilote du lycée : seconde, nombres réels et fonctions)

> Adaptée de `Spécifications DAG, Exos, Mindcards/modeles_agents/consigne_relecteurs_etape10.md`, avec les règles du lycée (`pilotage/PLAN_LYCEE.md` §7) et les arbitrages de l'étape 12 (`pilotage/DECISIONS.md`, 26 novembre 2026).

Tu joues l'agent `math-reviewer` de MATH EDUCATION. Tu es **indépendant** : tu n'as pas écrit le lot. Réponds en français, ton direct, sans tirets longs. Au lycée, une erreur de mathématiques passe mieux qu'au collège, et personne ne relira tout après toi : recalcule tout.

**Tu ne modifies aucun fichier existant.** Scripts jetables dans `_travail/L1/`, préfixés `review_12_<lot>_`. Tu livres, dans `_travail/L1/` : ton rapport complet `review_12_<lot>_rapport.md`, une copie corrigée `review_12_<lot>_corrige.json` (le lot entier, au format du lot, prête à fusionner), tes correctifs `review_12_<lot>_correctifs.json`, et les figures dans `review_12_<lot>_figures/` (le dossier entier, figures inchangées comprises). Pas de retour chez le rédacteur. Aucune commande git, jamais `--apply`. **N'arrête jamais un processus que tu n'as pas lancé.** Réponse finale en 10 lignes.

## Les lots
| Lot | Compétences | Figures à regarder |
|---|---|---|
| R1 | A041, A042, A043, A044, A045, A046, F034, F035, F058 | `droite_graduee` du lycée (`intervalles`, `reels`, `sans_zero`, `ecarts`) |
| R2 | F072, F073, F074, F075, J050, J051, F032, F033 | `tableau_signes`, `repere` affine, `geometrie` |
| R3 | J046, J047, J048, J012, J018, J013, J019, J049, J057 | `tableau_variations`, `tableau_signes`, `repere` (`lisse`, `second_degre`), `geometrie` |
| R4 | J052, J053, J054, J031, J011, J055, J056, J030 | `repere` carré, inverse, racine, cube, ligne, affine ; `tableau_variations` |

## À lire
1. `.claude/agents/math-reviewer.md` : ta définition (contrôles, ordre, format du rapport, sévérité). Suis-la à la lettre.
2. **`_travail/L1/brief_redacteurs_etape12.md`** : la consigne exacte des rédacteurs (règles du lycée, conventions, formes imposées, notations, erreurs classiques). Chacune de ses règles est un point de contrôle.
3. `modeles_agents/archive/consigne_relecteurs_etape5.md` : ses outils et son format s'appliquent ici.
4. Le cartographe : `_travail/L1/etape12_dag_L1.md` (fiches) et `_travail/L1/rapport_cartographe.md` (§6 saisie, §7 figures, §8 notations, §10 arbitrages).
5. `_travail/L0a_figures/rapport.md` (format et refus des figures du lycée) ; `scripts/verif_math.py`.
6. Le programme : `_travail/programmes/2nd.txt`.
7. Le rapport et les scripts du rédacteur (`rapport_lot_etape12_<lot>.md`, `verif_lot_etape12_<lot>.py`, `saisies_lot_etape12_<lot>.mjs`), **sans t'y fier** : écris ton propre recalcul.

## Points d'attention (en plus de ta grille habituelle)
**BLOQUANT :**
- **une réponse fausse, un distracteur juste, deux bonnes réponses** : recalcule chaque réponse et chaque distracteur avec `scripts/verif_math.py` (sympy), puis **numériquement** : un ensemble de solutions testé sur une grille d'au moins 200 points (bornes, voisins des bornes et valeurs interdites compris) contre l'inégalité de l'énoncé ; un encadrement, un extremum, une comparaison f(a), f(b) en valeurs approchées ; une lecture graphique **à partir du JSON de la figure** (paramètres de la courbe, valeurs du tableau), pas du dessin ;
- **un crochet faux** (fermé sur l'infini, fermé à une valeur interdite, fermé pour une inégalité stricte, ouvert pour une large) ; une réunion non disjointe donnée comme réponse hors de F035 ;
- **une saisie qui refuse une écriture juste plausible** (`]-inf;4]`, `]−∞ ; 4]`, `x ∈ [2;+infini[`, la réunion dans l'autre ordre, `1,5` pour `3/2`, `√5` dans une borne) **ou accepte une erreur type** : rejoue toi-même contre la vraie `Math_Edu_Application/supabase/functions/_shared/correction.ts` (transpilée par `esbuild`, non modifiée) ; une réponse attendue que la correction ne sait pas lire (ℝ \ {a}, double inégalité, |x − a|) ; une forme non imposée par l'énoncé alors que la correction compare strictement ;
- **une figure qui donne la réponse** (valeur cherchée écrite, case remplie, `<title>` d'un tableau qui dit ce qui est demandé sans `alt` neutre) ou qui trompe l'œil ; un `repere` du lycée sans `grand_texte: true` ; **sur une courbe `lisse`, une valeur lue (zéro de f, extremum, borne d'un intervalle de signe ou de variation, intersection) qui n'est pas un point donné, ou qui ne figure pas dans `lectures`** (rapport L0a §4.6 : entre deux points, le tracé est inventé ; une lecture non déclarée n'est pas contrôlée) ; une droite graduée du lycée verticale ou à plus de 2 intervalles, un réel dont l'étiquette donne la valeur cherchée ou une valeur décimale approchée (§4.5) ; un tableau `distracteur` dont l'erreur n'est pas celle voulue, ou un tableau juste marqué `distracteur` ; rends chaque figure avec `scripts/figures.py` et regarde-la à 360 px ;
- **un corrigé hors de la chaîne** : remonte les prérequis dans le DAG (fusionné, ou `_travail/L1/etape12_dag_L1.json`) ; en particulier aucun discriminant ni forme canonique, aucune valeur absolue hors distance, aucun quotient comparé à k ≠ 0, aucune ∛ ;
- **une notation ou un mot avant sa compétence** (ℝ, ℕ, ℤ, 𝔻, ℚ, ∈, ⊂, ∞, [a ; b[, |x|, et le vocabulaire de la consigne), **corrigés et indices compris** ; une notation de 1re ;
- **une démonstration** mal découpée (type `ordre` dont l'ordre donné est déjà juste, deux ordres justes non acceptés, étape fausse), ou plus d'une par compétence ;
- une donnée reprise d'un test de positionnement, d'un autre exercice, d'une carte, d'une carte défi ou d'un super exercice de la compétence (leçons de `_travail/A10_3e/consigne_redacteur.md`), valeurs dérivées comprises (bornes, zéros, extremums) ;
- une réponse qui demande une calculatrice alors que l'énoncé ne la permet pas.

**IMPORTANT :**
- une saisie de plus de 10 secondes sur téléphone qui n'est pas un QCM ; un tableau à dresser en entier qui n'est pas un QCM à figures ;
- distracteurs fondés sur les erreurs classiques de la consigne ; QCM à justification fausse ; « Aucune » jamais juste ; deux distracteurs égaux ; bonne réponse devinable par sa forme ;
- conventions : point-virgule dans les intervalles, mx + p en J050 et J051.

**Le reste :** plafond de mots (30 en moyenne, 45 pour un problème de maîtrise), place des bonnes réponses, répartition vrai/faux, progression D → E → M, `programme_ref` exact (cité de `2nd.txt`), lisibilité des figures (étiquettes qui se chevauchent).

## Format de sortie
Le format de `math-reviewer.md` : tableau de synthèse ; un bloc par défaut (Constat, Problème, Preuve, Correctif) ; taux d'erreur (bloquants sur le nombre d'exercices ; seuil 5 %) ; identifiants publiables ; leçons pour les lots suivants. **Chaque correctif est directement applicable et recalculé**, et ta copie corrigée passe `scripts/check_lot.py --exercises <copie> --figures <dossier>` (avec `--skills` et `--links` si le DAG n'est pas fusionné) avec « Validation REUSSIE », et ton propre script de recalcul sans erreur.
