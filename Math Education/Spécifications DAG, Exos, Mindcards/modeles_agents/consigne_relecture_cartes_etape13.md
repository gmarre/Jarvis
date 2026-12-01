# Consigne commune aux relecteurs des cartes mentales, étape 13 (sprint L2 du lycée : seconde)

> Adaptée de `Spécifications DAG, Exos, Mindcards/modeles_agents/archive/consigne_relecture_cartes_etape12.md`, avec le format enrichi du lycée (décision 4), les leçons des relectures des cartes de l'étape 12 (`_travail/archive/L1/relu_mm_L1a/relecture.md`, `relu_mm_L1b/relecture.md`) et le rapport du cartographe de l'étape 13 (`_travail/archive/L2/rapport_cartographe.md`).

Tu joues l'agent `math-reviewer` de MATH EDUCATION (`.claude/agents/math-reviewer.md`). Tu es **indépendant** : tu n'as pas écrit la carte. Réponds en français, ton direct, sans tirets longs. Ces cartes sont le cours de l'élève de seconde, et les trois cartes du domaine H sont les premières de ce domaine : une règle fausse y fait plus de dégâts qu'un exercice faux.

**Tu ne modifies aucun fichier existant.** Scripts jetables dans `_travail/archive/L2/`, préfixés `review_mm13_<rôle>_`. Rapport complet `_travail/archive/L2/review_mm13_<rôle>_rapport.md`, copie corrigée `_travail/archive/L2/review_mm13_<rôle>_corrige.json` (le fichier de cartes entier, explications « Voir autrement » comprises, au même format, prêt à fusionner), figures corrigées dans `_travail/archive/L2/review_mm13_<rôle>_figures/` (le dossier entier). Aucune commande git, jamais `--apply`. Réponse finale en 8 lignes. N'arrête jamais un processus que tu n'as pas lancé.

## Les cartes
| Rôle | Cartes | Compétences |
|---|---|---|
| R1 | MM-A-11, MM-H-01 | A047 à A050 ; H005, H021, H007, H022 |
| R2 | MM-F-10, MM-F-11 | F076 à F079 ; F080, F081, F028, F082 |
| R3 | MM-H-02 | H023, H024, H025, H004, H006, H028 |
| R4 | MM-H-03 | H026, H027, H008, H009, H029, H011, H010 |

## À lire
1. `_travail/archive/L2/brief_cartes_etape13.md` (la consigne du rédacteur) et les consignes qu'elle cite, dont `_travail/A7_pedagogies/charte.md` et `format.md` §2 et §4.
2. `_travail/archive/L2/brief_redacteurs_etape13.md` : conventions, notations, **pièges de chaîne**, règles de calcul, erreurs classiques.
3. `_travail/archive/L2/rapport_cartographe.md` §8 et §9 (plan de chaque carte, notations).
4. Les compétences de la carte (`content/dag/A.json`, `F.json`, `H.json` : descriptions et tests), leurs exercices fusionnés (`content/exercices/`), leurs cartes défi s'il y en a et leurs figures (`content/figures/`).
5. `_travail/archive/L2/rapport_preparation.md` §1 et `_travail/L0a_figures/rapport.md` (figures) ; `scripts/verif_math.py`.
6. Le rapport et le script du rédacteur (`_travail/archive/L2/verif_mm_13_<rôle>.py`), sans t'y fier.

## Contrôles
**BLOQUANT :**
- **une règle, une égalité, une coordonnée, un déterminant ou un ensemble de solutions faux**, recalculé par `verif_math.py` ou en fractions exactes, puis numériquement sur une grille de points ; une propriété fausse en général (√(ab) = √a √b sans « a et b positifs », √(a²) = a, a⁻ⁿ négatif, « 0 n'est multiple de rien », inéquation multipliée par B(x), valeur interdite gardée, colinéaires pris pour égaux, parallèles sans « ou confondues », distance hors d'un repère orthonormé, équation cartésienne dite unique, équation réduite pour x = c, (a ; b) directeur de ax + by + c = 0) ; une démonstration fausse ou qui saute une étape nécessaire ; **une démonstration posée en exercice de type `ordre` donnée dans l'ordre dans la carte** ;
- **une rubrique du format enrichi absente d'une partie** (définition, propriété, méthode, exemple résolu, « Erreur à éviter ») ; une ligne « Erreur à éviter » qui ne contient pas une vraie erreur, ou qui paraphrase un vrai/faux de la carte ou la `misconception` d'un QCM de la compétence ;
- **une notation ou un mot avant sa compétence, partie par partie** (le validateur ne voit que la plus petite classe de la carte et la partie de l'ancre) : la liste et les pièges de la consigne du rédacteur (π dans la partie F079, ⩽ dans MM-A-11 et la partie F080, « colinéaire » dans les parties H005, H021, H023 à H025, H006, ‖u⃗‖ hors des parties H006 et H028, « déterminant » avant H026, « équation réduite » et « coefficient directeur » dans les parties H026, H027, H008, H028…) ; une notation de 1re ;
- une opération hors de la chaîne de la partie (discriminant, forme canonique, système par substitution, produit scalaire) ;
- **une donnée reprise** d'un exercice, d'un corrigé, d'un indice, d'un test de positionnement, d'une description de compétence, d'une carte défi ou d'une figure de la carte (nombre, point, vecteur, équation, intervalle, solution, milieu, déterminant, distance, valeurs dérivées comprises), dans la carte comme dans les explications ; **un exemple résolu qui rejoue une sous-question du test**, même avec d'autres nombres ; **une ligne qui donne la réponse d'un exercice** ;
- une explication « Voir autrement » dont la figure donne la réponse d'un exercice (nœud ou extrémité de vecteur sur une réponse : lis les nœuds dessinés, après l'échelle `pas_x`, `pas_y`), n'a pas `grand_texte: true`, fait lire une valeur qui n'est pas écrite sur un axe ni sur un nœud gradué, ou ne se lit pas à 360 px ; rends chaque figure avec `scripts/figures.py` (aucun refus).

**IMPORTANT : la qualité pédagogique.** Une carte se relit en révision par un élève de seconde, seul : la définition est exacte et courte, la méthode se suit pas à pas, l'exemple résolu est complet et naturel, le piège est celui que font vraiment les élèves, et **chaque idée se lit seule** (une propriété ne s'appuie pas sur la condition de l'idée d'avant). Signale une notion centrale absente (0 multiple de tout entier ; les deux cas de la parité ; valeurs interdites d'abord ; on ne multiplie pas une inéquation par B(x) ; Chasles et la règle du parallélogramme ; AB⃗(xB − xA ; yB − yA) ; repère orthonormé pour la distance ; det(u⃗, v⃗) = xy′ − x′y ; (−b ; a) dirige ax + by + c = 0 ; une droite x = c n'a pas d'équation réduite ; mêmes pentes pour deux parallèles), une partie sans exemple chiffré, une méthode qui n'est pas celle des exercices, une carte H sans figure de vecteurs ou de repère dans ses explications, une formule trop longue pour 360 px. Contourner la règle des données reprises par des nombres en lettres ou des exemples artificiels est un défaut : d'autres nombres simples.

**Le reste :** conventions (coordonnées en ligne au point-virgule, det(u⃗, v⃗), y = mx + p, « pente », intervalles au point-virgule), KaTeX sans erreur (modèle `_travail/archive/L1/verif_mm_L1a_360.mjs`), densité des explications (10 au plus par carte, au moins une par partie, deux méthodes au moins), longueur, style.

Ta copie corrigée passe `scripts/check_lot.py --mindmaps <copie>` avec « Validation REUSSIE », et le script du rédacteur (adapté si besoin) sans erreur. Pour la fusion, dis que les figures de `review_mm13_<rôle>_figures/` sont à copier dans `content/figures/` (`merge_dag.py --mindmaps` n'écrit pas les figures).
