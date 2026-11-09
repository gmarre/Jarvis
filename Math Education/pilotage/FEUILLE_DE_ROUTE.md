# Feuille de route, du sprint en cours jusqu'à la bêta

> Mise à jour le 2 novembre 2026 (clôture de C4, retours de Gauthier). Ordre validé par Gauthier : **bloc A (contenu, clos), puis B (mobile, B1 clos), puis C (application), puis D (sprint final)**. Sprints courts numérotés A1, A2… ; un sprint dure environ 2 semaines à 4 h par semaine. Le sprint en cours est détaillé dans `SPRINT.md` ; ce fichier ne garde que ce qui reste à faire.

---

## Bloc A : contenu (le « mathématique pur »)

Chaque étape suit le circuit du skill `etape-contenu`. Le DAG v1 (`skills_dag.json`, 414 compétences, niveaux souvent faux) ne sert que de mémoire : chaque étape repart du programme officiel (`_travail/programmes/5eme.txt`, `3eme-4eme.txt`), avec les mêmes lettres de domaine que le v1 quand elles correspondent.

Bloc A clos le 25 octobre 2026 (CP à 3e). Reprises éventuelles après la recette de Marius (`RECETTE.md`), par le même circuit.

**Arbitrages à reconduire à chaque étape :** algorithmique et programmation (Scratch) hors évaluation, sauf un nœud de lecture si le programme l'impose ; seuil de maîtrise `{3, 4}` ; 6 exercices par compétence.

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
| C13 | Maquettes cliquables de tous les écrans et états, aucun code | S |
| C14 | Moteur de séance : `composerSeance`, mode contrôle ou à débloquer, redescente, jamais vus d'abord, « environ N min », planning, phrase « pourquoi », Q7, Q8 | M |
| C15 | Contrôle de bout en bout : test de 15 questions jusqu'à la racine, séances jusqu'à la date, grands problèmes et contrôle blanc, question du lendemain (0039, `corriger` v26) | M |
| C16 | Accueil : logo, planning, bandeau révision (Go, Comprendre), Réserver un cours, onglets Accueil, Graphe, Leçons, Profil, rythme à l'arrivée | M |
| C17 | Graphe par domaine plein écran et Comprendre ma révision ; réparations sur ordinateur | M |
| Test | Cinq enfants (`AUDIT_UX.md` §9, consignes réécrites) | |
| C18 | Leçons en bibliothèque, Profil et statistiques, planning des cours, « Voir autrement » | M |
| A6 à A8 | Contenu en parallèle : phrases « pourquoi », pédagogies (veille, charte, pilote Fractions) | |
| C19 | Séance Go complète : leçon, défis puis exercices enchaînés ; grand problème par chapitre du contrôle | S |
| C20 | Chargement léger : cache IndexedDB, un fichier compressé par publication, contenu de sa classe d'abord ; temps d'ouverture mesuré | M |
| L0, L1… | Lycée (`PLAN_LYCEE.md`) | |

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

**Gauthier connaît mal le sujet** : produire un **guide pas à pas**, avec chaque clic, chaque écran et chaque valeur à saisir, et le dérouler avec lui.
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
- **Version « classe »** pour les professeurs de mathématiques (niveau de chaque élève, forces et faiblesses, devoirs personnalisés). Vente aux établissements par le **GAR** et contraintes RGPD fortes. C'est un autre produit : rien avant que l'offre élève fonctionne.
- Rien de l'« itération 2 » (paiement, classe entière) avant de vrais élèves. Pas de paiement tant que la progression n'est pas entièrement côté serveur.

## Risques à garder en tête

- **Effet tunnel :** mieux vaut le collège excellent que le lycée bâclé.
- **Accessibilité :** le texte alternatif d'une figure ne donne pas la réponse, donc un élève aveugle ne peut pas faire les exercices à figure. À traiter avec Marius.
- **RGPD et mineurs :** consentement avant 15 ans, export et suppression faits ; hébergement UE.
- **Poids du bundle** (148 ko gzippés au premier chargement) ; cache du contenu en `localStorage` (environ 5 Mo), à passer sur IndexedDB au-delà de quelques milliers d'exercices : **le seuil approche** (2 002 exercices, 478 super exercices).
