# Plan du lycée (bloc L)

> Proposé le 7 novembre 2026, **validé le 9 novembre 2026 (§2, réponses dans `DECISIONS.md`) ; sprint L0 ouvert.** But : qu'une session puisse ensuite produire seule les exercices, les cours et les cartes défi de la seconde à la terminale. Ce fichier sert de consigne à cette session. Circuit de chaque étape : skill `etape-contenu`, inchangé.

---

## 1. En bref

- **Volume visé :** environ 210 compétences, 1 260 exercices, 1 050 cartes défi, 320 super exercices, 48 cartes mentales (estimations, §4).
- **Découpage :** un sprint de préparation (L0, sans quoi le contenu n'est pas corrigeable), puis 10 sprints de contenu (L1 à L10), un pilote d'abord.
- **Une seule migration** (0040, le type « ordre ») : domaines A à P, 12 classes et identifiants sont déjà acceptés en base.
- **Ce qu'il faut de toi :** répondre au §2, 10 minutes de téléchargement (§3.3), un essai sur téléphone à la fin de L0, un regard sur le pilote L1. Après, plus rien jusqu'à la fin, sauf arrêt prévu au §8.3.
- **À savoir avant de dire oui :** ce plan contredit une règle écrite de ta feuille de route (question 1).

---

## 2. Tes décisions (tranchées le 9 novembre 2026, voir `DECISIONS.md` : recommandations suivies, sauf la question 5, où le type « remettre les étapes dans l'ordre » est retenu dès L0b)

| # | Question | Ma recommandation | Pourquoi, et ce que ça change |
|---|---|---|---|
| 1 | Lancer le lycée **avant** que le collège ait vu de vrais élèves ? `FEUILLE_DE_ROUTE.md` dit aujourd'hui : « À ne pas commencer avant que le collège soit fini et testé par de vrais élèves. » | **Révisée après l'audit UX (`AUDIT_UX.md`, Q13) : pas avant le test avec cinq enfants et le sprint C13 du moteur, puis en autonomie, en parallèle de C14.** Le cache IndexedDB de L0b passe tout de suite, car il touche déjà le collège. | C13 peut changer la forme des exercices (nombres générés, exemples résolus) : produire 1 260 exercices avant de le savoir, c'est risquer de les refaire. Le contenu consomme du quota, pas tes 4 h. |
| 2 | Quelles voies en première version ? | **Seconde GT, 1re spé, Tle spé.** | C'est la feuille de route. Maths intégrées, complémentaires, expertes et techno viennent après (§11). |
| 3 | Élève de 1re ou Tle sans spé maths ? | ~~Pas de nouveau champ.~~ **Revu le 9 novembre (Q5 de `PLAN_RETOURS_9NOV.md`) : l'élève dit sa voie, ses options et sa série (migration 0041, `lib/parcoursLycee.ts`) ; la phrase dit ce que Racine suit pour ce choix. Tout le lycée sera couvert à terme.** | Règle « jamais de texte mensonger », sans migration. Une colonne `voie` ne devient utile qu'avec les autres voies. |
| 4 | Que veut dire « cours » ? | **Les cartes mentales, enrichies au lycée** : définition, propriété, méthode, exemple résolu, piège, avec leur fiche imprimable. | Type de contenu existant : pas de migration, pas d'écran neuf. Sinon, un type « leçon » : coût M, migration, nouvel écran. |
| 5 | Démonstrations et récurrence, que la correction automatique ne sait pas lire ? | **Types actuels :** quelle étape justifie, trouver l'erreur dans un raisonnement, vrai ou faux avec contre-exemple. | Limite à dire franchement : **Racine n'évaluera pas une rédaction complète.** Sinon, un type « remettre les étapes dans l'ordre » : coût M, à garder pour plus tard. |
| 6 | Python ? | **Lecture seulement** (« que renvoie ce programme ? »), rangé dans le domaine servi : J, M ou L. | Reconduit l'arbitrage du collège. Exécuter du Python dans l'application serait lourd, et une nouvelle lettre Q demanderait une migration. |
| 7 | Déléguer tous les arbitrages de contenu du bloc L au chef de projet ? | **Oui**, une ligne par arbitrage dans `DECISIONS.md`, marquée « CP ». | Sans cette phrase, le skill impose de t'attendre à chaque étape. Tu l'as déjà fait pour les étapes 8 à 11. |
| 8 | Recette du lycée par Marius ? | **Par échantillon**, Terminale d'abord (§9). | Il reste déjà 2 002 exercices à recetter. À 4 h par semaine, tout relire n'est pas réaliste. Tout reste `relu_agent` et le dit. |

---

## 3. Sources : trois pièges déjà repérés

> **Vérifié le 9 novembre 2026** (agent de recherche, PDF officiels lus ; les pages HTML du BO refusent la lecture automatique). La vérification du §3.3 n'est plus à faire par Gauthier.
> - Programmes rénovés du lycée : BO n° 14 du 2 avril 2026. Seconde et première à la rentrée 2026, terminale à la rentrée 2027. Les textes locaux de 2nde et de 1re spé (partie « Automatismes ») sont les versions 2026.
> - Terminale spécialité : arrêté du 26 février 2026 (MENE2602919A), pour la rentrée 2027 ; en 2026-2027, le programme de 2019 s'applique encore. **Le fichier local `EDUSCOL_Term_General_Integree…pdf` est le texte 2026** (identique à la copie de l'académie d'Amiens), avec les mêmes chapitres que 2019. Ajouts par rapport à 2019 : parties transversales en tête (ensembles et logique, algorithmique), plans perpendiculaires et vecteurs normaux, sinus et cosinus (parité, périodicité, cercle, cos(x) = a sur [-π ; π]). Pas de partie « Automatismes » en terminale.
> - Épreuve anticipée de première : note du 11 septembre 2026 (MENE2622640N, BO spécial n° 4 du 17 septembre 2026), pour l'épreuve de juin 2027. 2 h, coefficient 2, sans calculatrice ; partie 1 automatismes en questions à réponses courtes (6 points), partie 2 deux ou trois exercices (14 points) ; trois sujets (spécialité, enseignement scientifique, voie technologique) ; programme de première, automatismes compris.
> - Collège : nouveau programme du cycle 4 au BO n° 10 du 5 mars 2026, en 5e à la rentrée 2026, **en 4e à la rentrée 2027, en 3e à la rentrée 2028**. Le PDF local « 5e » contient tout le cycle 4 année par année ; les PDF 4e et 3e de 2020 restent valables jusque-là, puis le contenu de 4e et de 3e sera à revoir.


### 3.1 Les fichiers de terminale sont inversés

Vérifié dans le texte des fichiers. Un cartographe qui se fie aux noms produirait le mauvais programme.

| Fichier actuel | Ce qu'il contient vraiment | Rôle |
|---|---|---|
| `_travail/programmes/2nd.txt` | Seconde générale et technologique | **V1** |
| `1ere-general-specialitee.txt` | Spécialité de première | **V1** |
| `term-general-integree.txt` | **Spécialité de terminale** | **V1** |
| `term-general-specialitee.txt` | **Option maths complémentaires** | plus tard |
| `1ere-general-integree.txt` | Maths intégrées à l'enseignement scientifique | plus tard |
| `1ere-techno-integree.txt`, `term-techno.txt` | Voie technologique | plus tard |
| *(absent)* | **Maths expertes** | à télécharger si on les vise |

### 3.2 De nouveaux programmes viennent de sortir

D'après les résultats de recherche (les pages officielles refusent la lecture automatique, je n'ai donc pas lu les textes) : publication au BO du 2 avril 2026 ; **seconde et première à la rentrée 2026, terminale à la rentrée 2027**. Tous les élèves de 1re passent aussi une **épreuve anticipée** depuis la session de juin 2026 : 2 h, sans calculatrice, une partie d'automatismes, avec un sujet par profil.

Tes PDF de lycée sont datés de février et mars 2026 et ont une partie « Automatismes » en seconde et en première : ce sont très probablement les nouveaux textes. **À confirmer**, surtout pour la terminale : les élèves de Tle de cette année suivent l'ancien texte, le plan vise le nouveau.

**Hors lycée, à regarder quand même :** tes PDF de 4e et 3e datent de juillet 2020, celui de 5e de 2026, et un programme de cycle 4 est paru au BO en 2026. Je n'ai pas pu vérifier à quelle rentrée il s'applique en 4e et en 3e. Si c'est proche, une partie du contenu de collège est à revoir, et le lycée s'appuie dessus.

### 3.3 Ce que seul toi peux faire (10 minutes, navigateur)

Depuis [la page Eduscol de la voie GT](https://eduscol.education.gouv.fr/5817/programmes-et-ressources-en-mathematiques-voie-gt) :
1. Vérifier que la spé de terminale en ligne correspond à `EDUSCOL_Term_General_Integree...pdf`, sinon la télécharger.
2. Enregistrer le [BO spécial n° 4 du 17 septembre 2026](https://www.education.gouv.fr/bo/2026/Special4/MENE2622640N) (épreuve anticipée) en PDF dans `Programme mathématiques/Lycée/Voie GT/`.
3. Regarder sur le [calendrier officiel](https://eduscol.education.gouv.fr/sites/default/files/document/calendriernouveauxprogrammes-129025.pdf) les lignes 4e et 3e.

---

## 4. Volumes

Estimations : les 186 nœuds de lycée du DAG v1 et les chapitres des programmes, avec les ratios du collège (6 exercices, environ 5 cartes défi, 1,5 super exercice par compétence). Le cartographe de chaque étape donne le vrai chiffre.

| | Aujourd'hui | Lycée | Après |
|---|---|---|---|
| Compétences | 331 | ≈ 210 (180 à 230) | ≈ 540 |
| Exercices | 2 002 | ≈ 1 260 | ≈ 3 260 |
| Cartes défi | 1 801 | ≈ 1 050 | ≈ 2 850 |
| Super exercices | 478 | ≈ 320 | ≈ 800 |
| Cartes mentales | 79 | ≈ 48 | ≈ 127 |
| Contenu sur l'appareil | 7,2 M de caractères | | ≈ 12 M |

Durée : les étapes 8 à 11 ont pris 5 jours (21 au 25 octobre). Le lycée compte 10 étapes plus denses : **2 à 4 semaines de calcul**, estimation grossière qui dépend surtout de ton quota.

---

## 5. Sprint L0 : préparation

Deux sessions (règle « une session, un seul bloc »). **Tout est testé avec des exercices d'essai avant L1.**

### L0a, chaîne de contenu (rien dans l'application)

| Tâche | Constat dans le code | Coût |
|---|---|---|
| Renommer les PDF de terminale, réextraire | §3.1 | S |
| Ajouter `sympy` au venv et au fichier de versions, et un outil partagé `scripts/verif_math.py` (dérivées, limites, intégrales, lois) | absent ; or « chaque réponse recalculée par script » est non négociable, et le lycée ne se recalcule plus à la main | S |
| Notations du lycée au validateur (`u_n`, `f'`, `lim`, `\int`, `\ln`, `e^x`, `\sum`, `n!`, `\binom`, `\|u\|`, `P_A(B)`, `\mathbb{R}`) | `NOTATIONS` s'arrête au collège | M |
| Contrôler que **toute formule compile** sous KaTeX | une formule cassée s'affiche en texte brut, sans alerte | S |
| Figures nouvelles : courbes (polynômes, inverse, racine, exp, ln, sin, cos), tangente, sécante, asymptote, aire sous courbe ; `tableau_variations` ; `tableau_signes` ; `cercle_trigo` ; `suite_escalier` ; `histogramme` ; `repere_espace` ; arbre pondéré à 3 niveaux | `repere` ne trace que l'affine, le carré et la ligne brisée | L |
| Consignes lycée (§7) ; `exercise-generator` étendu | l'agent est écrit « du CP à la 3e » | S |

### L0b, application

| Tâche | Constat dans le code | Coût |
|---|---|---|
| **Correction :** `e`, `exp`, `ln`, `sin`, `cos`, `tan`, `∞`, intervalles et réunions, coordonnées, `n!`, `f'(x) = ...`, `u_n = ...` ; nouvelles formes `intervalle`, `coordonnees` ; tests ; redéploiement de `corriger` et `rendre-super` | le lecteur d'expressions ne connaît que nombres, lettres, `√`, `+ - * / ^` (`correction.ts:515`) | L |
| **Clavier de maths sur téléphone** (x, ², √, π, e, ln, ^, parenthèses, ∞, ;, crochets), avec aperçu de la formule tapée | seul un bouton ± existe (`lib/saisie.ts`) ; un élève ne peut pas taper `√` ou `∞` | M |
| **Cache en IndexedDB** | **déjà dépassé selon mon calcul :** 7,19 M de caractères pour un quota d'environ 5,24 M ; le cache s'efface et tout serait retéléchargé à chaque ouverture (`chargement.ts:198`). Calcul, pas observé en réel. À corriger même sans lycée | M |
| Bloc de code dans `RichText` pour Python | le texte n'accepte que du code en ligne | S |
| Domaines H, I, M, N, O : noms, ordre, couleurs dans les 5 ambiances, contrastes | listes en dur à 11 domaines (`grapheVues.ts`, `couleurs.ts`), 25 variables à ajouter dans `themes.css` | S |
| Test d'entrée et chemins vérifiés sur des élèves simulés de 2nde, 1re, Tle ; message sans spé (question 3) ; libellé « Terminale » sur téléphone ; adapter le test `grapheVues.test.ts:72` | un élève de Tle passe aujourd'hui le test de 3e, c'est prévu pour changer tout seul | S |
| `/cartes` filtré sur la classe par défaut | déjà 25 écrans de défilement sur téléphone | S |
| Parcours e2e d'un élève de terminale, exercices avec clavier | | S |

**Lien avec l'audit UX :** le graphe et `/cartes` sont déjà en cause, et le lycée ajoute 60 % de nœuds. La refonte du graphe doit tenir à 540 compétences. Les sprints de contenu ne touchent que le contenu : ils peuvent tourner pendant le chantier UX, **dans un `git worktree` séparé**.

**Fin de L0 :** `npm test`, lint, build et e2e au vert ; 20 exercices d'essai rejoués contre la correction, dont des formes difficiles ; toi, 15 minutes sur téléphone (ligne ajoutée à `TESTS_MANUELS.md`).

---

## 6. Sprints de contenu

Chaque sprint est une étape complète : DAG, exercices, cartes mentales, cartes défi, super exercices, relectures indépendantes, fusion, publication, bilan. L'ordre suit les prérequis, car le validateur refuse un prérequis absent.

| Sprint | Étape | Contenu | Domaines | Compétences |
|---|---|---|---|---|
| **L1 pilote** | 12 | 2nde : nombres réels, intervalles, inégalités, fonctions (référence, signe, variations) | A, F, J | ≈ 30 |
| L2 | 13 | 2nde : arithmétique, calcul algébrique, vecteurs, droites | A, F, H | ≈ 20 |
| L3 | 14 | 2nde : information chiffrée, statistiques, croisement de variables, probabilités, lecture de Python, automatismes | E, K, L | ≈ 12 |
| L4 | 15 | 1re : suites, second degré | M, F | ≈ 20 |
| L5 | 16 | 1re : dérivation, variations, exponentielle, trigonométrie | N, I | ≈ 25 |
| L6 | 17 | 1re : produit scalaire, géométrie repérée, probabilités conditionnelles, variables aléatoires, automatismes | H, L | ≈ 20 |
| L7 | 18 | Tle : suites et limites, récurrence, limites de fonctions, continuité, convexité | M, N | ≈ 28 |
| L8 | 19 | Tle : logarithme, sinus et cosinus, primitives, équations différentielles, intégrales | N, I | ≈ 25 |
| L9 | 20 | Tle : dénombrement, espace, loi binomiale, sommes de variables, concentration | O, L | ≈ 30 |
| L10 | 21 | Super exercices de convergence (5 au moins par classe et par domaine, comme l'étape 11), sujets façon épreuve anticipée et façon bac | tous | |

**Pilote L1 :** il met à l'épreuve les figures et la correction neuves. Point de contrôle (§9) avant de continuer.

**Fin de chaque sprint :** taux de bloquants du bilan, validateur et tests au vert, publication recomptée par `publier.py`, figures regardées à 360 px, compteurs à jour dans `ETAT.md`.

---

## 7. Règles propres au lycée (à ajouter aux consignes en L0a)

- **Vérification :** chaque réponse recalculée avec `sympy`, et les formes équivalentes testées contre `correction.ts`. Une dérivée ou une primitive se contrôle aussi numériquement, en plusieurs points.
- **Saisie :** si une réponse ne se tape pas en 10 secondes sur téléphone, c'est un QCM. Tableaux de variations et de signes : QCM à figures.
- **Raisonnement :** selon la question 5. Récurrence travaillée par morceaux : initialisation, hérédité, conclusion.
- **Calculatrice :** l'énoncé dit si elle est permise. Automatismes et sujets façon épreuve anticipée : sans calculatrice, donc nombres amicaux.
- **Automatismes :** le programme dit que ce n'est pas un chapitre. On les relie aux compétences existantes par des cartes défi et des séries courtes, sans nœuds en double.
- **Cartes mentales :** format enrichi de la question 4. Revoir à cette occasion la règle « pas de figure dans une carte », et regarder chaque carte à 360 px, car les formules longues y sont le risque.
- **Leçons du collège reconduites :** réponse jamais donnée ailleurs, données non reprises entre exercices, défi qui ne tranche pas un QCM, 3 à 4 domaines reliés dans un super exercice.

---

## 8. Mode autonome

### 8.1 Avant de partir (une fois)

- Questions du §2 tranchées et notées dans `DECISIONS.md`, téléchargements faits.
- L0 clos, L1 validé.
- Permissions : aujourd'hui, seuls `merge_*.py`, `publier.py` et le déploiement sont autorisés d'office. **Une autorisation demandée la nuit bloque tout.** Étendre la liste (scripts, tests, commits) ; le pilote L1 sert d'essai à blanc pour repérer les manques.
- Taille des workflows relevée dans `/config` (« Dynamic workflow size ») : une étape dépasse 10 agents.

### 8.2 Ce que la session décide seule

Arbitrages du cartographe, découpage, reprises de lots, révision d'une consigne quand un lot dépasse 5 % de bloquants, publication, déploiement de `corriger` et `rendre-super`. Chaque arbitrage : une ligne « CP » dans `DECISIONS.md`.

**Jamais :** une migration ; modifier une migration appliquée ; toucher `Charter Diving` (`git add` par chemin explicite, jamais `git add .`) ; `--force`, `--no-verify` ; contourner un refus du classifieur de sécurité ; passer un contenu en `valide` ; pousser sur un dépôt distant.

### 8.3 Conditions d'arrêt

La session note le problème dans `SPRINT.md`, finit ce qui ne dépend pas du point bloqué, puis s'arrête et te fait son rapport si :
1. une migration devient nécessaire ;
2. deux lots de suite dépassent 15 % de bloquants après révision de la consigne ;
3. **une réponse fausse** est trouvée dans du contenu déjà publié, avec une cause systématique ;
4. tests, validateur ou `publier.py` restent rouges après deux tentatives ;
5. le programme lu contredit le plan sur un point qui change plusieurs classes ;
6. un refus de sécurité ou de permission empêche d'avancer.

### 8.4 Reprise

Un lot, un commit ; `SPRINT.md` tient l'avancement à la case près. Si la session s'arrête (quota, coupure), relancer la même phrase suffit.

### 8.5 La phrase de lancement

Session ouverte dans `Math Education` :

> Lance le bloc L en autonomie selon `pilotage/PLAN_LYCEE.md`, à partir du premier sprint non clos de `pilotage/SPRINT.md`. Mes arbitrages de contenu sont délégués (question 7). Tu peux faire les commits de lot, publier avec `scripts/publier.py` et déployer `corriger` et `rendre-super`. Pas de migration, pas de push. Note les tests manuels sans m'attendre et ne t'arrête que sur une condition du §8.3.

---

## 9. Qui fait quoi

| Moment | Gauthier | Marius | Claude |
|---|---|---|---|
| Avant L0 | Répond au §2 (15 min), téléchargements (§3.3) | Donne son avis sur les questions 4 et 5 (30 min) | |
| L0 | Essai sur téléphone (15 min), permissions | | Code, tests, déploiement |
| Pilote L1 | Essaie 10 exercices au téléphone (20 min) | Juge 20 exercices et 1 carte, dont les plus difficiles (1 h) | Rédaction, relecture, bilan, chiffres du pilote |
| L2 à L10 | Rien, sauf arrêt prévu | Rien de bloquant | Tout, en autonomie |
| Après chaque classe | Lit le bilan (10 min) | Échantillon dans `/recette` : 30 exercices, 2 cartes, 2 super exercices ; **terminale en priorité** | Reporte les verdicts, reprend ce qui est invalidé |

---

## 10. Risques

| Risque | Parade |
|---|---|
| **Une erreur de maths au lycée passe mieux** : les relecteurs sont aussi des modèles, et personne ne relira tout | `sympy`, double relecture, contrôle numérique, échantillon de Marius en terminale. Tout reste `relu_agent`. Le risque ne tombe pas à zéro |
| Le collège n'a vu aucun élève : on réplique peut-être un défaut | Question 1 ; une leçon de la bêta se reporte sur le lycée par le même circuit |
| Marius submergé (2 002 + 1 260 exercices à recetter) | Échantillon assumé (question 8) |
| Quota épuisé en route | Reprise par lot (§8.4) ; ordre classe par classe, donc la seconde reste utilisable seule |
| Les élèves attendent un entraînement à la rédaction pour le bac | Limite annoncée (question 5), à discuter avec de vrais élèves |
| Graphe et listes débordés à 540 compétences | Audit UX, §5 |
| Chargement lourd sur téléphone modeste (≈ 12 M de caractères) | IndexedDB, puis mesure ; si besoin, ne charger que les classes jusqu'à celle de l'élève |
| Chemins très longs pour un élève de Tle en retard (déjà jusqu'à 90 compétences au collège) | Vérifié en L0b sur élèves simulés ; à traiter avec l'audit (écran de résultat) |

---

## 11. Après la première version

Ordre recommandé, à revoir avec les retours des élèves :
1. **Maths intégrées de 1re**, car tous les élèves sans spé passent aussi l'épreuve anticipée : c'est un argument commercial simple pour les parents. Il faudra alors la colonne `voie` (une migration).
2. **Maths complémentaires de Tle**, en réutilisant les nœuds de spé.
3. **Voie technologique.**
4. **Maths expertes** : programme à télécharger, nombres complexes, arithmétique, matrices (nouvelle lettre de domaine au-delà de P, donc migration).

---

## Sources

Résultats de recherche seulement : ces pages renvoient une erreur 403 à la lecture automatique.
- [Programmes et ressources en mathématiques, voie GT (Eduscol)](https://eduscol.education.gouv.fr/5817/programmes-et-ressources-en-mathematiques-voie-gt)
- [Programme de seconde, BO 2026 n° 14](https://www.education.gouv.fr/bo/2026/Hebdo14/MENE2602914A)
- [Spécialité de première, BO 2026 n° 14](https://www.education.gouv.fr/bo/2026/Hebdo14/MENE2602917A)
- [Programme du cycle 4, BO 2026 n° 10](https://www.education.gouv.fr/bo/2026/Hebdo10/MENE2602912A)
- [Calendrier des nouveaux programmes (Eduscol)](https://eduscol.education.gouv.fr/sites/default/files/document/calendriernouveauxprogrammes-129025.pdf) : téléchargé, mais ses barres de calendrier ne se lisent pas par extraction de texte
- [Épreuve anticipée de mathématiques en première](https://www.education.gouv.fr/reussir-au-lycee/epreuve-anticipee-de-mathematiques-en-classe-de-premiere-450607)
- [BO spécial n° 4 du 17 septembre 2026](https://www.education.gouv.fr/bo/2026/Special4/MENE2622640N)
