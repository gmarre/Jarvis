## Étape 10 : statistiques et probabilités, CE1 à 3e (24 octobre 2026)

34 compétences (domaines K « Statistiques », 20, et L « Probabilités », 14,
créés), du CE1 à la 3e, dont les nœuds de lecture de tableaux et de courbes du
cycle 3, raccordés à J036 et J040. Tout a été rédigé puis relu par un agent
indépendant, qui a livré sa copie corrigée :

| Contenu | Nombre | Bloquants |
|---|---|---|
| Exercices (R1 à R7) | 204 | 17 (8,3 %) |
| Cartes mentales (MM-K-01 à MM-K-04, MM-L-01 à MM-L-03) | 7 (≈ 400 lignes) | 1 |
| Cartes défi (D10a à D10c) | 188 | 5 (2,7 %) |
| Super exercices (S10a à S10e) | 34 | 7 super exercices sur 34, 10 défauts |

| Lot d'exercices | Exercices | Bloquants | Cause principale |
|---|---|---|---|
| R1 (lecture, CE1 à CM1) | 30 | 1 | graduations sans nombre au CE1 |
| R2 (hasard, diagramme circulaire, CM1, CM2) | 30 | 0 | |
| R3 (6e, 5e) | 30 | 3 | couples repris, forme décimale non contrôlée, simplification hors chaîne |
| R4 (statistiques de 5e) | 30 | 6 | effectifs repris une fois simplifiés, secteur de 95° pris pour un angle droit |
| R5 (statistiques de 4e) | 30 | 1 | étendue reprise |
| R6 (probabilités de 4e) | 24 | 3 | données reprises d'un test ou d'un autre exercice |
| R7 (3e) | 30 | 3 | courbes de fréquences impossibles à obtenir par de vrais lancers |

| Lot de super exercices | Super exercices | Avec bloquant | Cause |
|---|---|---|---|
| S10a (lecture, CE1 à 6e) | 7 | 1 | barre reprise d'une carte défi ; lecture nécessaire à la porteuse non redonnée |
| S10b (5e, 4e) | 6 | 2 | angle droit hors chaîne ; « 42 oeufs » et « × 1,3 » refusés |
| S10c (4e, 3e) | 7 | 1 | cumuls repris d'un exercice |
| S10d (hasard, CM1 à 5e) | 7 | 0 | |
| S10e (probabilités, 5e à 3e) | 7 | 3 | simplification hors chaîne ; question qui donnait ou refaisait la porteuse |

Aucun résultat final faux dans tout le contenu de l'étape : tous les
bloquants sont des données reprises, des opérations hors chaîne, des
saisies refusées ou des questions qui livraient la réponse.

### Ce que l'étape a appris

1. **Les données reprises restent la première cause** (11 des 17 bloquants
   d'exercices), mais elles se cachent : effectifs identiques une fois
   rapportés au total et simplifiés (7/28 = 5/20), même somme et même nombre
   de valeurs pour deux moyennes, mêmes extrêmes pour deux étendues, même
   nombre d'issues (2 × 3 et 3 × 2). Le contrôle compare les valeurs
   dérivées, pas seulement les nombres écrits.
2. **Le critère juste est « une donnée qui permet de répondre »**, pas « une
   paire de nombres en commun ». Appliqué trop largement par les scripts des
   rédacteurs de cartes, il a produit des nombres écrits en lettres, des
   boules numérotées de 78 à 85, MISSISSIPPI, des expériences à 64 issues :
   les relecteurs ont tout ramené à des exemples de la classe. La règle est
   écrite dans `DECISIONS.md` (arbitrage 6 de la rédaction).
3. **Une courbe de fréquences vient de vrais lancers** : nombre de succès
   entier, croissant, qui augmente au plus du nombre de lancers ajoutés.
4. **La correction ne contrôle pas la forme d'écriture** : « 1/5 » est
   accepté pour 0,2. Une question sur l'écriture (décimale, fraction,
   pourcentage) est un QCM.
5. **Une simplification de fraction n'existe pas avant la 4e (C007)** : trois
   bloquants (L038, L037, L003), dans les exercices, les défis et les super
   exercices. On écrit la fraction telle quelle, ou on la compare par
   multiplication.
6. **Une carte défi ne tranche pas un QCM par élimination** : deux cartes qui
   écartent chacune une mauvaise proposition laissent la bonne seule (D10b,
   comme D9b). Les règles centrales de dix compétences restent aux cartes
   mentales.
7. **Une question qui précède la porteuse ne la donne pas** : ni sa valeur
   par complément (L039), ni son calcul refait (L024), ni une lecture
   nécessaire non redonnée (K038).
8. **L'énoncé ne donne pas la réponse** : « dé équilibré » ou « pièce
   équilibrée » dans le contexte d'une question sur l'équilibre ; tirage
   avec ou sans remise et « au hasard » toujours dits.

### Contrôles et outillage

- `figures.py` : `diagramme_barres` (barres, bâtons, barre cherchée ou
  masquée, axe tronqué `trompeur` réservé à K043), `diagramme_circulaire`,
  `arbre` (1 à 3 épreuves, texte alternatif sans nombre d'issues, marge qui
  suit le nom le plus long), `boite_moustaches` ; 643 figures anciennes
  identiques.
- `validate_content.py` : vocabulaire des statistiques et des probabilités
  par classe et par nœud (« médiane » à deux sources, K006 ou G053 ; Ω
  jamais) ; un tableau `$$…$$` compte pour un mot.
- `correction.ts` : « 2, 4, 6 » et « 1,2,3 » lus comme des listes dans la
  forme `solutions`.
- `supabase/tests/comparer-correction.mjs` : compare la correction en ligne au
  code local, saisie par saisie, sur un compte temporaire non élève qui
  n'écrit rien.
- DAG : J036 ← K039, J040 ← K040, G061 ← G053, L036 ← A011.
- Tests de l'application : sur cette machine (7,3 Go), `npm test` manque de
  mémoire quand elle est chargée ; `npx vitest run --maxWorkers=1` passe.

### Ce qui reste ouvert

- Recette de Marius dans `/recette`, dont SX-K043-01#q3 (règle proche de
  EX-K043-D-02, laissée à son jugement).
- La correction ne lit pas « 68 pour cent » comme « 68 % » : rattrapé par
  `accepted` là où c'était utile.
- Option de couleur par secteur de `diagramme_circulaire` (roues nommées en
  attendant).
