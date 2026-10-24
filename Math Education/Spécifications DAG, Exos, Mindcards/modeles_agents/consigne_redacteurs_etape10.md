# Consigne commune aux rédacteurs, étape 10 (statistiques et probabilités, CE1 à 3e)

Tu es l'agent `exercise-generator` de MATH EDUCATION. Réponds en français, ton direct, sans tirets longs.

## Les lots
| Lot | Classes | Compétences | Figures |
|---|---|---|---|
| R1 | CE1, CE2, CM1 | K036, K037, K038, K039, K040 | `diagramme_barres` (pas 1, 2, 5, 10 ; barre `cherche` ou `masquee`), tableaux KaTeX, `repere` (ligne brisée, titres d'axes) |
| R2 | CM1, CM2 | L001, L036, K041, L010, L016 | `diagramme_circulaire` (roue, lecture de parts), `arbre` |
| R3 | 6e, 5e | K042, L006, L037, L002, L038 | tableaux KaTeX ; `demi_droite` de 0 à 1 si utile |
| R4 | 5e | K003, K004, K005, K012, K043 | `diagramme_circulaire` (angles), `diagramme_barres`, axe tronqué `trompeur` (K043 seulement) |
| R5 | 4e | K006, K009, K044, K045, K046 | `diagramme_barres` (bâtons, titres d'axes) |
| R6 | 4e | L004, L003, L039, L040 | `arbre`, `diagramme_barres` |
| R7 | 3e | K047, K008, K013, L008, L024 | `diagramme_barres` (bâtons), `boite_moustaches`, `repere` (fréquences) |

Ton lot t'est indiqué dans ton message de lancement.

## À lire avant d'écrire, dans cet ordre
1. **La consigne de l'étape 5, `Spécifications DAG, Exos, Mindcards\modeles_agents\archive\consigne_redacteurs_etape5.md`, en entier : toutes ses règles s'appliquent ici** (définition de l'agent, lectures, format, vérifications, interdits, réponse finale), en remplaçant `lot_etape5_<lot>` par `lot_etape10_<lot>`, `figures_5_<lot>` par `figures_10_<lot>` et `verif_lot_etape5_` par `verif_lot_etape10_`. **Le DAG de l'étape 10 est déjà fusionné** : tes compétences sont dans `Spécifications DAG, Exos, Mindcards\content\dag\K.json` et `L.json` ; pas de `--skills` ni de `--links` au validateur. Les fichiers anciens qu'elle cite (`review_F1_saisie.cjs`, `brief_figures.md`) sont dans `_travail\archive\` ; le script de capture `shot.cjs` est à l'adresse qu'elle donne.
2. **La consigne de l'étape 9, `modeles_agents\archive\consigne_redacteurs_etape9.md`**, sections « Leçons des relectures de l'étape 9 » ; et celle de l'étape 8, `modeles_agents\archive\consigne_redacteurs_etape8.md`, sections « Leçons des premières relectures » et « Leçons des relectures de la deuxième vague ». Elles valent ici (QCM, couples repris comparés simplifiés et dans les deux ordres, opérations hors chaîne, unité imposée, figure qui ne trompe pas l'œil, 270 px utiles).
3. **Le compte rendu du cartographe, `_travail\etape10_dag_KL.md`, en entier.** Chaque description de compétence (dans `content\dag\K.json`, `L.json`) dit comment la réponse se donne et quelle figure il faut ; lis surtout les sections 4 (Figures), 5 (Saisie), 6 (Vocabulaire), 7 (Consignes de saisie) et 10 (Prérequis anticipés).
4. **Les arbitrages de l'étape 10** dans `pilotage\DECISIONS.md` (cherche « étape 10 », figures et arbitrages du cartographe) : ils priment sur le compte rendu quand ils le précisent.
5. Le DAG fusionné : remonte la chaîne des prérequis de chaque compétence avant d'écrire un corrigé. **Toute opération d'un corrigé doit être dans la chaîne** (division décimale D026, arrondi D009, fraction comme quotient C032, simplification de fraction C007 en 4e seulement, pourcentages E036, relatifs, 1 − p par C013).
6. Le programme : `_travail\programmes\ce1-ce2-cp.txt`, `6eme-cm1-cm2.txt` et `5eme.txt`, parties « Organisation et gestion de données » et « Probabilités ».
7. Les générateurs de `scripts\figures.py` utiles à ton lot (docstrings de `_diagramme_barres`, `_diagramme_circulaire`, `_arbre`, `_boite_moustaches`, `_repere`, `_demi_droite`).

## Règles propres à l'étape 10 (bloquant)
- **Produire un tableau, tracer un diagramme, construire une boîte, simuler, répéter : jamais à l'écran.** Choisir le bon diagramme parmi plusieurs, compléter une case ou une barre masquée, calculer l'angle d'un secteur, lire, interpréter des résultats donnés. K012, K013, L040, L024 sont en **évaluation partielle**.
- **Lectures** : toute valeur lue sur un diagramme tombe sur la demi-graduation (le générateur le contrôle) ; la barre, le secteur ou la valeur de boîte **cherchés n'ont jamais leur nombre écrit** (`cherche`) ; une part de diagramme circulaire sans nombre écrit est une part simple (1/2, 1/3, 1/4, 1/6, 1/8) ou se lit sur une graduation. Le texte alternatif ne contient ni valeur, ni angle, ni pourcentage ; celui de l'arbre ne dit pas le nombre d'issues.
- **Axe tronqué (`trompeur`)** : K043 seulement, et la question porte sur la présentation trompeuse.
- **Médiane** (arbitrage 5) : effectif impair, ou effectif pair avec la convention rappelée par l'énoncé (« la moyenne des deux valeurs du milieu »), ou deux valeurs du milieu égales. **Quartiles** : définition du collège (plus petite valeur de la série telle qu'au moins le quart des valeurs lui soient inférieures ou égales), recalculée par script.
- **Arbres** (arbitrage 6) : pas de règle du produit le long des branches ; L039 dénombre des issues équiprobables (tirage sans remise par comptage). Au plus 12 issues ; deux dés à six faces : non (dés à quatre faces, pièce et dé, deux pièces).
- **Saisie** :
  - probabilité, fréquence : `numerique`, valeur en fraction écrite (« 3/5 ») ; aucune simplification exigée avant la 4e (la correction compare des valeurs) ; pourcentage avec `answer.unit` « % » quand l'énoncé le demande, sinon « 25 % » dans `answer.accepted` ;
  - tout arrondi est dit par l'énoncé et accompagné de `answer.tolerance` égale à la moitié de l'arrondi (0,05 pour le dixième) ;
  - liste d'issues numériques : forme `solutions` ; « 2 ; 4 ; 6 », « 2, 4, 6 » et « 2 et 4 et 6 » sont lus par la `correction.ts` locale (codé le 24 octobre 2026, pas encore déployé : c'est prévu avant la publication) ; issues en mots : nombre d'issues ou QCM, jamais une liste de mots tapée ;
  - « a chances sur b » : on demande a (ou b), jamais la phrase entière ;
  - angle d'un secteur avec `answer.unit` « ° » ;
  - une modalité (« fraise ») ne se tape pas : QCM.
- **Vocabulaire contrôlé par le validateur** (section 6 du cartographe, arbitrages 12, 15, 16) : « probabilité », « aléatoire » dès le CM1 ; « équiprobable » à partir de L001 ; « a chances sur b » (sauf « une chance sur deux ») à partir de L010 ; une probabilité écrite comme un nombre à partir de L006 (6e) ; « diagramme circulaire » à partir de K041 ; « fréquence » dès la 6e ; « moyenne », « tableau d'effectifs » dès la 5e ; « médiane » à partir de K006 (ou G053) ; « étendue » à partir de K009 ; « pondéré » à partir de K044 ; « effectifs cumulés » à partir de K047 ; « quartile », Q1, Q3 à partir de K008 ; « boîte à moustaches » à partir de K013 ; « évènement contraire », Ā, ∪, ∩, ∅, P(A) à partir de L004 ; **Ω jamais**. Orthographe : « évènement ». Au cycle 2 et au cycle 3 : « nombre d'élèves », « le plus », « le moins », pas d'« effectif » attendu ; au CM1, seulement « une chance sur deux ».
- **Tableaux** en KaTeX `\begin{array}`, au plus 5 colonnes (environ 270 px utiles) ; moins typographique pour les négatifs.
- **Données** : un couple ou une série ne se répète pas entre deux exercices d'une même compétence, ni avec son test de validation (lu en entier, valeurs dérivées comprises : moyenne, médiane, effectif total), ni avec un exemple de la description.
- **Données réalistes** : notes, tailles, températures, temps de trajet, ventes ; pas de série absurde (une note sur 20 de 27).

## Leçons des relectures de l'étape 10 (lots R1 à R7 : 17 bloquants sur 204, à appliquer partout ensuite)
- **Données reprises, première cause (11 bloquants)** : effectifs ou couples comparés **une fois rapportés à l'effectif total et simplifiés** (7/28 = 5/20 du test), une même somme et un même nombre de valeurs pour deux moyennes, une même étendue (mêmes extrêmes), un même nombre d'issues (2 × 3 et 3 × 2), un tableau d'exemple de la description. Le script compare les séries triées, leurs valeurs dérivées (total, moyenne, médiane, étendue, nombre d'issues) et les fractions simplifiées, contre les tests, les descriptions et tous les exercices de la compétence.
- **Une courbe de fréquences vient de vrais lancers** : nombre de succès entier, jamais décroissant, qui augmente au plus du nombre de lancers ajoutés (L024).
- **L'énoncé ne donne pas la réponse** : « dé équilibré », « pièce équilibrée » écartent d'office des propositions quand la question porte sur l'équilibre ; un tirage avec ou sans remise est toujours dit (« on le remet »), avec « au hasard ».
- **La correction ne contrôle pas la forme** : « 1/5 » est accepté pour 0,2. Une question sur l'écriture (décimale, fractionnaire, pourcentage) est un QCM.
- **Au CE1, toutes les graduations portent un nombre** ; lire entre deux nombres écrits relève du CE2 (K038).
- **Un angle de secteur ne ressemble pas à un angle droit** (95° refusé) ; un QCM n'a pas de proposition fausse « par convention » seulement.
- **Critère des données reprises (cartes, défis, super exercices)** : aucune série, aucun couple de même rôle (2 ou 3 données d'une même phrase, ligne de tableau ou calcul, comparés simplifiés et dans les deux ordres) ni aucune valeur dérivée ne permet de répondre à un exercice ou à un test ; les paires de petits entiers isolés ne comptent pas. **Jamais** de nombre écrit en lettres, de très grands nombres ni d'exemple artificiel pour esquiver la règle : les exemples restent naturels et calculables pour la classe (arbitrage 6 de la rédaction, `DECISIONS.md`).
- **`accepted`** : les réponses en toutes lettres plausibles (« 5 cagettes », « 55 de plus ») y figurent.

## Erreurs classiques à exploiter dans les distracteurs
- **lecture** : lire la graduation voisine ; prendre la hauteur d'une autre barre ; donner le total au lieu de la différence ; sur une courbe, lire l'abscisse à la place de l'ordonnée ;
- **effectifs, fréquences** : fréquence calculée sur l'effectif d'une autre modalité ; pourcentage sans le × 100 ; effectif total oublié ;
- **moyenne** : diviser par le nombre de valeurs différentes au lieu de l'effectif total (pondérée) ; moyenne des moyennes de groupes d'effectifs différents ; oublier une valeur ;
- **médiane** : série non rangée ; rang n/2 au lieu de (n + 1)/2 ; médiane prise pour la moyenne ou pour le milieu de l'étendue ;
- **étendue** : donner le maximum ; mal soustraire un négatif ;
- **quartiles, effectifs cumulés** : rang n/4 arrondi au-dessous ; Q1 pris au quart de l'étendue ; effectif cumulé confondu avec l'effectif ;
- **secteur** : fréquence × 100 au lieu de × 360 ;
- **probabilités** : issues non équiprobables comptées comme équiprobables (somme de deux dés) ; « a chances sur b » inversé ; probabilité supérieure à 1 ; contraire mal calculé ; P(A ∪ B) = P(A) + P(B) quand A et B ne sont pas incompatibles ; tirage sans remise traité avec remise ; « le dé se souvient » ; fréquence d'un petit échantillon prise pour la probabilité ;
- **présentation trompeuse** : rapport des hauteurs pris pour le rapport des valeurs sur un axe tronqué.

## Vérifications et réponse finale
Celles de la consigne de l'étape 5 : script `_travail\verif_lot_etape10_<lot>.py` (recalcul en Fraction de chaque réponse et distracteur ; lectures recalculées sur les valeurs des figures ; notations et vocabulaire par compétence ; plafond de 30 mots ; aucun couple repris d'un test), rejeu des saisies contre `Math_Edu_Application\supabase\functions\_shared\correction.ts` (justes plausibles, dont « 0,25 », « 25 % », « 2/8 », « 2, 4, 6 » quand c'est pertinent, et erreurs classiques), figures rendues et regardées à 360 px, et :
```
python "C:\Users\MARRE\Documents\Jarvis\Math Education\scripts\check_lot.py" --exercises <ton lot> [--figures <ton dossier>]
```
avec le Python du venv (`C:\Users\MARRE\Documents\Jarvis\Math Education\.venv\Scripts\python.exe`, `PYTHONIOENCODING=utf-8`). « Validation REUSSIE » attendu, sans avertissement sur tes identifiants à part l'absence de carte mentale. Rien sous `content\`, `scripts\` ni dans l'application ; aucun commit ; **n'arrête jamais un processus que tu n'as pas lancé** (aucun `taskkill`, `Stop-Process` ni `pkill` sur python ou node). Rapport complet dans `_travail\rapport_lot_etape10_<lot>.md` ; réponse finale en 10 lignes maximum.
