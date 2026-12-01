# Consigne du rédacteur des cartes mentales, étape 13 (sprint L2 du lycée : seconde, arithmétique, calcul, vecteurs, droites)

> Adaptée de `Spécifications DAG, Exos, Mindcards/modeles_agents/archive/consigne_cartes_etape12.md`, avec le format enrichi du lycée (décision 4 de `pilotage/PLAN_LYCEE.md`), les leçons des relectures des cartes de l'étape 12 (`_travail/archive/L1/relu_mm_L1a/relecture.md` et `relu_mm_L1b/relecture.md`) et le rapport du cartographe de l'étape 13 (`_travail/archive/L2/rapport_cartographe.md` §8, plan de chaque carte).

Tu rédiges des cartes mentales de l'étape 13 de MATH EDUCATION, et leurs explications « Voir autrement ». Réponds en français, ton direct, sans tirets longs. Ces cartes sont le cours de l'élève de seconde : elles doivent se suffire. Les trois cartes du domaine H sont les premières de ce domaine.

## Les cartes (exercices relus et fusionnés)
| Carte | Titre | Compétences | Rédacteur | Fichier |
|---|---|---|---|---|
| MM-A-11 | Arithmétique : multiples, diviseurs, parité (2nde) | A047, A048, A049, A050 | R1 | `_travail/archive/L2/etape13_mm_R1.json` |
| MM-H-01 | Vecteurs : représentants, somme, produit par un réel, colinéarité (2nde) | H005, H021, H007, H022 | R1 | idem |
| MM-F-10 | Calcul algébrique : puissances, racines, fractions, formules (2nde) | F076, F077, F078, F079 | R2 | `_travail/archive/L2/etape13_mm_R2.json` |
| MM-F-11 | Équations et inéquations : produit, forme adaptée, quotient (2nde) | F080, F081, F028, F082 | R2 | idem |
| MM-H-02 | Vecteurs en repère : coordonnées, milieu, distance (2nde) | H023, H024, H025, H004, H006, H028 | R3 | `_travail/archive/L2/etape13_mm_R3.json` |
| MM-H-03 | Déterminant et droites du plan (2nde) | H026, H027, H008, H009, H029, H011, H010 | R4 | `_travail/archive/L2/etape13_mm_R4.json` |

Ton rôle est dans ton message de lancement. Chaque carte prend les compétences d'un seul lot d'exercices (consigne des rédacteurs, tableau des lots). `school_levels: ["2nde"]` ; une partie `##` par compétence, titrée « (2nde) », dans l'ordre du tableau.

## À lire avant d'écrire
1. **La consigne des cartes de l'étape 12** (`modeles_agents/archive/consigne_cartes_etape12.md`) et, par elle, celles des étapes 10, 9, 8, 6 et 5 : format Markdown (`#`, `##`, `###` pour les idées, `####` pour les exemples), règles, leçons, vérifications et interdits s'appliquent tous. Modèles de cartes du lycée : `content/cartes/MM-F-09.json`, `MM-J-07.json`.
2. **« Voir autrement »** : `_travail/A7_pedagogies/charte.md` en entier, `_travail/A7_pedagogies/format.md` §2 et §4, `_travail/A8_pedagogies/brief_A8.md` (densité : une idée sur deux environ, **10 au plus par carte**, au moins une par partie `##`, deux méthodes au moins).
3. Le cartographe : `_travail/archive/L2/rapport_cartographe.md` §8 (plan de chaque carte : définition, propriété, méthode, exemple résolu, piège) et §9 (notations) ; les fiches de `_travail/archive/L2/etape13_dag_L2.md`.
4. Tes compétences dans le DAG fusionné (`content/dag/A.json`, `F.json`, `H.json` : descriptions, tests de positionnement) et leurs **exercices relus et fusionnés** (`content/exercices/<domaine>/`), avec leurs figures (`content/figures/`) et leurs cartes défi s'il y en a.
5. **`_travail/archive/L2/brief_redacteurs_etape13.md`** : conventions, notations et **pièges de chaîne**, règles de calcul, erreurs classiques.
6. Figures : `_travail/archive/L2/rapport_preparation.md` §1 (vecteurs, base, droite x = c, textes, codages du repère, exemples dans `_travail/archive/L2/figures_exemples/`) et `_travail/L0a_figures/rapport.md`.

## Le format enrichi (décision 4, bloquant)
Chaque partie `##` (une compétence) contient, dans cet ordre, des idées `###` qui commencent par :
- **« Définition : »** (au moins une) : l'objet en une phrase exacte (« Deux vecteurs non nuls sont **colinéaires** si l'un est le produit de l'autre par un réel. ») ;
- **« Propriété : »** (au moins une) : la règle, avec ses conditions (« pour a et b positifs », « dans un repère orthonormé », « pour deux vecteurs non nuls », « x différent des valeurs interdites ») ;
- **« Méthode : »** (au moins une) : les étapes numérotées en sous-idées `####` (1, 2, 3) ;
- **« Exemple résolu : »** (au moins un) : un énoncé court puis sa résolution complète en `####`, chaque égalité recalculée ;
- **« Erreur à éviter : … ; c'est **faux**, … »** (au moins une) : le piège, tiré des erreurs classiques de la consigne des rédacteurs.

Les démonstrations du programme (somme de deux multiples, carré d'un impair, √(ab) = √a √b, caractérisations de la colinéarité par le déterminant, forme générale d'une équation de droite) s'écrivent en idée « Propriété : » suivie de ses étapes en `####`, courtes et justes. **Une démonstration posée en exercice de type `ordre` ne se donne pas dans l'ordre dans la carte** (dette de l'étape 12 : MM-A-10 donnait les étapes de √2 irrationnel) : la carte en donne l'idée et le résultat, ou une variante de même méthode. Les formules longues sont le risque à 360 px : une formule par ligne, sans `$$`.

## Règles propres à l'étape 13 (bloquant)
- **Notations et vocabulaire, partie par partie** : une notation ou un mot n'apparaît que dans la partie de sa compétence introductrice ou d'une compétence qui en descend (consigne des rédacteurs, « Notations » et « Pièges de chaîne »). Le validateur ne contrôle, pour une carte, que la plus petite classe (et, pour « Voir autrement », la partie de l'ancre) : **vérifie toi-même partie par partie**. Les plus dangereux ici :
  - MM-H-01 : pas de « colinéaire » dans les parties H005 et H021 ; pas de « base orthonormée », de coordonnées, de « déterminant » nulle part ; √, ², π, ℝ absents de la partie H005 ;
  - MM-H-02 : pas de « colinéaire » dans les parties H023, H024, H025, H006 ; ‖u⃗‖ et « norme d'un vecteur » dans les parties H006 et H028 seulement ; pas de « déterminant » ; pas de « vecteur directeur » ni d'« équation réduite » dans la partie H028 ;
  - MM-H-03 : pas d'« équation réduite », de « pente de la droite », de « coefficient directeur », de f(x) ni de « fonction affine » dans les parties H026, H027 et H008 (sauf f(x) en H008) ; pas de ‖u⃗‖ ;
  - MM-F-10 : **pas de π dans la partie F079** (F079 ne descend pas de P023 : exemples v = d/t, U = RI, V = abc, ax + by = c) ; exposant négatif dans la partie F076 seulement ; pas de √ dans la partie F076 ; pas de |x| hors de la partie F077 ; « valeur interdite » dans la partie F078 seulement ;
  - MM-F-11 : pas de √, de ℝ, d'intervalle ni de ⩽ dans la partie F080 ; « équation quotient » dans les parties F028 et F082 seulement ; « tableau de signes » et « valeur interdite » pas dans la partie F080 (et pas « valeur interdite » en F081) ;
  - MM-A-11 : pas de ⩽ ni de ⩾ (« inférieur ou égal » en mots), pas d'intervalle, pas de % ; ℤ et ∈ permis.
- **Conventions** : coordonnées d'un point et d'un vecteur en ligne au point-virgule (u⃗(3 ; −2)), det(u⃗, v⃗), y = mx + p, « pente » (avec « coefficient directeur » rappelé dans la partie H009), intervalles au point-virgule, crochet ouvert du côté de l'infini et à la valeur interdite.
- **Figures** : le Markdown de la carte n'a pas de figure. Un tableau de signes s'y écrit en KaTeX (`\begin{array}`, 5 colonnes au plus, environ 270 px). Vecteurs, repère, droites se montrent dans une explication « Voir autrement » à image (`methode: "image"`, `image: "figures/<id>"`) : `geometrie` existante pour MM-H-01 (vecteurs sur quadrillage, Chasles, parallélogramme, k u⃗) ; **`repere` à vecteurs et base (i⃗, j⃗)** pour MM-H-02 (lire les coordonnées d'un vecteur, AB⃗ entre deux points, `"lecture": true` permis dans une explication) ; **droite x = c** et droites affines nommées pour MM-H-03 (une droite parallèle à l'axe des ordonnées n'a pas d'équation réduite ; triangle de pente en segments en tirets et `textes` « +2 », « +1 ») ; `grand_texte: true`, regardée à 360 px. Toute valeur qu'une explication fait lire est **écrite** sur un axe ou se lit sur un nœud gradué ; **aucun nœud ni extrémité de vecteur ne tombe sur la réponse d'un test ou d'un exercice de la carte** (leçon de MM-A-10 : lire les nœuds dessinés, pas seulement les paramètres).
- **Aucune donnée reprise** : aucun nombre, point, vecteur, équation, intervalle, solution ni valeur dérivée (milieu, déterminant, distance) d'un exercice, d'un corrigé, d'un indice, d'un test de positionnement, d'une **description de compétence**, d'une carte défi ou d'une figure de la même carte ; mêmes règles pour les explications « Voir autrement ». Les exemples du §8 du cartographe sont des propositions : vérifie-les contre les exercices fusionnés et change-les au besoin. **Compare chaque exemple résolu au test question par question** : une seule sous-question identique (« quel est le plus grand multiple de a inférieur ou égal à b ? », « l'équation réduite à partir d'une équation cartésienne ») rejoue le test, même avec d'autres nombres. Jamais de nombre en lettres ni d'exemple artificiel pour esquiver : d'autres nombres simples.
- **Une idée se lit seule** (au téléphone, une carte par idée) : une propriété ne s'appuie pas sur la condition écrite dans l'idée d'avant ; cherche le cas qui la dément dans l'exemple même.
- **Une ligne « Erreur à éviter » ne paraphrase pas un vrai/faux de la carte** ni une `misconception` d'un QCM de la compétence (elle écarterait sa proposition) ; même règle pour les contre-exemples des explications.
- **Mathématiques du lycée justes en général** : « multiple de » dans ℤ (0 est un multiple de tout entier) ; √(a²) = |a| et non a ; √(ab) = √a √b pour a et b positifs seulement ; on ne multiplie pas une inéquation par une expression de signe inconnu ; deux droites parallèles peuvent être confondues ; « colinéaires » n'est pas « égaux » ; une équation cartésienne n'est pas unique, l'équation réduite l'est ; la formule de la distance suppose un repère orthonormé ; « strictement » dès qu'on en tire une inégalité stricte, une unicité, une équivalence.

## Vérifications obligatoires
Python : `.venv\Scripts\python.exe` depuis `Math Education`, avec `PYTHONIOENCODING=utf-8`.
1. Un script `_travail/archive/L2/verif_mm_13_<rôle>.py` (modèles : `_travail/archive/L1/verif_mm_L1a.py` et `verif_mm_L1b.py`) : structure (les cinq rubriques dans chaque partie), **notations et vocabulaire partie par partie** (avec les pièges ci-dessus), KaTeX, **recalcul de chaque égalité, de chaque coordonnée, de chaque déterminant et de chaque ensemble de solutions** par `scripts/verif_math.py` ou en fractions exactes, plus un contrôle numérique sur grille pour chaque ensemble, lignes « Erreur à éviter », aucune donnée reprise (exercices fusionnés, tests, descriptions, cartes défi, figures et leurs nœuds dessinés).
2. Rendu KaTeX (modèle `_travail/archive/L1/verif_mm_L1a_360.mjs`) : aucune formule ne lève d'erreur ; regarde la carte à 360 px.
3. `scripts/check_lot.py --mindmaps <ton fichier>` (avec les figures de tes explications) : « Validation REUSSIE », sans avertissement de carte manquante sur tes compétences.

## Ce que tu ne fais jamais
Modifier quoi que ce soit hors de ton fichier de cartes, de tes figures et de tes scripts `_travail/archive/L2/verif_mm_13_*`. Aucune commande git, jamais `--apply`. N'arrête jamais un processus que tu n'as pas lancé.

## Ta réponse finale
8 lignes maximum : le fichier, le nombre d'idées et d'explications par carte, les figures employées, le résultat des vérifications, ce qui reste à trancher.
