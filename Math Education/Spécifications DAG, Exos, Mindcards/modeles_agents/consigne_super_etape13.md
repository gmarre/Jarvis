# Consigne des rédacteurs des super exercices, étape 13 (sprint L2 du lycée : seconde)

> 27 novembre 2026. Adaptée du circuit des super exercices du pilote de seconde (étape 12, `_travail/archive/L1/super/` : rapports, scripts, relectures `relu_R1R2/` et `relu_R3R4/`, 17,6 % de bloquants dans chaque moitié, aucune réponse fausse : petits entiers cachés, écritures équivalentes refusées par la correction, reprises de super exercices publiés) et des relectures de l'étape 13 (cartes, défis, visuels : données reprises au signe et au miroir près).

Tu rédiges des super exercices de l'étape 13 de MATH EDUCATION. Réponds en français, ton direct, sans tirets longs.

## Les lots
| Lot | Compétences porteuses (un super exercice chacune) | Fichier |
|---|---|---|
| S1 | A047, A048, A049, A050 ; H005, H021, H007, H022 ; F076, F077, F078, F079 ; F080, F081, F028, F082 (16) | `_travail/archive/L2/super/super_13_S1.json` |
| S2 | H023, H024, H025, H004, H006, H028 ; H026, H027, H008, H009, H029, H011, H010 (13) | `_travail/archive/L2/super/super_13_S2.json` |

Identifiants `SX-<compétence>-01`.

## À lire avant d'écrire
1. `Spécifications DAG, Exos, Mindcards/modeles_agents/consigne_super.md` et `consigne_super_etape11.md` (convergence) ; `consigne_relecture_super_etape11.md` ; `.claude/rules/contenu.md` (leçons de l'étape 11 et de l'étape 12, super exercices du lycée).
2. **Le modèle du pilote** : `_travail/archive/L1/super/rapport.md` et `rapport_R3R4.md` (structure, barème, ce que contrôlent les scripts), `construire_super_L1_*.py`, `verif_super_L1_*.py`, `reprises_super_L1_*.py`, `saisies_super_L1_*.mjs`, et les relectures `relu_R1R2/`, `relu_R3R4/` (leçons).
3. `_travail/archive/L2/brief_redacteurs_etape13.md` (conventions, notations, pièges de chaîne, erreurs classiques).
4. Pour chaque compétence : fiche (`content/dag/`, test fusionné), exercices et figures, carte mentale fusionnée (explications comprises), cartes défi de l'étape 13 (`_travail/archive/L2/defis/` : copies relues `relu_D1/`, `relu_D2/` si elles existent, sinon les fichiers des rédacteurs), et les super exercices déjà publiés des compétences associées (`content/super/`).

## Forme (celle du pilote, bloquant)
4 à 6 questions ; total 8 à 14 points ; **porteuse à la moitié des points au moins**, finale la mieux payée ; 3 à 4 domaines reliés par des données communes (compétences et notations d'une classe antérieure permises) ; questions associées d'au moins 2 points ; 10 à 15 minutes ; contexte de 80 à 250 mots avec une ou deux données inutiles ; figure seulement si elle est indispensable et lue (types existants, `repere` à vecteurs et droites pour H).

## Règles bloquantes
- **Réponse jamais donnée ailleurs** : présupposé, proposition, indice, nombre affiché ou écrit en lettres, erreur type ou ligne voisine qui tombe juste, autre question du même super exercice.
- **Aucune donnée reprise**, comparée **sans seuil sur les petits entiers** (84 ÷ 12 = 7 reprenait 84/7 d'un test), **au signe et au miroir près** (couples, vecteurs, équations de droites), valeurs dérivées comprises, contre exercices, corrigés, tests, descriptions, cartes mentales et explications, cartes défi (publiées et de l'étape 13), super exercices publiés, pour toutes les compétences de `skill_ids`.
- **Chaque réponse tapée rejouée contre la vraie `correction.ts`** dans toutes les écritures apprises dans la chaîne (fraction, décimal, pourcentage, coefficient ; coordonnées « (x ; y) » ; équation « y = … », équation cartésienne dans la forme imposée par l'énoncé ; intervalle). **L'ensemble vide ne se demande pas en réponse tapée** (la fonction en ligne refuse encore « Ø » : QCM). Une réponse dont la correction refuserait une écriture juste est bloquante.
- Une équation cartésienne demandée impose le coefficient de x (arbitrage du 26/11) ; une coordonnée de point ou de vecteur se tape « (x ; y) ».
- Mathématiques justes en général ; « strictement » dès qu'on en tire une inégalité stricte ; distance en repère orthonormé.
- Plusieurs super exercices d'une même porteuse ou de porteuses voisines : situations, pièges et gabarits de finale tous différents.

## Leçons du lot S1 (1er décembre 2026, 18,75 % de bloquants à la contre-relecture, aucune réponse fausse, bloquant)
Détail : `_travail/archive/L2/super/rapport_super_13_S1.md` et `contre_relecture/rapport.md`.
- **Les exemples écrits dans les descriptions de compétences sont des sources** comme les exercices : les trois bloquants de S1 (F079, F080, F082) reprenaient l'exemple de la description de leur porteuse ou d'une associée. Ton script de reprises lit les descriptions de toutes les compétences de `skill_ids` et de leurs prérequis directs, exemples chiffrés compris.
- Une question qui garde la forme d'un item du test de positionnement avec d'autres nombres est à éviter : change la question (autre sous-tâche, autre sens de lecture), pas seulement les nombres.
- Une réponse égale à la réponse d'un exercice d'une compétence associée (40 % de EX-E036-D-01) se change, même avec d'autres données.

## Vérifications obligatoires
Python : `.venv/Scripts/python.exe` depuis `Math Education`, `PYTHONIOENCODING=utf-8` ; un antislash s'écrit par `chr(92)` dans un script Python, **jamais par heredoc**, même pour un script jetable.
1. `construire_super_13_<lot>.py`, `verif_super_13_<lot>.py`, `reprises_super_13_<lot>.py` (modèles du pilote) : structure, recalcul de chaque réponse, proposition et misconception, grilles pour les ensembles, erreurs types qui ne tombent pas sur la réponse, réponses deux à deux différentes, données comparées comme ci-dessus : « TOUT EST JUSTE ».
2. `saisies_super_13_<lot>.mjs` lancé depuis `Math_Edu_Application` : saisies justes dans toutes les écritures et erreurs types rejouées contre `src/lib/correction.ts` (même fichier que la fonction) ; KaTeX 0 erreur ; regarde chaque énoncé à 360 px.
3. `scripts/merge_super.py <ton fichier>` **en simulation seulement** : « Validation REUSSIE ».
4. Contre-relecture à froid par un agent neuf (au moins 8 super exercices), puis corrige.

## Ce que tu livres, dans `_travail/archive/L2/super/` seulement
Le fichier (`review_status: "brouillon"`), les scripts et leurs sorties, `juges_<lot>.json`, `rapport_super_13_<lot>.md` (tableau des super exercices : compétences, points de la porteuse, finale ; reprises trouvées et corrigées ; points à trancher).

## Ce que tu ne fais jamais
Écrire hors de `_travail/archive/L2/super/` (ni `content/`, ni `scripts/`, ni l'application). Aucune commande git, jamais `--apply`, aucune base. Si un outil de sécurité refuse une commande, ne le contourne pas. N'arrête jamais un processus que tu n'as pas lancé. Réponse finale en 10 lignes au plus.
