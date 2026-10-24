# Super exercices de l'étape 10 (statistiques et probabilités)

La consigne générale est `Spécifications DAG, Exos, Mindcards\modeles_agents\consigne_super.md` : lis-la en entier, elle s'applique telle quelle. Ce brief ajoute le découpage et les règles propres à ces compétences.

## Les lots (un super exercice par compétence porteuse)
| Lot | Porteuses | Classes | Fichier |
|---|---|---|---|
| S10a | K036, K037, K038, K039, K040, K041, K042 | CE1 à 6e | `_travail\super_S10a.json` |
| S10b | K003, K004, K005, K012, K043, K044 | 5e, 4e | `_travail\super_S10b.json` |
| S10c | K006, K009, K045, K046, K047, K008, K013 | 4e, 3e | `_travail\super_S10c.json` |
| S10d | L001, L036, L010, L016, L006, L037, L002 | CM1 à 5e | `_travail\super_S10d.json` |
| S10e | L038, L004, L003, L039, L040, L008, L024 | 5e à 3e | `_travail\super_S10e.json` |

Identifiants : `SX-<porteuse>-01`. Figures dans `_travail\figures_super_<lot>\` (format de `content\figures\`, rendues par `scripts\figures.py`).

## À lire en plus de la consigne générale
- `modeles_agents\archive\consigne_super_etape9.md` et `modeles_agents\archive\consigne_super_etape8.md` : leurs règles (chaîne de la porteuse, question porteuse la mieux payée, une question qui précède la porteuse ne lui donne ni son modèle ni sa valeur, couples non repris, saisies rejouées) valent ici.
- `_travail\brief_etape10.md` en entier : règles propres (produire, tracer, simuler jamais à l'écran ; lectures sur la demi-graduation ; valeur cherchée jamais écrite sur la figure ; médiane et quartiles ; pas de règle du produit ; vocabulaire par compétence et par classe ; saisie), erreurs classiques.
- `_travail\brief_relecture_etape10.md` : ce que la relecture contrôle.
- `_travail\etape10_dag_KL.md` (descriptions, figures, saisie) et les générateurs de `scripts\figures.py` (`_diagramme_barres`, `_diagramme_circulaire`, `_arbre`, `_boite_moustaches`, `_repere`).

## Règles propres
- **Toutes les compétences des questions sont dans la chaîne de la porteuse** (remonte `content\dag\K.json` et `L.json`) : pas de moyenne sous une porteuse de cycle 3, pas de probabilité en nombre avant L006, pas de simplification de fraction avant C007.
- **La question qui porte la compétence vaut le plus de points**, et ne dépend jamais d'un résultat non redonné.
- **Énoncé long et réaliste** : relevés météo, notes d'une classe, sondage, ventes d'une boulangerie, temps de course, jeu de hasard d'une kermesse. Une ou deux données inutiles. Diagrammes avec titres d'axes et pas lisibles ; toute valeur lue sur la demi-graduation.
- **Aucune série ni aucun couple de données repris** d'un exercice, d'un test de validation, d'une carte mentale ou d'une carte défi des compétences mobilisées, valeurs dérivées comprises.
- **Rejoue les saisies contre la vraie `Math_Edu_Application\supabase\functions\_shared\correction.ts`** (identifiant `SX-…#q1`) : écritures justes plausibles (« 0,25 », « 2/8 », « 25 % », « 2, 4, 6 », « 135° », arrondi dans la tolérance) acceptées, erreurs classiques refusées.
- N'arrête jamais un processus que tu n'as pas lancé.

## Ta réponse finale
8 lignes maximum, comme dit la consigne générale.
