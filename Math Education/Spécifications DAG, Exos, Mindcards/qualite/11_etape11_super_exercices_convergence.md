## Étape 11 : 150 super exercices de convergence, CP à 3e (25 octobre 2026)

Décision de Gauthier (24/10) : les super exercices notent l'élève et situent son niveau, il en faut beaucoup. Objectif tenu : **chaque case (classe, domaine) qui a des compétences a au moins 5 super exercices comptés par domaine porteur** (77 cases ; 126 manquaient), plus 24 de fin de cycle (CM2, 6e) et façon brevet (3e). Total : 328 → **478**. Chaque nouveau super exercice mêle 3 domaines (3 en ont 4), sauf au CP (A002 : la chaîne n'offre que la numération). Aucune relecture humaine pendant l'étape (Gauthier) : tout est `relu_agent`, la recette de Marius reste due.

Circuit : 4 rédacteurs et 4 relecteurs indépendants, gardés d'un bout à l'autre ; chaque relecteur a livré sa copie corrigée, seule fusionnée. Pilote de 8 d'abord (S11P), puis 17 lots.

| Lot | Contenu | Super exercices | Bloquants | Importants | Mineurs |
|---|---|---|---|---|---|
| S11P | pilote, CE2 à 3e | 8 | 1 | 5 | 3 |
| S11c2a | CP, CE1 | 9 | 0 | 7 | 5 |
| S11c2b | CE1, CE2 | 9 | 1 | 4 | 6 |
| S11c2c | CE2 | 9 | 0 | 5 | 2 |
| S11c3a | CM1 | 10 | 0 | 4 | 4 |
| S11c3b | CM1, CM2 | 10 | 1 | 10 | 5 |
| S11c3c | CM2 | 9 | 0 | 11 | 3 |
| S11c3d | CM2 | 5 | 0 | 2 | 1 |
| S11c3e | CM2, 6e | 9 | 0 | 1 | 6 |
| S11c3f | 6e | 9 | 0 | 7 | 7 |
| S11c3g | CM2 (fin de cycle), 6e | 9 | 0 | 2 | 5 |
| S11c3h | fin de cycle CM2, 6e | 9 | 0 | 6 | 2 |
| S11c3i | CM2 | 4 | 0 | 2 | 4 |
| S11c4a | 5e, 4e | 9 | 0 | 2 | 7 |
| S11c4b | 4e, 3e | 8 | 0 | 4 | 7 |
| S11c4c | 3e | 8 | 0 | 3 | 3 |
| S11c4d | 3e | 8 | 0 | 3 | 11 |
| S11c4e | 3e brevet | 8 | 0 | 8 | 6 |
| **Total** | | **150** | **3 (2,0 %)** | **86** | **87** |

Les 3 bloquants : longueur du brevet fixée après la rédaction (S11P) ; proposition de QCM restée sur une ancienne donnée après un changement de chiffres (S11c2b) ; porteuse qui dépendait d'un comptage non redonné (S11c3b). **Aucune réponse fausse** dans les 150.

### Changements de règles (validateur et consigne)
- `validate_content.py` : un super exercice peut puiser compétences et notations dans une classe strictement antérieure ; sa porteuse garde alors la moitié des points ; 4 domaines au plus. Sans cette ouverture, les porteuses de numération et de calcul du CP au CM2 ne touchent qu'un ou deux domaines.
- Plusieurs super exercices par porteuse (jusqu'à 6 : D016, C031, B040…) : `epreuveDe` n'en demande qu'un réussi, rien à changer dans l'application.

### Leçons (62, dans `modeles_agents/consigne_super_etape11.md`)
Les importants viennent surtout de trois familles, à vérifier par script plutôt qu'à l'œil :
1. **Réponse donnée ailleurs** : présupposé, proposition ou indice qui écrit la réponse d'une autre question, nom d'objet ou nombre en lettres, réponse affichée telle quelle, erreur type qui tombe juste (reste égal au quotient, ligne voisine, moyenne égale à la médiane), piège annoncé qui ne mord pas.
2. **Reprise entre super exercices d'une même porteuse** : situation, phrase de cadre, piège ou gabarit de question finale (5 « monnaie rendue » sur D017, buvette de SX-E001-01). Avec 4 à 6 super exercices par compétence, c'est le risque principal de l'étape.
3. **Convergence de façade** : domaine associé sans donnée commune, question de lecture à 1 point sans réemploi.

Restes notés, non corrigés : J042-02 garde l'enchaînement de SX-J042-01 (aucune finale sûre trouvée) ; SX-C032-01 (antérieur) accepte encore « 3 + 1/3 » alors que la forme est imposée ; quelques questions intermédiaires reprennent un gabarit publié (A027-03 q4, B058-03 q3, P020-02 q4, C031-04 finale proche de C031-01).
