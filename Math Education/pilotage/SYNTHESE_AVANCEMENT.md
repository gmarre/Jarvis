# Synthèse d'avancement de Racine (2 janvier 2027)

> Photo prise le 2 janvier 2027 sur le dépôt, la base en ligne et `_travail/`, pas recopiée des autres documents. Les durées « agents » viennent des dates des commits de décembre. À refaire à la prochaine étape, pas à tenir à jour ligne par ligne.

## 1. En bref

- **Du CP à la 2nde, le contenu est complet et en ligne. La 1re l'est à 17 super exercices près.** La terminale n'est pas commencée.
- **L'application marche, mais rien n'est déployé.** La base compte 14 comptes élève, dont 7 ont répondu à au moins un exercice (107 réponses). Aucune bêta n'a eu lieu.
- **Le travail s'est arrêté le 7 décembre 2026.** Depuis, seul le poste de développement a changé (VPS, 27 décembre au 2 janvier). Aucun fichier de `_travail/` n'a bougé.
- **Le frein n'est plus la production**, c'est ce qui dépend de Gauthier : 83 essais sans validation notée, la relecture humaine, le nom de domaine.

## 2. Le contenu

Le dépôt et la base ont exactement les mêmes totaux (publication n° 80, `383e222`, 7 décembre 2026). Le validateur passe, les 284 tests des scripts aussi.

| Classe | Compétences | Exercices | Cartes défi | Super exercices | Cartes mentales |
|---|---|---|---|---|---|
| CP | 19 | 228 | 102 | 22 | 0 |
| CE1 | 28 | 336 | 149 | 37 | 5 |
| CE2 | 22 | 264 | 123 | 36 | 2 |
| CM1 | 42 | 504 | 232 | 58 | 5 |
| CM2 | 21 | 252 | 110 | 58 | 9 |
| 6e | 30 | 360 | 167 | 55 | 12 |
| 5e | 78 | 936 | 421 | 86 | 20 |
| 4e | 56 | 672 | 314 | 62 | 11 |
| 3e | 46 | 552 | 244 | 75 | 18 |
| 2nde | 87 | 522 | 359 | 87 | 18 |
| 1re | 71 | 426 | 138 | 54 | 15 |
| Terminale | 0 | 0 | 0 | 0 | 0 |
| **Total** | **500** | **5 052** | **2 359** | **630** | **115** |

Une carte mentale est comptée dans la classe la plus haute qu'elle couvre : le CP a donc des leçons, rangées plus haut. S'y ajoutent 1 212 explications « Voir autrement », 51 sujets de brevet et 29 devoirs blancs, de la 6e à la 3e.

- **Exercices par compétence** : 12 du CP à la 3e, 6 au lycée.
- **Sans super exercice** : 17 compétences de 1re (lots S9 et S10) et 3 du CP (A001, G001, G004).
- **Lycée** : aucun sujet, aucun devoir blanc, aucune épreuve anticipée.
- **Relecture humaine** : tout est `relu_agent`. La base ne contient que 5 avis de relecteur.

**Dans `_travail/`, écrit mais pas publié**

| Lot | État réel |
|---|---|
| S9 (8 super exercices, L015 à L047) | Rédigé, 3 contre-relectures. Relecture indépendante : première passe faite (32 réponses justes, **3 points importants à corriger** : L045 q3, L017 q3, L047 q3), pas de rapport final |
| S10 (9 super exercices, L020 à Q026) | Rédigé et contrôlé. Relecture à froid interrompue, relecture indépendante pas commencée |

## 3. L'application

Vérifié sur le VPS : 1 009 tests unitaires (2 janvier), 106 parcours e2e (27 décembre), SQL jusqu'au TEST 380, lint et build verts. Migrations jusqu'à 0056.

**Livré**
- Élève : test d'entrée, accueil, séance Go, leçons en cartes, exercices, cartes défi, super exercices, graphe, cartable, annales et devoirs blancs avec synthèse et plan, mentorat, calendrier des cours.
- Professeur : agenda, fiche élève, comptes rendus, devoirs, séance en direct, mentorat.
- Parent : accord avant 15 ans, suivi, synthèses, résumé du dimanche.
- Correction et progression côté serveur, parcours de 1re selon la voie, huit ambiances, application Android avec notifications.

**En cours**
- **Mentorat v2** : restent le fil de messages refait (lot 2) et les deux colonnes sur ordinateur (lot 5).
- **Liste du 25 novembre** : 61 cases sur 78. Ouvertes : V3, V4 (animations, visuels), U3 à U7 (design, dont U5 et U6 déjà codées et à essayer), L3 à L9 (lycée), D7 (essai), Z1 et Z2 (règles permanentes).
- **Sprint L0b** : tout est codé, il n'attend que l'essai n° 40.

**À faire**
- U7 : repasser chaque écran avec l'agent d'interface.
- Avant Google Play : règles du mentorat avec des mineurs (`FEUILLE_DE_ROUTE.md`), connexion Google native, clé de publication.
- Bloc D entier : domaine, hébergement, emails, textes légaux.
- Dépendances : `npm audit` signale 30 failles, dont 2 dans ce qui part chez l'élève (`react-router`, côté serveur seulement, que Racine n'utilise pas). Mise à jour à faire avant le déploiement.

## 4. Reste à faire, dans l'ordre recommandé

Bases de calcul : l'étape 14 (24 compétences) a pris environ 22 h d'agents en continu, l'étape 15 (71 compétences) environ 80 h, pauses comprises. Le quota d'utilisation peut allonger ces durées. Les temps de Gauthier sont grossiers.

| # | Tâche | Pourquoi à ce rang | Agents | Gauthier |
|---|---|---|---|---|
| 1 | **S9, S10, publication, bilan de l'étape 15** | Presque fini ; termine la 1re et clôt RAC-07 | 2 à 4 h | accord de publication |
| 2 | **Documents remis d'aplomb (§6) et essais triés** | Chaque session démarre sur ces fichiers, plusieurs sont faux | 1 à 2 h | 15 min |
| 3 | **Sujets d'épreuve anticipée de 1re** (L8, première partie), 3 voies | L'épreuve est en juin 2027 et les élèves de 1re n'ont aucun sujet | 1 à 2 jours | 1 essai |
| 4 | **Fin du mentorat v2, puis U7 sur les écrans principaux** | Ce que verront les premiers élèves | 2 à 3 jours | choix des maquettes, 2 h |
| 5 | **Mise en ligne web, puis bêta de 5 à 10 élèves** | Des retours réels avant les examens de juin | 1 à 2 jours | environ 6 h |
| 6 | **Android sur Google Play** | 14 jours de test fermé avec 12 testeurs : la bêta peut servir | 1 à 2 jours | 3 à 4 séances |
| 7 | **Terminale** (étapes 18 à 20, environ 83 compétences) | Racine vise le programme de la rentrée 2027 | 4 à 6 jours | accords de publication |
| 8 | **4e sur le nouveau programme** (A9) | Obligatoire à la rentrée 2027 ; la 3e suit en 2028 | pas estimé, écart à mesurer | |
| 9 | Gros problèmes, devoirs et bacs blancs, synthèse (L6 à L9), 12 exercices par compétence au lycée, animations (V3, V4) | Enrichissement, à orienter selon la bêta | plusieurs semaines | |

**Ce qui change par rapport à la feuille de route** : elle place la terminale en janvier et le déploiement en dernier. Je recommande l'inverse. Un élève de terminale suit encore le programme de 2019 cette année, alors que les élèves de 3e et de 1re passent leur examen en juin 2027. Et chaque mois sans élève ajoute du contenu que personne n'a essayé.

## 5. Blocages et décisions de Gauthier

**Rien ne bloque la tâche 1.** Les autres dépendent de ces décisions :

| # | Décision | Recommandation |
|---|---|---|
| 1 | **Mettre en ligne avant la terminale ?** Revient sur les décisions du 19 octobre et du 1er décembre | Oui |
| 2 | **Nom de domaine** (`GUIDE_DEPLOIEMENT.md`, D1 à D4) : bloque toute la mise en ligne | Choisir 2 ou 3 noms en janvier |
| 3 | **Compte Google Play** (25 $) : vérification de plusieurs jours | L'ouvrir dès maintenant |
| 4 | **Essais** : 90 lignes, 83 sans validation notée | En garder une quinzaine indispensables à la bêta, abandonner ou reporter les autres |
| 5 | **Relecture humaine** : qui relit, et combien ? | 10 exercices par lot, 3e et 1re d'abord |
| 6 | **Sauvegarde de la base Supabase** : l'offre gratuite n'en fournit pas de téléchargeable, et RAC-09 ne la couvre pas | Une copie de nuit avant le premier élève de la bêta |
| 7 | Mentors : en trouver 2 ou 3, ou ouvrir la bêta sans mentorat | Bêta sans mentorat si personne n'est trouvé |

Restent ouvertes, sans urgence : statut et paiement des professeurs, cours à un seul inscrit, hypothèses du business plan.

## 6. Écarts entre les documents et la réalité

À corriger à la tâche 2. Rien n'a été modifié ici.

| Document | Ce qu'il dit | Réalité |
|---|---|---|
| `REPRISE.md` | « Rien n'est poussé » ; S9 et S10 « en rédaction » ; 405 compétences en base ; migrations jusqu'à 0050, `corriger` v31 | Tout est poussé ; S9 et S10 en relecture ; 500 compétences ; 0056, v39. À réécrire court |
| `REPRISE.md` | compilation Android et Python par des chemins Windows | VPS : `GUIDE.md` §2 |
| `SPRINT.md`, `CLAUDE.md` §2 | sprint L0b « en cours » depuis le 9 novembre | codé ; le vrai travail suit la feuille de route du 1er décembre |
| `ETAT.md` §1 et §2 | 342 compétences, 772 tests, 58 parcours, cinq ambiances, Cron pas posé | 500, 1 009, 106, huit, Cron actif |
| `ETAT.md` §3 | `accord-parental` v8, `rapport-hebdo` v5, `rappel-revision` v3, `supprimer-compte` v1 | v9, v6, v5, v4 |
| `FEUILLE_DE_ROUTE.md` | terminale en janvier ; cache en `localStorage` ; Node 20 chez Netlify ; recette par Marius | 1re non close et design en retard ; IndexedDB ; Node 24 ; Gauthier seul |
| `DECISIONS.md` §1 | 8 questions du lycée ouvertes | tranchées le 9 novembre |
| `PLAN_CONTENU.md` | lots A, G1 et G2 de 3e « en rédaction » | en ligne depuis le 11 novembre |
| `TESTS_MANUELS.md` | un seul essai rayé (n° 37) | n° 79, 80, 83, 84 et 86 validés ; n° 85 remplacé par le n° 87 |
| `GUIDE.md`, `README.md` | Docker pour `test:sql`, Node 18 | PGlite, Node 24 |
| Skill `etape-contenu`, `contenu.md`, agents et `modeles_agents/` | `.venv\Scripts\python.exe`, `tools\python` | `.venv/bin/python` sur le VPS ; à corriger avant de relancer des agents |
| `scripts/toolchain.json` | Node 22, Python 3.14 | Node 24, Python 3.12 |
| Agents `exercise-generator` et `math-reviewer` | relecture humaine par Marius | Gauthier seul depuis le 9 novembre |

## 7. Première tâche proposée

**S9 et S10**, dans une nouvelle session (bloc contenu). Elle corrige d'abord les chemins Python des consignes, sans quoi les agents échoueront, puis finit les relectures, montre le bilan à Gauthier, fusionne et publie avec son accord.
