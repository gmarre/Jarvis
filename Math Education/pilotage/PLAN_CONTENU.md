# Plan du contenu : exercices, pédagogies, annales, devoirs blancs

> Validé par Gauthier le 10 novembre 2026 (« ok pour tout »), avec les 22 recommandations du chef de projet. Cible : **le brevet de juin 2027**, on adaptera ensuite. Ce fichier sert à suivre l'avancement : une case cochée = fait et vérifié. La date est celle où la case a été cochée.

## Décisions du 10 novembre (rappel)

| # | Sujet | Décision |
|---|---|---|
| 1 | Calendrier | On vise le brevet de juin 2027 : la 3e et les annales passent avant la 5e |
| 2 | Lot pilote A10 | Mis en ligne |
| 3 | Ordre A10 | 3e d'abord (brevet), puis le reste de la 6e, la 4e, la 5e |
| 4 | Primaire | 12 exercices par compétence aussi, après le collège |
| 5 | Relecture de Gauthier | 10 exercices tirés au hasard par lot |
| 6 | Méthodes | Les 9 valeurs : mots, concret, image, barres, exemple résolu, variation, plusieurs méthodes, « Cherche d'abord », « Je vérifie seul » |
| 7 | Origine des méthodes | Pas dans la leçon ; plus tard dans une aide pour les parents |
| 8 | Densité de « Voir autrement » | Une idée sur deux, 10 au plus par leçon (environ 450) |
| 9 | Figure en barres (Singapour) | Codée avant le pilote |
| 10 | « Cherche d'abord » dans Go | Servi avant la leçon, après le pilote |
| 11 | Séances mélangées dans Go | Oui, plus tard |
| 12 | Étiquette du pilote | Les exercices existants ; les nouveaux viennent d'A10 |
| 13 | Sujets officiels | Sujets « type » d'abord. **11/11 : lettre réputée acceptée, les annales sont reprises et transformées en examens blancs 2027** |
| 14 | Format | Format 2027 ; annales 2018 à 2026 = banque d'exercices |
| 15 | Niveaux | Un sujet ne change pas les niveaux, il donne un bilan par compétence |
| 16 | Scratch | Un petit domaine « pensée informatique » |
| 17 | Notions qui sortent du programme | **Vérifié le 10 novembre** : le nouveau programme de 3e n'entre en vigueur qu'à la rentrée 2028, donc les brevets 2027 et 2028 portent sur l'ancien programme (2015). Les sujets « type brevet 2027 » gardent homothétie, triangles semblables, latitude et longitude |
| 18 | Variantes | Par exercice, assemblées en sujets |
| 19 | Note en épreuve | Points corrigés par Racine, et à part les points auto-évalués ; « la rédaction n'est pas notée » |
| 20 | Devoirs blancs | Un par chapitre, après A10 6e et avant la banque d'annales |
| 21 | Mentorat | Après le contenu |
| 22 | Taille du texte | 14 px au moins, sauf les petites étiquettes des graphiques |

## Phase 1 : maintenant

### A10, exercices (cible : 12 par compétence, 4 par niveau)

| Classe | Compétences | À écrire | Avancement |
|---|---|---|---|
| 3e | 43 | 258 | **258 en ligne (11/11)** |
| 6e | 28 | 125 (42 déjà faits) | **167 en ligne (11/11), 6e complète** |
| 4e | 54 | 324 | **324 en ligne (11/11), 4e complète** |
| 5e | 75 | 450 | **450 en ligne (12/11), 5e complète** |
| Primaire (CP à CM2) | 131 | 771 | après le collège |

- [x] Lot pilote (6e, proportionnalité, 42 exercices) mis en ligne (10/11 ; correction en ligne identique au code sur tout le domaine E)
- [x] Consigne du rédacteur complétée avec les leçons du lot pilote (`_travail/A10_3e/consigne_redacteur.md`)
- [x] 3e, lots par domaine (rédaction, relecture, contre-relecture, fusion, mise en ligne) : 11/11, lots A, G1, G2 en ligne (bloquants avant relecture 7,1 %, 2,8 %, 10 % ; leçons 14 à 20 ajoutées à la consigne)
  - [x] Lot F, algèbre (7 compétences, 42 exercices) : relu (2,4 % d'erreurs avant relecture), en ligne le 10/11
  - [x] Lot J, fonctions (9 compétences, 54 exercices) : relu (0 %), en ligne le 10/11
  - [x] Lot mixte (B023, C008, E013, K008, K013, K047, L008, L024, P038 ; 54 exercices) : relu (3,7 %), en ligne le 10/11
  - [ ] Lot A, numération (7 compétences, 42 exercices) : rédaction en cours
  - [ ] Lot G1, géométrie (G042, G043, G062 à G065 ; 36 exercices) : rédaction en cours
  - [ ] Lot G2, géométrie (G066, G067, G074 à G076 ; 30 exercices) : rédaction en cours
- [x] Taux d'erreur avant relecture sous 5 % (11,9 % au lot pilote ; 2,4 %, 0 % et 3,7 % aux lots F, J, mixte)
- [ ] Relecture de Gauthier : 10 exercices par lot (essai n° 49 de `TESTS_MANUELS.md`)

### A7, A8, pédagogies (« Voir autrement »)

- [x] Schémas, validateur, publication, fusion (`merge_autrement.py`)
- [x] Migration 0044 écrite, testée, collée par Gauthier (11/11)
- [x] Figure en barres (méthode de Singapour)
- [x] Verso « Voir autrement » dans les cartes de la leçon (10/11 : deux colonnes sur ordinateur, « La règle » et « Autrement » au téléphone, « Cherche d'abord » en tête de partie ; visible dès que le contenu existe)
- [x] Pilote Fractions écrit, relu (5,8 % d'explications bloquantes avant relecture, toutes corrigées), fusionné : 51 explications sur les 6 cartes du domaine C, 47 exercices et 35 cartes défi étiquetés
- [x] Pilote visible en ligne (11/11 : 0044 collée, publié ; essai n° 47)

### A12, annales

- [x] Lettre au ministère prête (`_travail/A12_annales/lettre_ministere.md`) ; réputée acceptée le 11/11 (plus bloquante)
- [x] Notions qui sortent du programme : vérifiées (décision 17 ci-dessus)
- [x] Format « sujet » au format 2027 (automatismes puis problèmes)
- [x] Code des annales (avancé de la phase 2) : migration 0045, fonction `rendre-sujet`, chaîne du contenu, figure planisphère, écrans /annales et /sujet (épreuve chronométrée, mode guidé, corrigé, auto-évaluation, bilan), raccourci du Cartable dès la 3e
- [x] 4 sujets « type brevet » d'après 2018, relus (3,3 % de questions bloquantes avant relecture), dans le contenu
- [x] Annales visibles en ligne (11/11 : 0045 collée, 6 sujets publiés ; essai n° 48)

## Phase 2 : ensuite

- [x] A10 : reste de la 6e (11/11 : lots P, G, mixte ; 2,4 %, 0 %, 0 % de bloquants avant relecture ; en ligne)
- [x] A10 : 4e (11/11 : 7 lots C, F, G, AJ, BP, E, KL ; 4,2 %, 4,2 %, 4,2 %, 2,4 %, 2,1 %, 0 %, 0 % de bloquants avant relecture ; en ligne, 28 136 saisies identiques en ligne)
- [x] A10 : 5e (12/11 : 10 lots A1, A2, B, CL, E, F, G1, G2, JK, P ; bloquants avant relecture 5,6 %, 0 %, 9,3 %, 0 %, 2,4 %, 4,2 %, 4,2 %, 4,2 %, 1,7 %, 4,8 % ; A1 et B au-dessus du seuil, leçons 43 à 52 ajoutées à la consigne ; 11 petits problèmes repris après coup (leçon 48) ; en ligne, 32 980 saisies identiques)
- [x] A12, code : fait en phase 1 (voir plus haut)
- [x] A12 : domaine « pensée informatique » (Scratch) (13/11 : domaine Q « Programmation », 11 compétences du CM1 à la 3e, 132 exercices relus, 3 cartes mentales, figure `scratch` ; en ligne après le collage de 0046 ; cartes défi et super exercices Q plus tard)
- [x] A12 : 10 sujets « type brevet » au format 2027 (11/11 : 8 tirés d'annales 2019 à 2026, relus, 1,6 % et 0 % de questions bloquantes avant relecture, en ligne)
- [x] A12 : variantes par exercice (14/11 : D5 codée, sujets assemblés « Un autre sujet du même modèle » ; 3 versions de plus des examens blancs 2027 n° 03 à 10, soit 24 sujets relus, bloquants avant relecture de 0 à 3,4 % ; 9 modèles de 4 versions avec 2018 ; audit des angles des sujets d'origine)
- [x] Taille du texte à 14 px au moins (14/11 : 283 classes, 13 étiquettes de graphiques exemptées, garde-fou par test ; fractions KaTeX en ligne à trancher par Gauthier)

## Phase 3 : puis

- [x] A8 : « Voir autrement » sur les 79 leçons (13/11 : lot 3, 60 leçons A, B, D, G, J, K, L, P, 547 explications, 116 figures ; bloquantes avant relecture A 8,4 %, B 2,5 %, DJ 2,7 %, G1 2,7 %, G2 2,6 %, KL 2,9 %, P 1,1 % ; étiquette méthode sur 629 exercices et 261 défis, 3,1 % et 4,7 % fausses avant relecture ; en tout 719 explications sur les 79 cartes, 756 exercices et 361 défis étiquetés)
- [x] A11 : un devoir blanc par chapitre (barème, corrigé) (13/11 : 29 devoirs, 6e à 3e, petits chapitres regroupés ; bloquants avant relecture de 0 à 4,1 %, sauf 5e_a 10,2 % ; page « Devoirs blancs » et raccourci du Cartable ; en ligne après le collage de 0046)
- [x] A12 : banque d'exercices tirés des annales 2018 à 2026 (14/11 : 13 annales 2023 à 2026, 51 problèmes relus ; avec les sujets, 98 problèmes distincts rangés par thème ; cible de Gauthier : environ 100)
- [x] Go : « Cherche d'abord » avant la leçon (14/11 : explication de la carte, non notée, compétences nouvelles de 6e et au-delà) ; séances mélangées reportées après la bêta (décision du CP)
- [x] A10 : primaire (25/11 : 19 lots du CP au CM2, 769 exercices ; bloquants avant relecture de 0 % à 9,5 %, CP_B 7,1 %, CE1_PKD 7,1 % et CE2_BG 9,5 % au-dessus du seuil, leurs leçons passées à la consigne ; toutes les copies relues fusionnées ; en ligne, 4 104 exercices en base ; leçons dans `_travail/A10_primaire/lecons_vague1.md` ; relecture humaine : tirage n° 65)
- [ ] M1, mentorat (12 questions dans `_travail/M1_mentorat/propositions.md`, tranchées par Gauthier le 23/11, `DECISIONS.md` ; sprints M1 à M4 dans `FEUILLE_DE_ROUTE.md`)

En parallèle, à son rythme : le lycée (`PLAN_LYCEE.md`), puis l'épreuve anticipée de 1re et le bac (A12b, A12c).

## Journal

- 11/11/2026 : 0044 et 0045 collées ; « Voir autrement » (51 explications) et 6 sujets en ligne ; 3e complète, 2 302 exercices en ligne (A et G comparés en ligne : 8 184 saisies identiques) ; annales réputées autorisées, 8 examens blancs 2027 tirés d'annales relus et en ligne (14 sujets) ; 6e complète en ligne (2 427 exercices) ; « Voir autrement » en E et F (172 explications en ligne sur 19 leçons) ; application installée sur le téléphone ; 4e complète en ligne (2 751 exercices).
- 13/11/2026 : A8 terminé, « Voir autrement » sur les 79 leçons (719 explications), en ligne.
- 12/11/2026 : 5e complète en ligne, collège entier à 12 exercices par compétence (3 201 exercices).
- 10/11/2026 : plan validé. Application installée sur le téléphone.
- 10/11/2026 (soir) : lots F, J et mixte de 3e en ligne (2 194 exercices) ; pilote « Voir autrement » et 4 sujets type brevet fusionnés, en attente de 0044 et 0045 ; code des annales fait ; lots A, G1, G2 en rédaction.
- 10/11/2026 : lot pilote A10 en ligne (2 044 exercices publiés). Trois lots de 3e en rédaction. Migration 0044 et verso « Voir autrement » codés. Lettre au ministère prête. Brevets 2027 et 2028 : ancien programme.
