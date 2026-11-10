# Décisions de Gauthier et questions ouvertes

> Une ligne datée par décision, la plus récente en bas de chaque section. À lire avant de trancher quoi que ce soit ou de reposer une question. Les décisions du chef de projet (délégation de Gauthier) sont marquées « CP », Gauthier peut revenir dessus.

---

## 1. Questions ouvertes (à poser à l'ouverture du sprint concerné)

**Business**
- Les **8 hypothèses du business plan** (`Management de Projet/Business_plan.md`, §9).
- Supabase Pro, ou ping hebdomadaire (bloc D).

**Lycée**
- Les **8 questions du plan du lycée** (`pilotage/PLAN_LYCEE.md`, §2, posées le 7 novembre 2026), dont le lancement avant la bêta du collège.

---

## 2. Décisions prises

### Cadre et calendrier
- 19/10/2026 : le déploiement vient en dernier, une fois tous les points du backlog et tout le contenu jusqu'à la 3e terminés ; la bêta suit et sera replanifiée.
- 19/10/2026 : domaine, dépôt dédié et déploiement au sprint final, avec un guide pas à pas.
- 19/10/2026 : pas de Docker Desktop (tests SQL sous PGlite).
- 19/10/2026 : business plan à proposer par Claude (fait le 21/10/2026, `Business_plan.md`).
- 20/10/2026 : avancer sans s'arrêter, tests manuels gardés pour une séance commune (`TESTS_MANUELS.md`).
- 21/10/2026 : « continuer à coder le reste en suivant les sprints ».
- 23/10/2026 : ordre de la suite : bloc A contenu, B mobile, C application, D sprint final ; sprints courts A1, A2… ; une session, un seul bloc.
- 07/11/2026 : **audit UX : les 15 recommandations acceptées** (« commence C11 en respectant tes recommandations », `AUDIT_UX.md` §11) : Q1 à Q15 à oui. Donc : bandeau domaines jusqu'à sa classe, 4 tableaux supprimés, ambiance dans Profil, rappels dans le bouton Commencer, un seul bouton plein, onglets Travail, Parcours, Leçons, Profs (collège), Profil, notifications de perte retirées sous 15 ans (C13), verrou du super exercice levé sous la classe (C13, à confirmer par le test T8), bêta du CE2 à la 3e, vue Programme au téléphone et Racines retiré, loupe hors de l'en-tête, inscription par le parent après la bêta, lycée après le test des enfants et C13, promesse « jusqu'à deux classes en arrière », test avec cinq enfants entre C12 et C13. Ordre : C11, C12, test, C13, C14, bloc D. Revient sur les décisions des 02/11 et 03/11 citées en §11.
- 07/11/2026 : « Continue » après C11 : **C12 ouvert sans attendre les essais de C11** (aucune migration, rien à redéployer). Arbitrages du chef de projet, à revoir après le test des enfants : un jeu d'exercices = 6 réponses sur une compétence, ou une compétence montée au niveau 3 ou plus dans la journée ; les rappels faits du jour se déduisent des tentatives et progressions datées (sans migration) ; « Tu en as besoin pour » ne cite qu'une compétence ; le bandeau domaines mène à « Ma classe » jusqu'à la vue Programme (C14) ; devoirs, objectif du professeur et « Mon mois » en bas de « Mon chemin » ; bilan d'exercice sans « Consolider maintenant », sans défi ni grand problème proposés à part (le bouton « Continuer » les porte) ; la colonne `tableau` reste en base, ignorée.
- 07/11/2026 : Gauthier, sur /travail à l'ordinateur : « ridiculement vide », l'ordinateur doit montrer plus que le téléphone. Revient sur « ordinateur : même composant, colonne de 720 px » (`09_arbitrage.md` §3.2) : deux colonnes, le détail des bandeaux (séance du jour, domaines nommés, suite, sept jours), toujours un seul bouton plein ; le téléphone ne change pas.
- 23/10/2026 : CLAUDE.md découpé (socle, `pilotage/`, `.claude/rules/`, skills) ; `_travail/` des étapes closes archivé ; fiches RELECTURE archivées (la recette passe par `/recette`), `build_review_sheet.py` ne garde que le contrôle de coordination.

### Compte, profil, parents
- 19/10/2026 : accord du parent pour changer date de naissance ou email : **oui pour un mineur, non pour un majeur**.
- 19/10/2026 : réponses et corrigés visibles librement dans l'espace parent (on part du principe que l'enfant n'y va pas). Voir la faille 1 ci-dessus.
- 19/10/2026 : refus du parent : on ne bloque pas pour l'instant.
- 20/10/2026 : sprint 1 clos ; le point 4 (« connexion quand en arrière ») visait l'image de fond de l'écran de connexion (`captures/Fenetre_co.jpg`), en place. La page publique du parent est `/accord/:jeton`. Les pastilles de QCM gardent leur lettre d'origine (11 corrigés citent « la proposition c »).
- 20/10/2026 : Resend configuré (secret posé).

### Style
- 19/10/2026 : logo fourni (`Math_Edu_Application/logos/`), style graphique dérivé du logo ; palette du logo validée le soir même.

### Pédagogie
- 19/10/2026 : maîtrise exigeante, notée sur 5, avec contrôles réguliers, y compris sur ce que le test d'entrée a validé.
- 19/10/2026 : cartes défi écrites par agents.
- 19/10/2026 : super exercices : au minimum 1 par classe et par domaine, viser 4 à 5 ; ils portent sur la compréhension des énoncés et la convergence des notions ; jamais pendant le test d'entrée.
- 20/10/2026 : commencer par un super exercice par compétence, compléter ensuite, par domaine et par classe.
- 20/10/2026 : **table de maîtrise validée** :

| Niveau | Sens | Ce que fait l'application |
|---|---|---|
| 0 | Pas encore travaillée | Dans le plan si c'est une lacune |
| 1 | Un exercice réussi | Dans le plan de travail |
| 2 | Deux exercices différents réussis, aucun de niveau maîtrise | Dans le plan de travail |
| 3 | Rouverte après un contrôle raté, **ou exercices faits et super exercice à réussir** | Dans le plan ; rouverte : un exercice de maîtrise réussi la remonte à 4 (si le super exercice a déjà été réussi) ; sinon c'est **le super exercice réussi qui la fait passer à 4** |
| 4 | Acquise (2 exercices différents réussis, dont 1 de maîtrise, **et le super exercice réussi** s'il existe) ; **débloque les compétences suivantes** | Contrôles à J+3, J+10, J+30 ; 3 contrôles réussis d'affilée **et le super exercice réussi sans faute** la font passer à 5 |
| 5 | Complètement acquise (le plus dur à atteindre ; ne bloque rien) | Plus aucun contrôle |

  - Un contrôle : un exercice de la compétence non fait récemment, de niveau entraînement ou maîtrise ; il apparaît dans « À réviser » avec les cartes.
  - Contrôle raté : descente à 3, la compétence revient dans le plan.
  - Validée par le test d'entrée : niveau 4, contrôles plus espacés (J+14, puis J+45) ; un contrôle réussi ne change rien de visible, un raté rouvre (niveau 3).
  - Reprise des progressions existantes : « maîtrisée » devient 4 avec un contrôle à J+3 ; « en cours » devient 1 ou 2 selon les réussites.
  - L'élève voit son niveau sur 5 (5 petits ronds) par compétence.
- 20/10/2026 (soir) : **règle du super exercice** : il fait passer au niveau 4, qui débloque les suivantes ; le niveau 5 demande plusieurs réussites d'exercices **et** de super exercices sans faute. Mise en œuvre (`lib/maitrise.ts` : `apresEpreuve`, `attendEpreuve`, `viseSansFaute`) : un super exercice raté ne fait rien redescendre ; compétences sans super exercice (A001, G001, G004) : table d'origine ; progressions déjà au niveau 4 : gardées.
- 20/10/2026 (soir) : rythme choisi par l'élève et rappels par email ; avant 15 ans le parent accepte, ensuite l'élève active lui-même ; 1 par jour, 3 par semaine, arrêt après 2 sans effet ; garde-fou : pas de mécanique manipulatrice sur des mineurs (CNIL).

### Professeur
- 19/10/2026 : visio par **Jitsi Meet** (lien unique et difficile à deviner, par séance, visible des seuls inscrits) ; pas de visio développée.
- Vérification des professeurs par l'administrateur avant d'ouvrir l'offre à des inconnus.
- Messagerie de suivi : le parent voit tous les échanges et peut écrire ; jamais d'échange privé entre un adulte et un mineur hors de la vue du parent.

### Contenu
- 19/10/2026 : 13 arbitrages de l'étape 5 validés.
- 20/10/2026 : 9 arbitrages de l'étape 6 validés ; tranche pilote complétée.
- 20/10/2026 (soir), étape 7, Gauthier délègue (« suivre tes propres recommandations, prendre les initiatives, consigner tous les choix »). CP :
  1. B054 (programme de calcul en une expression) et B055 (distributivité numérique) en **B** ; F commence avec la lettre.
  2. **Numérotation du v1 gardée** (F002 à F031 quand la notion correspond, nouveaux F061 à F068) ; pas de renumérotation.
  3. Complément « pensée algébrique du cycle 3 » (B056 à B058, F069 à F071), prérequis de B054, B055, F003, F023.
  4. Découpage du cartographe validé (deux nœuds par notion sur deux classes, double distributivité en 3e, x² = a en F068).
  5. Tout rédigé, saisie des expressions comprise ; au moins un tiers de QCM ou de nombres par compétence à saisie d'expression ; F062 et F065 en évaluation partielle.
  6. Liens B049 ← B055 et B051 ← B054 adoptés, arête B049 ← B011 retirée.
  7. Validateur : x² après une lettre → A029 ; ⩽ ⩾ ≤ ≥ → F031. La règle « lettre désignant un nombre » n'est pas ajoutée (risque de faux positifs).
- 21/10/2026, étape 8, délégation reconduite. CP :
  1. Le programme en vigueur (`5eme.txt`) n'a plus la rotation, l'homothétie, les triangles égaux et semblables, l'inégalité triangulaire, la latitude et la longitude, le repérage dans un pavé ni l'agrandissement-réduction : **aucun nœud**, réserve gardée dans les deux comptes rendus.
  2. Numérotation du v1 gardée quand la notion correspond (G038, G040 à G043).
  3. Découpages validés tels quels (28 et 18 nœuds) ; nœuds en évaluation partielle gardés (G050, G051, G052, G071, G076).
  4. Pythagore en 4e (G040) avec une valeur approchée de racine (A034, A035 dans la chaîne) ; Thalès et trigonométrie en 3e.
  5. « Une médiane partage un triangle en deux aires égales » va dans P028 (aire du triangle), pour éviter un cycle.
  6. Grandeurs quotients en P (P036, P037) ; débit et masse volumique comme exemples.
  7. π : valeur exacte en texte (« 36π ») ou en QCM ; valeur approchée avec une tolérance d'un demi-rang d'arrondi (0,05 au dixième). La correction lit « 36pi », les hectares, les ares, « km.h-1 » et « kilomètres par heure ».
  8. Cartes mentales : les quatre cartes courtes de 8a acceptées.
  9. Figures nouvelles (vecteur, transformations, extensions de `solide`) codées avant la rédaction des nœuds qui en dépendent.
- 23/10/2026, clôture de l'étape 8. CP :
  1. F012 : la maîtrise (factoriser) est bien plus exigeante que la découverte (développer) ; seule la durée de EX-F012-M-01 était sous-estimée, passée de 90 à 120 s.
  2. Modèles de consignes des étapes 5 et 6 archivés ; ceux de l'étape 4b restent, pour les règles de figures.
  3. Pas de migration pour J, K, L : `[A-P]` les couvre déjà (base, schémas, `corriger`).
- 23/10/2026 : étape 9, délégation reconduite pour tous les arbitrages (Gauthier).
- 23/10/2026, étape 9, arbitrages du cartographe (`_travail/etape9_dag_EJ.md`, §12). CP :
  1. Domaine J « Fonctions » créé ; J045 (graphique de proportionnalité et Thalès) y est rangé.
  2. Numérotation du v1 gardée (E001, E002, E005, E013, E016 ; J001, J002, J004, J005, J006, J008), nouveaux E038 à E040 et J036 à J045 ; pas de renumérotation.
  3. Liens E023 ← J039, P036 ← E005, G042 ← E005 adoptés, avec les six retraits d'arêtes redondantes (E023 ← A020, P036 ← D026, G042 ← E034, G042 ← F023, G043 ← C007, G043 ← C010).
  4. « Produit en croix » toujours refusé ; E005 enseigne l'égalité des rapports.
  5. Ratio a : b permis dans les énoncés à partir de E001, jamais attendu au clavier ; seul le mot « ratio » est contrôlé.
  6. f(x) et x ↦ f(x) réservés à J001 et à ses descendants ; la flèche → reste libre.
  7. Échelle de 5e en nœud distinct (E038), ajoutée à la carte MM-E-04.
  8. Évaluations partielles : J039, J042, J008 (tracer ne se saisit pas).
  9. Lectures graphiques sans tolérance (valeurs sur la demi-graduation) ; une valeur irrationnelle (x² = 3) en QCM d'encadrement.
  10. La correction acceptera « f(x) = … » et « x ↦ … » avant la rédaction (sprint A2a).
  11. Segments libres dans le repère codés avant la rédaction de J045 (sprint A2a).
  12. Évolutions successives en maîtrise de E013 ; taux réciproque et intérêts simples non retenus.
  13. L'étape 10 crée les nœuds de lecture de tableaux et de courbes du cycle 3 et les raccorde à J036 et J040.
  14. Cartes courtes MM-J-02 (2 compétences) et MM-E-06 (3) acceptées.
  15. Vocabulaire de l'étape ajouté au validateur avant la rédaction.
- 23 et 24/10/2026, étape 9, rédaction (délégation). CP :
  1. L'unité demandée par l'énoncé est imposée : une valeur juste dans une autre unité est refusée.
  2. Couples de données : comparés simplifiés, dans les deux ordres, contre les valeurs dérivées d'un test lu en entier ; un couple formé seulement de 0 et 1 ne compte pas ; pour un super exercice, la règle porte sur les compétences mobilisées.
  3. Une lettre qui nomme un nombre quelconque sans calcul (1/n, a : b) est permise ; une règle de calcul sur une lettre exige le calcul littéral dans la chaîne.
  4. Une carte défi ne tranche pas un exercice ni un test (règle 3 bis) : les règles centrales qui le feraient restent aux cartes mentales.
  5. Une échelle juste écrite autrement (9/4500 pour 1/500) est acceptée ; « 1:500 » et « 500 » sont refusés.
  6. Texte alternatif neutre quand un QCM porte sur la forme d'un tracé.
  7. MM-E-04 reprise en entier (couples d'exercices hérités d'avant les règles actuelles).
  8. Liens DAG E016 ← F012 et J043 ← G016.
  9. Déploiement de `corriger` et `rendre-super` vérifié par comparaison au code local sur des comptes temporaires supprimés ensuite.
- 24/10/2026 : étape 10, délégation reconduite pour tous les arbitrages (Gauthier).
- 24/10/2026, étape 10, figures (délégation). CP :
  1. Trois générateurs : `diagramme_barres` (barres ou bâtons), `diagramme_circulaire`, `arbre` (1 à 3 épreuves). Pas d'histogramme ni de diagramme à deux séries : le programme de cycle 4 suivi (`5eme.txt`) ne cite que barres et circulaire ; à ajouter si le cartographe en a besoin.
  2. Barres : axe vertical toujours depuis 0, valeurs sur la demi-graduation, au plus 12 graduations ; une barre « cherche » n'a jamais sa valeur écrite.
  3. Circulaire : secteurs d'au moins 10° ; noms écrits au bord (pas de légende par couleur) ; sans nombre écrit, un secteur cherché est une part simple (1/2, 1/3, 1/4, 1/6, 1/8) ou se lit sur une graduation, et deux valeurs différentes sont à 5° au moins l'une de l'autre.
  4. Arbre : probabilités sœurs qui font 1, au plus 12 issues (au-delà, un tableau).
- 24/10/2026, étape 10, arbitrages du cartographe (`_travail/etape10_dag_KL.md`, §12). CP :
  1. Domaines K « Statistiques » et L « Probabilités » créés ; la lecture de données des cycles 2 et 3 est rangée en K.
  2. Numérotation du v1 gardée (17 identifiants repris), nouveaux K036 à K047 et L036 à L040 ; pas de renumérotation, comme à l'étape 9.
  3. Liens J036 ← K039 et J040 ← K040 adoptés (arbitrage 13 de l'étape 9), aucun retrait.
  4. Trois nœuds de cycle 2 en lecture seule (K036, K037, K038) ; la production d'un tableau ou d'un diagramme n'est pas évaluée.
  5. Médiane d'un effectif pair : demi-somme des deux valeurs du milieu, rappelée par l'énoncé, ou valeurs du milieu égales.
  6. Pas de règle du produit sur un arbre (absente du cycle 4) ; L039 dénombre des issues équiprobables.
  7. Évaluations partielles : K012, K013, L040, L024.
  8. La forme « solutions » lira « 2, 4, 6 » (virgule suivie d'une espace) comme une liste, codé avant la rédaction ; issues en mots : nombre d'issues ou QCM ; « 25 % » pour une probabilité par `answer.accepted`.
  9. Tableur : pas de nœud.
  10. Boîte à moustaches (K013) et axe tronqué volontaire (K043) codés avant la rédaction de ces deux nœuds ; en plus, le texte alternatif de l'arbre ne donne plus le nombre d'issues (point 12) et le diagramme en bâtons accepte 12 valeurs (notes de 0 à 10).
  11. Tableau 7 × 7 des deux dés : confortable, non codé (dés à quatre faces, pièce et dé).
  12. P(A) réservé à L004 et à ses descendants (4e).
  13. Histogramme : ni nœud ni figure (absent du programme de 2025).
  14. Lien hors étape G061 ← G053 ajouté à la fusion (médiane issue de l'angle droit dans MM-G-11).
  15. Vocabulaire de la §6 ajouté au validateur avant la rédaction ; « médiane » permise dans les descendants de K006 ou de G053.
  16. Cartes MM-K-01 à MM-K-04 et MM-L-01 à MM-L-03 acceptées (MM-K-04 à 7 compétences, sections titrées par classe).
- 24/10/2026, étape 10, rédaction (délégation). CP :
  1. Sept lots d'exercices (R1 à R7, 204 exercices), un rédacteur et un relecteur indépendant par lot ; les rédacteurs écrivent ensuite les cartes mentales de leurs compétences.
  2. Forme `solutions` : « 1,2,3 » (au moins deux virgules sans espace entre entiers) lu comme une liste, puisqu'aucun décimal n'a deux virgules ; une seule virgule reste décimale (« 2,5 »).
  3. Le compteur de mots du validateur compte un bloc `$$…$$` (tableau) pour un mot ; les tableaux s'écrivent en `$$\begin{array}…$$`.
  4. Taux de bloquants de 8,3 % (au-dessus de 5 %) : la consigne reçoit les leçons des relectures (données comparées simplifiées et par valeurs dérivées, courbes de fréquences réalisables, forme d'écriture en QCM) avant les cartes, les défis et les super exercices ; les lots déjà écrits sont corrigés par leurs relecteurs, sans réécriture.
  6. Données reprises (cartes, défis, super exercices) : le critère est qu'aucune série, aucun couple de même rôle (2 ou 3 données d'une même phrase, ligne de tableau ou calcul, comparés simplifiés et dans les deux ordres) ni aucune valeur dérivée ne permette de répondre à un exercice ou à un test ; les paires de petits entiers isolés ne comptent pas. Nombres écrits en lettres, très grands nombres ou exemples artificiels pour esquiver la règle : refusés (les rédacteurs des cartes l'avaient sur-appliquée).
  7. Cartes défi : les règles centrales qui tranchent seules un exercice ou un test restent aux cartes mentales (K004, K006, K042, K043, K045, L004, L016, L024, L037, L040), comme à l'étape 9 ; la liste « fréquences simples, angles multiples de 30° ou 45° » du brief des défis guide le calcul de tête sans être limitative (une fréquence observée de L037, L040, L024 n'est pas simple par nature).
  8. Lien L036 ← A011 (pair, impair), relevé par le rédacteur des défis D10c.
  5. `diagramme_circulaire` sans option de couleur par secteur : les roues portent des noms (fruits, animaux) ; option à ajouter si les cartes ou les super exercices en ont besoin.
- 24/10/2026 : feu vert de Gauthier pour redéployer `corriger` (v19) et `rendre-super` (v5), bloqués par le classifieur de sécurité, et publier l'étape 10 (commit 84ef8b0).
- 24/10/2026 : étape 11, délégation reconduite pour tous les arbitrages ; les statuts « brouillon » oubliés sont vérifiés et passés en « relu » en début de sprint, avant l'inventaire (Gauthier).
- 24/10/2026, étape 11, statuts « brouillon » oubliés. CP :
  1. Les 337 cartes défi (lots C3, F5, F43 de l'étape 7 ; D8b, D8c, D8d de l'étape 8) et les 102 super exercices (C2, D, E, G1, G2 du 20/10 ; S8e, S8f) ont tous leurs correctifs de relecture dans `_travail/archive/` et leur bilan dans `qualite/` (06s, 07, 08). Le contenu publié est la copie corrigée du relecteur, à six écarts près, revus un par un : espaces fines et « 24,50 € » (SX-C008, D006, D022, D026), « autour de 3,3 kg » (SX-D022), FC-F067-01 (variante juste du correctif) et SX-G011-01 (étape du corrigé reformulée, vérifiée sur le patron : la face 3 devient le dessus, opposé au 6). Aucune relecture nouvelle n'est nécessaire ; les 439 éléments passent en `relu_agent`.
  2. `set_review_status.py` gère maintenant les cartes défi (`--defis`) et les super exercices (`--super`), pour que l'oubli ne se reproduise pas à la fusion.
- 24/10/2026 : étape 11, volume des super exercices (Gauthier) : environ 150 nouveaux, c'est un besoin et non un luxe (ils servent à noter l'élève et à situer son niveau). Comptage strict : un super exercice ne compte que pour le domaine de sa compétence porteuse ; chaque case (classe, domaine) qui a des compétences atteint au moins 5. Chaque super exercice mêle 3 à 4 domaines, jamais tous.
- 24/10/2026, étape 11, règles qui en découlent. CP :
  1. Questions permises : la chaîne de prérequis de la porteuse, **ou** toute compétence d'une classe strictement antérieure. Sans cette ouverture, les porteuses de numération et de calcul du CP au CM2 ne touchent que 1 ou 2 domaines (chaînes trop courtes). Au CP, faute de classe antérieure : 2 domaines.
  2. La porteuse garde au moins la moitié des points : une lacune dans un autre domaine ne bloque pas seule son passage au niveau 4.
  3. Répartition : 126 pour combler les cases sous 5, plus 24 de fin de cycle (8 en CM2, 8 en 6e, 8 en 3e façon brevet). Plusieurs super exercices sur une même compétence fonctionnent sans changer l'application (un seul réussi suffit, `epreuveDe`).
  4. Lot pilote de 8 d'abord, pour caler la consigne à 3 ou 4 domaines avant les 142 autres.
- 24/10/2026 : étape 11, aucune relecture par Gauthier ni Marius pendant l'étape ; le pilote se juge sur le rapport du relecteur agent (Gauthier). La recette de Marius reste due plus tard, le contenu publié reste `relu_agent`.
- 24/10/2026, étape 11. CP : `validate_content.py` accepte une compétence d'une classe strictement antérieure hors chaîne, exige alors la moitié des points pour la porteuse, et refuse plus de 4 domaines. Plan des 150 dans `_travail/plan_super_etape11.py` : A001, G001, G004 restent sans super exercice ; au CP, A002 en reçoit 4 (une seule compétence de numération possible).
- 24/10/2026, étape 11, arbitrages du pilote S11P. CP : notations d'une classe antérieure permises dans un super exercice (validateur) ; la porteuse peut porter plusieurs questions, la mieux payée en est une ; convergence par les données communes, jamais un résultat redonné qui soit la réponse d'une question précédente ; un seul domaine peut n'entrer que par une lecture à 1 point ; brevet de 150 à 250 mots, 15 à 20 min ; tableaux de 270 px utiles au plus. Détail : `_travail/brief_super_etape11.md`.
- 25/10/2026 : publication de l'étape 11 lancée par Gauthier (`publier.py --apply`, refusé au classifieur), vérifiée par `comparer-correction.mjs` sur les 11 domaines ; sprint A4 clos.
- 25/10/2026 : `<` et `>` autorisés au CP, comme le programme (« comparer, encadrer, intercaler des nombres entiers en utilisant les symboles =, < et > ») ; A006 reste au CE1, le validateur exempte les compétences de CP de la règle A006 (Gauthier). Délégation des arbitrages au chef de projet reconduite pour A5 (Gauthier).
- 25/10/2026, A5. CP : la règle est employée en G004 (programme du CP : « L'élève sait dire si trois points sont alignés ou non en utilisant la règle ») ; sous un instrument posé, un angle presque droit (6 degrés d'écart au moins) ou un point presque aligné (0,2 carreau au moins) est permis. Publication d'A5 par Gauthier, vérifiée ; bloc A clos.
- 25/10/2026 : pas de PWA ni de réécriture d'emblée (Gauthier). On teste d'abord Capacitor (même code React, application Android et iOS sur les stores) sur un parcours complet, sur le téléphone Android de Gauthier ; React Native + Expo seulement pour un écran qui pècherait ; Flutter écarté (tout serait à réécrire, logique et tests compris). Publication sur les stores avec le bloc D (politique de confidentialité en ligne, site déployé pour les liens des emails).
- 25/10/2026 : test de Capacitor concluant sur le téléphone Android de Gauthier, aucun problème sur le parcours complet (Gauthier). L'application mobile sera l'application React actuelle emballée par Capacitor ; ni React Native ni Flutter.
- 25/10/2026, failles du sprint 6 (Gauthier, recommandations retenues) : (1) le parent ne lit que les corrigés des exercices que son enfant a déjà faits ; (2) un exercice ne compte dans `exercices_reussis` que juste du premier coup, ou refait juste au moins 24 h après son dernier échec ; (3) 24 h au moins entre deux passages d'un même super exercice, et le 5 sur 5 (sans faute) seulement au premier passage réussi.
- 25/10/2026 (Gauthier, après la revue de sécurité de C1) : le sans-faute ne compte qu'au tout premier passage d'un super exercice, réussi ou non (une copie rendue vide donnait sinon les corrigés). Arbitrages du chef de projet sur la même revue : correction seule réservée aux relecteurs du contenu ; échecs du positionnement comptés comme échecs ; contrôle d'une compétence acquise compté à son échéance seulement.
- 25/10/2026, ouverture de C2 (Gauthier) : page « Séance » en temps réel, oui ; propositions du sprint 5 retenues toutes avant la bêta (devoirs assignés, bilan mensuel, objectif de période et note privée du professeur) ; refus du consentement par le parent : travail bloqué tout de suite, compte supprimé au bout de 30 jours sauf nouvel accord.
- 26/10/2026 (Gauthier) : un élève qui a 15 ans avant la fin des 30 jours n'est plus bloqué ni supprimé, l'accord du parent n'étant plus requis.
- 26/10/2026, ouverture de C3 (Gauthier) : séance en temps réel avec réponses vues en direct par le professeur (il pousse une carte mentale ou un exercice, chaque élève répond, le prof voit qui a juste ou faux) ; bilan mensuel en page « Mon mois » pour l'élève, son parent et ses professeurs (compétences acquises, jours de travail, contrôles réussis, devoirs faits), calculé à l'affichage, par email au bloc D.
- 26/10/2026 (chef de projet) : une réponse donnée pendant une séance en direct ne compte pas dans la progression (le professeur explique en direct, l'élève n'est pas seul face à l'exercice) ; une seule réponse par élève et par envoi ; la séance s'ouvre 30 min avant le cours et se ferme 1 h après.
- 26/10/2026 (Gauthier) : la photo d'un professeur n'est visible des élèves qu'une fois validée par l'administrateur, comme le profil (migration 0031).
- 26/10/2026 (Gauthier) : on ne s'inscrit pas à un cours déjà commencé (migration 0032 ; le bouton disparaît du calendrier).
- 26/10/2026 (Gauthier), test d'entrée : situer l'élève domaine par domaine en supposant qu'il sait, puis faire machine arrière pendant les exercices. Classe et âge demandés dès le départ ; au moins une question par domaine ; pour un élève de 6e, d'abord une compétence de CM2, puis de 6e si c'est juste, ou de CM1 sur le même chemin si c'est faux ; deux questions au plus par domaine ; jamais plus de deux classes sous la sienne (jamais de CP pour un 6e) ; ce qui est en dessous est supposé acquis. Sprint C4.
- 27/10/2026 (Gauthier) : dans chaque domaine testé, tout ce qui est sous la question la plus basse est supposé acquis ; une erreur ensuite en exercice remet la supposition en question. Arbitrage du chef de projet : une compétence supposée n'a pas de contrôle programmé (des centaines tomberaient le même jour) ; c'est une erreur en exercice qui la rouvre, et elle est marquée « supposée » pour le parent et le professeur.
- 27/10/2026 (Gauthier) : la classe d'un mineur se change avec l'accord de son parent, comme sa date de naissance (migration 0034) ; la première saisie reste libre.
- 02/11/2026 (Gauthier) : le nom de famille est demandé à l'inscription et affiché sur le profil (il ne l'était plus depuis la minimisation du sprint 1) ; « Ma progression » se mesure sur la classe de l'élève ; l'explication de la lacune racine est repliée par défaut ; le professeur voit en séance la carte qu'il montre ; logo Racine pour l'icône et les notifications. Priorité suivante : parcours (C6), puis graphe (C7) ; identité visuelle et tableaux de bord par itérations.
- 02/11/2026 (chef de projet) : la reprise du test d'entrée passera par le serveur (C6), qui a déjà toutes les réponses ; d'ici là, le cache du contenu cède la place à la sauvegarde du test quand le stockage est plein. Le nom affiché d'un professeur suit son nom sauf s'il a été changé à la main (0035).

- 02/11/2026 (Gauthier), réponses aux questions du jour :
  1. Série (flammes) : alerte le jour où la série est en jeu (« ta flamme de N jours s'éteint ce soir ») et message le lendemain d'une perte (« relance-la ») ; toujours une notification par jour au plus, jamais la nuit. Remplace la règle « jamais menacer » du sprint 2. C9.
  2. Élèves vus par un professeur : seulement ceux qui ont coché « visible des professeurs » (accord du parent avant 15 ans) ; prénom, classe et domaines à travailler ; ni nom, ni photo, ni graphe avant que l'élève accepte le suivi. C10.
  3. Chemins : un seul chemin actif à la fois ; les autres restent en réserve, repris d'un clic ; le travail du jour suit le chemin actif. C6.
  4. Mentorat : ouvert à tous pendant la bêta (l'écran le dit) ; la formule se tranche avec de vrais élèves, avant le paiement. C10.
- 02/11/2026 (Gauthier), ouverture de C6 : la révision du jour reste dans /travail (cartes défi en tête) ; /parcours a trois onglets, Mon chemin, J'ai un contrôle, Ma classe. Un contrôle se décrit par chapitres (les cartes mentales de la classe), compétences décochables, et sa date ; il est gardé au serveur et vu du parent et du professeur qui suit l'élève ; jusqu'à sa date, il passe avant tout dans le travail du jour (devoirs compris).
- 03/11/2026 (Gauthier), maquettes du graphe (C7) : les trois dessins (constellation, métro, arbre à racines) entrent dans l'application, au choix de l'élève, dans un quatrième onglet « Mon graphe » de /parcours (avec Mon chemin, J'ai un contrôle, Ma classe) ; tout le programme affiché par défaut ; un lien depuis /travail. Arbitrage du chef de projet : le choix du dessin est gardé sur l'appareil (simple confort d'affichage), le panneau de la compétence touchée reprend celui du parcours (actions réelles).
- 03/11/2026 (Gauthier), ouverture de C8 : sur la fiche imprimable, chaque carte défi avec sa question et sa réponse côte à côte. Arbitrage du chef de projet : sur Android, impression par un petit module natif écrit dans le projet (`ImpressionPlugin`) plutôt qu'une extension tierce ; clôture de C8 le même jour à la demande de Gauthier, tests n° 31 et 32 en attente.
- 03/11/2026 (Gauthier) : ordre gardé, C8 (recherche, filtres, fiches) puis C9 ; quatre thèmes en C9 : Racine clair (actuel, par défaut), Nuit (sombre), Vif et coloré (CP à CM2), Océan ou Forêt (doux et coloré), maquettes d'abord.
- 03/11/2026 (Gauthier), ouverture de C9 : le thème est gardé sur le compte (le même sur téléphone et ordinateur, migration 0037) ; Vif et coloré par défaut du CP au CM2, Racine clair de la 6e à la 3e, chacun change dans /profil ; quatre tableaux de bord au choix pour /travail (Complet, l'actuel ; Essentiel ; Progrès ; Semaine) ; l'alerte de série part tout jour, jour de repos compris, dès 3 jours de série, et remplace le rappel du jour. Arbitrage du chef de projet : la disposition du tableau de bord est gardée sur le compte avec le thème, dans la même migration.
- 03/11/2026 (Gauthier), maquettes de C9 : toutes gardées. Cinq ambiances (Océan et Forêt deviennent deux ambiances distinctes) et les quatre tableaux de bord, réglables en haut à droite de l'application plutôt que dans /profil. Arbitrages du chef de projet : couleurs en variables CSS (`styles/themes.css`, source unique, contrastes testés) ; la fiche à imprimer reste en clair dans toutes les ambiances ; le gris des légendes (`ink-faint`) foncé à 4,5 de contraste ; dans Océan et Forêt, le vert « acquis » éclairci pour ne pas se confondre avec les boutons ; en Essentiel, seulement le travail du jour (contrôle, devoirs, priorité, révisions).
- 03/11/2026 (Gauthier), retour sur C9 : les ambiances se ressemblaient ; « vraiment faire le design comme dans l'artefact », puis passer à C10 et avancer au maximum sans lui. Arbitrage du chef de projet : reprise des éléments des maquettes (bouton du bandeau et pastilles à la couleur de l'ambiance, flamme orange, arrondis par ambiance, trait sous l'onglet, étoiles du graphe en Nuit) ; la navigation reste sur la surface comme sur les maquettes (une navigation colorée a été essayée puis écartée pour rester fidèle). C9 clos, n° 33 à refaire.
- 03/11/2026 (chef de projet, ouverture de C10, à confirmer par Gauthier) :
  1. « Visible des professeurs » : case du profil, décochée par défaut ; l'élève de 15 ans et plus la coche seul, avant 15 ans elle passe par l'accord du parent (même email et même page /accord que la classe) ; la décocher est toujours libre.
  2. Annuaire de l'élève (/profs) : professeurs vérifiés qui enseignent sa classe, triés par nombre de ses domaines à travailler qu'ils couvrent ; filtre par domaine.
  3. Annuaire du professeur (/prof/trouver) : élèves visibles d'une classe choisie (par défaut ses classes), prénom, classe et trois domaines à travailler (les plus faibles sur la classe) ; ni nom ni photo ; réservé au professeur vérifié.
  4. Demande dans les deux sens : l'élève demande (comme aujourd'hui) ou le professeur propose ; l'autre accepte ou refuse ; le parent voit le suivi comme avant. Si l'un demande pendant que l'autre a déjà proposé, le suivi s'ouvre.
  5. Garde-fous : 10 propositions par jour au plus pour un professeur ; une proposition refusée ne se renvoie pas avant 30 jours ; pas de message joint à une proposition (la messagerie s'ouvre avec le suivi, sous les yeux du parent).
  6. Séance : « Aperçu » d'une carte mentale chez le professeur seul, puis « Montrer aux élèves ».

- 08/11/2026 (Gauthier), refonte de l'accueil (`PLAN_ACCUEIL.md`, remplace C13 et C14 de l'audit UX) :
  1. C12 clos sans essai (n° 37 retiré) ; le test avec cinq enfants se fait sur le nouvel accueil, après C17.
  2. Un seul bandeau révision qui bascule : le contrôle le plus proche s'il y en a un (plus « 1 autre contrôle »), sinon « À débloquer » ; toujours Go et Comprendre ma révision. Le mot élève reste « À débloquer ».
  3. Barre planning : 2 ou 3 séances passées (flamme par séance faite, semaine tenue au bout) et 2 ou 3 à venir avec « environ N min », calculé sur le contenu prévu et figé une fois la séance faite.
  4. Rythme demandé à l'arrivée : nombre de séances par semaine, puis jours. Sans contrôle, les séances font remonter les compétences à débloquer ; avec un contrôle, toutes les séances jusqu'à sa date le travaillent.
  5. Premier Go d'un contrôle : test de 15 questions, toujours 15, dégressif, des notions les plus dures de la classe jusqu'à la racine sans limite de classe (le test de départ garde sa limite de deux classes).
  6. Grand problème : un par chapitre du contrôle et un contrôle blanc à la dernière séance avant la date. Le lendemain, « Comment s'est passé ton contrôle ? » (bien, moyen, difficile, note facultative).
  7. Séance Go : 2 ou 3 rappels, leçon si la notion est nouvelle, cartes défi, 6 exercices avec redescente ; une phrase « pourquoi » avant chaque notion.
  8. Comprendre ma révision : chemin animé à étapes, plein écran, de la racine au contrôle.
  9. Graphe au téléphone : par domaine, plein écran, points de 44 px au moins, sans zoom ; le tableau Programme de l'audit est abandonné.
  10. Onglets : Accueil, Graphe, Leçons, Profil (plus de Parcours ni de Profs). Réserver un cours en bandeau, de la 6e à la 3e seulement.
  11. Leçons devient la bibliothèque : recherche, domaines, chapitres jusqu'à sa classe, chapitre en quatre onglets (Leçon, Exercices, Défis, Grands problèmes).
  12. Toutes les statistiques dans Profil, dont « ce qui marche pour lui » (réussite par type de travail, puis par méthode).
  13. Ordinateur : planning sur la semaine complète, barres par domaine, chemin du contrôle en colonne de droite.
  14. Pédagogies (Montessori, Singapour, Japon, Chine, Taïwan) : veille et charte, puis pilote sur les Fractions ; manipulables hors pilote.
  15. Maquettes cliquables de tous les écrans avant le code (C13).
  Arbitrages du chef de projet, acceptés par Gauthier le même jour (« c'est parti ») : si le test de 15 questions n'a pas trouvé la racine d'une branche, ce sont les exercices de Go qui continuent la descente ; graphe par domaine en grand aussi sur ordinateur ; exercices manipulables hors du pilote des pédagogies. C12 clos, C13 ouvert.
- 08/11/2026 (Gauthier), maquettes de l'accueil (C13, lot 1) validées sur téléphone, sans retouche : « il faut qu'à la fin l'application mobile ressemble à ça ». L'onglet Leçons devient **Cartable** (titre « Mon cartable ») : il contient leçons, exercices, défis et grands problèmes.
- 08/11/2026 (Gauthier), maquettes du lot 2 (séance Go, test du contrôle, contrôle blanc, rythme à l'arrivée) validées telles quelles, dont la redescente sans le mot « erreur », la note du contrôle blanc, l'absence de correction pendant le test et « Voir autrement » dans la leçon. Demande : les mêmes écrans sur ordinateur, avec plus d'informations quand elles sont utiles.
- 08/11/2026 (Gauthier), maquettes du lot 3 et du lot 2 sur ordinateur validées. Retours : (1) **toutes les leçons** auront la règle et une méthode « Voir autrement » montrées ensemble, comme sur l'ordinateur (au téléphone, l'une sous l'autre) ; (2) graphe au téléphone gardé (défilement vertical, noms sous les points), points un peu plus petits à l'œil, la zone à toucher restant de 44 px au moins ; (3) les liens vers les autres domaines doivent se voir (ex. Pythagore demande « carrés et cubes » en Calcul) : pastille « +N » sur le point, liste dans la fiche avec « Voir en Calcul », et la racine peut être dans un autre domaine ; (4) sur ordinateur, la fiche passe à gauche avec les domaines pour laisser au graphe toute la largeur.
- 08/11/2026 (Gauthier), lot 4 validé : « Les dessins t'aident » reste une phrase, sans changer l'ordre de la leçon pour l'instant ; onglet « Problèmes » au téléphone ; le chapitre s'ouvre sur Exercices. C13 clos. Demande : coder tout ce qui a été maquetté, le plus fidèlement possible, en avançant au maximum ; les questions à la fin, sauf blocage. Arbitrage du chef de projet : C14 à C18 sont menés dans un même sprint de code, un commit par fonctionnalité ; C17 (graphe, Comprendre) et C18 (Cartable, Profil) confiés à deux agents dans des copies séparées du dépôt, fusionnées ensuite.
- 09/11/2026 (Gauthier), fin des sprints C14 à C18 : (1) Comprendre ma révision montre la racine la plus ancienne du cursus (comportement actuel gardé) ; (2) le Cartable n'a plus de verrou : tout est ouvert, avec « Il faut d'abord … » (voir des cours des années supérieures peut donner envie) ; (3) un nom court par compétence, écrit avec les phrases « pourquoi » ; (4) sur ordinateur, la barre du haut des maquettes remplace le rail latéral ; (5) une séance = un jour avec au moins une réponse ; (6) enregistrer l'ouverture de « Voir autrement » (migration, quand le contenu existera) ; (7) un chemin par contrôle dans Comprendre ma révision. Gauthier mène désormais le projet seul : ne plus citer Marius.
- 09/11/2026 (Gauthier), suite de la refonte : d'abord finir la séance Go (leçon, défis puis exercices enchaînés, grand problème par chapitre du contrôle ; C19), puis le chargement léger à l'ouverture (cache IndexedDB, un fichier compressé par publication, contenu de sa classe d'abord ; C20), puis le lycée (L0 puis pilote L1, `PLAN_LYCEE.md`).
- 09/11/2026 (chef de projet), C20 : le contenu reste chargé en entier (le Cartable ouvre les années supérieures) ; le cache passe dans IndexedDB et sert l'ouverture sans attendre le réseau ; le fichier unique par publication est écarté, la mesure ne le justifiant plus.
- 09/11/2026 (Gauthier), lycée (`PLAN_LYCEE.md` §2) : (2) première version en seconde GT, 1re spé et Tle spé ; (4) le « cours » du lycée, ce sont les cartes mentales enrichies (définition, propriété, méthode, exemple résolu, piège) ; (5) les démonstrations passent par un **nouveau type d'exercice « remettre les étapes dans l'ordre »** (écran et correction neufs, codés en L0b), en plus de « quelle étape justifie » et « trouver l'erreur » ; Racine n'évalue toujours pas une rédaction complète ; (6) Python en lecture seulement, rangé dans le domaine servi ; (7) tous les arbitrages de contenu du bloc L délégués au chef de projet, une ligne « CP » ici à chaque fois.
- 09/11/2026 (CP), lycée, questions restantes : (3) un élève de 1re ou Tle sans spé voit une phrase honnête (« Racine suit la spécialité maths »), sans nouveau champ ; (8) recette du lycée par échantillon, Terminale d'abord, par Gauthier seul ; tout reste `relu_agent` et le dit. Ordre : L0b (application) avant L0a, car le type « ordre » et la correction lycée doivent exister avant d'écrire des exercices.
- 09/11/2026 (CP), L0b : (1) `corriger` et `rendre-super` seront redéployés une seule fois, en fin de L0b, après la migration 0040 et les 20 exercices d'essai : aucun contenu de lycée n'est publié, l'application corrige par le serveur, et les écarts d'ici là ne touchent que des écritures du lycée ; (2) une écriture non définie en un point d'essai (ln d'un négatif, (-1)!) ne tranche plus l'équivalence, il faut toujours quatre points où les deux se calculent ; (3) dans un intervalle ou des coordonnées, la virgule ne sépare deux bornes ou deux coordonnées qu'en l'absence de point-virgule ; (4) clavier : algèbre de la 5e à la 3e, touches du lycée en plus dès la 2nde, rien pour une réponse en chiffres ; (5) seuls les cinq domaines du lycée sont tenus à un contraste de 3 sur le fond (ceux du collège descendent à 2,2 en Vif et coloré, à revoir avec le graphe).
- 09/11/2026 (CP), sources du lycée vérifiées (`PLAN_LYCEE.md` §3) : le contenu de 2nde et de 1re s'écrit sur les textes 2026 locaux ; celui de terminale sur le texte 2026 (rentrée 2027), les rares ajouts par rapport à 2019 marqués dans `programme_ref` ; les sujets façon épreuve anticipée (L10) suivent la note du 11 septembre 2026 (sans calculatrice, automatismes en réponses courtes). Le contenu de 4e et de 3e sera à revoir sur le programme 2026 du cycle 4 avant la rentrée 2027 (4e) et 2028 (3e) : ajouté à la feuille de route.

- 09/11/2026 (Gauthier), retours de validation (`PLAN_RETOURS_9NOV.md`) : (1) le test d'entrée dit après chaque question si la réponse est juste, avec la bonne réponse (revient sur l'audit UX du 7 novembre, qui l'avait retiré) ; (2) le test varie d'une session à l'autre ; (3) « Retour à l'accueil » à la fin du test ; (4) « Graphe » ouvre directement un domaine ; (5) les niveaux de maîtrise sur 5 se voient dans le graphe ; (6) un onglet « Réserver un cours » en haut, tous les professeurs visibles et filtrables, calendrier affiché même vide (revient sur le 8 novembre : réservation en bandeau seulement) ; (7) leçon et accueil à maquetter en plusieurs solutions avant de coder.
- 09/11/2026 (CP), R0 : la graine du test est l'heure de début de la session donnée par le serveur (reprise identique, sans migration) ; elle ne choisit qu'entre questions également bien placées, les règles du test ne changent pas ; l'onglet de réservation n'existe que sur ordinateur (au téléphone, quatre onglets au pouce et le bandeau de l'accueil) ; pas d'onglet Mentorat tant qu'il est vide.
- 09/11/2026 (Gauthier), réponses aux questions du plan des retours : (Q1) le verdict après chaque question vaut pour tous les tests, test du contrôle compris (revient sur le 8 novembre) ; (Q2) l'onglet s'appelle « Calendrier » ; (Q3) 12 exercices par compétence (4 par niveau), de la 6e à la 3e d'abord ; (Q4) sujets « type brevet » et « type bac » dans l'application, on s'entraîne sur de vrais sujets et Racine sait les corriger ; à partir d'un sujet réel (brevet 2018 par exemple), les agents en écrivent 4 ou 5 qui lui ressemblent ; (Q5) tout le lycée à terme (spécialité, expertes, complémentaires, séries technologiques) : l'application doit être finalisée jusqu'à la terminale, et l'élève dit exactement sa classe et ses options à l'inscription ; (Q6) mentorat : le chef de projet fait des propositions. Gauthier demande d'avancer les sprints au maximum sans lui ; il revoit et réajuste le 10 novembre.
- 09/11/2026 (CP), session autonome : (1) au test du contrôle, « Je ne sais pas encore » devient une tentative ratée, comme au test d'entrée, pour que le serveur rende la bonne réponse (Q1) ; conséquence relevée par l'audit R4 (T5) : une compétence acquise peut redescendre, comme après une mauvaise réponse ; à trancher avec P3 ; (2) voie du lycée en un seul choix, libre sans le parent, la 2nde sans choix (2nde générale et technologique ; la voie professionnelle n'est pas proposée, Racine ne la couvre pas) ; (3) ville du professeur en texte libre (pas de référentiel des communes) ; le filtre « notion à débloquer » filtre par domaine, le grain le plus fin que les professeurs déclarent ; (4) Go propose un grand problème jamais tenté avant de reproposer celui qui est raté ; (5) les phrases qui promettaient un rappel inexistant sont corrigées sans attendre R4 ; les changements de règle (P1 à P5 de l'audit) attendent Gauthier.
- 10/11/2026 (CP), L0a outillage : (1) le programme de 2nde 2026 introduit les probabilités conditionnelles : le cartographe les prend en 2nde, et non en 1re comme le prévoyait `PLAN_LYCEE.md` §6 (L6) ; (2) notations du lycée : refusées avant la première classe où le programme les nomme (`NOTATIONS_LYCEE`), tant que la compétence qui les introduit n'existe pas ; le cartographe de chaque étape les y rattache. A10 lot 1 : la copie relue est fusionnée (taux d'erreur avant relecture 11,9 %, au-dessus du seuil de 5 %) ; les leçons du relecteur entrent dans la consigne du rédacteur avant le lot 2.
- 10/11/2026 (Gauthier), maquettes R1 : leçon en **option 5, cartes recto-verso** (la fiche en cartes en R2, le verso « Voir autrement » après A8) ; accueil en **combinaison A au téléphone** (Ma séance et Ma semaine) et **trois colonnes sur ordinateur**. (CP, questions de détail qui suivent les recommandations validées) : Ma semaine revient à l'accueil en résumé, le détail reste dans Profil ; au téléphone, la ligne « Réserver » reste, Mes cours est sur ordinateur seulement ; largeur maximale 1440 px ; le devoir reste dans le bandeau révision ; les questions éclair de la leçon sont les cartes défi telles quelles.
- 10/11/2026 (Gauthier), maîtrise (audit R4, `_travail/R4_maitrise/rapport.md`) : oui à D1 à D5. (D1) dans les rappels, les contrôles passent avant les cartes défi (revient sur le 2 novembre) ; (D2) le niveau 5, ce sont les contrôles réussis (trois, deux pour une compétence validée au test), le sans-faute au grand problème devient une étoile (revient sur les 20 et 25 octobre) ; (D3) au contrôle, une première erreur laisse une seconde chance, le second exercice décide ; une erreur hors contrôle ne rouvre plus une compétence acquise, elle avance le contrôle au lendemain matin (règle aussi « Je ne sais pas encore » au test du contrôle) ; (D4) avant la priorité du jour, Go fait vérifier un prérequis direct seulement supposé au test, un par séance : juste, contrôles à J+14 et J+45 ; faux, il se rouvre ; (D5) mots des niveaux : Pas commencée, Premier pas, En route, Presque, Acquise, Solide. (CP) une supposée qui se trompe se rouvre toujours (règle du 27 octobre) ; la seconde chance se lit sur la dernière réponse de la compétence (fausse et postérieure à l'échéance), sans colonne nouvelle ; migration 0043 (rattrapage des niveaux 5, colonne `suppose` remise à faux où elle ment et protégée du navigateur) ; la migration prévue pour A7 devient 0044. P5 (niveaux 1 à 3 calés sur Découverte, Entraînement, Maîtrise) et l'affichage du niveau partout (P6) restent à faire.
- 10/11/2026 (CP), P6 et R2 : (1) le niveau en mots vient d'une seule source (`lib/niveaux.ts`) ; une compétence rouverte (niveau 3 sans exercice de maîtrise réussi depuis) se lit « À revoir » ; « Mes niveaux » du Profil compte les notions travaillées seulement, sans « Solides ce mois-ci » (la date du passage au 5 n'est pas enregistrée) ; Go montre le niveau du jour et ce qui reste, sans promettre un passage de niveau ; les bandeaux morts de l'ancien /travail sont retirés (T10) ; (2) leçon en cartes : découpe automatique du Markdown existant (`##` partie, `###` carte, `####` « Par exemple »), type lu sur « Erreur à éviter », « Méthode », « Contrôle », titre court pris avant « : » (40 caractères au plus), point final ajouté ; pas de durée affichée (aucune mesure) ; « Je vérifie » montre trois cartes défi de la leçon avec « Voir la réponse », sans rien enregistrer (questions éclair : cartes défi telles quelles, recommandation du rapport R1) ; la carte mentale passe au bouton, dans la leçon comme dans l'onglet Leçon du Cartable.
- 10/11/2026 (CP), R6 accueil (combinaison A et trois colonnes validées par Gauthier ; questions (b) à (d) du rapport tranchées par la recommandation, à revoir s'il le souhaite) : (a) « Mes 7 derniers jours » revient à l'accueil, mêmes chiffres que le résumé du parent (même fonction `resumer`), « acquise ou confirmée », sans « Les 7 jours d'avant » (la date de modification d'une compétence est écrasée, le chiffre d'avant serait faux) ; (b) « Mes cours » sur ordinateur seulement, le téléphone garde la ligne « Réserver un cours » ; les créneaux réservés aux élèves suivis ne sont pas proposés ; (c) « Mon prof » reporté (deux lectures en plus, avec R3 ou M1) ; (d) largeur 1440 px, trois colonnes dès 1280 px, deux de 1024 à 1279 px ; « Ma séance » lit la séance lancée par Go (stockage du jour) et ne coche rien sans elle ; au téléphone, seul le cœur (planning et révision) doit tenir sans défiler à 360 × 640 (test e2e adapté).

Le détail des sprints 1 à 6 (ce qui a été codé, quand, et pourquoi) est dans `archive/CLAUDE_avant_decoupage_2026-10-23.md`, §6.
