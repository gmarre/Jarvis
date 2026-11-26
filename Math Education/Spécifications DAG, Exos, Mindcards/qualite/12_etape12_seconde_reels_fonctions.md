# Étape 12 : pilote du lycée, seconde (réels, intervalles, inégalités, fonctions)

> Sprint L1 du plan du lycée (`pilotage/PLAN_LYCEE.md` §6), du 25 au 26 novembre 2026. Publié le 26 novembre 2026 (commit `2241601`). Travail de l'étape : `_travail/L1/` (archivé dans `_travail/archive/L1/`).

## Ce qui est en ligne

| | Nombre |
|---|---|
| Compétences (DAG) | 34 : A041 à A046, F032 à F035, F058, F072 à F075, J011 à J013, J018, J019, J030, J031, J046 à J057 ; 80 arêtes, dont 25 vers le collège |
| Exercices | 204 (6 par compétence : 2 D, 2 E, 2 M), 4 lots |
| Cartes mentales | 7 (261 idées, 65 « Voir autrement », 25 figures) |
| Cartes défi | 163 |
| Super exercices | 34 (un par compétence, porteuse aux 7/11 en général) |

Outillage neuf (L0a) : courbes `inverse`, `racine`, `cube`, `lisse` dans `repere`, `tableau_variations`, `tableau_signes`, intervalles et réels sur `droite_graduee`, `grand_texte` ; notations de seconde au validateur (`NOTATIONS_LYCEE` scindé).

## Taux de bloquants avant relecture

| Lot | Bloquants | Cause principale |
|---|---|---|
| Exercices R1 (réels, intervalles) | 7,4 % | items du test de positionnement donnés par un corrigé ou une démonstration |
| Exercices R2 (inégalités, signes) | 0 % | |
| Exercices R3 (fonctions, variations) | 1,9 % | un point du test (f(−3) = 2) |
| Exercices R4 (fonctions de référence) | 2,1 % | ordre de démonstration à deux solutions |
| Cartes L1a (5 cartes) | 2,2 % | ensemble vide mal dit, reprise d'un vrai/faux |
| Cartes L1b (2 cartes) | 4,9 % | « le maximum change », colonnes d'un tableau |
| Défis R1 et R2 | 9,8 % | cartes qui tranchaient un QCM par élimination ou par la règle centrale |
| Défis R3 et R4 | 16,7 % | idem |
| Super exercices R1 et R2 | 17,6 % | petit entier qui reprenait un test (84/7), écritures justes refusées (62,5 %, × 1,1) |
| Super exercices R3 et R4 | 17,6 % | reprises d'un super exercice publié, ensemble vide impossible à taper |

**Aucune réponse fausse** n'a été trouvée dans tout le pilote. Les bloquants sont tous des réponses données ailleurs ou des saisies justes refusées.

## Corrections transverses

- **« croissante »** (audit, `_travail/L1/croissante/rapport.md`) : le programme ne la définit pas ; règle retenue pour le lycée : sens large, « strictement » dès qu'on en tire une inégalité stricte, une unicité, une équivalence ; 21 exercices, 3 cartes, 10 fiches corrigés.
- **Tests de A042 et A043** réécrits avant publication ; « 1/3 n'est pas décimal » rendu à EX-A043-M-01.

## Leçons durables (dans `.claude/rules/contenu.md`, « leçons de l'étape 12 »)

1. Un item du test peut être une affirmation, un point ou se déduire d'un cas général : il n'est jamais donné ailleurs.
2. Réponse unique imposée par l'énoncé ; pas de bonne conclusion à raison fausse en découverte ; propositions de QCM en texte seul.
3. Cartes défi : relire toutes les cartes d'une compétence contre chacun de ses QCM ; une compétence peut rester sans carte sur sa règle centrale.
4. Super exercices : contrôle des reprises sans seuil sur les petits entiers ; chaque réponse tapée rejouée dans toutes les écritures apprises dans la chaîne.

## Pour le bilan avec Gauthier (dettes ouvertes)

- **Volume** : passer de 6 à 12 exercices par compétence (règle du collège) maintenant que la chaîne tient.
- **√2 irrationnel** n'est évalué par aucun exercice : MM-A-10 en donne les étapes dans l'ordre ; retirer l'ordre de la carte ou écrire un exercice d'une autre forme.
- **Application** : `correction.ts` refuse « Ø » et une fraction suivie d'une unité ; le clavier n'a pas de touche ∅ ; pas de QCM à figures ; `merge_dag.py --mindmaps` ne remplace pas une carte (option `--remplacer` à écrire) ; `figures.py` : une droite y = k masque l'étiquette de k.
- **DAG** : A044 moins difficile que son prérequis A043 (anomalie de coordination) ; F035 pas prérequis de F032.
- **Démonstration** : le chargement du mode démonstration dépasse 5 s sur machine chargée depuis la seconde.
