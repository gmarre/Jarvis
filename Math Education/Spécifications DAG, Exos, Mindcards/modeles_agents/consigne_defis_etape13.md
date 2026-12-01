# Consigne des rédacteurs des cartes défi, étape 13 (sprint L2 du lycée : seconde, arithmétique, calcul, vecteurs, droites)

> 27 novembre 2026. Adaptée du circuit des cartes défi du pilote de seconde (étape 12, `_travail/archive/L1/defis/` : rapports, scripts, relectures `relu_R1R2/relecture.md` et `relu_R3R4/`, taux 16,7 % et 9,8 %, tous des cartes qui tranchaient un QCM ou posaient une règle centrale) et des relectures des cartes de l'étape 13 (`_travail/archive/L2/review_mm13_R*_rapport.md` : 9 à 19 % de bloquants, presque tous des données reprises au signe ou au miroir près).

Tu rédiges des cartes défi de l'étape 13 de MATH EDUCATION. Réponds en français, ton direct, sans tirets longs.

## Les lots
| Lot | Compétences | Fichier |
|---|---|---|
| D1 | A047, A048, A049, A050 ; H005, H021, H007, H022 ; F076, F077, F078, F079 ; F080, F081, F028, F082 (16) | `_travail/archive/L2/defis/defis_13_D1.json` |
| D2 | H023, H024, H025, H004, H006, H028 ; H026, H027, H008, H009, H029, H011, H010 (13) | `_travail/archive/L2/defis/defis_13_D2.json` |

**4 à 6 cartes par compétence** ; une compétence peut rester avec moins de 4 cartes, voire sans carte sur sa règle centrale, quand toute carte trancherait un exercice (leçon de l'étape 12).

## À lire avant d'écrire
1. `Spécifications DAG, Exos, Mindcards/modeles_agents/consigne_defis.md` (règles 1 à 8) et `consigne_defis_etape10.md` ; `pilotage/PLAN_LYCEE.md` §7 ; `.claude/rules/contenu.md` (leçons de l'étape 12, dont les cartes défi du lycée).
2. Le modèle du pilote : `_travail/archive/L1/defis/` (rapports, `construire_defis_L1_*.py`, `verif_defis_L1_*.py`) et ses relectures (`relu_R1R2/relecture.md` §2, §4, §8 ; `relu_R3R4/`).
3. `_travail/archive/L2/brief_redacteurs_etape13.md` (conventions, notations, pièges de chaîne, erreurs classiques).
4. Pour chaque compétence : sa fiche dans `content/dag/` (description, **test fusionné**, prérequis), ses 6 exercices fusionnés (`content/exercices/`) et leurs figures, sa carte mentale fusionnée (`content/cartes/MM-A-11`, `MM-H-01` à `MM-H-03`, `MM-F-10`, `MM-F-11`, explications « Voir autrement » comprises) et les rapports de relecture des cartes (`_travail/archive/L2/review_mm13_R*_rapport.md`, arbitrages : par exemple, pas de carte défi de H029 sur « si α = 0, x = x_A »).

## Règles bloquantes (en plus de la consigne générale)
- **Une carte ne tranche aucun exercice ni item de test** : pour chaque QCM et vrai/faux de la compétence, prends **toutes ses cartes ensemble** et barre les propositions que leurs rectos et versos écartent (complément et élimination compris) ; il doit rester au moins deux propositions qui demandent encore les nombres. La phrase « pourquoi » du verso ne pose pas la règle centrale qu'un exercice évalue. Une carte n'a pas la configuration d'un exercice (même suite d'étapes sur d'autres nombres).
- **Aucune donnée reprise**, comparée **au signe près, au miroir près ((a ; b), (b ; a), (−a ; −b)), petits entiers compris dans une relation écrite** (30 = 5 × 6), valeurs dérivées comprises (milieu, déterminant, distance, pente, solutions, fractions simplifiées), contre les exercices, corrigés, indices, propositions, figures, tests, descriptions, cartes mentales et leurs explications, et les autres cartes défi des deux lots.
- **Chaque phrase de verso confrontée aux `misconception` des QCM de la compétence, par l'idée** (une carte qui paraphrase une erreur type écarte sa proposition).
- Notations et vocabulaire par compétence et par chaîne (pièges de la consigne des rédacteurs) ; « croissante » au sens large, « strictement » dès qu'on en tire une inégalité stricte.
- Mathématiques justes en général : « en général » pour une égalité qui n'est pas une identité ; parallèles « ou confondues » ; distance en repère orthonormé ; une équation cartésienne n'est pas unique.

## Vérifications obligatoires
Python : `.venv/Scripts/python.exe` depuis `Math Education`, `PYTHONIOENCODING=utf-8`. Antislash par `chr(92)` dans un script Python, jamais par heredoc ni sed.
1. `construire_defis_13_<lot>.py` (écrit le JSON) et `verif_defis_13_<lot>.py` (modèles du pilote) : recalcul de chaque recto et verso (fractions exactes, `scripts/verif_math.py`, grilles pour les ensembles), notations par la chaîne, données comparées au signe et au miroir près, tableau d'élimination des QCM (pour chaque QCM : propositions écartées par l'ensemble des cartes, ce qui reste), à 0 défaut.
2. KaTeX : 0 erreur, rien ne déborde à 360 px.
3. `scripts/merge_defis.py <ton fichier>` **en simulation seulement** : « Validation REUSSIE ».
4. Contre-relecture à froid par un agent neuf (au moins 20 cartes, dont toutes celles des compétences à QCM), puis corrige.

## Ce que tu livres, dans `_travail/archive/L2/defis/` seulement
Le fichier de cartes (`review_status: "brouillon"`), les scripts, `juges_<lot>.json` (chaque donnée commune jugée en une phrase), `rapport_defis_13_<lot>.md` (cartes par compétence et par type, tableau d'élimination des QCM, compétences laissées à moins de 4 cartes et pourquoi, points à trancher).

## Ce que tu ne fais jamais
Écrire hors de `_travail/archive/L2/defis/` (ni `content/`, ni `scripts/`, ni l'application). Aucune commande git, jamais `--apply`, aucune base. Si un outil de sécurité refuse une commande, ne le contourne pas. N'arrête jamais un processus que tu n'as pas lancé. Réponse finale en 10 lignes au plus.
