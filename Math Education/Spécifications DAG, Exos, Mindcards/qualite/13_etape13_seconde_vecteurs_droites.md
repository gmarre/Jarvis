# Étape 13 : seconde, suite (arithmétique, calcul, vecteurs, droites)

> Sprint L2 du plan du lycée, du 26 novembre au 1er décembre 2026. Publié le 1er décembre 2026 (commit `2314e40`, vérifié en base). Travail de l'étape : `_travail/archive/L2/`. Consignes devenues modèles : `modeles_agents/consigne_*_etape13.md`.

## Ce qui est en ligne

| | Nombre |
|---|---|
| Compétences (DAG) | 29 : A047 à A050 ; H004 à H011, H021 à H029 (premier chapitre du domaine H) ; F028, F076 à F082 ; 56 arêtes, dont 20 vers le collège, puis F024 prérequis de H026 et H027 (`d658561`) |
| Exercices | 174 (6 par compétence), 4 lots |
| Cartes mentales | 6 (MM-A-11, MM-H-01 à MM-H-03, MM-F-10, MM-F-11 ; 57 « Voir autrement », 13 figures) |
| Cartes défi | 104 (D1 58, D2 46) |
| Super exercices | 29 (un par porteuse, S1 16, S2 13) |

Outillage neuf : figures `repere` à vecteurs et droite x = c, notations norme et déterminant au validateur, « Ø » lu comme ∅ et touche ∅ au clavier (`corriger` v31), « Voir autrement » jusqu'à 12 explications par partie.

## Taux de bloquants avant relecture

| Lot | Bloquants | Cause principale |
|---|---|---|
| Exercices R1 (arithmétique) | 4,2 % | démonstration demandée écrite dans la description de la compétence |
| Exercices R2 (calcul) | 12,5 % | trois données reprises, deux saisies justes refusées, un mot hors chaîne |
| Exercices R3 (coordonnées, vecteurs) | 5,6 % | item du test repris coordonnée par coordonnée, figure dont la lecture conclut |
| Exercices R4 (démonstrations, droites) | 7,1 % | figure qui tranche un QCM, exercice de 3e refait, carte défi d'un prérequis qui écrit la réponse |
| Cartes, idées (4 lots) | 1,7 % à 18,9 % | couples au miroir près, vecteurs calculés par un corrigé |
| Cartes, « Voir autrement » (4 lots) | 5,9 % à 80 % | exemple qui reprend un exercice ; ligne « Erreur » qui écarte une proposition de QCM |
| Défis D1 | 7,1 % | carte qui tranchait un exercice d'un autre lot, « pourquoi » qui posait la règle |
| Défis D2 | 2,3 % | « pourquoi » qui posait la formule du milieu |
| Super exercices S1 | 31,25 % | exemples des descriptions repris, prérequis directs non lus, réponse de même valeur qu'un exercice |
| Super exercices S2 | 15,4 % | réponse d'un exercice d'une associée (0,06 et 6 %), carré écrit dans une carte du collège |

**Aucune réponse fausse et aucun calcul faux** dans toute l'étape. Les bloquants sont des réponses données ailleurs (description, test, figure, autre carte) ou des données reprises, plus deux saisies justes refusées (R2). Les cartes défi passent de 9,8 % et 16,7 % au pilote à 7,1 % et 2,3 % : la relecture de toutes les cartes d'une compétence contre ses QCM tient.

## Corrections transverses, avant publication

- **Tests de positionnement de 9 compétences réécrits** (A047, H021, H022, H023, H008, H009 `f950352` ; F077, F082, H011 `f388222`) : un item se déduisait de la description affichée.
- EX-H025-D-02 en réponse tapée (le QCM se décidait par les signes) ; EX-H026-M-02 sans la justification de Hugo ; FC-H021-02 passe à −12u⃗.
- Arbitrages du CP (DECISIONS du 30/11 et du 1/12) : finale de SX-F028-01 gardée ; super exercices dont les associées partagent leurs données entre elles gardés (leçon 7 de l'étape 11).

## Leçons durables (dans `.claude/rules/contenu.md`, « leçons de l'étape 13 »)

1. **Les descriptions de compétences sont des sources**, exemples chiffrés compris, comme celles des prérequis directs ; aucun item du test ne se déduit de la description affichée.
2. **Données comparées au signe et au miroir près** : couples, vecteurs, équations de droites à un facteur près, valeurs dérivées (x² = k, triplets pythagoriciens à tout facteur, puissances négatives, unités au facteur 10). Le contrôle se fait par script sur tout le contenu publié.
3. Une réponse égale à celle d'un exercice d'une compétence associée se change, même avec d'autres données.
4. Une question qui garde la forme d'un item du test change de sous-tâche, pas seulement de nombres.
5. « Voir autrement » : l'exemple d'une explication ne reprend jamais un exercice de la carte ; une ligne « Erreur » n'écarte jamais une proposition de QCM.

## Pour le bilan avec Gauthier (dettes ouvertes)

- **Volume** : 6 exercices par compétence au lycée, comme au pilote (passage à 12 encore à décider).
- **Variété des super exercices** : à surveiller dès qu'une porteuse en reçoit plusieurs (E013 et le trio E-H-P revenaient trop souvent avant la relecture de S2).
- Le seuil de 5 % de bloquants est dépassé par les super exercices et les explications des cartes : leçons passées aux consignes entre les lots, à reprendre dans les modèles de l'étape suivante.
