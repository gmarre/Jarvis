# Super exercices de l'étape 11 (convergence de 3 à 4 domaines, fin de cycle)

La consigne générale est `Spécifications DAG, Exos, Mindcards\modeles_agents\consigne_super.md` : lis-la en entier, elle s'applique **sauf sur les points que ce brief change** (chaîne, nombre de domaines, barème, identifiants). Lis aussi `modeles_agents\archive\consigne_super_etape10.md` et `modeles_agents\consigne_redacteurs_etape10.md` (leçons des relectures de l'étape 10, données reprises). Les consignes citées par `consigne_super.md` sont archivées : `modeles_agents\archive\consigne_redacteurs_etape5.md`, `_travail\archive\brief_etape6.md` (section « Saisie »), `_travail\archive\verif_lot_etape6_L1_saisie.cjs` (modèle du rejeu des saisies). Pour les porteuses de statistiques et probabilités : `_travail\archive\brief_etape10.md`.

## Pourquoi cette étape
Décision de Gauthier (24/10/2026) : environ 150 nouveaux super exercices, parce que ce sont eux qui notent l'élève et situent son niveau. Chaque case (classe, domaine) en aura au moins 5. Chaque super exercice **mêle 3 à 4 domaines, jamais plus** : c'est la convergence des notions qui fait leur valeur.

## Ton lot
Le plan complet est `_travail\archive\plan_super_etape11.json` : pour chaque élément, `id` (imposé), `skill_id` (porteuse), `school_level`, `nature`, `lot`. Ne rédige que les éléments de ton lot, avec exactement ces identifiants. Une porteuse a souvent déjà un ou plusieurs super exercices (`content\super\<domaine>\SX-<porteuse>-*.json`) : **lis-les, et fais autre chose** (autre situation, autres domaines associés, autres données ; aucun couple de données repris d'eux non plus). Plusieurs nouveaux sur une même porteuse dans ton lot : situations et domaines associés tous différents.

## Règles qui changent (bloquant)
1. **Compétences permises.** Une question peut évaluer une compétence de la chaîne de prérequis de la porteuse **ou n'importe quelle compétence d'une classe strictement antérieure** à celle de la porteuse. Rien de la classe de la porteuse hors de sa chaîne, rien d'une classe au-dessus. Cela vaut aussi pour chaque opération des corrigés et pour les notations (une notation de la classe de la porteuse n'est permise que si sa chaîne l'introduit).
2. **Domaines.** `skill_ids` couvre **3 ou 4 domaines** (lettre de l'identifiant), porteuse comprise. Exceptions : CP, 1 ou 2 domaines selon ce que la chaîne permet (pas de classe antérieure) ; une porteuse de CE1 peut descendre à 2 domaines si le CP ne lui offre rien de naturel, à justifier dans ta réponse finale.
3. **Barème.** La porteuse garde **au moins la moitié des points** (le validateur le refuse sinon dès qu'une compétence est hors chaîne) et sa question reste la mieux payée. Une lacune dans un domaine voisin ne doit pas faire échouer à elle seule la porteuse (réussite à 70 %).
4. **Questions :** 4 à 6 (3 à 4 en CP et CE1). Chaque question évalue une seule compétence, nommée dans son `skill_id`.
5. **Pas de saupoudrage.** Les domaines se rencontrent dans **une même situation** : la donnée calculée en géométrie sert au calcul de prix, la fraction lue sert à la proportionnalité, etc. Pas trois mini-exercices juxtaposés sur un même décor.

## Arbitrages du pilote S11P (chef de projet, 24/10)
- **Notations et vocabulaire** : le validateur admet maintenant dans un super exercice toute notation introduite dans une classe strictement antérieure à la porteuse (×, ÷, virgule, <, cm², °…), comme les compétences. Plus besoin de les contourner.
- **Barème** : la porteuse peut porter plusieurs questions ; leur total fait au moins la moitié des points, et la question la mieux payée du super exercice est une question porteuse (en dernier de préférence).
- **Convergence sans cascade** : faire converger par les **données communes** du contexte, pas par les résultats. Un résultat redonné dans une question ne doit jamais être la réponse d'une question précédente (sinon celle-ci est donnée à l'élève qui lit tout) : si une question en a besoin, elle porte sur une autre grandeur, ou la question précédente est réécrite. Jamais un résultat de la porteuse redonné.
- **Domaine par une question de lecture à 1 point** (relever une valeur d'un tableau, K037, K039…) : admis pour **un seul** des domaines, et seulement si la donnée lue sert ensuite. Les autres domaines ont une question d'au moins 2 points.
- **Brevet** : contexte de 150 à 250 mots, 15 à 20 minutes.
- **Tableaux KaTeX** : 270 px utiles au plus à 360 px, vérifiés au rendu ; un tableau qui dépasse est un défaut important. Au-delà de 3 colonnes avec unités, mettre l'unité dans l'en-tête ou passer en liste.
- **Années et codes** en `texte` (« 2 109 » sinon) : admis.

## Leçons de la relecture du pilote (12,5 % de bloquants, tous de forme ; détail : `_travail\archive\review_super_S11P_rapport.md`)
1. **Largeur des tableaux mesurée comme l'application** : contexte 14,5 px, `.katex` 1.05em, bloc 0.92em sous 400 px, seuil 270 px. Modèle : `_travail\archive\review_super_S11P_tableaux.cjs`. Une planche KaTeX à la taille par défaut surestime d'environ 75 %.
2. **Bornes des natures dans ton script** : brevet 150 à 250 mots et 15 à 20 minutes ; fin de cycle 180 à 250 mots, 15 à 20 minutes ; case 80 à 250 mots (80 à 120 en CP et CE1).
3. **Les propositions d'un QCM comptent comme « redonné »** : aucune n'écrit la réponse d'une question précédente.
4. **Pas de présupposé** : un énoncé ne contient ni la comparaison ou le fait qu'une question précédente fait établir (« plus lourd que Sofia, plus léger que Lina » donne Sofia < Lina), ni une donnée qui permet de recalculer sa réponse (5 min par intervalle et 12 intervalles redonnent 60 min).
5. **Question à 1 point** : seulement une lecture dans un tableau ou un document, dont la valeur sert dans une autre question. Jamais la donnée inutile. Une conversion ou une durée vaut 2 points.
6. **« Au plus », « au moins »** : dire ce qui ne limite pas (les autres ingrédients ne manquent pas).
7. **Une donnée commune par domaine associé** : chaque domaine associé partage au moins une donnée avec la porteuse ou un autre domaine.
8. **Programmes de calcul et « A = B »** : la forme développée ou réduite demandée n'est lisible nulle part ailleurs dans le contexte.
9. **Champ numérique** : celui de la classe de la porteuse s'applique, même pour une compétence antérieure dont la fiche borne plus bas.
11. **Aucune dépendance dans un sens ni dans l'autre** : aucune question ne s'appuie sur la réponse d'une question suivante.
12. **Un nom d'objet compte comme une réponse** : une proposition ou un énoncé qui nomme l'objet attendu par une autre question (« un maquillage ») est un résultat redonné.
13. **Cohérence interne du contexte** : aucune phrase ne contredit la règle qu'il pose (rangées de 10 : 60 et 61 ne sont pas voisins).
14. **Deux collections d'un même document n'ont pas le même nombre** : la confusion des collections doit donner une réponse refusée.
15. **Chaque misconception mène bien à sa proposition**, et le corrigé ne contredit pas les écritures acceptées.
16. **CP à chaîne courte** : la question A001 compte une collection dont le nombre sert ensuite à la porteuse, jamais une collection de décor.
17. **Même porteuse, plusieurs super exercices** : combinaisons de domaines associés différentes ; un domaine en commun est permis. Les lots parallèles bougent : contrôle des couples sur ce qui existe quand tu écris, la relecture le rejoue.
18. **Après tout changement de données, recontrôler chaque proposition et chaque misconception** : ton script vérifie que chaque nombre qu'elles citent figure dans le contexte, l'énoncé ou un calcul du corrigé.
19. **Un tableau ou une liste du contexte n'associe pas déjà à X l'objet, la case ou le point qu'une question demande pour X.**
20. **Le contexte ne lit pas la figure à la place de l'élève** (fraction de chaque bande, valeur de chaque barre), les indices non plus.
21. **Fractions en `texte`** : `correction.ts` compare l'écriture ; seules les écritures de `accepted` passent. Liste les fractions égales voulues, et aucune réponse d'une question voisine.
22. **Même porteuse dans plusieurs lots** : varier le piège et l'enchaînement des questions, pas seulement les nombres ; le contrôle des reprises lit aussi les cartes mentales de la porteuse.
23. **Gabarit de la question finale différent** pour chaque super exercice d'une même porteuse, existants compris (pas cinq fois « monnaie rendue sur un billet »).
24. **Barre effacée** : l'axe s'arrête au-dessus de la plus haute barre visible, jamais à la valeur cherchée.
25. **Contrôle des reprises question par question** (couple réponse, opérande), aussi dans les lots en cours ; une dépendance à un autre lot est signalée dans ton rapport.
26. **Donnée commune = un nombre ou un fait du contexte que deux questions utilisent**, pas un objet du décor ; ton script le vérifie pour chaque question d'un domaine associé.
27. **Diagrammes** : un secteur ou une barre qu'une question fait lire a une taille unique (graduation en 8 et quatre secteurs : prévoir un cinquième).
28. **Reprise des phrases** : ni phrase de cadre, ni donnée inutile, ni phrase-type recopiée d'un autre super exercice (même porteuse ou lot parallèle).
29. **Reprise de situation** : lis aussi les contextes des super exercices publiés qui ont ta porteuse dans leurs `skill_ids` (la buvette de SX-E001-01 pour C010).
30. **Probabilités** : un évènement porte sur l'issue (« le meilleur temps du nageur tiré »), jamais sur un fait futur, sinon « impossible » et « certain » deviennent faux.
31. **Réalisme des grandeurs implicites** : un angle donné fixe les autres dimensions (escalier à 56° : irréaliste).
32. **Antislash hors formule** cherché par ton script dans tous les textes.
33. **Tarif par tranches** : une question désigne la ligne par son libellé ou une valeur précise, jamais par une formule qui relève de plusieurs lignes.
34. **Masse ou durée sans unité imposée** : `accepted` couvre l'écriture complexe (« 1 kg 800 g », « 1 h 45 min »).
35. **Forme de l'égalité à trous ou de l'enchaînement** : comparée aussi aux super exercices, cartes défi et test de la porteuse, pas seulement les nombres.
36. **Grandeur lue et grandeur fabriquée** (tartes vendues, pâte étalée) : le contexte dit qu'elles se correspondent.
37. **Une réponse n'est jamais un nombre affiché tel quel** dans le contexte ou la figure (numéro de carte, étiquette), sauf question de lecture à 1 point.
38. **Aucune erreur type ne donne la réponse** : ton script calcule les erreurs classiques (reste, quotient sans le + 1, nombres échangés) et vérifie qu'aucune n'est égale à la réponse.
39. **QCM de comparaison** : les heuristiques naïves (plus grand nombre, plus petit effectif, écart constant) mènent à une mauvaise proposition.
40. **Une proposition qui écrit a ÷ b redonne la réponse « a/b »** d'une question précédente.
41. **Avant d'écrire la question finale**, liste celles de la porteuse (publiées, lots en cours, copies corrigées) et prends un autre gabarit.
42. **Forme imposée** : `accepted` ne contient que cette forme (fractions égales comprises), pas d'écriture mixte.
43. **Le contrôle des reprises lit aussi les cotes des figures** des exercices de la porteuse (un solide décrit en texte peut reprendre leurs cotes).
44. **Une misconception se recalcule avec les nombres de la proposition** : une erreur qui donne la bonne valeur pour la donnée choisie (x² lu 2x pour x = 2) n'explique pas la proposition.
45. **Le gabarit final se compare aussi au piège** des super exercices publiés de la porteuse : même piège et même question finale, c'est une reprise.
46. **Arrondi d'un calcul avec π** : données telles que π et 3,14 donnent le même arrondi, loin d'une demi-unité.
47. **Fréquence et probabilité** : jamais « aurait dû sortir » ; une fréquence n'a pas à égaler la probabilité.
48. **Compter puis exploiter ce compte est une cascade** : si la porteuse a besoin d'un compte, le contexte le donne et la question de lecture porte sur autre chose.
49. **Un nombre écrit en lettres compte comme redonné** (« les quatre objets »), comme « toujours » ou « jamais » dans une proposition qui présuppose une réponse.
50. **Le point 14 s'étend aux valeurs calculées** : deux objets d'une même question n'ont pas la même mesure ou le même résultat.
51. **Une question ne prépare pas la conversion qu'une question suivante demande** (vitesse en km/h sur 45 min avant « 45 min en fraction d'heure ») : autre unité ou autre grandeur.
52. **Évènement périodique** (« ensemble », « en même temps ») : défini par un retour à une position notée, pas par un contact qui dure.
53. **La question finale est plus exigeante que la précédente**, et le piège annoncé (additionner les taux) est mis en jeu par l'énoncé.
54. **Lire la ligne voisine** : ton script calcule la réponse avec chaque autre ligne du tableau ; aucune ne donne la même réponse.
55. **Statistiques** : moyenne, médiane et moyenne sans effectifs diffèrent, et aucune n'égale un effectif ou une valeur du tableau.
56. **Arrondi demandé** : pas de tolérance quand π et 3,14 donnent le même arrondi ; un arrondi qui finit par 0 (0,30) est en `texte` pour que l'affichage le montre.
57. **Forme imposée en `numerique`** : la correction accepte une fraction par sa valeur (142/500 pour 0,284) ; si l'écriture est imposée, passe en `texte`.
58. **Même porteuse en cours ailleurs** : relis aussi leurs questions intermédiaires, pas seulement la finale.
59. **Un piège annoncé doit mordre** : ton script recalcule la réponse avec chaque erreur annoncée par le contexte et vérifie qu'elle change.
60. **« Pourquoi X n'est-il pas retenu ? » présuppose un filtrage** : demander « X respecte-t-il les conditions ? ».
61. **Une liste proposée est exactement le résultat de l'erreur décrite** (tous les diviseurs, pas une partie).
62. **Gabarits propres à une fiche** (multiple commun en A027, unité plus forfait en B058, horaire de fin en P020) : ni en finale, ni en question intermédiaire si deux super exercices publiés les ont déjà.
10. **Coïncidences** : seuil de l'étape 10 (paires de 0 à 12 ignorées, faits d'unités et de tables admis, couples de même rôle comparés simplifiés et dans les deux ordres), étendu aux super exercices existants des compétences mobilisées.

## Les trois natures
- `case` : super exercice ordinaire, 10 à 15 minutes (5 à 10 en CP et CE1).
- `fin_cycle` (CM2, 6e) : bilan de fin de cycle 3. Énoncé long (180 à 250 mots), plusieurs documents (texte, liste de données, figure ou tableau KaTeX), données inutiles, 5 à 6 questions, 15 à 20 minutes. La porteuse reste celle du plan, les autres questions puisent dans tout le cycle 3 permis par la règle 1.
- `brevet` (3e) : forme d'un exercice du brevet. Mise en situation, documents, questions enchaînées dont une de prise d'initiative (« Le club peut-il… ? Justifier. » transformée en question à réponse contrôlable : QCM à justification, ou valeur à calculer qui tranche), 5 à 6 questions, 20 minutes. Total de points de 10 à 14.

## Tout ce qui reste de la consigne générale
Énoncé réaliste avec une ou deux données inutiles, aucune cascade, une seule réponse défendable, recalcul de chaque réponse et distracteur en Fraction, saisies rejouées contre la vraie `correction.ts` (`SX-…#qN`), KaTeX rendu, figures regardées à 360 px, pas de tableau Markdown (tableau KaTeX `array` permis, environ 270 px utiles), aucune donnée reprise d'un exercice, d'un test, d'une carte mentale, d'une carte défi (`content\flashcards\`) ni d'un autre super exercice des compétences mobilisées (règle « permet de répondre » de l'étape 10).

## Fichiers
- Lot : `_travail\super_<lot>.json` ; figures : `_travail\figures_super_<lot>\` ; scripts : `_travail\verif_super_<lot>*`. Rapport complet : `_travail\rapport_super_<lot>.md`.
- Simulation de fusion obligatoire : `scripts\merge_super.py _travail\super_<lot>.json [--figures _travail\figures_super_<lot>]`, « Validation REUSSIE » sans avertissement sur tes super exercices (l'avertissement « un domaine » est toléré au CP seulement).
- Rien d'autre n'est modifié, pas de `--apply`, aucun commit. N'arrête jamais un processus que tu n'as pas lancé.

## Ta réponse finale
10 lignes au plus : fichier, pour chaque super exercice ses domaines et son barème (porteuse/total), résultat des vérifications, ce qui reste à trancher.

## Leçon des super exercices du domaine Q (relecture du 14 novembre 2026, 10,6 %)

- **Un programme s'exécute comme Scratch** (nombres en flottants : 0,1 × 3 affiche 0.30000000000000004) : choisir des données dont l'affichage reste exact, ou demander un arrondi.
- **Chaque opération d'une question associée reste dans la chaîne de sa compétence** (unité plus grande, découpage d'aire, conversion à résultat décimal), et aucune question associée ne donne la forme de la finale.

