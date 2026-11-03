# Sprint en cours : C8, recherche, filtres des cartes, fiches imprimables

> Ouvert le 3 novembre 2026. Bloc C (application). Plafond de ce fichier : 6 Ko. Règles : `.claude/rules/app.md`. Retours d'origine : n° 4, 12, 22 de `FEUILLE_DE_ROUTE.md`.

**But :** l'élève retrouve en quelques lettres ce qu'il doit réviser pour une compétence (cours, cartes défi, exercices), filtre ses cartes mémoire, et imprime une fiche de chapitre toute prête.

**Décisions d'ouverture (Gauthier, 3 novembre) :** C8 avant C9 ; sur la fiche, chaque carte défi s'imprime avec sa question et sa réponse côte à côte.

## Cases

- [x] **Moteur de recherche** `lib/recherche.ts` (pur, testé) sur le contenu déjà sur l'appareil : compétences (libellé, description), cartes mentales (titre, texte), cartes défi (question, réponse) ; sans accents ni majuscules, formules comprises (« pythagore », « 3/4 », « fraction »).
- [x] **Écran /recherche**, ouvert par une loupe dans l'en-tête de chaque écran élève : une ligne par compétence trouvée avec ses actions (cartes défi, carte mentale, exercices), puis les cartes mentales et les cartes défi.
- [x] **/cartes : filtres** par domaine (pastilles) et loupe sur les titres et les compétences des cartes.
- [x] **Fiche de chapitre** `/cartes/:id/fiche` : la carte mentale en plan, puis ses cartes défi, question et réponse côte à côte ; mise en page A4 ; bouton « Imprimer ou enregistrer en PDF » (navigateur).
- [x] **Impression sur Android** : module natif `ImpressionPlugin` (impression Android, « Enregistrer au format PDF » compris), compilé ; à essayer sur le téléphone.
- [x] Tests (560 unitaires, 18 parcours e2e), tests manuels n° 31 (web) et 32 (téléphone).
- [ ] Gauthier essaie sur le web (n° 31) ; ses retours ferment le sprint.

## Questions ouvertes pour Gauthier

Aucune.

## Blocages

Aucun. En attente côté Gauthier, sans bloquer : réinstallation Android et tests manuels sur téléphone (n° 25 à 29, n° 30 côté téléphone, avec le deuxième aller-retour du graphe).
