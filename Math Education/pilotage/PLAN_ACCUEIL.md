# Plan de la refonte de l'accueil (8 novembre 2026)

> Pour Gauthier et Marius. Source : demande de Gauthier du 8 novembre 2026 et ses réponses aux 16 questions du même jour (`DECISIONS.md`). Ce plan **remplace C13 et C14** de la suite de l'audit UX (`AUDIT_UX.md` §10) et reprend ce qu'ils contenaient. Le bloc D et le lycée ne changent pas.

---

## 1. L'idée en une phrase

L'accueil dit à l'élève quand il travaille (planning), sur quoi (son contrôle s'il en a un, sinon ce qu'il doit débloquer) et pourquoi (« Comprendre ma révision »). Un seul geste, **Go**, lance la bonne séance. L'élève doit comprendre qu'il se sert de Racine pour réussir son contrôle.

## 2. L'accueil au téléphone (360 x 640, sans défiler)

```text
+-------------------------------------------+
| [logo Racine]                             |
+-------------------------------------------+
| Mon planning                     2 sur 3  |  séances passées : jour + flamme
|  (F) lun.  (F) mer.  | jeu. 15 min        |  séances à venir : jour + environ N min
|                      | sam. 20 min (C)    |  (C) : le contrôle dans la barre
+-------------------------------------------+
| Contrôle Fractions, vendredi 14           |  bandeau révision, qui bascule :
| 2 notions à débloquer avant               |  le contrôle s'il y en a un,
| [ Comprendre ma révision ]  [    GO    ]  |  sinon « À débloquer »
+-------------------------------------------+
| Réserver un cours                       > |  collège seulement
+-------------------------------------------+
| Accueil   Graphe   Cartable   Profil      |
+-------------------------------------------+
```

**Règles :**
- **Le bandeau révision bascule.** Contrôle prévu : il ne montre que le plus proche, plus « 1 autre contrôle » s'il y en a. Sans contrôle : « À débloquer : … », « Tu en as besoin pour : … », et une ligne « Un contrôle bientôt ? Ajoute-le », qui ouvre le formulaire de contrôle (il quitte Parcours).
- **Le mot pour l'élève reste « À débloquer »** (C11) ; « lacune racine » reste pour le parent et le professeur.
- **Planning :** les 2 ou 3 dernières séances (jours où l'élève s'est connecté et a travaillé, avec une flamme pour chaque séance faite) et les 2 ou 3 suivantes (jours choisis dans son rythme). Le bout de la barre montre la semaine tenue (« 2 sur 3 »). Le contrôle apparaît à sa date.
- **Le temps :** « environ N min », calculé sur le contenu prévu de la séance et le temps moyen réel de l'élève quand on le connaît. Une fois la séance faite, le chiffre ne bouge plus. Pas de chiffre si on ne sait pas le calculer (règle « jamais de texte mensonger »).
- **Réserver un cours** (de la 6e à la 3e) : ouvre le planning des cours des prochaines semaines et l'ajout de professeurs tuteurs. Au primaire, il est dans l'espace parent. Rien n'est encaissé pendant la bêta, et l'écran le dit.
- **Onglets :** Accueil, Graphe, Cartable, Profil. Plus d'onglet Profs ni Parcours. « Cartable » remplace « Leçons » (8 novembre : l'onglet contient aussi exercices, défis et grands problèmes).
- **Ce qui quitte l'accueil :** les quatre bandeaux de C12 (flammes, contrôle, à débloquer, domaines), le bouton unique « Commencer ». Les domaines et toutes les statistiques vont dans Profil.
- **États à maquetter :** test de départ pas fait ; sans contrôle ; contrôle sans test de contrôle ; contrôle en cours de révision ; veille du contrôle (contrôle blanc) ; lendemain du contrôle (« Comment ça s'est passé ? ») ; séance du jour faite ; retour après 5 jours ou plus ; accord du parent attendu ; devoir du professeur ; cours dans 30 min.

**Sur ordinateur**, l'accueil est plus chargé : le planning sur la semaine complète, le bandeau révision, Réserver un cours, plus deux ajouts dans une colonne de droite : les barres par domaine (jusqu'à sa classe) et le chemin du contrôle (« Comprendre ma révision » ouvert). Le bandeau révision reste aussi simple qu'au téléphone.

## 3. Ce que fait Go

**Le mode de la séance :**
- **Un contrôle est prévu :** toutes les séances jusqu'à sa date travaillent le contrôle.
- **Aucun contrôle :** les séances, au rythme choisi (par exemple 3 par semaine), font remonter les compétences à débloquer.
- Le lendemain de la date, une question (« Comment s'est passé ton contrôle ? » : bien, moyen, difficile, et la note si l'élève le veut), puis retour au mode « à débloquer ».

**Une séance Go, dans cet ordre :**
1. 2 ou 3 rappels courts (révision espacée) ;
2. la leçon (carte mentale) si la notion est nouvelle ;
3. les cartes défi, pour s'échauffer ;
4. 6 exercices, jamais vus d'abord, avec redescente d'un cran après des erreurs (exemple résolu après deux erreurs, marche d'en dessous après trois) ;
5. avant chaque notion, une phrase « pourquoi » : « On travaille X parce que ton contrôle demande Y » (ou « parce que tu en as besoin pour Y »).

**Le contrôle, au premier Go :**
- d'abord **un test de 15 questions**, toujours 15 ;
- **dégressif** : il commence par les notions les plus dures de la classe vues dans les chapitres du contrôle, puis descend sur les prérequis non sûrs, **jusqu'à la racine**, sans limite de classe (différent du test de départ, qui reste limité à deux classes) ;
- les 15 questions se répartissent entre les chapitres du contrôle ; si une branche n'a pas trouvé sa racine en 15 questions, ce sont les exercices de Go qui continuent la descente (règle du chef de projet, acceptée le 8 novembre) ;
- le résultat fixe la liste des notions à débloquer pour ce contrôle et les répartit sur les séances qui restent avant la date.

**Le grand problème (super exercice) :** un par chapitre du contrôle, quand l'élève a remonté ses lacunes sur ce chapitre ; plus un **contrôle blanc** (un ou deux grands problèmes des chapitres du contrôle) à la dernière séance avant la date.

**Comprendre ma révision :** plein écran. Le chemin s'allume de la racine (en bas) jusqu'au contrôle ou à la compétence de sa classe (en haut), étape par étape. À chaque étape : la notion, le « pourquoi » en une phrase, l'état (acquis, en cours, à faire). Le bouton Go reste en bas. Même dessin que le graphe par domaine.

## 4. Les autres écrans

- **Graphe (téléphone) :** on choisit un domaine ; le graphe prend tout l'écran, rangé par classe de bas en haut, points de 44 px au moins, pas de zoom ni de pincement. Toucher un point montre son chemin vers sa racine et ce qu'il ouvre, avec ses actions (leçon, exercices, défis). Les liens vers un autre domaine sont des amorces nommées. Le tableau « Programme » de l'audit est abandonné.
- **Graphe (ordinateur) :** le même graphe par domaine, en grand, plus « Voir le dessin » (Métro ou Constellation) réparé : rien d'éteint à l'arrivée, texte à taille fixe, « Voir tout » qui montre vraiment tout, nom au survol, zoom avec Ctrl seulement ; Racines retiré.
- **Cartable (ex-Leçons), devenu la bibliothèque :** recherche en tête, domaines, puis chapitres (les 79 cartes mentales), filtrés jusqu'à sa classe. Un chapitre s'ouvre sur quatre onglets : Leçon, Exercices, Défis, Grands problèmes. « À revoir aujourd'hui » quitte le Cartable (les rappels sont dans Go). `/recherche` et le filtre de `/cartes` fusionnent ici.
- **Profil, seul endroit des statistiques :** connexions et séances tenues (flammes), réussite, ce qui marche pour lui (réussite par type : leçon, défi, exercice, grand problème ; par méthode après le pilote des pédagogies), domaines jusqu'à sa classe, Mon mois, contrôles passés et leur ressenti, rythme, ambiance.
- **Rythme demandé à l'arrivée** (reporté de C11) : « Combien de fois par semaine ? » puis « Quels jours ? ». Modifiable dans Profil. Les colonnes existent déjà (`rythme_jours`, `jours_travail`, migration 0017).

## 5. Les pédagogies

Pilote d'abord, généralisation après retour d'élèves :
1. **Veille et charte** : ce qu'on prend à chaque méthode, par exemple concret, puis image, puis abstrait (Singapour), modèle en barres, matériel et autocorrection (Montessori), variations d'un même problème (Chine, Taïwan), problème ouvert en début de leçon (Japon). Une étiquette « méthode » par exercice, défi et leçon.
2. **Pilote sur les Fractions (domaine C, 27 compétences)** : une leçon « autrement » par chapitre, des exercices et défis rattachés à une méthode. Même circuit que le contenu (agents, relecteur, publication, recette de Marius). **Puis toutes les leçons (79 cartes mentales)** : décision de Gauthier du 8 novembre, chaque leçon montre la règle et « Voir autrement » ensemble ; le pilote ne sert qu'à fixer la forme.
3. **À l'écran :** « Voir autrement » dans la leçon, l'étiquette méthode, et la réussite par méthode dans Profil.

Les exercices manipulables (barres à découper, droite graduée à faire glisser, perles) sont **hors du pilote** : à rouvrir si le pilote marche.

## 6. Les sprints

Taille : S environ une semaine, M environ deux semaines à 4 h par semaine. Une session, un seul bloc.

| Sprint | Contenu | Gauthier | Marius | Base | Taille |
|---|---|---|---|---|---|
| **Clôture de C12** (faite le 8 novembre) | Clos sans essai (l'écran va disparaître) ; n° 37 retiré ; `prochainPas` et la fin de journée sont gardés pour Go | Lance la clôture | | Non | |
| **C13. Maquettes** | Maquettes cliquables, téléphone et ordinateur : accueil et ses 11 états, séance Go, test de contrôle, Comprendre ma révision, graphe par domaine, Leçons, Profil, rythme à l'arrivée. Aucun code de l'application | Valide écran par écran (une séance de 1 h) | Relit les textes et les phrases « pourquoi » des maquettes | Non | S |
| **C14. Moteur de séance** | `composerSeance` (pure, testée état par état) : mode contrôle ou à débloquer, ordre rappels, leçon, défis, exercices ; redescente ; exercices jamais vus d'abord ; « environ N min » ; planning passé et à venir ; phrase « pourquoi » ; verrou du grand problème levé sous la classe (Q8) ; notifications sans perte avant 15 ans (Q7) | Code avec Claude, essaie une séance | Vérifie que les corrigés se lisent comme des exemples résolus | À confirmer | M |
| **C15. Le contrôle de bout en bout** | Test de 15 questions dégressif jusqu'à la racine (mode serveur nouveau dans `corriger`) ; notions du contrôle réparties sur les séances avant la date ; grand problème par chapitre et contrôle blanc ; question du lendemain ; vu du parent et du professeur | Colle la migration, essaie un contrôle complet | Choisit les grands problèmes du contrôle blanc par chapitre | Oui (0039, résultat du test et ressenti) ; `corriger` v26 | M |
| **C16. L'accueil** | Écran de la partie 2, téléphone et ordinateur ; nouveaux onglets ; formulaire de contrôle depuis le bandeau ; Réserver un cours (collège) ; rythme demandé à l'arrivée ; retraits de C12 ; planche de captures de tous les états | Regarde la planche, essaie sur son téléphone | Relit tous les nouveaux textes | Non | M |
| **C17. Graphe et Comprendre ma révision** | Composant commun : graphe par domaine plein écran, chemin animé ; réparations du graphe sur ordinateur, Racines retiré | Essaie sur téléphone et ordinateur | Relit les chemins de trois contrôles types | Non | M |
| **Test avec cinq enfants** | `AUDIT_UX.md` §9, consignes réécrites pour Go, Comprendre ma révision et le graphe par domaine | Mène et chronomètre | Note mot pour mot | | |
| **C18. Leçons et Profil** | Bibliothèque (partie 4) ; Profil et toutes ses statistiques ; planning des cours sur plusieurs semaines, ajout de tuteurs ; « Voir autrement » et étiquette méthode | Code avec Claude | Relit la bibliothèque | À confirmer | M |

**En parallèle, côté contenu (Marius, avec les agents) :**

| Étape | Contenu | Quand |
|---|---|---|
| **A6. Phrases « pourquoi »** | Une phrase « à quoi ça sert » par compétence (331), écrite par les agents, relue par Marius ; c'est elle que Go et Comprendre ma révision affichent | Pendant C13 et C14 |
| **A7. Pédagogies, veille et charte** | Partie 5, étape 1 | Pendant C14 et C15 |
| **A8. Pédagogies, pilote Fractions** | Partie 5, étape 2 | Pendant C16 et C17, publié avant C18 |

**Ordre et calendrier indicatif** (deux semaines par sprint M) : C13 d'ici le 15 novembre, C14 fin novembre, C15 mi-décembre, C16 fin décembre, C17 vers le 10 janvier 2027, test des enfants dans la foulée, C18 fin janvier. Puis le bloc D, inchangé. Le lycée attend toujours le moteur (Q13) : il peut démarrer en autonomie après C14.

**Si le temps manque :** C18 glisse après la bêta (la bibliothèque et Profil existent déjà sous une forme simple), et le contrôle blanc se réduit à un seul grand problème.

## 7. Chaque point de la demande, et où il est traité

| # | Demande du 8 novembre | Où |
|---|---|---|
| 1 | Logo en haut à gauche | C16 |
| 2 | Barre planning : 2 ou 3 séances passées (connexion, travail) | C14 (données), C16 (écran) |
| 3 | 2 ou 3 séances à venir avec un temps minimum approximatif | C14, C16 |
| 4 | Bandeau lacunes racines avec Go et Comprendre ma révision | C14, C16, C17 |
| 5 | Bandeau contrôles avec Go et Comprendre ma révision, prioritaire sur le reste | C15, C16 |
| 6 | Go choisit exercices, cartes défi et leçons pour remonter à la lacune racine | C14 |
| 7 | Go fait travailler le contrôle depuis la lacune racine | C15 |
| 8 | Comprendre ma révision : chemin dynamique de la racine à l'exigence de la classe ou du contrôle | C17 |
| 9 | Lier en priorité le contrôle et les lacunes racines nécessaires | C15 |
| 10 | L'élève comprend qu'il faut l'application pour réussir son contrôle | A6, C15 (question du lendemain), C17 |
| 11 | Premier Go d'un contrôle : test de 10 à 20 questions (15 retenu), dégressif | C15 |
| 12 | Faire aussi un super exercice | C15 (par chapitre et contrôle blanc) |
| 13 | Pourquoi on travaille cette compétence, en lien avec le contrôle | A6, C14 |
| 14 | Sans contrôle : à débloquer, à la fréquence fixée en début d'année | C14, C16 (rythme à l'arrivée) |
| 15 | Avec contrôle : on se concentre sur le contrôle | C14, C15 |
| 16 | Pédagogies Montessori, asiatiques, taïwanaises dans exercices, leçons, défis | A7, A8, C18 |
| 17 | Accueil : planning, bandeau révision (Go, Comprendre), Réserver un cours | C13, C16 |
| 18 | Réserver un cours : planning des prochaines semaines, ajouter des tuteurs | C16 (bandeau), C18 (planning) |
| 19 | Statistiques (connexion, pédagogie, réussite) uniquement dans Profil | C18 |
| 20 | Mes leçons : la base de l'application, par domaine et sous-domaine (leçon, exercices, défis, super exercices) | C18 |
| 21 | Garder la recherche, le choix des domaines, retrouver exercices et super exercices | C18 |
| 22 | Ordinateur : accueil plus chargé | C16 |
| 23 | Bandeau révision très simple, contrôles prioritaires | C13, C16 |
| 24 | Graphe au téléphone simplifié, par domaine, presque plein écran, gros points, sans zoom, plus interactif | C17 |
| 25 | Graphe plus grand et mieux fait ailleurs aussi | C17 (ordinateur) |

## 8. Ce que le plan change dans les décisions passées

- C12 clos sans essai ; le test avec cinq enfants passe après C17 (Q15 du 7/11 modifiée).
- Les minutes reviennent, mais calculées et figées (retrait du 7/11 revu).
- « Réserver un cours » revient à l'accueil, au collège seulement (retiré de /travail le 7/11).
- Les statistiques reviennent dans Profil (« Où j'en suis » retiré le 7/11).
- Le tableau Programme est abandonné au profit du graphe par domaine (Q10 du 7/11 modifiée) ; Racines reste retiré sur ordinateur.
- Parcours disparaît comme onglet : Mon chemin cède la place à Comprendre ma révision, « J'ai un contrôle » passe dans le bandeau, Ma classe et Mon mois dans Profil (décision du 2/11 sur les quatre onglets de Parcours revue).
- Le test d'un contrôle descend sans limite de classe ; le test de départ garde sa limite de deux classes (26/10 inchangée).
