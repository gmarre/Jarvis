# Feuille de route, du sprint en cours jusqu'à la bêta

> Mise à jour le 2 novembre 2026 (clôture de C4, retours de Gauthier). Ordre validé par Gauthier : **bloc A (contenu, clos), puis B (mobile, B1 clos), puis C (application), puis D (sprint final)**. Sprints courts numérotés A1, A2… ; un sprint dure environ 2 semaines à 4 h par semaine. Le sprint en cours est détaillé dans `SPRINT.md` ; ce fichier ne garde que ce qui reste à faire.

---

## Priorité depuis le 1er décembre 2026 : les 21 cases restantes de la liste du 25/11

> Validée par Gauthier le 1/12/2026 (`DECISIONS.md`). Source des cases : `RETOURS_25NOV.md` (77 cases, 56 cochées). Deux pistes en parallèle : **A, design** (Gauthier choisit sur maquettes et fait les essais) ; **B, lycée** (agents, un à la fois à cause des limites d'usage). Fin visée : fin janvier 2027, puis recette et bloc D.

| Semaine | A, design (U1 à U7, V3, V4) | B, lycée (L3 à L9) |
|---|---|---|
| S1, 2 au 6 déc. | Audit de l'accueil et de la finition (agent `ui-designer`), audit critique du socle technique ; Gauthier choisit l'accueil et la place de Messages ; essais n° 80, 81, 82, D7 | Étape 14 : fin de la seconde (statistiques, probabilités, information chiffrée, Python) |
| S2, 7 au 13 déc. | Code de l'accueil choisi (U2), liens du mentorat (U4), règles de finition (grilles, boutons) | Étape 15 : 1re, suites, second degré |
| S3, 14 au 20 déc. | Cartable et écran d'exercice (U7, V4) ; 5 animations générées par le code (V3) | Étape 16 : 1re, dérivation, exponentielle, trigonométrie |
| S4 et S5, jusqu'au 3 janv. | Graphe, leçon, Profil, Messages et Mentorat (U7) | Étape 17 : fin de la 1re ; sujets façon épreuve anticipée (L8, première partie) |
| S6 à S8, janvier | Espaces parent et professeur (U7), fin de V4 | Étapes 18 à 20 : terminale |
| S9, fin janvier | Relecture finale de tous les écrans | Gros problèmes, devoirs blancs (L6, L7), bacs blancs (L8), synthèse après un bac blanc (L9) |

Règles : la 1re avant la terminale ; 6 exercices par compétence au lycée, 12 après la terminale ; animations par le code, pas de vidéo ; finition « professionnelle » (aucune cellule qui change de taille, boutons normalisés).

## Bloc A : contenu (le « mathématique pur »)

Chaque étape suit le circuit du skill `etape-contenu`. Le DAG v1 (`skills_dag.json`, 414 compétences, niveaux souvent faux) ne sert que de mémoire : chaque étape repart du programme officiel (`_travail/programmes/5eme.txt`, `3eme-4eme.txt`), avec les mêmes lettres de domaine que le v1 quand elles correspondent.

Bloc A clos le 25 octobre 2026 (CP à 3e). Reprises éventuelles après la recette de Marius (`RECETTE.md`), par le même circuit.

**Arbitrages à reconduire à chaque étape :** algorithmique et programmation (Scratch) : domaine Q, petit (11 compétences), en lecture et complétion seulement, sans écriture libre de programme (13/11/2026) ; seuil de maîtrise `{3, 4}` ; 6 exercices par compétence, 12 au collège depuis A10.

---

## Bloc B : application mobile

**Décidé le 25 octobre 2026 :** l'application mobile est l'application React actuelle emballée par Capacitor (un seul code pour le site, Android et iOS). B1 a validé le confort sur deux téléphones Android et ajouté les notifications programmées sur le téléphone. Le reste se fait avec le bloc D, car les stores exigent une politique de confidentialité en ligne et le site déployé (liens des emails) :
- connexion Google native (Google refuse la connexion dans une vue web intégrée) puis `signInWithIdToken` de Supabase ;
- notifications envoyées par le serveur (Firebase Cloud Messaging, gratuit ; Apple pour iOS), avec le Cron des rappels ;
- liens qui rouvrent l'application (consentement, rappels), icônes et écran de démarrage, identifiant définitif (remplace `fr.racine.app`) ;
- Google Play (25 $ une fois) ; iOS ensuite (environ 99 €/an, compilation en ligne faute de Mac), règles Apple pour les apps de mineurs à revérifier.

---

## Bloc C : application

C1 à C9 clos (`archive/sprints.md`) ; C10 codé, en attente des essais de Gauthier (n° 35 et 33) ; C11 codé, en attente des essais (n° 36) ; C12 codé, clos sans essai le 8 novembre (remplacé par la refonte de l'accueil). Après le bloc D : bilan mensuel aussi par email.

### Suite de l'audit UX du 7 novembre 2026 (`AUDIT_UX.md` §10, recommandations acceptées)

| Sprint | Contenu | Taille |
|---|---|---|
| C11 | Vérité et premier jour : textes faux, premier contact, lexique, exercice, masquages du primaire, flamme à la semaine, retour Android | S |
| C12 | /travail en quatre bandeaux, `prochainPas`, fin de journée, tableaux supprimés, ambiance dans Profil, planche de captures | M |

### Refonte de l'accueil du 8 novembre 2026 (`PLAN_ACCUEIL.md`, remplace C13 et C14 ci-dessus)

C12 clos sans essai (l'écran disparaît) ; le test avec cinq enfants passe après C17.

| Sprint | Contenu | Taille |
|---|---|---|
| C13 à C20 | **Faits** (8 et 9 novembre 2026, `archive/sprints.md`) | |
| Test | Cinq enfants (`AUDIT_UX.md` §9, consignes réécrites) | |
| Reste de la refonte | Colonne de suivi de séance et créneaux de cours sur l'accueil ordinateur ; Q8 (grand problème sous la classe, `rendre-super`) ; réparations de « Voir le dessin » ; ouverture de « Voir autrement » enregistrée (avec le contenu) | S |
| A6 à A8 | Contenu en parallèle : noms courts, phrases « pourquoi », « Voir autrement » pour chaque leçon, pédagogies (pilote Fractions) | |
| L0b | Lycée, application : correction lycée, type « remettre les étapes dans l'ordre », clavier de maths, domaines H, I, M, N, O, test d'entrée 2nde à Tle, bloc de code (`PLAN_LYCEE.md` §5) | M |
| L0a | Lycée, chaîne de contenu : sympy, notations, KaTeX, figures, consignes | M |
| L1… | Lycée, contenu, pilote 2nde d'abord (`PLAN_LYCEE.md` §6) | |
| A9 | Collège : contenu de 4e (avant la rentrée 2027) puis de 3e (avant 2028) revu sur le programme 2026 du cycle 4 (`PLAN_LYCEE.md` §3, vérifié le 9 novembre 2026) | M |

### Retours de validation du 9 novembre 2026 (`PLAN_RETOURS_9NOV.md`)

R0 fait le 9 novembre (test d'entrée, graphe, réservation). Ordre proposé : R1 maquettes (leçon, bandeaux, accueil web), R2 leçon, R5 écrans, R4 maîtrise, R3 réservation, R6 accueil ; contenu A10 (plus d'exercices), A11 (devoirs blancs), A12 (annales) après les questions Q3 et Q4. M1 (mentorat) plus tard.

### Retours de Gauthier du 23 novembre 2026 (décisions dans `DECISIONS.md`, même date)

| Sprint | Contenu | État |
|---|---|---|
| R7 | Accueil : « Ma révision » et Go en tête, planning dessous ; lien « Voir le dessin complet » retiré du graphe | fait le 23/11 |
| R8 | **« Voir autrement » visible et graphique** : bouton qui ressort nettement dans la leçon (couleur pleine, icône, nombre d'explications) ; explications présentées en cartes illustrées, figure en grand ; proposé de lui-même après deux erreurs sur un exercice ; figure en barres étendue (morceaux inégaux, plus de 12 morceaux) puis lot de contenu « Singapour » (partage, comparaison, fractions, CE2 à 5e, 60 à 100 explications) et figures ajoutées aux explications qui n'en ont pas quand une image aide | à faire |
| R9 | **Espace professeur v2** : propositions dans `_travail/R9_prof/propositions.md`, codées par le CP, jugées ensuite par Gauthier | P1 à P7 faits (24/11), à juger par Gauthier ; P8 fait avec M1 |
| R10 | **Visio sans Jitsi** : Digital Samba retenu le 23/11 pour protéger les données des utilisateurs (UE, RGPD, 10 000 min gratuites par mois ; raison écrite dans la politique de confidentialité et la page Abonnement), salle créée par une Edge Function, migration du lien de `seances_visio`, cours et mentorat ; Gauthier ouvre le compte et confirme | Gauthier, puis CP |
| M1 | **Mentorat, formule A** (9 semaines, bilans à 3 et 6 semaines, 2 mentorés par mentor, 10 en bêta, onglet visible de tous et verrouillé pour les non-membres, accord du parent, visio acceptée par le parent) ; charte stricte du mentor ; document de présentation (mentorat, sources, travail du CP) ; page Abonnement qui compare les formules simplement | à faire, après R10 pour la visio |
| M2, M3 | Formules C (méthode, 6 semaines) et D (« Objectif brevet », tenté pour juin 2027) | après M1 |
| M4 | Formule B (entre pairs) | plus tard |
| P0 | **Présentation commerciale** (pages privées, chiffres identiques partout) : professeurs d'abord (« Enseigner avec Racine » et partie « Pour le mentor », v1 le 24/11), puis un kit de recrutement des mentors (message court, questions de l'entretien) ; parents à la fin | professeurs en cours |

**Avant la publication sur Google Play (mentorat et mineurs)** : charte du mentor acceptée et datée en base ; vérification du mentor (identité, diplôme, entretien, bulletin n° 3) datée en base ; signalement envoyé par email à Gauthier et mentor suspendu ; détection des coordonnées dans les messages ; politique de confidentialité qui nomme le mentorat, la visio et son sous-traitant ; règles « Familles » de Google Play (application utilisée par des moins de 13 ans : publicité, SDK tiers, formulaire « Sécurité des données »), classification du contenu, comptes de test pour la revue de Google ; rien d'encaissé pendant la bêta, écrit sur la page Abonnement.

### Retours de Gauthier du 2 novembre 2026 (25 points, tous rangés ici)

Fait en C8 : recherche, filtres des cartes (12, 22), fiches imprimables, Android compris (4).

Fait en C7 : graphe v2, trois dessins au choix dans « Mon graphe » (11).

Fait en C6 : parcours en trois espaces (10), résultat du test par domaine (19), un seul chemin actif (20), cartes défi en tête (21, écran), reprise du test depuis le serveur (17).

Fait en C5 : nom de famille (1), profil du professeur depuis /cours (2), carte mentale visible du professeur en séance (3), logo Racine dans l'application et les notifications (5, en partie 15), lacune racine repliable (7), « Ma progression » sur la classe (9), `$` visibles (18), parade à la perte du test en pause (17, en partie). Le reste :

| # | Retour | Sprint |
|---|---|---|
| 21 | Cartes défi mises en avant (réviser par les défis plutôt que par le cours) | fait en C6 (écran) ; contenu en continu (Marius) |
| 6, 23 | Thèmes de couleurs au choix, dont des thèmes vifs pour les jeunes ; tableaux de bord préconçus au choix | fait en C9 (itératif) |
| 15, 16, 24 | Notifications colorées et engageantes ; rappel de la série (flammes) et de sa perte | fait en C9 |
| 13, 14 | Professeurs disponibles pour un élève ; élèves d'un niveau pour un professeur ; demandes de mentorat dans les deux sens, selon l'abonnement | C10 |
| 3 bis | Séance : aperçu de la carte chez le professeur avant de la montrer | C10 |
| 8 | Connexion Google sur téléphone : normal, Google refuse une vue web intégrée ; connexion native prévue au bloc D (B, point 1) | D |

**C10, mise en relation et mentorat.** Annuaire des professeurs filtré pour l'élève (classe, domaines faibles) ; liste des élèves d'un niveau pour le professeur, seulement les élèves « visibles des professeurs » (accord du parent avant 15 ans), prénom, classe et domaines à travailler ; demande dans les deux sens, acceptée par l'autre (s'appuie sur les suivis de 0020) ; ouvert à tous pendant la bêta.

---

## Bloc D : sprint final, déploiement et référencement, puis bêta

**Gauthier connaît mal le sujet** : le **guide pas à pas** est prêt dans `pilotage/GUIDE_DEPLOIEMENT.md` (14 novembre 2026 : 14 étapes, environ 35 à 40 € la première année, décisions à prendre, séance 1 de 4 h). À retenir dès maintenant : un compte Google Play personnel neuf exige 14 jours de test fermé avec 12 testeurs avant publication (ouvrir le compte tôt, la bêta servira de test) ; application sur `app.<domaine>` plutôt que `/app` ; Node 24 (`.nvmrc`) ; ping hebdomadaire plutôt que Supabase Pro pendant la bêta.
1. dépôt GitHub privé dédié `math-education`, avec accès pour Marius ;
2. achat du domaine (OVH, environ 12 €/an, nom à choisir avec Gauthier) ;
3. Netlify relié au dépôt, avec les variables `VITE_*` recopiées **avant** le premier build, et `NODE_VERSION=20` (react-router 7) ;
4. DNS du domaine vers Netlify, puis HTTPS ;
5. Resend avec le domaine vérifié (SPF, DKIM), branché comme SMTP de Supabase Auth et utilisé par les Edge Functions d'emails ;
6. URL de redirection de Supabase Auth et de Google OAuth sur le domaine ;
7. passage de l'écran Google en Production (exige la politique de confidentialité) ;
8. application mobile publiée (bloc B, reste à faire listé plus haut) : Google Play d'abord, iOS ensuite ;
9. **référencement** : landing statique séparée sur la racine du domaine (Astro ou HTML), application sur `/app`, politique de confidentialité, mentions légales, `sitemap.xml`, Google Search Console. Ne pas migrer la SPA pour le SEO ;
10. Supabase Pro (pas de mise en pause, protection contre les mots de passe compromis), ou ping hebdomadaire actif (`supabase-keepalive.yml`) ;
11. secret du Cron comparé en temps constant (mineur, relevé par la revue de sécurité du sprint 6) ;
12. vérification finale sur téléphone, tablette et ordinateur.

**Puis la bêta fermée** : 5 à 10 élèves, date à replanifier à ce moment.

---

## En parallèle, côté Gauthier (sans code)

- Valider les 8 hypothèses du business plan (`Management de Projet/Business_plan.md`, §9).
- Une seule séance pour les tests manuels (`TESTS_MANUELS.md`).
- Recette du contenu par Marius dans `/recette`, au fil des publications.

---

## Plus tard

- **Lycée** (seconde, première et terminale spécialité, programmes déjà extraits dans `_travail/programmes/`) : domaines H (géométrie analytique), I (trigonométrie), J (fonctions), M (suites), N (analyse), O (espace et vecteurs), K et L. **À ne pas commencer avant que le collège soit fini et testé par de vrais élèves.** Un plan qui reviendrait sur cette règle est proposé dans `PLAN_LYCEE.md` (7 novembre 2026), en attente de la réponse de Gauthier.
- **Publicités sur le site web, en option** (demande de Gauthier du 3 décembre 2026) : quelques emplacements raisonnables sur les côtés de la version ordinateur (là où les marges sont vides), jamais dans l'application du téléphone, jamais pendant un exercice ou une séance, jamais pour un enfant de moins de 15 ans sans réflexion RGPD et sans l'accord du parent (publicité non ciblée au minimum). À trancher avant le bloc D : régie, revenus attendus, image du produit.
- **Version « classe »** pour les professeurs de mathématiques (niveau de chaque élève, forces et faiblesses, devoirs personnalisés). Vente aux établissements par le **GAR** et contraintes RGPD fortes. C'est un autre produit : rien avant que l'offre élève fonctionne.
- Rien de l'« itération 2 » (paiement, classe entière) avant de vrais élèves. Pas de paiement tant que la progression n'est pas entièrement côté serveur.

## Risques à garder en tête

- **Effet tunnel :** mieux vaut le collège excellent que le lycée bâclé.
- **Accessibilité :** le texte alternatif d'une figure ne donne pas la réponse, donc un élève aveugle ne peut pas faire les exercices à figure. À traiter avec Marius.
- **RGPD et mineurs :** consentement avant 15 ans, export et suppression faits ; hébergement UE.
- **Poids du bundle** (148 ko gzippés au premier chargement) ; cache du contenu en `localStorage` (environ 5 Mo), à passer sur IndexedDB au-delà de quelques milliers d'exercices : **le seuil approche** (2 002 exercices, 478 super exercices).
