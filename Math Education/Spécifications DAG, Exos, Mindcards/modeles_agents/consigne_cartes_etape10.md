# Consigne du rédacteur des cartes mentales, étape 10 (statistiques et probabilités, CE1 à 3e)

Tu rédiges des cartes mentales de l'étape 10 de MATH EDUCATION. Réponds en français, ton direct, sans tirets longs.

## Les cartes (exercices relus et fusionnés)
| Carte | Titre | Compétences | Classes | Rédacteur | Fichier |
|---|---|---|---|---|---|
| MM-K-01 | Lire des tableaux, des diagrammes en barres et des courbes | K036, K037, K038, K039, K040 | CE1, CE2, CM1 | R1 | `_travail\etape10_mm_R1.json` |
| MM-K-02 | Diagrammes circulaires, tableaux à filtrer, représenter et choisir | K041, K042, K012, K043 | CM2, 6e, 5e | R1 | idem |
| MM-K-03 | Effectifs, fréquences, moyennes | K003, K004, K005, K044 | 5e, 4e | R4 | `_travail\etape10_mm_R4.json` |
| MM-K-04 | Médiane, étendue, quartiles : résumer et comparer des séries | K006, K009, K045, K046, K047, K008, K013 | 4e, 3e | R5 | `_travail\etape10_mm_R5.json` |
| MM-L-01 | Le hasard : issues, chances, « a chances sur b » | L001, L036, L010, L016 | CM1, CM2 | R2 | `_travail\etape10_mm_R2.json` |
| MM-L-02 | La probabilité, un nombre entre 0 et 1 | L006, L037, L002, L038 | 6e, 5e | R3 | `_travail\etape10_mm_R3.json` |
| MM-L-03 | Évènements, calculs de probabilités et fréquences | L004, L003, L039, L040, L008, L024 | 4e, 3e | R6 | `_travail\etape10_mm_R6.json` |

Les cartes à cheval sur plusieurs classes sont en **sections titrées par classe** (arbitrage 16). Ton rôle est dans ton message de lancement.

## À lire avant d'écrire
1. **La consigne des cartes de l'étape 6, `Spécifications DAG, Exos, Mindcards\modeles_agents\archive\consigne_cartes_etape6.md`, en entier**, et celle de l'étape 5 qu'elle cite : format, règles, leçons des relectures, vérifications et interdits s'appliquent tous.
2. **La consigne des cartes de l'étape 9, `modeles_agents\archive\consigne_cartes_etape9.md`**, et celle de l'étape 8, `modeles_agents\archive\consigne_cartes_etape8.md` : leurs choix validés et leurs leçons valent ici (énoncé général testé contre toutes les configurations des exercices, opérations dans la chaîne, couples lus aussi dans les descriptions et les calculs, comparés simplifiés et dans les deux ordres). Modèles les plus récents : `_travail\archive\etape9_mm_R1.json` à `R3.json` et leurs scripts `_travail\archive\verif_mm_9_*.py`.
3. Le découpage des cartes : section 8 de `_travail\etape10_dag_KL.md`, et ses sections 6 (vocabulaire) et 7 (saisie).
4. Tes compétences dans `Spécifications DAG, Exos, Mindcards\content\dag\K.json` et `L.json` (descriptions, tests de validation), et leurs **exercices fusionnés** dans `content\exercices\K\` et `content\exercices\L\`, avec leurs figures dans `content\figures\`.
5. `_travail\brief_etape10.md` : vocabulaire, saisie, erreurs classiques.

## Règles propres à l'étape 10 (bloquant)
- **Vocabulaire contrôlé par le validateur**, par branche et par la plus petite classe de la carte : MM-K-01 (lue dès le CE1) n'emploie ni « probabilité », ni « moyenne », ni « fréquence », ni « effectif » attendu ; MM-K-02 (lue dès le CM2) n'emploie ni « fréquence » ni « moyenne », même dans sa section de 5e (« part », « proportion ») ; « diagramme circulaire » à partir de K041 ; « médiane », « étendue » dans MM-K-04 seulement ; « quartile », Q1, Q3, « boîte à moustaches », « effectifs cumulés » dans sa section de 3e ; « pondéré » sous K044 ; MM-L-01 : aucune probabilité écrite comme un nombre, « a chances sur b » seulement sous L010, au CM1 « une chance sur deux » seulement ; « évènement contraire », Ā, ∪, ∩, P(A) dans MM-L-03 seulement ; **Ω jamais** ; orthographe « évènement ».
- **Médiane** : la convention de l'effectif pair est dite (moyenne des deux valeurs du milieu). **Quartiles** : définition du collège. **Arbres** : pas de règle du produit.
- **Pas de figure dans une carte** : un diagramme se décrit en une phrase, jamais par une liste de valeurs reprise d'un exercice.
- **Aucune série ni aucun couple de données** d'un exercice, d'un corrigé, d'un indice, d'un test ou d'une figure (valeurs des barres, angles, branches) de la même carte, valeurs dérivées comprises (moyenne, médiane, effectif total).
- **Erreurs à éviter** : reprends celles de `brief_etape10.md` qui concernent la branche (série non rangée, rang de la médiane, diviser par le nombre de valeurs différentes, fréquence × 100 au lieu de × 360, issues non équiprobables, P(A ∪ B) = P(A) + P(B) sans incompatibilité, « le dé se souvient »). Formule : « Erreur à éviter : … ; c'est **faux**, … ».

## Vérifications obligatoires
Python : `C:\Users\MARRE\Documents\Jarvis\Math Education\.venv\Scripts\python.exe`, avec `PYTHONIOENCODING=utf-8`.
1. Un script `_travail\verif_mm_10_<rôle>.py` sur le modèle de `_travail\archive\verif_mm_9_R1.py` : structure, vocabulaire contrôlé, KaTeX, recalcul de chaque égalité (Fraction), lignes « Erreur à éviter », **aucune série ni aucun couple** repris.
2. Rendu KaTeX, sur le modèle de `_travail\archive\verif_mm_8_R1_katex.cjs` : aucune formule ne lève d'erreur.
3. Le validateur : `python scripts\check_lot.py --mindmaps <ton fichier>`. « Validation REUSSIE » attendu, sans avertissement de carte manquante sur tes compétences.

## Ce que tu ne fais jamais
Modifier quoi que ce soit hors de tes fichiers de cartes et de tes scripts `_travail\verif_mm_10_*`. Aucun commit. N'arrête jamais un processus que tu n'as pas lancé.

## Ta réponse finale
8 lignes maximum : le fichier, le nombre de lignes par carte, le résultat des vérifications, ce qui reste à trancher.

## Leçon des cartes du domaine Q (relecture du 13 novembre 2026, 9,5 % de lignes bloquantes)

- **Un exemple de carte se compare au `validation_test` de sa compétence par l'objet, la suite d'étapes et la question, pas par les nombres** : même objet et même question avec d'autres nombres, c'est une reprise. Relancer le filet des données à la fin contre les exercices tels qu'ils sont fusionnés (une correction de relecture peut créer une coïncidence).
