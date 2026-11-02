# Sprint en cours : C5, retours de Gauthier du 2 novembre 2026 (corrections rapides)

> Ouvert et codé le 2 novembre 2026. Bloc C (application). Plafond de ce fichier : 6 Ko. Règles : `.claude/rules/app.md`, skill `migration`. La liste complète des 25 retours du 2 novembre et leur sprint est dans `FEUILLE_DE_ROUTE.md` (bloc C, « Retours du 2 novembre »).

**But :** traiter tout de suite ce qui est rapide, et poser le plan des gros chantiers (parcours, graphe, identité visuelle, mise en relation).

## Fait le 2 novembre

- [x] Nom de famille demandé à l'inscription (email et Google), affiché et modifiable dans /profil ; migration **0035** : le nom affiché d'un professeur (« Marc B. ») suit son nom (TEST 249, 250).
- [x] Profil du professeur depuis /cours : la jointure `profiles!inner` vidait la liste des professeurs côté élève (RLS), la page du professeur renvoyait aussitôt à /cours ; lien ajouté aussi sur la ligne de créneau du téléphone.
- [x] Séance en direct : le professeur voit la carte mentale qu'il montre (avant : son titre seul).
- [x] Icône Android, écran de démarrage et notifications au logo Racine (petite icône blanche teintée du bleu, grand logo en couleur).
- [x] Parcours : l'explication de la lacune racine est repliée par défaut, « Voir l'explication » la déplie.
- [x] `$` visibles : explications d'erreur (test d'entrée, exercice, super exercice) et gras des cartes mentales (725 passages) passent par KaTeX ; aucun `$` non apparié dans le contenu.
- [x] « Ma progression » (/travail) mesurée sur la classe de l'élève, plus sur tout le programme CP à 3e.
- [x] Test d'entrée : quand le stockage du téléphone est plein, le cache du contenu cède la place à la sauvegarde du test (cause probable de la perte après la mise en veille).
- [x] Deux tests datés du 2 novembre 2026 en dur (créneaux du mode démonstration) rendus indépendants de la date.

## Reste à faire

- [ ] Gauthier : coller **0035** dans le SQL Editor, puis vérification en ligne et `ETAT.md`.
- [ ] Gauthier : réinstaller l'application Android (nouvelle icône) et refaire le test d'entrée avec pause, mise en veille et retour (test manuel n° 27).
- [ ] Clôture de C5 et ouverture de C6 (parcours), après les réponses aux questions ouvertes.

## Questions ouvertes pour Gauthier

Voir `DECISIONS.md`, « Questions ouvertes du 2 novembre ».

## Blocages

Aucun.
