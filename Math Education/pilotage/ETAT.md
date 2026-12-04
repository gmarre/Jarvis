# État détaillé du projet

> Mis à jour le 8 novembre 2026 (C12 clos, C13 ouvert ; C10 et C11 en attente des essais). Photo de ce qui existe, pas d'historique (l'historique est dans `archive/`). Mettre à jour en fin de sprint (skill `cloture-sprint`).

## 1. Contenu

**342 compétences, 3 333 exercices (A10 : tout le collège, 12 par compétence ; domaine Q « Programmation », 11 compétences et 132 exercices, publiés après le collage de 0046), 82 cartes mentales (719 explications « Voir autrement », sur toutes les cartes ; 756 exercices et 361 cartes défi étiquetés par méthode), 1 801 cartes défi, 478 super exercices, 38 sujets d'examen (34 au format 2027 ; 9 modèles de 4 versions, assemblés exercice par exercice, D5), 29 devoirs blancs (A11, un par chapitre du collège ; publiés après le collage de 0046)**, tous en `relu_agent` (relus par agents), en attente de la recette. **En ligne** : tout, **dont la seconde (pilote L1 et étape 13) et les visuels V1-V2 : publication du 1er décembre 2026, commit 2314e40, 405 compétences, 4 482 exercices, 95 cartes (1 026 « Voir autrement »), 2 129 cartes défi, 552 super exercices, 80 sujets, vérifiée en base ; domaines H, A et F comparés en ligne et en local, 9 003 saisies identiques** (avant : publication du 26 novembre 2026, commit 2241601, 376 compétences, 4 308 exercices, 89 cartes, 2 025 cartes défi, 523 super exercices ; avant : publication du 13 novembre 2026, commit 207b858 : 342 compétences, 3 333 exercices, 82 cartes, 43 sujets dont 29 devoirs blancs ; avant : publication du 11 novembre 2026, commit 79a5639 ; `comparer-correction.mjs` le 11 novembre : A et G 8 184 saisies identiques, P et E 5 430, puis après la 6e P et G 8 940, B, C, D, K, L 10 578 ; après la 4e (publication commit 9206780), tous les domaines touchés : 28 136 saisies identiques ; après la 5e (commit 8cab337), 11 domaines : 32 980 saisies identiques).

| Domaine | Compétences | Classes couvertes |
|---|---|---|
| A Numération | 40 | CP à 3e (relatifs, repère, arithmétique, puissances, racine carrée, notation scientifique) |
| B Calcul | 40 | CP à 3e (opérations sur les relatifs, priorités, puissances, programme de calcul, distributivité) |
| C Fractions | 27 | CE1 à 4e (cycle 4 complet) |
| D Décimaux | 20 | CE1 à 5e (division par un décimal) |
| E Proportionnalité, pourcentages | 25 | CM1 à 3e (ratio, quatrième proportionnelle, coefficient multiplicateur, partage, évolutions) |
| F Algèbre | 26 | CM1 à 3e (pensée algébrique du cycle 3, calcul littéral, équations, inéquations) |
| J Fonctions | 16 | 5e à 3e (tableau de valeurs, graphique, image et antécédent, linéaires, affines, carré) |
| G Espace et géométrie | 65 | CP à 3e (étape 8 : Pythagore, Thalès, trigonométrie, transformations, vecteurs, solides) |
| P Grandeurs et mesures | 38 | CP à 3e (étape 8 : aires, volumes, grandeurs quotients) |
| K Statistiques | 20 | CE1 à 3e (étape 10 : lecture de données, diagrammes, moyenne, médiane, étendue, quartiles) |
| L Probabilités | 14 | CM1 à 3e (étape 10 : vocabulaire, issues, fréquences, probabilités, arbres) |

**Étapes faites** (bilans dans `Spécifications DAG, Exos, Mindcards/qualite/`) : tranche pilote A et C (complétée à 6 exercices par compétence) ; 1 calcul ; 2 décimaux ; 3 proportionnalité ; 4a grandeurs et mesures ; figures ; 4b géométrie ; 5 relatifs et arithmétique ; 6 fractions du cycle 4, puissances, racine carrée, notation scientifique ; 7 et 7 bis calcul littéral et pensée algébrique du cycle 3 ; 8 géométrie et grandeurs du cycle 4 ; 9 proportionnalité du cycle 4 et fonctions ; 10 statistiques et probabilités ; 11 super exercices de convergence (5 au moins par classe et par domaine). Restes de contenu soldés (A5). **Le bloc A est clos** ; reste la recette de Marius.

Évaluation partielle : C035 ; G050, G051, G052, G071, G076 ; F062, F065.

## 2. Application

React 18, Vite, TypeScript, Tailwind ; application Android par Capacitor 8 (installée par câble, rien sur les stores) ; Supabase (Postgres, Auth Google et email, RLS, Edge Functions) ; Vitest, tests SQL sous PGlite, Playwright (58 parcours en mode démonstration, ordinateur et téléphone ; 772 tests unitaires, SQL jusqu'au TEST 284 ; 9 novembre 2026, L0b). **Tourne en local seulement : rien n'est déployé.**

**Écrans :**
- publics : `/connexion`, `/accord/:jeton` (consentement et modifications du parent), `/rappels/:jeton`, `/rapport/:jeton` ;
- élève : `/bienvenue`, `/test` (positionnement), `/travail` (accueil de la refonte, C16 : logo, planning des séances, bandeau révision avec Go et Comprendre ma révision, Réserver un cours au collège), `/rythme`, `/go` (séance enchaînée, C19), `/controle/test` (15 questions, C15), `/comprendre`, `/graphe` et `/graphe/:domaine` (C17), `/cartable` (C18, tout ouvert avec « Il faut d'abord »), `/parcours` (quatre onglets : mon chemin, j'ai un contrôle, ma classe, mon graphe en constellation, métro ou racines), `/exercice/:skillId`, `/defi/:skillId`, `/super/:superId`, `/cartes` (filtres par domaine et loupe), `/cartes/:mindmapId`, `/cartes/:mindmapId/fiche` (fiche à imprimer), `/recherche`, `/cours`, `/mes-profs`, `/profs` (annuaire des professeurs, C10), `/profs/:profId`, `/suivi/:suiviId` ;
- professeur : `/prof/cours`, `/prof/agenda`, `/prof/eleves`, `/prof/trouver` (élèves visibles, C10), `/prof/eleves/:eleveId` ;
- parent : `/parent`, `/parent/revision/:skillId` ;
- communs : `/profil` (Mes progrès, Mes réglages, contrôles passés avec ressenti et note), `/abonnement` (informatif), `/recette` (Marius) ; cinq ambiances, réglées dans Profil depuis C12 (les quatre tableaux de bord de /travail sont supprimés).

**Ce qui marche :**
- authentification Google et email (email confirmé, mot de passe saisi deux fois), rôle choisi une seule fois, profil modifiable (accord du parent pour un mineur) ;
- consentement parental avant 15 ans (fonction `accord-parental`, Resend sans domaine : n'écrit qu'à l'adresse du compte) ;
- contenu lu depuis la base, cache IndexedDB par publication servi sans attendre le réseau (C20 : 74 à 113 ms sur le téléphone de Gauthier, hors ligne possible) ; **correction côté serveur** (`corriger`) : les réponses ne sont ni dans le bundle ni lisibles par l'élève ;
- **progression écrite par le serveur** (0021) : maîtrise sur 5, contrôles espacés, super exercice qui fait passer au niveau 4 ; seule la relecture espacée des cartes mentales reste écrite par le navigateur (sans enjeu) ;
- test de positionnement avec correction à la fin ; série de jours réelle ; rythme choisi ; chemins proposés ; cartes défi et super exercices ;
- professeur : offres, créneaux, agenda, profil public, graphe des élèves qui partagent, suggestions, lien Jitsi par séance, vérification par l'administrateur ;
- parent : suivi par enfant, résumé du dimanche, corrigés pour réviser, export et suppression des données ;
- suivi professeur, élève et parent : demandes de suivi, messagerie à trois avec signalement, créneaux réservés aux élèves suivis ;
- figures SVG ; mode recette pour Marius ;
- application Android (Capacitor) : notifications programmées sur le téléphone (jours de travail, contrôles), réglage dans « Mon rythme ».

**Limites connues :**
- refus du consentement par le parent : le compte reste utilisable « en attente » ;
- chemins très longs pour un élève très en retard (jusqu'à 90 compétences) ;
- pas de photo de profil professeur, pas de page « Séance » en temps réel ;
- deux réponses simultanées sur une même compétence peuvent se chevaucher (l'écran attend la correction) ; échéances serveur posées à 6 h UTC ;
- aucun email réel tant que le domaine n'est pas vérifié dans Resend (bloc D) ; rappels inactifs tant que le Cron n'est pas posé ;
- Google OAuth en mode Testing (100 utilisateurs).

## 3. Base en ligne (projet Supabase `crazwnfjyzaxirbmwnkn`)

**Migrations à coller par Gauthier :** aucune. Rappel : ne jamais rejouer 0044, 0022, 0016 ou 0014 après 0045 (la publication suivante effacerait les sujets).

**Migrations :** 0001 à 0056 appliquées (0055 parcours des compétences de 1re et 0056 mentorat v2 : collées par Gauthier le 4 décembre 2026, vérifiées en base ; 0054 huit ambiances : collée par Gauthier le 3 décembre 2026, vérifiée en base, contrainte `profiles_theme_valide` à huit valeurs, plus aucun profil en `ocean` ; 0053 mentorat et cours ponctuels, non-lus, appareils : collée par Gauthier le 26 novembre 2026, vérifiée en base, 19 fonctions, 4 tables, colonne `ouvert_a` et son trigger, 6 politiques, `suit_activement` sur le mentorat ; 0051 email du parent figé une fois le parent rattaché, 0052 plans de révision après un sujet : collées par Gauthier le 26 novembre 2026, vérifiées en base, trigger `profiles_email_parent_verrouille`, table `plans_revision` sous RLS, 2 fonctions, index « un plan en cours » ; 0049 compte rendu de cours et devoirs d'entraînement sur sujet, 0050 mentorat : collées par Gauthier le 25 novembre 2026, vérifiées en base, 5 tables sous RLS, 8 politiques, 11 fonctions, contrainte `devoirs_cible` ; 0048 statement_timeout de 120 s pour service_role, la publication de 15 Mo dépassait les 8 s de l'API, collée le 13 novembre 2026, vérifiée ; 0047 colonne `composition` des passages de sujets, collée le 13 novembre 2026, vérifiée ; 0046 devoirs blancs et lettre Q partout : collée par Gauthier le 13 novembre 2026, vérifiée en base, 18 contraintes en A-Q, aucune en A-P, test d'entrée en [A-Q] ; 0044 « Voir autrement » et 0045 sujets d'examen : collées par Gauthier le 11 novembre 2026, vérifiées en base, `publier_contenu` contient `autrement` et `sujets`, tables `content_sujets`, `content_sujet_keys`, `sujet_attempts` ; publication du 11 novembre : 51 explications, 6 sujets ; 0041 voie du lycée, 0042 ville du professeur, 0043 maîtrise revue R4 : collées par Gauthier le 10 novembre 2026, vérifiées en base, colonnes, contrainte, `proteger_progression` qui protège `suppose`, aucun niveau 5 ni `suppose` en retard ; 0040 type d'exercice « ordre » : collée par Gauthier le 9 novembre 2026, vérifiée en base ; 0039 test du contrôle et ressenti du lendemain : collée par Gauthier le 9 novembre 2026, vérifiée en base, colonnes, contraintes et `noter_controle` fermée à `anon` ; 0038 mise en relation : 5 novembre 2026, vérifiée en base ; 0037 ambiance et tableau de bord : 3 novembre 2026, vérifiée en base ; 0036 contrôles prévus : 2 novembre 2026, vérifiée en base ; 0035 nom affiché du professeur qui suit son nom : 2 novembre 2026, vérifiée en base ; 0033 test d'entrée par domaine, 0034 classe d'un mineur avec l'accord du parent : 27 octobre 2026 ; 0030 corrections de la revue de sécurité C3, 0031 photo validée par l'administrateur, 0032 inscription fermée au début du cours ; 0026 refus du consentement, 0027 devoirs, objectif, note privée, 0028 photo du professeur et secret du Cron géré par la base, 0029 séance en temps réel : 26 octobre 2026, vérifiées en base) ; (0025 le 25 octobre 2026 : corrigés du parent limités aux exercices tentés, un passage de super exercice par 24 h ; vérifiée en base).
- **Professeurs :** Jean-Marc vérifié (23 octobre 2026) ; le compte de test `+prof1` de Gauthier ne l'est pas, ses créneaux restent cachés des élèves. Requête : `update teachers set verifie_le = now() where id = (select id from profiles where email = '...');`
- **Cron :** `supabase/cron/rappels.sql` appliqué le 26 octobre 2026 (rappels toutes les 30 min, rapport le dimanche 16 h UTC, comptes refusés à 3 h UTC). Secret tiré par la base dans le coffre et vérifié par `verifier_secret_cron` (0028) ; personne ne le connaît.

**Edge Functions déployées :**

| Fonction | Version | JWT | Rôle |
|---|---|---|---|
| `corriger` | **v35** (2 décembre 2026, « Card(A ∩ R) = » lu aussi, 401 vérifié) ; v34 (2 décembre 2026, indice barré « P_S̄(G) = » lu aussi, 401 vérifié) ; v33 (2 décembre 2026, « P_T(C) = » et « P(R ∩ D) = » lus devant une probabilité, étape 14 ; 401 vérifié) ; v31 (30 novembre 2026, par la ligne de commande (`npx supabase@3.4.0 functions deploy <nom> --remote=crazwnfjyzaxirbmwnkn --use-api --yes`, jeton `SUPABASE_ACCESS_TOKEN` de Gauthier) : `_shared/correction.ts` du dépôt (« Ø » et « ø » lus comme ∅, `8a61ad1` ; `formatExpected`, `fe1a995`), 401 sans compte vérifié) ; v30 (13 novembre 2026, identifiants Q acceptés ; **depuis le 25 novembre, `_shared/correction.ts` du dépôt a un changement non déployé** (`fe1a995`, `formatExpected` : prix exact à plus de deux décimales affiché entier), sans effet sur le contenu actuel (0 prix concerné sur 8 876 réponses) : à embarquer au prochain déploiement de `corriger`, `rendre-super` et `rendre-sujet`, 401 sans compte vérifié ; v29 du 10 novembre, « 32 secteurs » n'est plus lu comme une durée ; comparaison en ligne P et E le 11 novembre : 5 430 saisies identiques) | oui | correction (modes « exercice », « positionnement » et « seance », ce dernier sans progression ; sans mode : relecteurs du contenu seulement), écrit tentative et progression ; réussite comptée du premier coup ou 24 h après un échec |
| `rendre-super` | **v18** (2 décembre 2026, même `correction.ts` que `corriger` v35, 401 vérifié) ; v17 (même `correction.ts` que `corriger` v34, 401 vérifié) ; v16 (même `correction.ts` que `corriger` v33, 401 vérifié) ; v14 (30 novembre 2026, même `correction.ts` que `corriger` v31, 401 vérifié) ; v13 (13 novembre 2026, identifiants Q acceptés, 401 sans compte vérifié ; même `correction.ts` que `corriger` v30) | oui | corrige la copie d'un super exercice, écrit `super_attempts` et la progression ; 24 h entre deux passages, sans-faute au tout premier |
| `rendre-sujet` | **v8** (2 décembre 2026, même `correction.ts` que `corriger` v35, 401 vérifié) ; v7 (2 décembre 2026, même `correction.ts` que `corriger` v34, 401 vérifié) ; v6 (2 décembre 2026, même `correction.ts`, 401 vérifié) ; v4 (30 novembre 2026, même `correction.ts`, 401 vérifié) ; v3 (13 novembre 2026, sujets assemblés D5 : composition corrigée frère par frère et enregistrée, 0047 en base, fichiers en ligne identiques au dépôt, 401 sans compte vérifié) ; v2 (10 novembre 2026, même `correction.ts` ; 401 sans compte vérifié le 11 novembre, 0045 en base) | oui | corrige la copie d'un sujet d'examen (épreuve ou un exercice en mode guidé), écrit `sujet_attempts` sans toucher aux niveaux ; second appel : auto-évaluation face au corrigé, une fois par passage |
| `notifier` | **v3** (2 décembre 2026, message du mentor vers `/mentorat?onglet=messages`, devoir vers `/mentorat?onglet=semaine` ; 401 vérifié) ; v2 (1er décembre 2026, trace la réponse de Firebase ; essai n° 79 réussi) ; v1 (30 novembre 2026, E4 : appelée par l'application après un message ou un devoir ; relit l'écriture, vérifie l'auteur et les deux minutes, envoie par Firebase Cloud Messaging aux téléphones du destinataire, oublie les jetons périmés ; secret `FCM_SERVICE_ACCOUNT_B64`, projet Firebase `racine-27809` ; 401 sans compte vérifié) | oui | notifications poussées sur Android |
| `accord-parental` | v8 | non | consentement et modifications de profil d'un mineur, dont « visible des professeurs » ; invitation d'un parent à 15 ans et plus, adresse rendue au parent pour son espace (26 novembre 2026, contrôle 401 et 404 fait) |
| `rapport-hebdo` | v5 | non | résumé du dimanche au parent (secret du Cron vérifié par la base ; compétences supposées au test non annoncées acquises) |
| `rappel-revision` | v3 | non | rappels de travail par email (`RESEND_*`, `APP_URL` ; secret du Cron vérifié par la base) |
| `supprimer-compte` | v1 | oui | suppression définitive (mot SUPPRIMER) |

**Secrets posés :** `RESEND_API_KEY` (et `RESEND_FROM`, `APP_URL`). `CRON_SECRET` ne sert plus depuis 0028 : à supprimer.
