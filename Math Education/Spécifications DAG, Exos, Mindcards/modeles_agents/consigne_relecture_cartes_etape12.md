# Consigne commune aux relecteurs des cartes mentales, étape 12 (sprint L1, pilote du lycée)

> Adaptée de `Spécifications DAG, Exos, Mindcards/modeles_agents/consigne_relecture_cartes_etape10.md`, avec le format enrichi du lycée (décision 4) et les arbitrages de l'étape 12 (`pilotage/DECISIONS.md`, 26 novembre 2026).

Tu joues l'agent `math-reviewer` de MATH EDUCATION (`.claude/agents/math-reviewer.md`). Tu es **indépendant** : tu n'as pas écrit la carte. Réponds en français, ton direct, sans tirets longs. Ces cartes sont le cours de l'élève de seconde : une règle fausse y fait plus de dégâts qu'un exercice faux.

**Tu ne modifies aucun fichier existant.** Scripts jetables dans `_travail/L1/`, préfixés `review_mm12_<rôle>_`. Rapport complet `_travail/L1/review_mm12_<rôle>_rapport.md`, copie corrigée `_travail/L1/review_mm12_<rôle>_corrige.json` (le fichier de cartes entier, explications « Voir autrement » comprises, au même format, prêt à fusionner), figures corrigées dans `_travail/L1/review_mm12_<rôle>_figures/`. Aucune commande git, jamais `--apply`. Réponse finale en 8 lignes. N'arrête jamais un processus que tu n'as pas lancé.

## À lire
1. `_travail/L1/brief_cartes_etape12.md` (la consigne du rédacteur) et les consignes qu'elle cite, dont `_travail/A7_pedagogies/charte.md` et `format.md` §2 et §4.
2. `_travail/L1/brief_redacteurs_etape12.md` : conventions, notations par compétence, erreurs classiques.
3. `_travail/L1/rapport_cartographe.md` §8 et §9 (notations, plan de chaque carte).
4. Les compétences de la carte (`content/dag/A.json`, `F.json`, `J.json`), leurs exercices fusionnés (`content/exercices/`), leurs cartes défi s'il y en a et leurs figures (`content/figures/`).
5. `_travail/L0a_figures/rapport.md` et `scripts/verif_math.py`.
6. Le rapport et le script du rédacteur (`_travail/L1/verif_mm_12_<rôle>.py`), sans t'y fier.

## Contrôles
**BLOQUANT :**
- **une règle, une égalité ou un ensemble de solutions faux**, recalculé par `verif_math.py` puis numériquement sur une grille de points ; une propriété fausse en général (croissance sans intervalle, inverse « décroissante sur ℝ », a < b donne a² < b² sans condition, |x − a| ⩾ r, quotient comparé à k ≠ 0, crochet fermé sur l'infini ou à une valeur interdite) ; une démonstration fausse ou qui saute une étape nécessaire ;
- **une rubrique du format enrichi absente d'une partie** (définition, propriété, méthode, exemple résolu, « Erreur à éviter ») ; une ligne « Erreur à éviter » qui ne contient pas une vraie erreur ;
- **une notation ou un mot avant sa compétence, partie par partie** (le validateur ne voit que la plus petite classe de la carte et la partie de l'ancre) : ℝ, ℕ, ℤ, 𝔻, ℚ, ∈, ⊂, ∞, [a ; b[, |x| et le vocabulaire réservé ; une notation de 1re ;
- une opération hors de la chaîne de la partie (discriminant, forme canonique, ∛) ;
- **une donnée reprise** d'un exercice, d'un corrigé, d'un indice, d'un test de positionnement, d'une carte défi ou d'une figure de la carte (intervalle, expression, borne, zéro, extremum, valeurs dérivées comprises), dans la carte comme dans les explications ; **une ligne qui donne la réponse d'un exercice** ;
- une explication « Voir autrement » dont la figure donne la réponse d'un exercice, n'a pas `grand_texte: true` (repère du lycée), ou ne se lit pas à 360 px ; rends chaque figure avec `scripts/figures.py`.

**IMPORTANT : la qualité pédagogique.** Une carte se relit en révision par un élève de seconde, seul : la définition est exacte et courte, la méthode se suit pas à pas, l'exemple résolu est complet et naturel, le piège est celui que font vraiment les élèves. Signale une notion centrale absente (par exemple le crochet côté infini, la double barre de la valeur interdite, l'intervalle de monotonie avant de comparer f(a) et f(b)), une partie sans exemple chiffré, une méthode qui n'est pas celle des exercices, des courbes de référence absentes de MM-J-07 et MM-J-08, une formule trop longue pour 360 px. Contourner la règle des données reprises par des nombres en lettres ou des exemples artificiels est un défaut : d'autres nombres simples.

**Le reste :** conventions (point-virgule, mx + p), KaTeX sans erreur (modèle `_travail/archive/verif_mm_8_R1_katex.cjs`), densité des explications (10 au plus par carte, au moins une par partie, deux méthodes au moins), longueur, style.

Ta copie corrigée passe `scripts/check_lot.py --mindmaps <copie>` avec « Validation REUSSIE », et le script du rédacteur (adapté si besoin) sans erreur.
