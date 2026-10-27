# Sprint en cours : C4, test d'entrée par domaine

> Ouvert le 26 octobre 2026. Bloc C (application), dernier sprint avant le bloc D. Plafond de ce fichier : 6 Ko. Règles : `.claude/rules/app.md`, skills `migration` et `deployer-fonction`. Décision de Gauthier du 26/10 dans `DECISIONS.md`.

**But :** situer l'élève domaine par domaine, en supposant qu'il sait, sans jamais le vexer avec une question trop facile ; les erreurs pendant les exercices font ensuite machine arrière dans le graphe (déjà en place, `lib/dag.ts`).

## Règles (exemple d'un élève de 6e)

- Classe et date de naissance confirmées au début du test (modifiables depuis /profil).
- Un domaine est testé s'il a une compétence entre deux classes sous celle de l'élève et sa classe (11 domaines au plus).
- Question 1 : la compétence la plus avancée du domaine en CM2 (classe d'en dessous ; pour un CP, sa classe ; à défaut, la plus proche au-dessus du plancher).
- Juste : question 2 en 6e, sur le même chemin (une compétence qui en dépend). Faux : question 2 en CM1, sur le même chemin (un prérequis). Jamais en dessous du CM1.
- Ce qui est en dessous d'une compétence réussie est acquis (niveau 4, comme aujourd'hui) ; en dessous d'une compétence ratée, supposé acquis aussi ; la compétence ratée est le point de départ du domaine.
- 11 à 22 questions ; pause et reprise (état gardé sur l'appareil, réponses déjà au serveur).

## Reste à faire

- [x] Moteur `lib/placement.ts` réécrit (`deduireAcquises`), testé sur les 9 classes et 3 façons de répondre ; lycée ramené à la 3e tant que le contenu s'arrête là.
- [x] Écran du test : accueil (classe, date de naissance, lien vers /profil), « Domaine k / N », bouton « Pause » visible sur téléphone, reprise depuis l'appareil ; e2e ajouté.
- [ ] Serveur : migration 0033 réécrite après la revue (`_travail/revue_test_entree_C4.md`, 11 problèmes) : session de test à classe figée (`commencer_positionnement`), acquis calculé par le serveur (`terminer_positionnement`, deux réponses par domaine dans la fenêtre, jamais une ratée ni ce qui en dépend, tout le dessous d'un domaine testé), compétences supposées marquées `suppose` et sans contrôle programmé ; écran qui attend le serveur avant le résultat, exercice jamais vu, reprise datée ; TEST 238 à 246. Reste : seconde relecture, puis collage de 0033.
- [ ] Mode démonstration, tests e2e, test manuel ; revue indépendante du moteur.

## Questions ouvertes pour Gauthier

Aucune (tranchées le 26/10).

## Blocages

Aucun.
