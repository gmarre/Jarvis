# Audit UX de Racine : synthèse (7 novembre 2026)

> Pour Gauthier. Ce document se suffit à lui-même. Les rapports complets sont dans `_travail/audit_ux/` : 9 rapports, 124 captures et les mesures des agents. Attention, ce dossier est ignoré par git.
>
> **Rien n'est codé.** Tout ce qui suit attend ta réponse aux questions de la partie 11.

---

## 0. Comment l'audit a été fait

**Les écrans réels d'abord.** J'ai fait tourner l'application en mode démonstration, sans toucher à la vraie base, et capturé 124 écrans :
- trois formats : Pixel 7 en 412 px, petit téléphone en 360 x 640, ordinateur en 1366 px ;
- deux élèves : Léa (4e, compte de démonstration) et Jules (CM2, compte neuf, pire cas : « Je ne sais pas encore » à tout le test) ;
- plus le parent et le professeur.

Les agents ont travaillé sur ces images et sur le code, et en ont refait d'autres pour leurs mesures.

**Neuf agents, en trois temps :**

| Temps | Agent | Rôle |
|---|---|---|
| 1. Audits à l'aveugle (aucun ne voyait les autres) | UI mobile | Écran par écran au téléphone, pouce, tailles, états de /travail |
| | UI web | Architecture de l'information, premier contact, ordinateur, parents et professeurs |
| | Pédagogie et psychologie | Ce que vit un élève, du CP à la terminale ; mots, honte, autonomie, niveaux de complexité |
| | Graphe et visualisation | Pourquoi le graphe est illisible au téléphone, mesures, options, prototype |
| | Veille web | Ce que font Khan, IXL, Zearn, Duolingo, Lalilo, Mathia, etc., et ce que disent les références sur les interfaces pour enfants |
| 2. Débat en chaîne | Optimiste | Défend ce qui a de la valeur, 18 positions |
| | Pessimiste | Répond point par point à l'optimiste, raconte comment Racine échoue |
| | Imaginatif | Répond aux deux, 16 idées nouvelles |
| 3. Décision | Arbitre (chef de projet) | Vérifie les affirmations lourdes, tranche, séquence, pose les questions |

**Mes propres vérifications.** J'ai revérifié dans le code les affirmations les plus lourdes (partie 2, colonne « Vérifié »).

**Limite principale : aucun enfant n'a été observé.** Tout ce qui décrit un ressenti d'élève est une hypothèse, et la partie 9 dit comment la vérifier.

---

## 1. En une page

1. **Ta demande pour /travail est la bonne direction, et elle est retenue.** Quatre bandeaux, plus de « Bonjour », plus de minutes, plus de « Mon mois ». Quatre précisions la rendent solide :
   - un seul bouton plein, toujours au même endroit ;
   - les révisions espacées passent dans ce bouton, puisque ta liste ne leur donnait pas de place ;
   - le bandeau des domaines compte « jusqu'à ta classe » et non « ta classe seule », sinon il reste vide des semaines ;
   - le bandeau contrôle reste visible, en une ligne, même sans contrôle.
2. **Le défaut le plus grave n'est pas un écran, c'est le moteur.** Trois règles font piétiner l'élève faible :
   - la journée ne finit jamais tant qu'il reste une lacune ;
   - la redescente vers un prérequis est impossible sur la priorité du jour ;
   - le super exercice verrouille même les compétences sous la classe de l'élève.

   Un /travail plus beau sur une journée sans fin ne sert à rien. La fin de journée part avec les bandeaux, le reste juste après.
3. **L'application affiche des choses fausses**, contre ta règle « jamais de texte mensonger ». Par exemple :
   - « ~80 sem. » pour un CM2, calculé sur tout le programme jusqu'à la 3e ;
   - « 23 minutes aujourd'hui », répété après la séance ;
   - « Voir l'effet sur mon graphe » alors qu'il n'y a rien à voir ;
   - « Acquis, rien à refaire » sur ce qui est seulement supposé.

   C'est le chantier le moins cher et le plus urgent.
4. **Le premier contact est le moment le plus dangereux.** Le résultat du test fait 6 à 8 écrans de défilement, son bouton est tout en bas, et il annonce à un enfant de 10 ans « 0 compétence acquise » et « ~80 semaines ». Ensuite, la page s'ouvre au milieu, sur « Mon mois » et ses zéros.
5. **Le graphe ne peut pas être lisible sur téléphone, pour une raison de géométrie et non de réglage.** La zone de dessin ne peut contenir que 70 cibles tactiles correctes, pour 331 compétences et 698 liens. On le remplace au téléphone par une vue « Programme » : tableau domaine par classe, puis chapitres, puis fiche d'une compétence. Le prototype est lisible. Sur ordinateur, le dessin se répare.
6. **Les niveaux de complexité :** deux paliers automatiques selon la classe (primaire, collège), faits de six masquages, un seul vocabulaire, aucun réglage. Le CP et le CE1 ne peuvent pas utiliser Racine seuls (rien n'est lu à voix haute) : bêta du CE2 à la 3e.
7. **Les mots égarent.**
   - « Contrôle » a deux sens sur le même écran.
   - L'onglet « Cours » mène à des cours particuliers payants, pas aux leçons.
   - Trois choses différentes s'appellent « carte ».
   - Un nouvel élève doit comprendre 37 notions, dont 6 utiles le premier jour.
8. **La flamme punit l'élève qui respecte ses jours.** La série compte les jours du calendrier, et « Ta flamme s'éteint ce soir » arrive chaque dimanche de repos. Ta propre étude d'engagement interdit cette mécanique.
9. **Le vrai risque du projet : aucun enfant n'a touché l'application.** Avant de construire autre chose (lycée compris), il faut un test avec cinq enfants de votre entourage, faisable sans rien déployer.
10. **Ordre recommandé :**
    - **C11 :** vérité et premier jour ;
    - **C12 :** /travail en quatre bandeaux ;
    - **test avec cinq enfants** ;
    - **C13 :** moteur ;
    - **C14 :** parcours et graphe ;
    - puis le bloc D et la bêta.

---

## 2. Ce qui ne va pas, classé par gravité pour un vrai élève

« Vérifié » : relu par moi dans le code le 7 novembre. Les autres points viennent des rapports, en général vérifiés par l'arbitre.

### 2.1 Le moteur (bloquant)

| Constat | Preuve | Vérifié |
|---|---|---|
| **La journée ne finit jamais** tant qu'il reste une lacune. L'élève en difficulté n'a donc jamais de fin. Le texte « 23 minutes aujourd'hui : 6 exercices ciblés » revient identique après les 6 exercices | `state/usePlan.ts:271` : `isDayDone` exige `priority === null` ; minutes recalculées à chaque affichage (`:274`) | Oui |
| **Pas de redescente sur la priorité du jour.** La priorité est choisie parmi les compétences dont tous les prérequis sont franchis, et la redescente ne renvoie que des prérequis non franchis, après 4 échecs sans aucune réussite. La promesse « les exercices iront chercher ce qui manque » n'est pas tenue | `lib/dag.ts:144-145`, `:315-317` | Oui |
| **Le super exercice verrouille tout**, y compris une compétence de CE2 pour un CM2 : un mauvais lecteur peut rester bloqué sur une notion qu'il sait | `_shared/maitrise.ts:119-121`, `:243` (aucune condition sur la classe) | Oui |
| **Les 6 exercices d'une compétence reviennent toujours dans le même ordre** : la réussite d'un exercice refait reçoit « ne compte pas encore » | `content/index.ts:161-170`, `pages/ExercisePage.tsx:63-77` | Arbitre |
| Le test ne descend jamais plus de deux classes sous celle de l'élève, et le reste est supposé acquis. C'est ta décision du 26/10. Conséquence : « Soustraction simple, niveau CP » chez Léa en 4e est un artefact des données de démonstration, et la promesse doit dire « jusqu'à deux classes en arrière » | `lib/placement.ts:27`, `:191-202` | Arbitre |

### 2.2 Les textes faux

| Texte | Pourquoi c'est faux | Vérifié |
|---|---|---|
| « ~80 sem. » au résultat du test | Calculé sur les 331 compétences moins les acquises, collège compris, pour n'importe quel élève. Un CM2 parfait verrait ~57 sem., un CP parfait ~89 | Oui (`PlacementTestPage.tsx:220`, `lib/placement.ts:345`) |
| « 23 minutes aujourd'hui » après la séance | 2.1 | Oui |
| « Voir l'effet sur mon graphe » après un exercice | Le graphe ne change que quand une compétence est acquise | Arbitre |
| « Acquis, rien à refaire » sur une compétence supposée | Supposée, pas acquise | Rapport 01 |
| « Contenu en cours de relecture » montré à tout élève sur une carte mentale | Message pour Marius | Rapport 02 |
| « Pas de contrôle prévu » (proposé par deux experts) | L'application sait seulement qu'on ne lui en a pas annoncé : « Un contrôle bientôt ? » | Arbitre |
| « Débloque 254 compétences » | Vrai, mais écrasant et sans sens pour un enfant | Oui (capture `telephone_023`) |
| Texte du graphe « débloque en bleu » | Faux dans l'ambiance Vif et coloré, où l'accent est violet | Rapport 04 |
| Professeur non vérifié : « les élèves les verront en priorité » | Aucun élève ne le voit | Rapport 02 |
| « Résiliation en un clic » sur /abonnement | Rien n'est encaissé : à écrire au futur | Arbitre |
| Commentaire de `ExercisePage.tsx:28` (« trois échecs de suite ») | La règle en demande quatre | Arbitre |

### 2.3 Le premier contact

| Constat | Preuve |
|---|---|
| **La page s'ouvre là où était la précédente** : après le test, Jules arrive à 1 313 px sur 1 953, sur « Mon mois » et ses zéros. Même chose en changeant d'onglet | Aucun `scrollTo` ni `ScrollRestoration` dans `src/` (vérifié) ; capture `telephone_101` |
| **Résultat du test : 6 à 8 écrans**, bouton « Commencer mon parcours » à 5 047 px. Ce que l'enfant lit d'abord : « 0 compétence de ta classe acquise sur 21 », « 21 à travailler », « ~80 sem. », puis 17 lignes « Question N passée » | Capture `telephone_006_..._page.png` |
| Du premier écran au premier exercice, pour un CM2 : 10 écrans, 28 saisies, et le passage par la boîte mail | Rapport 02 |
| /bienvenue dit « Encore deux questions », puis renvoie à /travail au lieu du test | Rapport 02 |
| **Le bouton retour d'Android n'est pas géré** : d'après le code, il ferme l'application depuis n'importe quel écran. 30 secondes pour le constater sur ton téléphone | `@capacitor/app` absent de `package.json` (vérifié) |
| La connexion Google échoue dans l'application Android, et le bouton reste affiché | Documenté (bloc D) |
| Après son accord, le parent n'est jamais invité à découvrir son espace | Rapport 02 |
| Pendant le test : « Niveau CM1 », un fil rouge « Pas encore », et sur ordinateur la correction en direct. L'enfant voit 17 fois qu'il ne sait pas | Rapports 02, 03 |

### 2.4 /travail aujourd'hui

- **Vue Complet : 23 actions et 253 mots ; Essentiel en garde encore 19.** Essentiel n'est que Complet plus une carte de série (captures `telephone_023` et `024` comparées) : c'est pour ça que ce rangement n'a rien changé.
- **Trop de boutons forts :** trois boutons de suite dans la carte priorité (Commencer, Cartes défi, Revoir la carte). Quand un contrôle est annoncé, le grand « Commencer » de la lacune reste plus visible que celui du contrôle, contre ta décision du 2 novembre.
- **Bouton caché sur petit écran :** à 360 x 640, « Commencer » passe sous la barre de navigation dans Essentiel, et se trouve à y = 1 174 dans Progrès.
- **Les flammes manquent :** le tableau par défaut (Complet) n'en a pas sur téléphone.
- **Une progression qui ne bouge pas :** l'anneau « Ma progression » mesure la classe seule. Il reste à 0 % pendant que Jules répare des notions de CE2.

### 2.5 Les mots et l'architecture

| Problème | Détail |
|---|---|
| « Contrôle », deux sens | Le contrôle de classe annoncé, et le rappel espacé (« 4 contrôles ») sur le même écran |
| « Cours » | L'onglet ouvre la réservation de cours particuliers payants, pas les leçons |
| « Carte » | Carte mentale, carte défi, et l'onglet Cartes |
| « Lacune », « Compétence de CP qui bloque » | Mot d'adulte ; rappeler à une 4e qu'elle travaille du CP est un risque de honte (hypothèse, à tester) |
| « Tu es ici » | 3 à 4 fois sur Mon chemin, avec autant de « Commencer » |
| Cinq vues des domaines | Anneau, Ma classe, Mon graphe, Progrès, « Où j'en suis » dans Profil, avec deux dénominateurs différents |
| Deux recherches | `/recherche` et le filtre de `/cartes` |
| 37 notions à comprendre | Dont 6 utiles le premier jour (rapport 02, inventaire complet) |

### 2.6 Le graphe

**Au téléphone, c'est une impasse de géométrie** (rapport 04, mesures) :
- la scène fait 318 x 458 px et ne peut contenir que 70 cibles de 44 px, pour 331 compétences et 698 liens ;
- chaque lien en croise 17 à 25 ;
- zoomer jusqu'à une taille utilisable au doigt demande de parcourir 24 à 35 écrans.

**Défauts réparables, sur tous les écrans :**
- la priorité est sélectionnée d'office à l'arrivée (`PathPage.tsx:61`, vérifié), ce qui éteint 307 points sur 331 ;
- `touch-none` empêche de faire défiler la page avec un doigt posé sur le graphe ;
- le panneau de la compétence touchée s'ouvre hors écran ;
- « Tout voir » ne montre que 18 à 88 % des points selon le dessin ;
- au téléphone, le premier point n'apparaît qu'après 12 commandes ;
- sur ordinateur, les textes font 4,3 à 7,2 px à 1366 px, à cause du seuil `w < 640` (`GrapheRacine.tsx:91`).

**La concurrence ne le fait pas non plus :** aucun produit trouvé ne montre son graphe complet comme écran de travail sur téléphone, et Khan Academy a retiré sa carte de 482 cases au profit d'un parcours (rapport 05).

### 2.7 Les plus jeunes

- **Rien n'est lu à voix haute, du CP à la 3e.** En début de CE1, un élève lit en moyenne 49 mots par minute (rapport 05, source citée). Un CP ne peut pas utiliser Racine seul : corrigés de 59 mots, test sur des notions non vues, « ~93 sem. », super exercice noté sur 9 points.
- **Le texte est trop petit :** 88 à 92 % des caractères de /travail font moins de 14 px, avec 443 tailles écrites en dur. Certaines cibles sont trop petites, comme « Un coup de pouce » (20 px de haut).

### 2.8 La flamme et les notifications

- **Une série calendaire qui punit le rythme choisi :** elle s'arrête après 2 jours manqués (`lib/serie.ts:31`, vérifié). Un élève à 3 séances par semaine qui respecte son rythme la perd.
- **Des messages de perte :** les notifications disent « Ta flamme de N jours s'éteint ce soir » et « Ta série s'est arrêtée hier » (`lib/notificationsTelephone.ts:116`, `:126`, vérifié). C'est ta décision du 2 novembre, mais elle contredit `Etude_engagement.md`, qui interdit la perte punitive.
- **Le bon chiffre existe déjà :** la mesure à la semaine (`seancesCetteSemaine`) est codée, mais seulement affichée dans le rail d'ordinateur.

---

## 3. Le nouvel écran Travail

### 3.1 Ta demande, et les quatre écarts

| Ta demande | Décision |
|---|---|
| Supprimer « Bonjour » | Fait (un titre invisible reste pour les lecteurs d'écran) |
| Supprimer les minutes | Fait. Remplacées par un compte : « 2 rappels puis 6 exercices » |
| Supprimer « Mon mois » | Fait sur /travail. Il passe en bas de Parcours, et reste chez le parent et le professeur |
| Quatre bandeaux : flammes, contrôles, lacune à débloquer, domaines | Fait, dans cet ordre |
| 3 ou 4 possibilités au plus | Quatre : Commencer, Ma leçon, bandeau contrôle, bandeau domaines |
| **Écart 1** | Les **révisions espacées** n'avaient pas de place : elles passent dans le bouton Commencer, trois au plus par séance. Sinon le cœur de la mémorisation disparaît sans bruit |
| **Écart 2** | **Un seul bouton plein**, séparé des bandeaux et toujours au même endroit (fixé en bas sur téléphone) |
| **Écart 3** | Le **bandeau contrôle existe même sans contrôle**, en une ligne (« Un contrôle bientôt ? »). C'est la seule façon pour un enfant de découvrir la fonction |
| **Écart 4** | Le **bandeau domaines compte jusqu'à sa classe** (pour Jules : CP à CM2), pas sa classe seule. Vérifié sur prototype : « 51 sur 131 » dans le pire cas, au lieu d'un mur de zéros |

Par ailleurs, les **quatre tableaux de bord** (Complet, Essentiel, Progrès, Semaine) sont supprimés : un bon écran vaut mieux que quatre réglages. Les ambiances restent, mais passent dans Profil.

### 3.2 Maquette, téléphone 360 x 640

```text
+-------------------------------------------+
| Racine                                    |  en-tête réduit au logo
+-------------------------------------------+
| (F) 2 séances sur 3 cette semaine         |  1. flammes, à la semaine
|     L  M  M  J  V  S  D                   |
|     #  .  #  o                            |
+-------------------------------------------+
| Un contrôle bientôt ?          Dis-le ici>|  2. contrôle, une ligne
+-------------------------------------------+
| À débloquer                             > |  3. une seule compétence
| Tables de multiplication                  |
| Tu en as besoin pour : la division        |
| 2 rappels puis 6 exercices                |
+-------------------------------------------+
| Mes domaines jusqu'au CM2     51 sur 131 >|  4. petites barres, sans nom
| ## #. #. .. ## #. .. #. ## ..             |
+-------------------------------------------+
| [ Ma leçon ]  [       Commencer        ]  |  barre d'action fixe
+-------------------------------------------+
| Travail    Parcours    Leçons    Profil   |  primaire : 4 onglets
+-------------------------------------------+
```

Tout tient sans défiler à 360 x 640, dans tous les états maquettés (rapports 01 et 09).

### 3.3 Ce que fait le bouton

Une fonction pure, `lib/prochainPas.ts`, testée état par état, choisit la prochaine chose à faire dans cet ordre :
1. le test, s'il n'est pas fait ;
2. le travail du contrôle prévu aujourd'hui ;
3. un devoir du professeur ;
4. les rappels dus, trois au plus ;
5. la compétence à débloquer ;
6. sinon, la journée est finie.

**Nouvelle fin de journée :** rien pour le contrôle aujourd'hui, les rappels de la séance faits, et un jeu d'exercices fini aujourd'hui (réussi ou non : c'est l'effort qui clôt la journée). L'écran dit alors « C'est fini pour aujourd'hui », et « Continuer quand même » devient un bouton secondaire.

Après un exercice : une seule suite, « Continuer (2 sur 3) », et un lien « Terminer pour aujourd'hui ».

### 3.4 Les états

| État | Ce qui change |
|---|---|
| Test pas fait | Une seule carte : « On fait le point ? 10 à 15 minutes, rien n'est noté » ; bouton « Faire le test » |
| Normal | Maquette ci-dessus |
| Contrôle avec travail aujourd'hui | Bandeau 2 coloré : « Contrôle samedi 14, dans 7 jours · 1 sur 3 chapitres prêts » ; bouton « Réviser mon contrôle » ; bandeau 3 en « Ensuite : … » |
| Plusieurs lacunes | Une seule montrée, avec la rangée « Puis 2 autres à débloquer » |
| Journée finie | « C'est fini pour aujourd'hui. La suite t'attend lundi. » |
| Lendemain du test | « Ta première flamme t'attend » |
| Retour après 5 jours ou plus | « Content de te revoir » ; 3 rappels au plus, pas 19 |
| Super exercice à passer | « Dernière marche : le grand problème » |
| Devoir du professeur | Bandeau 2 : « Devoir pour jeudi » |
| Cours dans 30 min (collège) | Bandeau 2 : « Ton cours commence à 17 h » |
| Accord du parent attendu | Une ligne neutre tout en bas, au lieu de l'encadré jaune |

### 3.5 Ce qui quitte /travail, et où ça va

| Élément actuel | Devient |
|---|---|
| Liste « À réviser aujourd'hui » | File du bouton, et liste complète en tête de Leçons |
| Anneau « Ma progression » | Remplacé par le bandeau 4 |
| « Prochain cours », « Réserver un cours » | Onglet Profs, au collège |
| « Contrôles à J+3, J+10, J+30… » | Supprimé |
| « Compétence de CP qui bloque » | « Tu en as besoin pour : … », sans classe |
| Palette, loupe, badge de classe, avatar dans l'en-tête | Ambiance dans Profil, recherche en tête de Leçons, le reste retiré |

### 3.6 Deux options laissées au test des enfants

| Choix | Option codée par défaut | Alternative à montrer sur papier |
|---|---|---|
| Forme du bandeau 4 | Petites barres sans nom et un total | Les trois domaines les plus faibles, nommés ; ou « le pont » de l'imaginatif (une planche qui manque vers ta classe) |
| Ce qu'annonce le bandeau 3 | « Tu en as besoin pour : la division » | « Étape 2 sur 5 vers les aires » |

---

## 4. Parcours et graphe

### 4.1 Trois onglets au lieu de quatre

**Mon chemin, Contrôle, Programme.** « Ma classe » et « Mon graphe » fusionnent dans Programme.

- **Mon chemin :** un seul « tu es ici », les étapes pliées par classe, les chemins proposés repliés (et absents au primaire).
- **Contrôle :** « Ma semaine » en tête, puis un formulaire en deux étapes (quand, puis quoi).

### 4.2 Téléphone et tablette : la vue Programme

On remplace le dessin par trois niveaux qu'on traverse en touchant, sans zoom ni pincement. Chaque niveau a sa propre adresse, donc le retour d'Android fonctionne.

1. **Tableau domaine par classe**, la colonne de sa classe en évidence, et « À débloquer maintenant » en tête.
2. **Chapitres d'un domaine** : ce sont les 79 cartes mentales existantes, qui couvrent les 331 compétences.
3. **Fiche d'une compétence** : « Il faut d'abord » au-dessus, la compétence au milieu avec ses actions, « Ça ouvre » en dessous. Une compétence fermée mène droit à sa racine, au lieu d'un bouton grisé.

**Le prototype tient :** aucune cible sous 44 px, aucun texte sous 11 px. Il est dans `_travail/audit_ux/complements/graphe/proto_graphe_telephone.html`, à ouvrir dans un navigateur ; la capture `proto_360_jules_programme_ecran.png` est dans le même dossier.

| Option | Contenu | Coût | Avis |
|---|---|---|---|
| **A, recommandée** | Tableau, chapitres, fiche | M | Répond à « où j'en suis » et « pourquoi » ; la lisibilité est prouvée, la compréhension est à tester |
| B, la moins chère (pessimiste) | Pas d'onglet graphe au téléphone, seulement la fiche depuis le bandeau 3 | S | Ne répond pas à ta demande |
| C, prudente | A, plus « Voir le dessin complet » au collège, à regarder sans toucher | M | Seulement si des collégiens le réclament |

### 4.3 Ordinateur

- **Vue par défaut :** le même tableau, et la fiche dans le panneau de droite.
- **Les dessins :** « Voir le dessin » ouvre le Métro ou la Constellation, réparés. Le choix reste gardé sur l'appareil, comme décidé en C7. **Racines est retiré**, c'est le moins lisible mesuré.
- **Les réparations, presque toutes S :**
  - rien d'éteint à l'arrivée ;
  - texte à taille fixe à l'écran, plus jamais 5 px ;
  - un cadrage de lecture, et « Voir tout » qui montre vraiment tout ;
  - nom de la compétence au survol ;
  - zoom avec Ctrl seulement ;
  - filtre « Ma classe et ses racines » supprimé (sans effet visible en 4e et 3e).

---

## 5. Les niveaux de complexité

**Décision proposée :**
- deux paliers, **primaire (CP à CM2) et collège (6e à 3e)**, choisis automatiquement selon la classe, jamais selon les résultats : une 4e en difficulté garde l'écran d'une 4e ;
- même frontière que l'ambiance par défaut (`lib/themes.ts:38`) ;
- aucun réglage ;
- un seul vocabulaire, dans un fichier unique `lib/mots.ts`.

| | Primaire | Collège |
|---|---|---|
| Onglets | Travail, Parcours, Leçons, Profil | + Profs |
| /travail | Quatre bandeaux, un bouton | Identique |
| Parcours | Ni « changer d'objectif », ni chemins proposés ; Programme jusqu'à sa classe | Chemins repliés ; Programme complet |
| Graphe sur ordinateur | Tableau seul | Tableau et « Voir le dessin » |
| Abonnement, cours payants | Invisibles (parent seulement) | Dans Profil, « Pour mon parent » |
| Taille du texte | Environ 10 % plus grand | Relevée à 14 px au moins, plus tard |

**Six conditions dans le code, rien d'autre ne change.** Le vocabulaire par âge (quatre versions de chaque phrase, proposé par l'expert pédagogie) est écarté : à deux, la relecture serait intenable, et la règle « jamais de texte mensonger » aussi.

**Options :**

| Option | Contenu | Coût |
|---|---|---|
| Minimale (pessimiste) | Vocabulaire unique, bandeaux identiques pour tous, deux masquages au primaire (Profs, abonnement). Environ 80 % de l'effet (estimation) | S |
| **Recommandée** | La minimale, plus quatre conditions (chemins, colonnes du Programme, dessin, taille du texte) | S |
| Plus tard | Un troisième palier CP-CE1 avec lecture à voix haute, ou le « mode à deux » où le parent lit et tape (idée de l'imaginatif, S, qui rouvre le CP sans audio) | M à L |

**Nouveaux mots :**

| Aujourd'hui | Demain, pour l'élève |
|---|---|
| Lacune racine | À débloquer (« lacune racine » reste pour le parent et le professeur) |
| Contrôle (rappel espacé) | Rappel (« contrôle » ne désigne plus que celui de l'école) |
| Cartes | Leçons |
| Super exercice | Grand problème |
| Test de positionnement | Test de départ |
| Cours (agenda payant) | Profs |

---

## 6. Garder, cacher, fusionner, supprimer (résumé)

| Garder | Cacher (le code reste) | Fusionner | Supprimer |
|---|---|---|---|
| Exercice et correction « Pas encore » ; cartes défi ; cartes mentales et fiche à imprimer ; « J'ai un contrôle » (à mettre en avant) ; grand problème ; pause du test ; espace parent ; mode recette ; les 5 ambiances | Profs, abonnement, « visible des professeurs » au primaire ; « Débloque N compétences » et les classes (« Niveau CP ») chez l'élève ; chemins proposés au primaire | Ma classe et Mon graphe dans Programme ; /recherche dans Leçons ; Mes profs et l'annuaire sous Profs ; la carte de série du rail dans le bandeau 1 | Les 4 tableaux de bord ; la palette, la loupe, le badge et l'avatar de l'en-tête ; l'estimation en semaines (partout, parent compris) ; « J+1, J+3… » ; l'anneau « Ma progression » ; « Où j'en suis » dans Profil ; le dessin Racines ; le filtre « Ma classe et ses racines » ; les étiquettes Découverte, Entraînement, Maîtrise et le chrono de l'exercice ; « Voir l'effet sur mon graphe » ; « Réserver un cours » sur /travail |

---

## 7. Ce que le débat a apporté

### 7.1 L'optimiste (18 positions)
- **Le cœur est sain** : exercice, correction, carte défi, carte mentale, plan de contrôle. La refonte est surtout une soustraction autour de lui.
- **« J'ai un contrôle » est la fonction la plus vendable**, et elle est enterrée.
- **Le stock de contenu** (2 002 exercices, 1 801 défis) est un avantage que deux personnes ne pourraient pas refaire.
- **Sur ordinateur, le graphe se répare** par un réglage de cadrage : il avait raison, l'arbitre l'a vérifié.
- **Renommer « Cartes » en « Cours » serait un autre faux ami** : d'où « Leçons ».
- **Erreurs relevées par l'arbitre :** la promesse « même si elle date » est fausse (plancher de deux classes), et son correctif « S » de la redescente ne suffit pas.

### 7.2 Le pessimiste
- **Le vrai risque, c'est qu'aucun enfant n'ait touché l'application**, et que le plan éloigne ce moment (lycée avant la bêta, 35 tests manuels en attente).
- **Les bandeaux ne sont qu'un rangement**, puisque « Essentiel » n'a rien changé. L'arbitre lui donne raison sur le constat, tort sur la conclusion : Essentiel n'enlevait rien.
- **Le moteur fait piétiner l'élève faible** : c'est le point le plus grave, et l'arbitre l'a retenu.
- **Corriger la redescente réintroduit la honte** (« 9 canards » pour une 4e) si l'on n'enlève pas en même temps les classes affichées. Les deux partent donc ensemble.
- **Plusieurs niveaux d'interface ne sont pas tenables** : d'où les deux paliers légers. Il surestimait le coût des ambiances, qui sont des variables CSS déjà testées.
- **« Le graphe sert d'abord à ses créateurs. »** Écarté au téléphone pour sa conclusion (supprimer l'onglet), mais gardé comme option B.

### 7.3 L'imaginatif (16 idées)

| Idée | Statut |
|---|---|
| **La séance en sandwich** : un bouton lance une suite fermée qui commence et finit par une réussite ; exemple résolu après deux erreurs ; sortie après trois | Règles d'arrêt en C13 ; échauffement et sortie testés d'abord sur papier (T9) |
| **La porte et le miroir** : /travail annonce avant la séance, montre ce qui a bougé après | Partiellement repris (état « journée finie ») |
| **Le pont vers ta classe** au lieu du graphe au primaire | Testé sur papier (T5) |
| **Le résultat du test en trois cases** : ta classe, l'étape d'entre deux, à débloquer | **Retenu** en C11 |
| **Le mode à deux au CP-CE1** : le parent lit et tape | Après la bêta, pour rouvrir le CP |
| **Des nombres générés** pour que les exercices ne se répètent pas, sans IA | Mesure en C13 (la part des racines qui sont du calcul), décision ensuite |
| « Je ne comprends pas la question » : séparer la lecture des maths | Après la bêta |
| Le lendemain du contrôle (« Comment ça s'est passé ? »), « En ce moment en classe », une page pour la maîtresse, la fiche du frigo, « Montre-le à quelqu'un » | Après la bêta, selon le test |
| Pas de test à l'entrée, évaluation continue | Écarté, sauf si le test montre de la détresse chez 2 enfants sur 5 |
| Une démonstration de 60 secondes sans compte | Après C13 : elle montrerait aujourd'hui une redescente que le moteur ne fait pas |

---

## 8. Ce que dit le web (veille)

- **Une seule prochaine action :** les produits pour enfants convergent sur ce choix (Zearn, Khan Academy Kids avec un bouton au centre, Khan Academy en 2026 avec une file « ce qui vient ensuite », Duolingo avec un chemin). C'est une pratique, pas une preuve d'apprentissage.
- **Personne ne montre son graphe complet au téléphone :** ALEKS, IXL et Khan le gardent sous le capot et montrent un chemin, une liste ou un agrégat par domaine.
- **Sans enseignant, l'écran doit faire le travail de l'enseignant.** Lalilo, Adaptiv'Math, Kwyk et Labomep passent par la classe. Les vrais comparables de Racine sont Khan Academy Kids, Duolingo et Synthesis.
- **Le jeune lecteur :** Lalilo et Mathia ont des consignes orales. Racine n'en a aucune.
- **Pas de tour guidé :** NN/g ne trouve pas de gain aux tutoriels en cartes. Mieux vaut une interface qui se passe d'explication.
- **Une source de ton étude d'engagement est trop forte :** la recommandation 8 de la CNIL ne parle pas de séries (rapport 05). L'interdit reste défendable, sur d'autres fondements.

**Les 5 faux amis :**
1. la série façon Duolingo ;
2. la mascotte ou l'univers de jeu comme remède au « je ne sais pas quoi faire » ;
3. le grand graphe comme vitrine ;
4. l'interface qui s'adapte toute seule à l'usage ;
5. le tour guidé.

Un sixième : les chiffres d'efficacité des concurrents, qui ne portent que sur les élèves assidus.

**Prudence sur les sources :** l'agent n'a ouvert aucune application concurrente. Ses sources sont des pages d'éditeurs, des centres d'aide et des études, marquées « lue » ou « extrait » dans le rapport 05.

---

## 9. Le test avec cinq enfants (à faire entre C12 et C13)

| | |
|---|---|
| **Qui** | Un CE2, deux CM2 dont un en difficulté, une 5e, une 4e, de votre entourage. Un parent présent à chaque fois |
| **Règles** | Accord écrit du parent ; 30 minutes au plus ; jamais seul avec l'enfant ; « on teste l'application, pas toi » ; on n'aide pas, on note |
| **Matériel** | Ton téléphone Android (installation par câble), des comptes neufs sur tes adresses (l'email d'accord ne part qu'à l'adresse du compte avant le bloc D), le prototype du graphe, cinq maquettes papier |
| **Rôles** | Gauthier mène et chronomètre. Marius note mot pour mot, et relève chaque réponse juste refusée |

| Tâche | Consigne | Seuil de décision |
|---|---|---|
| T1 | « Crée-toi un compte et commence » | Détresse pendant le test chez 2 enfants sur 5 : on arrête le test après cinq « je ne sais pas » |
| T2 | « Montre ce que tu fais maintenant » | 4 sur 5 touchent le bouton plein en moins de 10 s |
| T3 | Après une séance : « C'est fini pour aujourd'hui ? » | 4 sur 5 répondent oui |
| T4 | « Que veut dire : à débloquer, rappel, leçon, contrôle, grand problème ? » | Un mot compris par moins de 3 sur 5 est remplacé |
| T5 | Trois maquettes du bandeau 4 | La version choisie par 3 sur 5, jamais celle que le CM2 en difficulté lit comme un échec |
| T6 | Prototype puis graphe actuel : « Que dois-tu travailler, et pourquoi ? » | Si 3 sur 5 répondent avec la fiche, l'option A est confirmée |
| T7 | Collégiennes : « Tu as un contrôle vendredi, prépare-le » | Bandeau trouvé seule en moins de 2 min |
| T8 | CM2 en difficulté : la notion à l'oral, puis le grand problème | S'il échoue sur la lecture en sachant la notion, on lève le verrou (Q8) |
| T9 | Deux séquences d'exercices imprimées, deux soirs | La séquence « sandwich » l'emporte chez 2 sur 2 en difficulté : elle entre en C13 |
| T10 | Deux jours après, on ne demande rien | Rouvre-t-il l'application seul ? Premier signal de rétention |
| T11 | Marius, côté contenu | Une seule réponse juste refusée bloque la bêta jusqu'à correction |
| T12 | Aux parents : la notification « Ta flamme s'éteint ce soir » un dimanche de repos | Utile ou injuste : nourrit Q7 |

**Limite :** cinq enfants montrent où l'on se perd et ce qui blesse. Ils ne mesurent ni l'apprentissage ni la rétention : la rétention se mesure en bêta, à qui revient la deuxième semaine.

---

## 10. Séquencement et répartition

**Avant tout : clore C10** (tu essaies les tests manuels n° 35 et 33).

| Sprint | Contenu | Gauthier | Marius | Migration |
|---|---|---|---|---|
| **C11. Vérité et premier jour** (S) | Remontée en haut de page ; résultat du test en un écran, sans semaines ; /bienvenue vers le test ; test sans niveau de classe ni rouge ; promesse vraie sur /connexion ; retour Android ; textes faux corrigés ; `lib/mots.ts` et les nouveaux noms ; exercice sans étiquettes ni chrono ; masquages du primaire ; flamme à la semaine sur l'écran | Valide les mots, essaie le retour Android | Relit le lexique et tous les nouveaux textes | Non |
| **C12. /travail en quatre bandeaux** (M) | Partie 3 entière, fin de journée, `prochainPas`, tableaux supprimés, ambiance dans Profil, planche de captures automatique de tous les états pour que tu les regardes en une page | Code avec Claude, regarde la planche | Prépare le test : familles, maquettes papier | Non |
| **Test des enfants** | Partie 9 | Mène | Observe, note | |
| **C13. Un moteur qui avance** (M) | Redescente (exemple résolu après deux erreurs, sortie après trois, marche d'en dessous), exercices jamais vus d'abord, verrou selon Q8, notifications selon Q7 | Tranche Q7 et Q8 | Vérifie que les corrigés se lisent comme exemples résolus | Probablement non, à confirmer |
| **C14. Parcours et graphe** (M) | Partie 4, Leçons filtrées par classe avec la recherche, Profs regroupés | Code ; choisit la forme du bandeau 4 d'après le test | Relit chapitres et fiches | Non |
| **Bloc D**, puis **bêta du CE2 à la 3e** | Inchangé, plus la connexion Google native et la vérification juridique de l'annuaire d'élèves mineurs | | | |

**Si le temps manque :**
- C12 livre d'abord la version minimale des paliers ;
- C14 se réduit aux réparations du graphe (rien d'éteint, « Tout voir » honnête, défilement libéré) et au tableau seul.

**Peut glisser après la bêta :** Profil en sous-écrans, le texte en `rem`, le graphe plein cadre sur ordinateur, le mode à deux du CP.

### Le lycée, à revoir à la lumière de l'audit

Dans `PLAN_LYCEE.md`, j'avais recommandé de lancer le lycée avant la bêta. **L'arbitre et le pessimiste recommandent l'inverse, et je me range à leur avis, avec une nuance :**
- **Pourquoi attendre :** C13 peut changer la forme même des exercices (nombres générés, exemples résolus). Produire 1 260 exercices de lycée avant de le savoir, c'est risquer de les refaire.
- **La nuance :** le cache en IndexedDB, prévu dans L0, corrige un défaut qui touche déjà le collège. Il peut entrer dans C11 ou C12.
- **Ma recommandation :** lancer le lycée en autonomie juste après C13, en parallèle de C14 (dans un `git worktree`).

---

## 11. Tes questions (réponds par oui ou non ; ma recommandation est en gras)

| # | Question | Reco | Décision passée touchée |
|---|---|---|---|
| Q1 | Le bandeau 4 compte-t-il tout ce qui va jusqu'à ta classe, au lieu de ta classe seule ? | **Oui** | 02/11 « Ma progression sur la classe » (l'esprit est gardé : rien au-delà) |
| Q2 | Supprime-t-on les quatre tableaux de bord ? | **Oui** | 03/11 |
| Q3 | L'ambiance passe-t-elle dans Profil, hors de l'en-tête ? | **Oui** | 03/11 |
| Q4 | Les révisions espacées passent-elles dans le bouton Commencer ? | **Oui** | 02/11 (respectée sous forme de file) |
| Q5 | Un seul bouton plein, toujours au même endroit, collège compris ? | **Oui** | aucune |
| Q6 | Onglets : Travail, Parcours, Leçons, Profs, Profil, sans Profs au primaire ? | **Oui** | aucune |
| Q7 | Retire-t-on pour les moins de 15 ans « Ta flamme s'éteint ce soir » et « Ta série s'est arrêtée hier », remplacés par « Une séance aujourd'hui et ta semaine est tenue » ? | **Oui** | 02/11 et 03/11 |
| Q8 | Lève-t-on le verrou du super exercice pour les compétences sous la classe de l'élève ? | **Oui** (à confirmer par T8) | 20/10 |
| Q9 | Bêta du CE2 à la 3e, CP et CE1 fermés pour l'instant ? | **Oui** | 19/10 (reporté, pas abandonné) |
| Q10 | Au téléphone, vue Programme à la place du dessin, et Racines retiré sur ordinateur ? | **Oui** | 03/11 (C7) |
| Q11 | La loupe quitte-t-elle l'en-tête, la recherche passant en tête de Leçons ? | **Oui** | 03/11 (C8) |
| Q12 | L'inscription par le parent (compte enfant sans email) attend-elle après la bêta ? | **Oui** | aucune |
| Q13 | Le lycée attend-il le test des enfants et C13 ? | **Oui** (partie 10) | contredit ma question 1 de `PLAN_LYCEE.md` |
| Q14 | La promesse dit-elle « jusqu'à deux classes en arrière » ? | **Oui** | 26/10 (plancher gardé) |
| Q15 | Test avec cinq enfants entre C12 et C13, et rien de nouveau construit avant ? | **Oui** | aucune |

Deux arbitrages que je prends moi-même sauf avis contraire : « Mon mois » passe en bas de Programme ; le dessin choisi sur ordinateur reste gardé sur l'appareil.

**Si tu réponds « ok pour tes recos »,** j'ouvre C11 : présentation du plan détaillé, puis code.

---

## 12. Limites

- **Aucun enfant observé.** Les ressentis sont des hypothèses, et la partie 9 les vérifie.
- **Non vérifié sur appareil :** le retour Android, le clavier réel qui masque « Valider », le bouton Google sur Android. Les captures viennent de Chromium avec des dimensions de téléphone.
- **Données de démonstration :** Léa a 0 jour de série et 0 progression par construction. Jules est le pire cas (« Je ne sais pas » partout).
- **Sources web :** reprises du rapport 05. Certaines pages n'ont été vues qu'en extrait, c'est marqué dans le rapport.
- **Seuils proposés** (trois rappels par séance, six réponses pour finir la journée, cinq « je ne sais pas ») : points de départ, pas des chiffres de recherche.
- **« Sans migration » pour C13** est une déduction de la lecture du code, à confirmer à l'ouverture du sprint.

## 13. Les rapports complets

Dans `_travail/audit_ux/` :

| Fichier | Contenu |
|---|---|
| `01_ui_mobile.md` | 10 changements mobiles classés, maquettes ASCII des 6 états, mesures de hauteur et de taille de texte |
| `02_ui_web.md` | Inventaire des écrans et des 37 notions, premier contact compté, maquettes à 1366 px, liste W1 à W26 |
| `03_pedagogie_psychologie.md` | Parcours de Jules vécu écran par écran, tableau du vocabulaire par âge, attentes du CP à la terminale |
| `04_graphe_mobile.md` | Mesures géométriques, 8 options avec maquettes, prototype |
| `05_veille_web.md` | Comparatif de 18 produits, références sur les interfaces pour enfants, cadre légal, sources marquées |
| `06_optimiste.md`, `07_pessimiste.md`, `08_imaginatif.md` | Le débat |
| `09_arbitrage.md` | Toutes les décisions, les erreurs des experts corrigées, les idées écartées avec leur motif |
| `captures/`, `complements/` | 124 captures de départ, prototypes, scripts et mesures des agents |
