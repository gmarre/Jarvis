# Journal des sprints clos

> Le plus récent en haut. Un résumé de 5 à 10 lignes par sprint, écrit par le skill `cloture-sprint`.

## C14 à C20. La refonte codée (8 et 9 novembre 2026)

- Livré : moteur de séance (planning, bandeau contrôle ou à débloquer, jamais vus d'abord, redescente d'un domaine à l'autre, notifications sans perte avant 15 ans) ; contrôle de bout en bout (test de 15 questions jusqu'à la racine, contrôle blanc, question du lendemain, migration 0039 vérifiée en base) ; accueil et barre du haut sur ordinateur ; graphe par domaine et Comprendre ma révision (agent) ; Cartable sans verrou et Profil (agent) ; séance Go enchaînée (C19) ; cache IndexedDB (C20).
- Tests : 706 unitaires, lint à zéro, build, 56 parcours e2e, SQL jusqu'au TEST 281.
- Reporté : colonne de suivi de séance et créneaux de cours sur l'accueil ordinateur ; levée du verrou du grand problème sous la classe (Q8) ; contenu « Voir autrement », noms courts et phrases « pourquoi » (A6 à A8) ; réparations de « Voir le dessin » ; planche de captures ; test avec cinq enfants. Tests manuels n° 38 et 39 en attente.
- Leçons : mesurer sur le vrai téléphone avant d'optimiser (le cache local débordait en silence depuis des semaines) ; un écran qui annonce une séance doit la lancer (/go mentait avant C19) ; deux agents dans des copies séparées du dépôt fusionnent bien si les fichiers ne se recouvrent pas.

## C13. Maquettes de la refonte de l'accueil (8 novembre 2026)

- Livré : 55 écrans cliquables, téléphone et ordinateur, dans un artefact (https://claude.ai/artifact/3YrNrxsDZerFYBLZ9QscGX ; sources `Management de Projet/maquettes/refonte/project/`) : accueil et ses 11 états ; séance Go, test du contrôle, contrôle blanc, rythme à l'arrivée ; graphe par domaine (les 65 vraies compétences de géométrie, liens vers les autres domaines) et Comprendre ma révision animé ; Cartable et Profil sur les vrais contenus des Fractions.
- Validé par Gauthier lot par lot le même jour, avec ses retouches (onglet Cartable, leçon en deux parties partout, points plus petits, liens entre domaines, fiche à gauche sur ordinateur, onglet « Problèmes », « Les dessins t'aident »).
- Leçon : une maquette nourrie des vraies données (DAG, contenus) fait remonter des questions que des données inventées cachent (les liens entre domaines).

## C12. /travail en quatre bandeaux (7 et 8 novembre 2026)

- Livré : `lib/prochainPas.ts` (pur, 18 tests), fin de journée réelle (contrôle du jour, rappels de la séance, un jeu de six réponses), quatre bandeaux (flammes, contrôle, à débloquer, domaines), un seul bouton plein, ordinateur en deux colonnes ; retraits (Bonjour, minutes, anneau, quatre tableaux de bord, palette et avatar de l'en-tête, « Où j'en suis » de Profil) ; ambiance dans Profil ; planche de captures (`npm run planche`).
- Tests : 612 unitaires, lint à zéro, build, 30 parcours e2e. Aucune migration.
- Clos sans essai le 8 novembre à la demande de Gauthier : l'écran est remplacé par la refonte de l'accueil (`PLAN_ACCUEIL.md`). Test n° 37 retiré.
- Gardé pour la suite : `prochainPas` et la fin de journée servent de base au moteur de séance de C14.
- Leçon : faire valider les maquettes de l'écran entier avant de coder ; la demande de Gauthier a évolué entre l'audit et son premier regard sur l'écran.

## C9. Ambiances, tableaux de bord, notifications (3 novembre 2026)

- Livré : cinq ambiances (Racine clair, Nuit, Vif et coloré, Océan, Forêt) en variables CSS (`styles/themes.css`, source unique, contrastes testés), réglées par « Apparence » en haut à droite et gardées sur le compte (0037, vérifiée en base) ; Vif et coloré par défaut du CP au CM2 ; graphe qui suit l'ambiance, étoilé en Nuit ; fiche à imprimer toujours en clair.
- Quatre tableaux de bord de /travail (Complet, Essentiel, Progrès, Semaine) ; notifications « ta flamme de N jours s'éteint ce soir » puis « relance ta flamme ».
- Retour de Gauthier le soir même : les ambiances se ressemblaient. Repris au plus près des maquettes (bouton « Commencer » et pastilles du bandeau à la couleur de l'ambiance, flamme orange, arrondis par ambiance, trait sous l'onglet courant).
- Tests : 580 unitaires, 20 parcours e2e, SQL jusqu'au TEST 264.
- Reporté : test n° 33 à refaire sur la version fidèle aux maquettes, n° 34 sur téléphone ; Gauthier a demandé de passer à C10 sans attendre.
- Leçon : une palette reprise seule ne suffit pas, ce sont les éléments de décor des maquettes (bouton du bandeau, flamme, arrondis) qui font reconnaître une ambiance ; comparer les captures aux maquettes avant de livrer.

## C8. Recherche, filtres des cartes, fiches imprimables (3 novembre 2026)

- Livré : /recherche (loupe dans l'en-tête élève) sur le contenu déjà sur l'appareil, sans accents ni majuscules, formules lues comme à la main (`lib/recherche.ts`) ; chaque compétence trouvée propose ses cartes défi, sa carte mentale, ses exercices ; /cartes filtré par domaine et par mot ; fiche A4 d'une carte mentale (`/cartes/:id/fiche`), plan puis cartes défi question et réponse côte à côte.
- Impression : navigateur sur le web ; sur Android, module natif local `ImpressionPlugin` (l'application ignore `window.print`), compilé, pas encore essayé sur téléphone.
- Tests : 560 unitaires, 18 parcours e2e. Aucune migration.
- Reporté : test manuel n° 31 (web) et n° 32 (Android), Gauthier ayant demandé d'ouvrir C9 sans attendre.
- Leçon : l'outil d'écriture transforme les `\uXXXX` en caractères ; prettier n'est pas appliqué au code existant, ne jamais le lancer sur un fichier entier.

## C7. Graphe v2 (2 et 3 novembre 2026)

- Trois maquettes interactives en artefact (constellation, métro, arbre à racines) sur le vrai graphe ; Gauthier garde les trois, au choix de l'élève.
- Livré : onglet « Mon graphe » de /parcours, tout le programme par défaut, filtre « Ma classe et ses racines », une couleur par domaine (jetons `domaine`, `racine`, `sol`, `ciel`), racines allumées en orange et suite (deux crans) en bleu, panneau de la compétence avec ses actions, déplacement et zoom au doigt ; placement pur et testé (`lib/grapheVues.ts`) ; lien depuis /travail.
- Tests : 554 unitaires, 16 parcours e2e ; test manuel n° 30 fait sur le web par Gauthier.
- Reporté : n° 30 sur le téléphone Android (fluidité du zoom), avec n° 25 à 29 ; deuxième aller-retour (couleurs, densité) et animation à la réussite, après l'essai sur téléphone.
- Leçon : allumer toute la descendance d'une lacune ancienne recouvre le dessin ; deux crans suffisent.

## C6. Parcours refondu (2 novembre 2026)

- Livré : /parcours en trois onglets (Mon chemin avec un seul chemin actif, J'ai un contrôle, Ma classe avec le graphe du domaine) ; révision ciblée (0036 `controles_prevus`, TEST 251 à 260, `lib/revisionCiblee.ts`) : contrôle annoncé par chapitres et date, prioritaire dans /travail, cartes défi d'abord, révision éclair et super exercice la veille, vu du parent et du professeur ; cartes défi en tête de /travail ; résultat du test d'entrée par domaine ; reprise du test depuis le serveur (`rejouerPositionnement`).
- Corrigé en passant : places des élèves factices effacées à la première réservation en démonstration (tests qui échouaient selon l'heure).
- Tests : 544 unitaires, SQL jusqu'au TEST 260, 14 parcours e2e. 0036 collée par Gauthier et vérifiée en base.
- Reporté : tests manuels n° 28 et 29 (avec ceux de 25 à 27).
- Leçon : un test qui dépend de l'heure finit par casser ; chercher la cause avant d'accuser le dernier changement (vérifié par `git stash`).

## C5. Retours de Gauthier du 2 novembre 2026 (corrections rapides, 2 novembre 2026)

- Livré : nom de famille demandé, affiché et modifiable (0035 : le nom affiché du professeur suit son nom, TEST 249 et 250) ; profil du professeur enfin ouvrable par l'élève (la jointure `profiles!inner` vidait la liste à cause de la RLS) ; carte mentale visible du professeur en séance ; icône, écran de démarrage et notifications Android au logo Racine ; lacune racine repliable ; `$` visibles corrigés (explications d'erreur et 725 gras des cartes mentales) ; « Ma progression » mesurée sur la classe ; sauvegarde du test qui libère le cache du contenu quand le stockage est plein.
- Planifié : les 25 retours rangés en C6 à C10 et D (`FEUILLE_DE_ROUTE.md`) ; quatre décisions de Gauthier (`DECISIONS.md`).
- Reporté : test manuel n° 27 et réinstallation Android (Gauthier, quand il aura le temps).
- Leçon : une jointure sur une table protégée par la RLS ne lève pas d'erreur, elle vide le résultat ; deux tests portaient une date en dur et ont cassé le jour venu.

## C4. Test d'entrée par domaine (26 octobre au 2 novembre 2026)

- Livré : moteur `lib/placement.ts` réécrit (`deduireAcquises`, une à deux questions par domaine, jamais plus de deux classes sous celle de l'élève), testé sur les 9 classes ; écran avec accueil (classe, date de naissance), « Domaine k / N », pause et reprise sur l'appareil.
- Serveur : 0033 (session à classe figée, acquis calculé par le serveur, compétences « supposées » montrées au parent et au professeur, absentes du rapport du dimanche, `rapport-hebdo` v5) ; 0034 et `accord-parental` v6 (classe d'un mineur changée avec l'accord du parent). Deux revues indépendantes.
- Reporté : tests manuels n° 25 et 26 ; reprise du test depuis le serveur (C6, après la perte d'un test en pause constatée par Gauthier le 2 novembre).
- Leçon : un état gardé seulement sur l'appareil se perd ; le serveur a déjà les réponses, c'est lui qui doit permettre la reprise.

## C3. Séance en temps réel, bilan mensuel, photo, Cron (26 octobre 2026)

- Cron posé par Gauthier (rappels, rapport du dimanche, comptes refusés) ; secret désormais tiré et vérifié par la base (0028, `verifier_secret_cron`), l'ancien apparaissait dans les journaux ; `rappel-revision` et `rapport-hebdo` v3.
- Carte « Mon mois » pour l'élève, le parent et le professeur (`lib/bilanMois`).
- Photo du professeur (0028) : bucket public, réduite à 400 px dans le navigateur, visible des élèves après validation de l'administrateur (0031, décision de Gauthier).
- Séance en direct (0029) : le prof montre une carte ou envoie un exercice, les inscrits répondent, le serveur corrige (`corriger` mode « seance », v25), le prof voit juste ou faux par Supabase Realtime ; hors progression ; ouverte de 30 min avant à 1 h après.
- Revue de sécurité indépendante : XSS par une formule qui faisait planter KaTeX (réponse d'élève chez le prof), corrigé de séance qui contournait les 24 h, dépôt de photos par n'importe quel compte, séance d'un prof non vérifié ; tout corrigé (0030, TEST 232 à 234). Inscription fermée au début du cours (0032, décision de Gauthier).
- Migrations 0028 à 0032 collées et vérifiées en base ; tests : 502 unitaires, SQL jusqu'à 237, 8 parcours. Le lanceur SQL compte désormais un résultat vide comme un échec (un test ne prouvait rien).
- Reporté : tests manuels n° 23 et 24 (à deux comptes, en ligne) ; vérifier le premier passage de la tâche « comptes refusés » (3 h UTC) ; suppression de `CRON_SECRET` par Gauthier.
- Leçon : écrire les antislashs (LaTeX, regex) par script avec `chr(92)`, les heredocs Python les transforment.

## C2. Élève, parent et suivi par le professeur (25 et 26 octobre 2026)

- Refus du consentement (0026) : travail bloqué (écran, `corriger`, `rendre-super`, déclencheur sur 9 tables), adresse du parent figée, compte supprimé au bout de 30 jours par le Cron sauf accord, refus levé à 15 ans (décision de Gauthier).
- Chemins très longs repliés (`fenetreDuChemin`) sur /parcours et à la fin du test de positionnement.
- Devoirs, objectif de période, note privée (0027) : écrits par le prof d'un suivi actif ; devoirs et objectif lus par l'élève et le parent, note par ce prof seul ; le devoir ouvert fixe la priorité du plan du jour ; export des données complété.
- Revue de sécurité indépendante : un mineur levait lui-même le refus (adresse remplacée par la sienne) ; écritures encore possibles hors correction ; ordre d'écriture d'`accord-parental` ; tout corrigé et testé (SQL 205 à 218).
- Migrations 0026 et 0027 collées par Gauthier ; `accord-parental` v3, `corriger` v21, `rendre-super` v7 déployées (règle d'autorisation posée par Gauthier), identiques aux fichiers locaux ; blocage vérifié en ligne sur un compte temporaire ; 25 530 saisies identiques.
- Reporté : suppression effective à 30 jours dès que le Cron est posé (C3) ; points bas de la revue (retrait d'un devoir après la fin du suivi, devoir déplacé vers un autre élève suivi).

## C1. Failles de sécurité du sprint 6 (25 octobre 2026)

- Décisions de Gauthier : corrigés du parent limités aux exercices tentés par l'enfant ; réussite comptée du premier coup ou 24 h après le dernier échec ; 24 h entre deux passages d'un super exercice, sans-faute au tout premier passage.
- La revue de sécurité indépendante a montré le premier correctif contournable ; corrigés : correction seule réservée aux relecteurs du contenu (un compte « prof » ou « parent » lisait toutes les réponses depuis le sprint 6), échecs du positionnement comptés, contrôle compté à son échéance seulement, verrou en base contre les copies simultanées, `pg_temp`.
- Migration 0025 collée par Gauthier ; `corriger` v20 et `rendre-super` v6 déployés sur son feu vert (le classifieur avait bloqué), identiques aux fichiers locaux ; refus vérifié en ligne pour un compte « prof » non relecteur ; 25 530 saisies identiques en ligne et en local.
- Tests : 478 unitaires, SQL 147 et 200 à 204, 8 parcours.
- Limites acceptées : un second compte élève voit ses propres corrigés ; deux réponses simultanées au même exercice peuvent passer la règle des 24 h.
- Leçon : toujours faire relire un correctif de sécurité par un agent indépendant avant de déployer.

## B1. Application Android par Capacitor (25 octobre 2026)

- Décision : ni PWA ni réécriture ; l'application React actuelle emballée par Capacitor 8 (`capacitor.config.ts`, `android/`, identifiant provisoire `fr.racine.app`). Flutter écarté (tout à réécrire), React Native gardé en recours.
- Poste de Gauthier : Android Studio, Node 24, JDK 21 (le Java 25 d'Android Studio est trop récent pour Gradle 8.14) ; Honor Magic8 Lite en débogage USB (identifiant 0x339B déclaré à adb).
- Test du parcours complet sur le téléphone de Gauthier puis de Marius : aucun problème.
- Notifications programmées sur le téléphone (`@capacitor/local-notifications`) : au plus une par jour, jours de travail et jours de contrôle, 7 h 30 à 19 h, 14 jours d'avance, reprogrammées à chaque changement ; avant 15 ans, après l'accord du parent. Moteur pur et testé (10 tests) ; réglage dans « Mon rythme », dans l'application seulement.
- Reporté au bloc D : publication sur les stores (connexion Google native, notifications envoyées par le serveur, liens qui rouvrent l'application, icônes, identifiant définitif). Essai réel des notifications : test manuel n° 19.

## A5. Restes de contenu, fin du bloc A (25 octobre 2026)

- `<` et `>` libres dès le CP (programme du CP, décision de Gauthier) : règle A006 retirée du validateur, aucun contenu à reprendre.
- EX-C030-D-01, E-03, M-02 en `texte` (décimal refusé, fraction doublée acceptée) ; MM-C-03 : exemple 4/15 + 7/20 = 37/60, irréductible ; MM-A-01 scindée en MM-A-01 (CP, CE1) et MM-A-09 (CE2, CM1).
- Figures : pictogrammes dans les 6 plans de G001 ; éléments `equerre` et `regle` de `geometrie` (garde-fous levés sous l'instrument, écart visible exigé) ; 4 exercices repris (G004-D-01, G009-E-02, G009-M-01, G016-E-01). Patron du pavé et vues d'un empilement : déjà faits à l'étape 8. 772 figures anciennes identiques.
- Outils : `merge_lot.py --remplacer` reprend aussi la figure, et la validation d'un lot lit ses figures avant celles de la banque.
- Deux lots relus par un agent indépendant : 0 bloquant, 0 important ; mineurs corrigés, trois laissés (G004 : deux vrai/faux à Faux ; pictogramme du tableau ; écart fin sous la règle de G004-D-01).
- Publication par Gauthier le 25/10 ; `comparer-correction.mjs` sur A, C, G : 9 710 saisies identiques ; MM-A-09 et les nouvelles figures vérifiées en base.
- Reporté : rien. Le bloc A est clos.

## A4. Étape 11, super exercices de convergence (24 et 25 octobre 2026)

- Statuts : 337 cartes défi et 102 super exercices restés « brouillon » vérifiés et passés en `relu_agent`. Cartes défi déjà complètes (4 à 6 par compétence, J, K, L compris) : rien à rédiger.
- Livré : 150 super exercices (pilote S11P puis 17 lots), 328 → 478 ; les 77 cases (classe, domaine) en ont au moins 5, comptés par domaine porteur ; 147 mêlent 3 domaines, 3 en mêlent 4 ; 24 de fin de cycle (CM2, 6e) et façon brevet (3e).
- Validateur : compétence d'une classe antérieure permise hors chaîne (la porteuse garde la moitié des points), plus de 4 domaines refusés.
- Bilan `qualite/11_etape11_super_exercices_convergence.md` : 3 bloquants sur 150 (2 %), aucune réponse fausse ; 86 importants corrigés dans les copies des relecteurs (réponses trahies ailleurs dans l'énoncé, reprises entre super exercices d'une même compétence). Modèles `consigne_super_etape11.md` et `consigne_relecture_super_etape11.md` (62 leçons).
- Publication de 8b1b03c lancée par Gauthier le 25/10 (refusée au classifieur) ; `comparer-correction.mjs` sur les 11 domaines : 25 523 saisies identiques en ligne et en local.
- Leçon : sur des super exercices, le relecteur agent seul suffit (2 % de bloquants) ; la recette de Marius reste due.
- Reporté : rien.

## A3. Étape 10, statistiques et probabilités (24 octobre 2026)

- Livré : 34 compétences (K 20, L 14, CE1 à 3e), 204 exercices (lots R1 à R7), 7 cartes mentales, 188 cartes défi, 34 super exercices, tous relus par un agent indépendant et fusionnés ; nœuds de lecture du cycle 3 raccordés à J036 et J040 ; lien L036 ← A011.
- Outils : générateurs `diagramme_barres`, `diagramme_circulaire`, `arbre`, boîte à moustaches, axe tronqué ; correction : « 2, 4, 6 » et « 1,2,3 » lus comme des listes (forme `solutions`).
- `corriger` v19 et `rendre-super` v5 déployées sur feu vert de Gauthier (le classifieur de sécurité avait bloqué) ; publication du commit 84ef8b0 vérifiée en base.
- Nouvel outil `supabase/tests/comparer-correction.mjs` : en ligne et local identiques sur F (1 364 saisies, les 6 écarts d'avant le déploiement ont disparu), K et L (2 180), C et I (1 680).
- Bilan `qualite/10_etape10_statistiques_probabilites.md` : 17 exercices bloquants sur 204 (8,3 %), surtout des données reprises ; aucune réponse finale fausse.
- Relevé hors étape : 337 cartes défi et 102 super exercices anciens publiés au statut « brouillon » (question ouverte, `DECISIONS.md`).
- Reporté : rien.

## A2b. Étape 9, rédaction et publication (23 et 24 octobre 2026)

- Livré : 144 exercices (lots Q1 à Q7), 7 cartes mentales (dont MM-E-04 reprise en entier), 138 cartes défi, 24 super exercices, tous relus par un agent indépendant et fusionnés ; publication du commit 0553e49 vérifiée en base.
- `corriger` v18 et `rendre-super` v4 déployées, comparées au code local sur des comptes temporaires (3 545 saisies, 40 copies identiques).
- Bilan `qualite/09_etape9_proportionnalite_fonctions.md` : 10 exercices bloquants sur 144 (6,9 %), surtout des couples repris (comparés simplifiés et dans les deux ordres) et des calculs hors chaîne.
- DAG : E016 ← F012, J043 ← G016. Briefs recopiés en `modeles_agents/consigne_*_etape9.md` (étape 8 archivée), `_travail/` archivé.
- Incident : un relecteur a arrêté tous les processus Python de la machine ; contenu intact, consigne d'interdiction ajoutée aux lancements.
- Reporté : rien.

## A2a. Étape 9, outils et cartographe (23 octobre 2026)

- Livré : `repere` étendu (droites, fonction carré, lignes brisées, lectures d'image et d'antécédents, titres d'axes, segments libres ; lectures et intersections hors de la demi-graduation refusées ; 587 figures identiques, 19 refus testés).
- Cartographe : 24 compétences (E 8, J 16 « Fonctions », nouveau domaine), 3 liens et 6 arêtes redondantes retirées ; 15 arbitrages tranchés par délégation (`DECISIONS.md`).
- Validateur : vocabulaire de l'étape réservé à sa compétence ; correction : « f(x) = … » et « x ↦ … » lus.
- Consignes `_travail/brief_etape9.md` (lots Q1 à Q7) et `brief_relecture_etape9.md`.
- Reporté : redéploiement de `corriger` et `rendre-super`, groupé avec les correctifs de A2b avant la publication.
- Constat : 0023 et 0024 en ligne ; le compte de test `+prof1` n'est pas vérifié.

## A1. Clôture de l'étape 8 (23 octobre 2026)

- Livré : validateur vert, anomalie F012 corrigée (durée de EX-F012-M-01, 90 à 120 s), export et tests de l'application, commit 9c359e4 publié et vérifié en base (1 654 exercices, 270 super exercices, 1 475 cartes défi).
- Bilan `qualite/08_etape8_geometrie_grandeurs.md` : 23 exercices bloquants sur 276, 10,4 % en première vague puis 3,6 % après la consigne revue ; la figure qui donne la réponse en est la première cause.
- Briefs de l'étape 8 recopiés en `modeles_agents/consigne_*_etape8.md` (modèles des étapes 5 et 6 archivés) ; `_travail/` de l'étape 8 archivé.
- Constat pour la suite : les contraintes `[A-P]` (base, schémas, `corriger`) couvrent déjà J, K et L ; aucune migration n'est nécessaire pour les étapes 9 et 10.
- Reporté : rien.

## Sprints 1 à 6 et étapes de contenu 1 à 7 (jusqu'au 23 octobre 2026)

- Sprint 1 (compte, profil, style, mobile), clos le 20 octobre 2026 ; sprints 2 (pédagogie), 3 (professeur), 4 (parents), 5 (suivi), 6 (avant les premiers élèves) codés du 20 au 22 octobre 2026.
- Contenu : tranche pilote, étapes 1 à 7 et 7 bis publiées ; étape 8 fusionnée.
- Détail complet (ce qui a été codé, migrations, décisions en route) : `CLAUDE_avant_decoupage_2026-10-23.md`, §6.
- Demandes d'origine de Gauthier : `Reste_a_faire.md`, toutes reprises.
