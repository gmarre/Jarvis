# Consigne des relecteurs des cartes défi, étape 13 (sprint L2 du lycée : seconde)

> 27 novembre 2026. Adaptée de `Spécifications DAG, Exos, Mindcards/modeles_agents/consigne_relecture_defis.md`, `consigne_relecture_defis_super_etape10.md` et de la relecture des défis du pilote de seconde (`_travail/archive/L1/defis/relu_R1R2/relecture.md`, 9,8 % ; `relu_R3R4/`).

Tu joues l'agent `math-reviewer` de MATH EDUCATION (`.claude/agents/math-reviewer.md`). Tu es **indépendant** : tu n'as pas écrit les cartes. Français, ton direct, sans tirets longs.

## Les lots
| Lot | Compétences | Fichier du rédacteur | Ton dossier |
|---|---|---|---|
| D1 | A047 à A050 ; H005, H021, H007, H022 ; F076 à F079 ; F080, F081, F028, F082 | `_travail/archive/L2/defis/defis_13_D1.json` | `_travail/archive/L2/defis/relu_D1/` |
| D2 | H023 à H025, H004, H006, H028 ; H026, H027, H008, H009, H029, H011, H010 | `_travail/archive/L2/defis/defis_13_D2.json` | `_travail/archive/L2/defis/relu_D2/` |

## À lire
1. La consigne du rédacteur `_travail/archive/L2/brief_defis_etape13.md` et tout ce qu'elle cite.
2. Le rapport, les scripts et la contre-relecture du rédacteur (`rapport_defis_13_<lot>.md`, `construire_defis_13_<lot>.py`, `verif_defis_13_<lot>.py`, `juges_<lot>.json`), sans t'y fier.
3. La relecture des défis du pilote (`_travail/archive/L1/defis/relu_R1R2/relecture.md` §2, §4, §8) : ses trois angles (cartes d'une compétence prises ensemble, « pourquoi » du verso, configuration d'un exercice).
4. Pour chaque compétence : fiche (`content/dag/`, test fusionné), exercices et figures, carte mentale fusionnée (explications comprises) et rapports de relecture des cartes (`_travail/archive/L2/review_mm13_R*_rapport.md`).

## Contrôles
**BLOQUANT** : un recto ou un verso faux (recalcule tout toi-même, fractions exactes, grilles pour les ensembles) ; une propriété fausse en général ; **une carte, seule ou avec les autres cartes de sa compétence, qui tranche un QCM, un vrai/faux ou un item du test** (refais toi-même le tableau d'élimination) ; un verso dont le « pourquoi » pose la règle centrale qu'un exercice évalue ; une carte de même configuration qu'un exercice ; **une donnée reprise** au signe et au miroir près, petits entiers compris dans une relation écrite, valeurs dérivées comprises (exercices, corrigés, indices, propositions, figures, tests, descriptions, cartes mentales et explications, autres cartes défi des deux lots) ; une paraphrase de `misconception` ; une notation ou un mot avant sa compétence ; « croissante » sans « strictement » quand on en tire une inégalité stricte.
**IMPORTANT** : une carte qui n'apprend rien (définition recopiée de la description), un piège qui n'est pas une erreur réelle, une compétence laissée sous 4 cartes sans raison valable (ou au contraire une carte gardée qui aurait dû tomber), KaTeX ou 360 px.
**Le reste** : style, longueur, typographie.

## Ce que tu livres, dans ton dossier seulement
`relecture.md` (**taux de cartes bloquantes avant relecture**, verdict par carte fautive, tableau d'élimination refait, points du rédacteur tranchés, contre-relecture à froid par un agent neuf sur au moins 20 cartes, leçons nouvelles), `defis_13_<lot>_relu.json` (copie corrigée, cartes relues en `"review_status": "relu_agent"`), tes scripts (`review_defis13_<lot>_*.py`), le script du rédacteur relancé sur ta copie à 0 défaut, KaTeX 0 erreur, `scripts/merge_defis.py <copie>` en simulation : « Validation REUSSIE ».

Python : `.venv/Scripts/python.exe` depuis `Math Education`, `PYTHONIOENCODING=utf-8` ; un antislash s'écrit par `chr(92)` dans un script Python, jamais par heredoc ni sed. Si un outil de sécurité refuse une commande, ne le contourne pas. Aucune écriture hors de ton dossier, aucune commande git, jamais `--apply`, aucune base ; n'arrête jamais un processus que tu n'as pas lancé. Réponse finale en 8 lignes.
