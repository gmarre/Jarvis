# Retours de Gauthier du 25 novembre 2026 : liste de référence

> **Liste permanente.** Elle ne se supprime pas, ne se fusionne pas dans un autre « reste à faire » et ne s'archive pas, même quand d'autres listes viendront après. Elle sert à se demander : *ai-je rempli toutes les conditions du 25/11/26, et où en est-on depuis ce point ?*
>
> Règles : une case cochée = livré **et** vérifié (tests, ou essai de Gauthier noté dans `TESTS_MANUELS.md`). On coche `[x]` en ajoutant la date et le commit en fin de ligne. Une case commencée reste vide, avec « en cours » en fin de ligne. Le texte d'origine est recopié mot pour mot au §16.

**Avancement : 61 / 78** (à recompter à chaque case cochée ; 70 cases du 25/11, 7 cases de design ajoutées le 1/12 et U8 le 2/12, §14 bis)

## 0. Ordre de passage (chef de projet, 25/11/2026)

Décisions de Gauthier du jour dans `DECISIONS.md` (voies du lycée, visuels par le code, étoiles, messages réservés au mentorat).

| Sprint | Cases | Base | État |
|---|---|---|---|
| **R11 rapides** | A1, A2 (écran), K1, K2, S1, S2 | non | **fait** le 25/11 (essai n° 66) |
| R12 comptes et parent | A2 (invitation), A3, A4, A5, D1 à D7, G2 | 0051 | **fait** le 26/11 (`7f43cfb`), 0051 en base, essai n° 67 ; D6 avec R16 |
| R13 mentorat et cours ponctuels | E5, C1 à C5, M1 à M7, P3 | 0053 | base et premiers écrans faits le 26/11 (`fb90352`) ; **R13 fait**, 0053 en base le 26/11 |
| R14 messages et notifications | E1 à E4 | 0053 | **fait** : E1 à E3 le 26/11 ; E4 réussi à l'essai n° 79 le 1/12 |
| R15 Mon chemin et graphe | H1 à H5, G1 | non | **fait** le 26/11, essai n° 70 ; G2 fait en R12 |
| R16 synthèse des devoirs blancs | B1 à B5, P4, D6 | 0052 | **fait** le 26/11 (`22e7e4c`), 0052 en base, essai n° 68 |
| R17 paramètres | R1 à R3 | non | R1 à R3 faits le 26/11 |
| R18 professeur | P1, P2, P5 | non | **fait** le 26/11 (P2 avec R13) |
| **Visuels** (contenu, en parallèle) | V1 à V5 | non | V1 et V2 : 100 % des parties CP à 3e, publiées le 1/12 ; reste l'essai n° 80 ; V5 mesure en place |
| **Lycée** (contenu, en parallèle) | L1 à L9 | non | L2 fait ; **pilote de seconde publié le 26/11** (34 compétences, 204 exercices, 7 cartes, 163 défis, 34 super exercices) ; **étape 13 (suite de la seconde : arithmétique, calcul, vecteurs, droites) publiée le 1/12** (29 compétences, 174 exercices, 6 cartes, 104 défis, 29 super exercices) ; **étape 14 (fin de la seconde : information chiffrée, statistiques, probabilités conditionnelles, Python) publiée entière le 3/12** (24 compétences, 144 exercices, 5 cartes, 92 défis, 24 super exercices) : **la seconde est complète** ; reste la 1re, puis la terminale |
| **Design** (ajout du 1/12, important) | U1 à U8 | 0054 | U1 fait ; U2 à U6 et U8 codés du 1/12 au 2/12 (socle, accueil A, M2, espace Mentorat, huit ambiances ; 0054 en base le 3/12), essais n° 82 à 86 ; reste U7 (chaque écran) |

---

## 1. Élève : messages et notifications

- [x] **E1** Accueil : les messages du professeur mentor ressortent beaucoup plus (carte en tête, couleur forte, icône message). (fait le 26/11, R13 et R14 `fb90352`, 0053 en base, essai n° 71)
- [x] **E2** Une icône « Messages » dans l'application, avec une belle pastille de notification (nombre de non lus). (fait le 26/11, R13 et R14 `fb90352`, 0053 en base, essai n° 71)
- [x] **E3** Notifications Racine beaucoup plus visuelles et marquantes dans l'application (bannière, animation, son ou vibration au choix). (fait le 26/11, R14, 0053 en base, essai n° 75)
- [x] **E4** Notifications sur le téléphone (Android) pour un message du mentor, un devoir, un rappel. (fait : codé le 30/11, Firebase, fonction `notifier` ; **essai n° 79 réussi le 1/12** après réglage du lancement des applications sur le Honor, envois confirmés dans les journaux ; les rappels de travail sonnaient déjà par les notifications programmées du sprint B1)
- [x] **E5** Messages seulement entre un mentor et son mentoré, dans les deux sens (l'élève peut poser une question). (fait le 26/11, R13 et R14 `fb90352`, 0053 en base, essai n° 71)

## 2. Mentorat : un vrai espace partagé

- [x] **M1** À l'acceptation du mentorat, une **fiche synthèse** qui dit ce qu'on va faire les prochaines semaines : premier contact avec le professeur, parcours du graphe, détail des objectifs, points hebdomadaires réguliers, moyens de communication, bilans à 3, 6 et 9 semaines. (fait le 26/11, R13, 0053 en base, essai n° 73)
- [x] **M2** Phrase portée par la fiche : « Ce n'est pas de la chance, c'est de l'organisation et du travail. » (fait le 26/11, R13, 0053 en base, essai n° 73)
- [x] **M3** Espace partagé professeur et élève : objectifs, jalons, ce qu'on doit travailler, exercices donnés, où on en est. (fait le 26/11, R13, 0053 en base, essai n° 73)
- [x] **M4** Le mentor peut envoyer des messages, des devoirs, des objectifs ; l'élève peut poser des questions. (fait le 26/11, R13, 0053 en base, essai n° 73)
- [x] **M5** Suivi statistique du mentoré (progression du graphe, exercices, régularité, objectifs atteints). (fait le 26/11, R13, 0053 en base, essai n° 73)
- [x] **M6** Tableau de bord du professeur : fiche synthèse de chaque élève mentoré, pour voir d'un coup d'œil où il en est et comment ça se passe. (fait le 26/11, R13, 0053 en base, essai n° 73)
- [x] **M7** Bilans 3, 6, 9 semaines datés, visibles par l'élève, le mentor (et le parent). (fait le 26/11, R13, 0053 en base, essai n° 73)

## 3. Cours ponctuels, hors mentorat

- [x] **C1** Chercher les professeurs qu'on a eus en cours (élève) et les élèves qu'on a eus en cours (professeur), et voir qui est mentor ou mentoré. (fait le 26/11, R13, 0053 en base, essai n° 72)
- [x] **C2** Hors mentorat : **aucun** message, devoir, objectif ni fiche personnelle. Le cours reste un « one-shot ». (fait le 26/11, R13 et R14 `fb90352`, 0053 en base, essai n° 71)
- [x] **C3** Après chaque cours, un compte rendu donné par le professeur à **chaque** élève. (fait le 26/11, R13, 0053 en base, essai n° 74)
- [x] **C4** Juste après le cours, l'élève note le professeur sur 5 étoiles, en un geste, avec un commentaire facultatif. (fait le 26/11, R13 et R14 `fb90352`, 0053 en base, essai n° 71)
- [x] **C5** Le professeur ouvre ses créneaux au choix : à ses mentorés, à ses anciens élèves, ou à tous. (fait le 26/11, R13 et R14 `fb90352`, 0053 en base, essai n° 71)

## 4. « Ma séance d'aujourd'hui » (problème bêta)

- [x] **S1** Voir d'un coup d'œil quel rappel on va faire (nom de la notion, pas seulement « rappel »). (fait le 25/11, R11, essai n° 66)
- [x] **S2** Retirer le mot « ensuite », répété et rébarbatif. (fait le 25/11, R11, essai n° 66)

## 5. « Mon chemin » (problème alpha)

- [x] **H1** Ordre lisible : en haut la racine, puis les étapes intermédiaires, puis le but. (fait le 26/11, R15, essai n° 70)
- [x] **H2** Dire clairement ce qu'est chaque point (racine, étape, but) et pourquoi il est « à faire ». (fait le 26/11, R15, essai n° 70)
- [x] **H3** Vue en grand : montrer le vrai but et les étapes intermédiaires (aujourd'hui on ne voit que « Résoudre x² = a »). (fait le 26/11, R15, essai n° 70)
- [x] **H4** Soit le graphe directement (le point non fait et l'objectif), soit une explication étape par étape de pourquoi chaque point bloque le but. (fait le 26/11, R15, essai n° 70)
- [x] **H5** Corriger la logique : « x² = a » est donné comme bloquant alors que tous ses prérequis sont débloqués. (fait le 26/11, R15, essai n° 70)
- [x] **H6** (Gauthier) Envoyer la capture d'écran de « Mon chemin ». (fait le 26/11, R15, essai n° 70)

## 6. Graphe

- [x] **G1** Les notions non sues de sa classe ou des classes antérieures ressortent nettement (rouge ou autre design) : ce sont elles qui bloquent, l'élève devrait les savoir. (fait le 26/11, R15, essai n° 70)
- [x] **G2** Graphe d'un élève vu par le professeur : les bulles rondes de l'élève (la référence), plus l'ancien graphe. (fait le 26/11, R12, essai n° 67)

## 7. Visuels : gros chantier, partout

- [x] **V1** Leçons : plus de schémas, dessins, photos. (CP à 3e : 357 parties de leçon sur 357 avec un visuel le 1/12, lots VA à VD relus, fusionnés et publiés le 1/12 ; reste l'essai n° 80 ; **essai n° 80 validé par Gauthier le 3/12**)
- [x] **V2** « Voir autrement » : plus visuel encore (schémas, dessins, photos). (CP à 3e : 357 parties de leçon sur 357 avec un visuel le 1/12, lots VA à VD relus, fusionnés et publiés le 1/12 ; reste l'essai n° 80 ; **essai n° 80 validé par Gauthier le 3/12**)
- [ ] **V3** Petites vidéos ou animations d'une dizaine de secondes.
- [ ] **V4** Plus de visuel dans toute l'application (accueil, cartable, graphe, exercices, corrigés).
- [x] **V5** Mesure : nombre de visuels par leçon et par « Voir autrement », suivi jusqu'à couvrir tout le CP à la 3e. (26/11/26 : `scripts/mesure_visuels.py --ecrire`, tableau et historique dans `pilotage/MESURE_VISUELS.md` ; départ CP à 3e : 151 parties de leçon couvertes sur 357, 42 % ; à relancer après chaque lot de visuels)

## 8. Cartable et fiches

- [x] **K1** Supprimer la boucle infinie : « Fiche à imprimer », puis « Leçons », puis « Retour » doit ramener au Cartable. (fait le 25/11, R11, essai n° 66)
- [x] **K2** Voir d'un coup d'œil à quel niveau (classe) appartient chaque notion. (fait le 25/11, R11, essai n° 66)

## 9. Devoirs blancs, brevet blanc, annales, bac

- [x] **B1** Après un devoir blanc, un brevet blanc ou des annales (puis le bac), une **fiche synthèse du niveau** ajoutée au profil ou au graphe. (fait le 26/11, R16 `22e7e4c`, 0052 en base, essai n° 68)
- [x] **B2** Des recommandations tirées des réussites et des échecs : « commence par ça, puis ça, puis ça ». (fait le 26/11, R16 `22e7e4c`, 0052 en base, essai n° 68)
- [x] **B3** Un plan pour les prochaines semaines, proposé à l'élève (« Es-tu d'accord ? »). (fait le 26/11, R16 `22e7e4c`, 0052 en base, essai n° 68)
- [x] **B4** Accepté, il entre directement dans les activités et le planning. (fait le 26/11, R16 `22e7e4c`, 0052 en base, essai n° 68)
- [x] **B5** La synthèse est visible par le mentor et par le parent. (fait le 26/11, R16 `22e7e4c`, 0052 en base, essai n° 68)

## 10. Connexion et comptes

- [x] **A1** La première page est « Se connecter », pas « Créer un compte ». (fait le 25/11, R11, essai n° 66)
- [x] **A2** Plus de « Créer un compte parent » sur la page de connexion. (fait le 25/11, R11, essai n° 66)
- [x] **A3** Élève de moins de 15 ans : à la création de son compte, un email part au parent ; le parent accepte, crée son compte avec son propre mot de passe et arrive sur son tableau de bord. (fait le 26/11, R12, essai n° 67)
- [x] **A4** Élève de 15 ans ou plus (ou qui a contourné) : il ajoute un parent par son email ; un lien part ; le parent crée son compte. (fait le 26/11, R12, essai n° 67)
- [x] **A5** L'élève ne peut pas modifier l'email de son parent. (fait le 26/11, R12, 0051 en base, essai n° 67)

## 11. Tableau de bord parent

- [x] **D1** Toutes les statistiques de l'enfant. (fait le 26/11, R12, essai n° 67)
- [x] **D2** Son graphe (bulles rondes). (fait le 26/11, R12, essai n° 67)
- [x] **D3** Les exercices faits. (fait le 26/11, R12, essai n° 67)
- [x] **D4** Une synthèse de ce sur quoi il doit progresser. (fait le 26/11, R12, essai n° 67)
- [x] **D5** Avant le brevet ou le bac : est-il sur la bonne voie ou en retard ? (fait le 26/11, R12, essai n° 67)
- [x] **D6** Les synthèses de ses devoirs blancs (§9). (fait le 26/11, R16 `22e7e4c`, 0052 en base, essai n° 68)
- [ ] **D7** (Gauthier) Voir enfin le tableau de bord parent en vrai, une fois A3 et A4 faits. (possible dès maintenant : mode démonstration, « Espace parent (Claire) », ou essai n° 67)

## 12. Paramètres (élève et professeur)

- [x] **R1** Refonte : chaque modification dans une fenêtre (pop-up ou feuille du bas), plus dans la colonne étroite des paramètres. (fait le 26/11, R17, essai n° 69)
- [x] **R2** Rien ne dépasse de la case (email ou nom longs), sur téléphone comme sur ordinateur. (fait le 26/11, R17, essai n° 69)
- [x] **R3** Présentation plus visuelle et plus large, inspirée des bons réglages existants. (26/11/26, R17 : fenêtres, puis liste en trois groupes titrés « Moi », « Mes proches », « Mon compte et mes données », une pastille d'icône colorée par ligne, comme les réglages d'un téléphone ; essai n° 77)

## 13. Espace professeur

- [x] **P1** Statistiques enrichies. (fait le 26/11, accueil professeur, essai n° 76)
- [x] **P2** Compte rendu du dernier cours enrichi ; chaque élève a le sien. (fait le 26/11, R13, 0053 en base, essai n° 74)
- [x] **P3** Distinction nette dans l'écran : élèves mentorés et élèves eus en cours. (fait le 26/11, R13, 0053 en base, essai n° 72)
- [x] **P4** Accès aux synthèses des brevets blancs et devoirs blancs de ses élèves mentorés. (fait le 26/11, R16 `22e7e4c`, 0052 en base, essai n° 68)
- [x] **P5** Plus de convivialité et de chaleur ; voir plus facilement ce qu'on peut faire (pas prioritaire). (fait le 26/11, accueil professeur, essai n° 76)

## 14. Lycée : lancer le chantier maintenant, en parallèle

- [x] **L1** Lancer le chantier lycée maintenant, en parallèle des points ci-dessus (la génération du contenu est longue). (lancé le 25/11 : recherche des voies, cartographe de la seconde, figures du lycée)
- [x] **L2** Vérifier les voies et leurs évolutions récentes (réformes), et fixer ce qu'on couvre. (fait le 25/11 : `_travail/lycee/L2_voies.md`, vague 2 fixée dans `DECISIONS.md`)
- [ ] **L3** DAG du lycée (seconde, première, terminale, selon L2).
- [ ] **L4** Leçons et exercices de chaque notion.
- [ ] **L5** Visuels du lycée (courbes, figures, schémas).
- [ ] **L6** Les gros problèmes de chaque notion.
- [ ] **L7** Les devoirs blancs de chaque notion.
- [ ] **L8** Les bacs blancs de tous les domaines (et l'épreuve anticipée de première).
- [ ] **L9** Synthèse et recommandations après un bac blanc (§9 appliqué au lycée).

## 14 bis. Objectifs de design de l'application (ajout de Gauthier du 1er décembre 2026, important)

> « L'application mobile pour moi n'est pas au niveau, tout comme l'application web. » Ces cases comptent avec les 70 autres. Texte d'origine au §17.

- [x] **U1** Un agent expert en interface : il audite les vrais écrans (téléphone et ordinateur), propose des maquettes, Gauthier choisit, puis on code. (agent `.claude/agents/ui-designer.md` créé le 1/12 ; audits de l'accueil et du socle rendus le 1/12, `_travail/design/` ; **toutes les recommandations acceptées par Gauthier le 2/12** : socle durci, texte jusqu'à 120 %, accueil A, Messages M2 et écran Mentorat unique, devoirs vers « Cette semaine », règles de finition partout)
- [x] **U2** Écran d'accueil beaucoup plus clair, sur téléphone comme sur ordinateur. (accueil A codé le 2/12, `af1a71b` ; socle et échelle de texte `9a1fae3`, `e92b1d2` ; essais n° 83 et 84 ; **essais n° 83 et 84 validés par Gauthier le 3/12**)
- [ ] **U3** Place de Messages : pas forcément en haut, à décider sur maquettes. (option M2 codée le 2/12 : plus d'icône pour l'élève, carte « Mon mentor » à l'accueil, pastille sur l'onglet Mentorat ; espace Mentorat à trois onglets `2e17d95` ; pas de Mentorat au primaire, confirmé le 3/12 ; essais n° 84 et 85)
- [ ] **U4** Lien vers le mentorat bien fait : depuis l'accueil, une notification ou un message, on arrive au bon endroit. (carte « Mon mentor » : non-lu vers l'onglet Messages, sinon « Cette semaine » ; notifications de message et de devoir vers le bon onglet, `notifier` v3 ; essai n° 85 ; **essai n° 85 du 3/12 : espace Mentorat à retravailler**, objectif concret du programme avec taux de réussite, bilans, plus visuel, en cours)
- [ ] **U5** La pastille et la bannière d'un message s'effacent dès que le message est lu. (codé le 1/12 : compteur relu à l'ouverture du fil ; essai n° 82)
- [ ] **U6** La barre du bas (Accueil, Graphe, Cartable, Profil) s'efface au défilement vers le bas et revient en remontant. (codé le 1/12 ; essai n° 82)
- [ ] **U7** Toute l'application « au niveau » : après l'accueil, chaque écran repassé par l'agent d'interface (mobile et web).
- [x] **U8** Jeux de couleurs retravaillés : plusieurs palettes proposées en maquettes, Gauthier en sélectionne. (« Travaille aussi les jeux de couleurs encore et on en sélectionnera », 2/12) (Gauthier garde les huit palettes le 2/12 ; codées `188aa58`, 0054 collée et vérifiée le 3/12 ; essai n° 86 ; **essai n° 86 validé par Gauthier le 3/12**)

## 15. Hygiène de la liste

- [ ] **Z1** Chaque livraison de cette liste a sa ligne d'essai dans `TESTS_MANUELS.md`. (règle permanente ; audit du 26/11/26 : toutes les cases d'écran cochées ont leur essai, V5, L1 et L2 n'en demandent pas)
- [ ] **Z2** Point d'avancement de cette liste à chaque fin de session (compteur en tête).

---

## 16. Texte d'origine (25 novembre 2026, mot pour mot)

Je vais dans ce message faire une synthèse de tout le travail qui a été fait sur l'application Racine jusqu'ici. Donc je commence avec la partie concernant les élèves sur l'accueil il faut que les messages de ton prof mentoré popent beaucoup plus avec en plus un logo message. Et sur l'application il faudra bien avoir un logo message avec une belle notification. Il faut que les notifications Racine soient beaucoup plus visuelles et marquantes. Le mentorat est pour l'instant une coquille vide alors que quand tu acceptes le mentorat, alors il faut avoir une fiche synthétique qui doit te permettre de savoir ce que tu vas faire avec ce mentorat dans les prochaines semaines. Le premier contact avec le professeur, le parcours de ton graphe, détail de tes objectifs, mise en place des points réguliers hebdomadaires, moyens de communication, les points trimestriels à trois, six, neuf semaines pour évaluation des progrès. C'est pas de la chance, c'est que de l'organisation et du travail. Message uniquement avec les profs mentors ou avec les élèves mentorés. En gros, tu peux chercher si tu n'es pas mentor ou mentoré des élèves ou des professeurs que tu as eus en cours. Par contre, pas d'échange de messages et pas de devoir, pas de fiche personnelle à la limite simplement un rapport, un compte-rendu si un cours a été effectué qui est donné par le professeur et l'élève lui peut noter le professeur sur cinq étoiles rapidement après le cours. Il peut mettre un commentaire. Mais par contre pour la partie mentoré, là on a vraiment une fiche synthèse des objectifs, des jalons, de ce qu'on doit travailler, des exercices donnés. Donc vraiment un espace partagé entre le professeur et l'élève pour savoir où on en est du mentorat. Aussi c'est la partie bêta. Ma séance d'aujourd'hui, je trouve qu'il y a un problème. On a besoin de savoir en un coup d'œil quel est le rappel qu'on va faire. Et surtout il faut enlever le mot ensuite à chaque fois qui est très rébarbatif. Un autre problème que j'appelle alpha, c'est mon chemin. Voir le screen que je vais mettre. Pour moi là c'est pas clair. Les premiers points sont pas remplis. Ils sont dits à faire. Mais cela veut dire quoi si c'est pas le but ou si c'est pas la racine ? Moi je partirais en haut de la racine, puis les étapes intermédiaires et les buts. Et en plus quand je clique sur le chemin en grand, j'ai juste résoudre par exemple x carré égale a alors que le but n'est pas ça. Et on voit pas du tout les étapes intermédiaires. Alors soit on met le graphe direct pour montrer le point qui n'est pas fait et l'objectif, soit on explique pourquoi étape par étape ces points sont bloquants pour arriver à un but. Mais là en plus je pense que la logique est fausse parce que x carré égale a, on peut tout à fait le faire parce que tous les points sont débloqués. Voir le screen
Ensuite, dans le graphe, il faut que les points qui sont non su de ma classe ou des classes antérieures ressortent beaucoup plus en rouge ou je ne sais comment, mais avec un design que tu peux trouver pour bien montrer que ce sont ces points qui sont bloquants parce que pour ma classe ou pour mes classes antérieures, je devrais le savoir. Il y a un gros travail aussi qui a été fait sur les leçons et sur les voir autrement. Mais je pense qu'on peut aller encore plus loin avec encore plus de visuel, de schémas, de photos, de dessins. C'est eux qui sont beaucoup plus parlants. Et en général, je trouve que ça manque beaucoup dans toute l'application. Il faut que ce soit un gros chantier qui me permette d'avoir plus de visuel, plus de vidéos, de schémas. Il faut que ça soit parlant

Aussi, petite remarque, mais quand je clique sur fiche à imprimer, puis leçons, si je fais ensuite retour, je ne retrouve plus du tout dans leçons. En fait, je rentre dans une boucle infinie sans pouvoir revenir à cartable et à tous mes cours. Donc il faut supprimer cette boucle infinie

Dans Cartable j'ai bien aimé ce que tu as fait pour déplier ou non les exercices leçons et cartes mentales qui ne sont pas de ton niveau. Par contre il serait bien quand même de savoir rapidement en un coup d'œil à quel niveau à peu près chaque notion appartient

Quand on fait un devoir blanc ou des annales du brevet et plus tard quand on aura fait le lycée, le bac, il faut vraiment que cela entraîne une synthèse du niveau avec une fiche synthèse qui vient s'ajouter à son profil ou à son graphe, à voir comment on le met, et qui nous sorte des recommandations en fonction des réussites ou des échecs dans le test, avec recommandations. Là je pense qu'il faudrait que tu commences par ça, par ci, par ça. Et voilà comment on l'inclure dans les prochaines semaines. Es-tu ok ? Et après on peut directement l'inclure dans les activités, le planning prochain

Aussi, il faut que la première page de connexion ne soit pas créer un compte, mais bien se connecter. Ça doit être par défaut.

Côté professeur, bon c'est cool j'ai pu regarder. On a amélioré des choses, rajouté des fonctionnalités. C'est vraiment sympa. Cette partie statistique, il faut continuer à l'enrichir. Pareil pour la compte-rendu de la dernier cours réalisé. Je pense que c'est important que chaque élève ait son petit compte-rendu après son cours. Par contre, il faut vraiment maintenant distinguer le mentorat et tout simplement trouver des élèves qu'on a déjà eus en cours. Il y a, comme je l'ai dit au début, aucun moyen d'envoyer un message ou de donner un devoir ou de donner des objectifs à un élève tant qu'il n'est pas mentoré. Donc les cours restent du one-shot avec simplement une remarque sur le cours donné. Et après l'élève est seul. L'avantage du mentorat justement, c'est qu'il y a des objectifs sur les trimestres, trois, six, neuf semaines, les jalons, les messages, des devoirs qui peuvent être envoyés, peut-être des questions qui peuvent être demandées par l'élève, un vrai suivi statistique, un vrai suivi avec une fiche synthèse de l'élève des élèves mentorés dans le dashboard du professeur pour voir où en sont les élèves suivis et comment ça se passe. Et après de la même façon le professeur peut ouvrir des créneaux à des élèves mentorés ou à des élèves qu'il a déjà eus en cours ou à tout le monde. Aussi je m'aperçois que lorsque je clique sur le graphe d'un élève suivi, on n'aperçoit pas les ronds, les bulles rondes que l'on a côté élève, mais le graphe moche initialement. Ça il faut que ça change et qu'on mette les bulles rondes. Maintenant c'est notre référence. Et il faut aussi qu'il ait accès aux synthèses des brevets blancs ou exercices blancs s'il en a fait. Je voudrais quand même un peu plus de convivialité et de chaleur dans cette partie professeur. Je la trouve un peu dure à voir ce qu'on peut faire. C'est pas très important.

Alors par contre une remarque générale sur l'application. Les paramètres, que ce soit des élèves ou des professeurs et leurs changements, je trouve que là il y a vraiment un boulot à faire car déjà quand on modifie une adresse mail ou un nom, ça peut dépasser de la case. C'est pas en dynamique et c'est pas une pop-up qui apparaît. C'est vraiment directement dans les paramètres. Je trouve ça vraiment moche. Des fois ça dépasse. On sent qu'on est contraint par la taille du module paramètres. C'est longiligne. Là je trouve qu'il y a vraiment à faire parce que c'est, bon je sais pas de quoi on peut s'inspirer. Essayer de trouver des choses. Mais que ça soit sur portable ou que ça soit sur web, il faut trouver une solution pour que ça soit plus facile de modifier et plus facile surtout du visuel. Et pareil, là j'ai vu que les élèves peuvent modifier l'adresse mail de leurs parents. Évidemment que non parce que sinon ils vont changer l'adresse mail de leurs parents et puis les parents n'auront plus accès à ce qu'ils font.

Aussi, j'ai vraiment un problème avec la création d'un compte parent. J'ai pas un problème pour le réaliser, mais j'ai un problème de compréhension. Je m'explique. Normalement dès qu'un élève est mineur, à la création de son compte, un email doit être envoyé à son parent pour qu'il accepte que son élève participe à Racine. Mais lui doit à ce moment-là créer son compte avec son mot de passe propre et atterrir sur un dashboard qui permet de voir toutes les statistiques de son enfant. Or pour l'instant la création d'un compte parent est faite de manière indépendante. Or on doit pas pouvoir le voir au départ dans la page de connexion créer un compte parent. car ce n'est que en créant un compte élève qu'automatiquement si celui-ci a moins de 15 ans, alors le parent va devoir se connecter. Donc là pour moi il n'y a pas de sens. Et si un élève qui a plus de 15 ans ou qui a réussi à verner le système veut rajouter un parent par la suite, ça doit être possible en rajoutant son email. Et à ce moment-là un lien lui est envoyé et ça crée automatiquement un lien pour créer son compte parent. Et là le parent crée son compte. J'espère que c'est clair. Du coup, à cause de ça, j'arrive même pas à voir le visuel du dashboard parent. Mais voilà, moi ce que je veux c'est avoir toutes les statistiques de mon fils ou fille, de voir son graphe, de voir les exercices qu'il a faits, d'avoir un peu une synthèse de ce sur quoi il doit progresser. Et s'il est proche d'un brevet ou d'un bac, savoir comment il est sur le chemin, s'il est sur la bonne voie ou s'il est en retard, voilà quelque chose comme ça.

Enfin j'ai l'impression que donc le graphe est cartable vont jusqu'à la troisième maintenant. Donc c'est génial qu'on a tous les exercices, on a les leçons. Bon, comme je l'ai dit, il faut qu'il y ait plus de visuels, plus de graphes si on est capable de générer des petites vidéos, c'est encore génial, une dizaine de secondes. Bon, il faut enrichir tout cela avec vraiment beaucoup de visuels. Mais surtout maintenant il nous faut faire le lycée avec sa complexité, ses différentes voies, les voies qui ont beaucoup évolué depuis la dernière fois. Donc ça il faut s'en occuper maintenant et j'aimerais qu'on lance le chantier. Et je pense que c'est un gros chantier parce que lui aussi va avoir besoin de visuels et puis il va avoir besoin aussi des bacs blancs de tous les domaines, les gros problèmes de chaque notion, les devoirs blancs de chaque notion. Donc là il y a un gros sujet et je pense que maintenant on est prêt pour réussir à passer à cette voie-là une fois qu'on aura réglé les problèmes que je t'ai énoncés juste avant. Mais on peut le faire en parallèle parce que c'est la génération qui va être longue de tous ces cours, de tous ces graphes, de toute cette matière.

## 17. Texte du 1er décembre 2026 (mot pour mot)

Bon il est urgent de créer un agent expert en ui car l'application mobile pour moi n'est pas au niveau tout comme l'application web l'écran ne s'affiche pas bien en particulier l'ecran d'accueil : il faut que ce soit bcp plus clair. L'onglet mesage je ne suis pas sur qu'il faille le mettre en haut. en plus le lien vers le mentorat est mal fait des fois on va sur le message et la notification ne s'en va pas. En plus, je ne recois aucune notification directement sur mon portble par contre je l'ai bien dans l'application elle meme. La barre de tache en bas avec accueil et graphe et cartable et profil doit s'enlever et se remettre au défilement.

Rajoute les objectifs de design de l'application comme un point important et nouveau des actions lists du 25/11 avec les 70 autres.
