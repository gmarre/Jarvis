# Plan des retours de Gauthier du 9 novembre 2026 (validation de l'application)

> Source : message de Gauthier du 9 novembre 2026 au soir, après ses essais sur le web et le téléphone. Ce plan range chaque remarque dans un sprint court. Il ne remplace ni `PLAN_ACCUEIL.md` ni `PLAN_LYCEE.md` : il s'y ajoute. Taille : S environ une semaine, M environ deux semaines, à 4 h par semaine.

---

## 1. Chaque remarque, et où elle est traitée

| # | Remarque | Où | État |
|---|---|---|---|
| 1 | Test d'entrée : on ne sait pas si l'on a réussi | R0 | **Fait** : verdict après chaque question (« Juste ! », « Pas encore » et la bonne réponse) |
| 2 | Toujours le même test d'entrée | R0 | **Fait** : questions et exercices tirés d'après le début de la session ; une reprise retombe sur les mêmes |
| 3 | Exercices proposés trop répétitifs | R0 (test), A10 (volume) | En partie : le test varie ; le reste vient avec plus d'exercices |
| 4 | Fin du test : « Retour à l'accueil » en plus de « Commencer » | R0 | **Fait** |
| 5 | « Voir le dessin complet » ramène l'ancien graphe et les onglets Ma classe, J'ai un contrôle | R0 | **Fait** : écran `/graphe/dessin`, sans les anciens onglets, retour au domaine ; « Racines » retiré |
| 6 | Pastille « +1 / +2 » : réussi, non, ou 1 sur 2 | R0 | **Fait** : « 1/2 », vert si tout est acquis, orange clair en partie, bleu sinon (orange vif si à débloquer) ; la fiche dit « 1 sur 2 acquis » |
| 7 | Les niveaux de maîtrise 1 à 5 ont disparu du graphe | R0 (affichage), R4 (règle) | **Affichage fait** : chiffre dans le point, jauge et phrase dans la fiche ; la règle se revoit en R4 |
| 8 | Réserver : voir tous les professeurs | R0 | **Fait** : tous par défaut (avant : seulement ceux de ses lacunes) |
| 9 | Barre qui défile pour choisir ses professeurs ; par ville, compétence, nom, tuteur | R0, R3 | **Fait** : nom, barre de professeurs (tuteurs en tête), « Mes professeurs », domaine. **Reste** : ville (colonne en base), compétence fine |
| 10 | Calendrier affiché même sans créneau | R0 | **Fait** |
| 11 | Accueil web trop vide | R1 (maquettes), R6 | À voir ensemble |
| 12 | Graphe : arriver sur un domaine déjà ouvert | R0 | **Fait** : le domaine de la priorité du jour, sur ordinateur avec sa fiche ouverte |
| 13 | Leçon illisible sur ordinateur ; plein écran ; plusieurs solutions à maquetter | R1, R2 | À maquetter |
| 14 | Téléphone : un ou deux bandeaux de plus sur l'accueil | R1, R6 | Propositions en R1 |
| 15 | Leçon illisible sur téléphone, nouvelle solution à maquetter | R1, R2 | À maquetter |
| 16 | L'affichage tient-il sur téléphone, tablette, grand écran ? | R5 | Audit à faire |
| 17 | « À débloquer » sur deux lignes quand le domaine en fait deux | R0 | **Fait** : c'est le nom qui passe à la ligne |
| 18 | Pédagogies alternatives dans les leçons, en base | A7, A8 (existants) | À lancer |
| 19 | Revoir la maîtrise et sa gestion par Go | R4 | À faire |
| 20 | Beaucoup plus d'exercices (6 par compétence, c'est peu), de devoirs blancs | A10, A11 | À planifier |
| 21 | Annales du brevet et du bac | A12 | Question de droits d'abord (Q4) |
| 22 | Onglet en haut pour réserver un cours | R0 | **Fait** sur ordinateur (« Réserver un cours », nom provisoire), du collège au lycée |
| 23 | Un jour, un onglet Mentorat | M1 | Plus tard ; pas d'onglet vide (règle du bouton inerte) |
| 24 | Avancer les leçons et le lycée, toutes les spécialités et classes | L0a, L1… (`PLAN_LYCEE.md`), Q5 | En cours (L0b) |

## 2. Ce qui est fait ce soir (R0)

Codé, testé (787 tests unitaires, lint, build), sans migration ni redéploiement : rien ne change côté serveur (le serveur ne contraint pas le choix des questions du test). Test manuel n° 41.

## 3. Les sprints proposés

| Sprint | Contenu | Gauthier | Base | Taille |
|---|---|---|---|---|
| **R1. Maquettes** | Leçon sur ordinateur et téléphone, **trois solutions chacune** (voir §4) ; deux ou trois bandeaux pour l'accueil du téléphone ; accueil web enrichi ; même méthode que pour le graphe (maquettes cliquables, `Management de Projet/maquettes/`) | Choisit en une séance d'une heure | Non | S |
| **R2. Leçon lisible** | La solution retenue, codée ; plein écran sur ordinateur, lecture confortable au téléphone ; « Voir autrement » à sa place (prêt pour A8) | Essaie sur les deux | Non | M |
| **R3. Réserver, suite** | Ville du professeur (migration, saisie dans son profil, filtre) ; filtre par compétence et non plus par domaine ; professeurs sans créneau dans la barre avec « Demander un créneau » ; pagination si des centaines | Colle la migration | Oui | S |
| **R4. Maîtrise** | Audit de la règle sur 5 (`maitrise.ts`) et de ce que Go en fait (séance, rappels, redescente, supposées du test) ; propositions chiffrées ; niveaux visibles partout (accueil, Cartable, Profil, Comprendre) | Tranche les propositions | Peut-être (`corriger` redéployé) | M |
| **R5. Écrans** | Captures automatiques de chaque écran en 360, 390, 768, 1024, 1366 et 1920 px ; aujourd'hui, un seul seuil (1024 px) : une tablette reçoit l'écran du téléphone étiré. Réparations, et une mise en page tablette si les captures le demandent | Regarde la planche | Non | S |
| **R6. Accueil** | Bandeaux du téléphone et accueil web retenus en R1 ; on y range la colonne de suivi et les créneaux de cours déjà prévus (`FEUILLE_DE_ROUTE.md`, reste de la refonte) | Essaie | Non | M |
| **M1. Mentorat** | Onglet Mentorat et fonctions du programme (à définir avec Gauthier, Q6) | Définit le programme | Oui | plus tard |

**Côté contenu (agents, relecture de Gauthier par échantillon) :**

| Étape | Contenu | Taille |
|---|---|---|
| **A7, A8. Pédagogies** (déjà prévues) | Veille et charte, puis pilote Fractions ; ensuite les 79 leçons avec « Voir autrement » | M puis M |
| **A10. Plus d'exercices** | De 6 à la cible retenue (Q3) par compétence du collège, en priorité sur les compétences les plus travaillées ; même circuit (`etape-contenu`) | M par classe |
| **A11. Devoirs blancs** | Un devoir blanc par chapitre, plusieurs compétences, barème, corrigé ; s'appuie sur les grands problèmes | M |
| **A12. Annales** | Brevet (3e), puis épreuve anticipée de 1re et bac (Tle), découpées en exercices rattachés aux compétences ; selon la réponse à Q4 : sujets officiels cités ou sujets « type brevet » écrits par les agents | M |
| **L0a, L1…** (`PLAN_LYCEE.md`) | Chaîne de contenu du lycée, puis 2nde ; les classes et options en plus selon Q5 | |

## 4. Les pistes à maquetter pour la leçon (R1)

1. **Plein écran, carte agrandie** : la carte mentale actuelle prend tout l'écran, un bouton « Plein écran », texte à taille fixe, zoom au bouton. Le plus court.
2. **Fiche en cartes** : la leçon se lit de haut en bas, une carte par idée (définition, règle, exemple résolu, piège), la carte mentale devient un sommaire repliable. Le plus lisible au téléphone.
3. **Pas à pas** : une idée par écran, on fait défiler (comme des « stories »), avec une question éclair à la fin. Le plus engageant pour les jeunes.
4. **Deux colonnes sur ordinateur** : la règle à gauche, « Voir autrement » à droite (décision du 8 novembre), qui deviennent deux onglets au téléphone.

Recommandation du chef de projet : maquetter 2, 3 et 4, garder 1 comme solution de repli immédiate.

## 5. Ordre proposé

R1 (maquettes) d'abord, car R2 et R6 en dépendent et Gauthier veut choisir ; en parallèle, les agents lancent A7. Puis R2, R5, R4, R3, R6. Le lycée continue à son rythme (essai n° 40, puis L0a). A10 à A12 se planifient après la réponse à Q3 et Q4, car ce sont les plus gros chantiers du contenu.

## 6. Réponses de Gauthier (9 novembre au soir, `DECISIONS.md`)

- **Q1.** Oui : le verdict vaut pour tous les tests. **Fait** (test du contrôle).
- **Q2.** « Calendrier ». **Fait** (onglet « Calendrier », écran « Calendrier des cours »).
- **Q3.** 12 exercices par compétence, 4 par niveau, de la 6e à la 3e d'abord. A10 lancé : lot pilote dans `_travail/A10_lot1/`.
- **Q4.** De vrais sujets pour s'entraîner, corrigés par Racine, et 4 ou 5 sujets « type brevet » ou « type bac » écrits d'après chacun. Pilote dans `_travail/A12_annales/` (droit, format, brevet 2018 et ses variantes).
- **Q5.** Tout le lycée à terme ; l'élève dit sa voie, ses options et sa série. **Fait côté application** (migration 0041 à coller, `lib/parcoursLycee.ts`) ; le contenu des autres voies suit `PLAN_LYCEE.md`.
- **Q6.** Propositions du chef de projet : `_travail/M1_mentorat/propositions.md`.

## 7. Session autonome du 9 au 10 novembre

| Chantier | Livrable | Pour Gauthier |
|---|---|---|
| R1 leçon | `Management de Projet/maquettes/R1_lecon/index.html` (5 options, ordinateur et téléphone), rapport `_travail/R1_maquettes/rapport_lecon.md` | Choisir |
| R1 accueil | `Management de Projet/maquettes/R1_accueil/index.html` (4 bandeaux, 2 combinaisons, 3 mises en page ordinateur), rapport `_travail/R1_maquettes/rapport_accueil.md` | Choisir |
| R3 réservation | Ville du professeur (migration 0042), classe enseignée, notion à débloquer, professeurs sans créneau | Coller 0041 et 0042 |
| R4 maîtrise | `_travail/R4_maitrise/rapport.md` | Trancher les propositions |
| R5 écrans | `Management de Projet/captures/R5/index.html`, rapport `_travail/R5_ecrans/rapport.md` | Regarder la planche |
| A10, A12, M1 | voir §6 | Relire par échantillon |
