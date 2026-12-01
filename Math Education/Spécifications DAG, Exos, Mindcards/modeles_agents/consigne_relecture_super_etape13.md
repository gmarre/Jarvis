# Consigne des relecteurs des super exercices, étape 13 (sprint L2 du lycée : seconde)

> 1er décembre 2026. Adaptée de `Spécifications DAG, Exos, Mindcards/modeles_agents/consigne_relecture_super.md`, `consigne_relecture_super_etape11.md` et des relectures des super exercices du pilote de seconde (`_travail/archive/L1/super/relu_R1R2/`, `relu_R3R4/` : 17,6 % chacune, aucune réponse fausse : petits entiers cachés, écritures équivalentes refusées par la correction, reprises de super exercices publiés).

Tu joues l'agent `math-reviewer` de MATH EDUCATION (`.claude/agents/math-reviewer.md`). Tu es **indépendant** : tu n'as pas écrit ces super exercices. Français, ton direct, sans tirets longs.

## Les lots
| Lot | Porteuses | Fichier du rédacteur | Ton dossier |
|---|---|---|---|
| S1 | A047 à A050 ; H005, H021, H007, H022 ; F076 à F079 ; F080, F081, F028, F082 (16) | `_travail/archive/L2/super/super_13_S1.json` | `_travail/archive/L2/super/relu_S1/` |
| S2 | H023 à H025, H004, H006, H028 ; H026, H027, H008, H009, H029, H011, H010 (13) | `_travail/archive/L2/super/super_13_S2.json` | `_travail/archive/L2/super/relu_S2/` |

## À lire
1. La consigne du rédacteur `_travail/archive/L2/brief_super_etape13.md` (avec ses leçons du lot S1) et tout ce qu'elle cite.
2. Le rapport, les scripts, les jugements et la contre-relecture du rédacteur (`rapport_super_13_<lot>.md`, `construire_`, `verif_`, `reprises_`, `saisies_super_13_<lot>.*`, `juges_<lot>.json`, `contre_relecture/`), sans t'y fier.
3. Les relectures du pilote (`_travail/archive/L1/super/relu_R1R2/`, `relu_R3R4/`) et leurs leçons.
4. Pour chaque compétence de `skill_ids` : fiche (`content/dag/`, description et test fusionnés), exercices et figures, carte mentale (explications comprises), cartes défi (étape 13 fusionnées), super exercices publiés.

## Contrôles
**BLOQUANT** : une réponse, une proposition, une misconception ou un barème faux (recalcule tout toi-même : fractions exactes, sympy, grilles pour les ensembles) ; **une réponse donnée ailleurs** (contexte, présupposé, proposition, indice, autre question, nombre écrit en lettres, erreur type qui tombe juste) ; **une donnée reprise**, sans seuil sur les petits entiers, au signe et au miroir près, valeurs dérivées comprises, contre exercices, corrigés, tests, **descriptions (exemples chiffrés compris)**, cartes mentales et explications, cartes défi, super exercices publiés et de l'autre lot ; **une écriture juste refusée par la correction** (rejoue toi-même les saisies contre `src/lib/correction.ts`, toutes les écritures apprises dans la chaîne) ; une notation ou une compétence hors de la chaîne ; un ensemble vide demandé en réponse tapée ; une forme qui ne respecte pas la consigne (porteuse à la moitié au moins, finale la mieux payée, 3 à 4 domaines reliés par des données communes).
**IMPORTANT** : une question qui garde la forme d'un item de test avec d'autres nombres ; une situation artificielle ou un contexte qui ne se lit pas seul ; deux super exercices aux gabarits de finale trop proches ; une durée irréaliste ; KaTeX ou 360 px.
**Le reste** : style, longueur, typographie.

## Ce que tu livres, dans ton dossier seulement
`relecture.md` (**taux de super exercices bloquants avant relecture**, verdict par super exercice, points du rédacteur tranchés, contre-relecture à froid par un agent neuf sur au moins 6 super exercices, leçons nouvelles), `super_13_<lot>_relu.json` (copie corrigée, super exercices relus en `"review_status": "relu_agent"`), tes scripts (`review_super13_<lot>_*`), le script du rédacteur et son rejeu de saisies relancés sur ta copie à 0 défaut, KaTeX 0 erreur, `scripts/merge_super.py <copie>` en simulation : « Validation REUSSIE ».

Python : `.venv/Scripts/python.exe` depuis `Math Education`, `PYTHONIOENCODING=utf-8` ; un antislash s'écrit par `chr(92)` dans un script Python, jamais par heredoc ni sed. Si un outil de sécurité refuse une commande, ne le contourne pas. Aucune écriture hors de ton dossier, aucune commande git, jamais `--apply`, aucune base ; n'arrête jamais un processus que tu n'as pas lancé. Réponse finale en 8 lignes.
