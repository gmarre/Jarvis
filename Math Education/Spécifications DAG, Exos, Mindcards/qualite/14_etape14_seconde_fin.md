# Étape 14 : fin de la seconde (information chiffrée, statistiques, probabilités conditionnelles, Python)

> Sprint L3 du plan du lycée, 2 décembre 2026. Exercices, cartes mentales et cartes défi publiés le 2 décembre 2026 (publication n° 59, commit `271c726`, vérifiée en base) ; super exercices fusionnés le même jour, à publier. Travail de l'étape : `_travail/L3/`. Consignes : `_travail/L3/brief_*_etape14.md`.

## Ce qui est écrit

| | Nombre |
|---|---|
| Compétences (DAG) | 24 : E041, E042, E014, E015 ; K011, K014, K048 à K052 ; L014, L041 à L043 ; Q012 à Q020 (5 de lecture de Python, 4 d'algorithmes du programme) ; 50 arêtes, dont 19 vers le collège |
| Exercices | 144 (6 par compétence), 3 lots |
| Cartes mentales | 5 (MM-E-07, MM-K-05, MM-L-04, MM-Q-04, MM-Q-05 ; 48 « Voir autrement », 6 figures) |
| Cartes défi | 92 (D1 58, D2 34) ; L041, Q014 et Q016 à 3 cartes, toute carte de plus tranchait un exercice |
| Super exercices | 24 (S1 11, S2 13) |

Outillage neuf : figure `histogramme` (K049), barre des contraires tracée comme un trait (S̄, T̄, R̄), figure `arbre` en grand texte ; correction des préfixes « P_T(C) = » et « Card(A ∩ R) = » (`corriger` v35) ; notations `cardinal`, `python`, `boucle_for`, `boucle_while`, `aleatoire` au validateur ; code en ligne qui ne se coupe plus dans les cartes ; scripts `merge_dag.py --remplacer` et `merge_tests.py`.

## Taux de bloquants avant relecture

| Lot | Bloquants | Cause principale |
|---|---|---|
| Exercices R1 (information chiffrée, statistiques) | 15 % | 7 reprises d'ancêtres lointains (exercices, cartes, tests, description) |
| Exercices R2 (probabilités conditionnelles, histogramme) | 3,3 % | notation P_X(Y) sans « sachant » |
| Exercices R3 (Python) | 5,6 % | moyenne et concaténation hors chaîne, réponse d'un test d'ancêtre |
| Cartes MM-E-07, MM-K-05 | 0 % (relecture) | trois exemples à la forme du test, retirés par la contre-relecture du rédacteur |
| Carte MM-L-04 | 3 données reprises | spécificité 0,9, total 500, case 124 |
| Cartes MM-Q-04, MM-Q-05 | 4 bloquants | deux propriétés qui donnaient une clé par substitution, deux reprises |
| Défis D1 | 5,2 % | définition qui tranchait une descendante, doublon d'un défi d'ancêtre, test d'ancêtre refait |
| Défis D2 | 13,5 % | compteur, accumulateur, `def` : QCM Scratch des ancêtres tranchés |
| Super exercices S1 | 10 sur 11 | questions associées à la forme d'un item du test, reprises dans les correctifs |
| Super exercices S2 | 7 sur 13 | items du test posés tels quels, erreur type qui tombait juste, reprises |

**Aucune réponse fausse et aucun calcul faux** dans toute l'étape : 1 927 contrôles sur R3, 102 programmes de cartes et 631 contrôles de S2 exécutés en Python réel, plus de 2 000 saisies rejouées contre `correction.ts`. Les bloquants sont tous des réponses données ailleurs ou des données reprises.

## Leçons durables (passées dans les consignes de l'étape, à reprendre en étape 15)

1. **Les sources de reprise couvrent toute la chaîne des ancêtres**, pas seulement les prérequis directs : exercices, corrigés, tests et leurs réponses, descriptions, cartes et explications, défis, super exercices, JSON des figures (R1, 7 bloquants sur 9).
2. **Une opération n'entre que si la compétence ou un ancêtre l'enseigne en toutes lettres** (concaténation, moyenne, somme de deux chemins).
3. **Le tableau d'élimination d'une carte défi se fait contre les QCM et vrai/faux de tous les ancêtres**, programmes Scratch compris, et des descendantes (D2, 13,5 %) ; pas de doublon d'un défi d'ancêtre, même écrit en Python.
4. **Super exercices : chaque question, porteuse et associées, passe le contrôle de forme d'item.** Règle du chef de projet : reprendre le calcul central d'une compétence est permis si les données passent par une vraie étape de lecture du contexte, nombres et formulation différents du test ; c'est l'item tel quel si sa seule étape en plus a déjà été faite et affichée par une question précédente.
5. **Le contrôle des reprises se refait après chaque correctif**, remplaçants compris : en S1 et S2, plusieurs reprises venaient des correctifs eux-mêmes.
6. Une ligne « Erreur à éviter » ou l'illustration d'une propriété peut refaire une sous-tâche avec d'autres nombres ; un exemple résolu peut calculer la grandeur centrale quand c'est le seul calcul de la compétence (K011) ; une carte défi peut redire une règle de la carte mentale si elle ne tranche rien.

## Points laissés au bilan (hors lot, à reprendre dans une passe de dettes)

- Cartes défi publiées d'ancêtres qui tranchent des exercices de l'étape : FC-F073-01 (EX-E041-M-01), FC-H029-01 (EX-Q018-E-01), FC-Q009-04 (EX-Q020-E-02), cartes de fréquence (EX-Q019-E-01).
- Descriptions de Q015 et Q018 qui énoncent la règle d'un exercice d'entraînement (acceptées).
- Explication MM-Q-05-A04 un peu large ; échantillon de 1 550 élèves peu vraisemblable dans SX-Q020-01.
- Écarts de méthode des agents : quelques scripts de correctif écrits par heredoc ou chaîne PowerShell (sans regex, remplacements vérifiés) ; la règle reste : antislash par l'outil Write ou `chr(92)`.
