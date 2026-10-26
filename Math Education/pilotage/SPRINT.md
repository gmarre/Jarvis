# Sprint en cours : C3, séance en temps réel, bilan mensuel, photo, Cron

> Ouvert le 26 octobre 2026. Bloc C (application), dernier sprint du bloc. Plafond de ce fichier : 6 Ko ; à la clôture, le skill `cloture-sprint` le résume dans `pilotage/archive/sprints.md` et ouvre le bloc D. Règles : `.claude/rules/app.md`, skills `migration` et `deployer-fonction`.

**But :** finir l'application avant le déploiement : la séance de cours en temps réel, le bilan mensuel, la photo du professeur, et le Cron qui fait tourner rappels, rapport du dimanche et suppression des comptes refusés.

## Reste à faire

- [x] Arbitrages d'ouverture : séance avec réponses en direct, page « Mon mois » (`DECISIONS.md`, 26/10).
- [x] **Cron** posé par Gauthier (26/10) : 3 tâches actives ; premier passage des rappels à 18 h, secret accepté (200) ; l'échec d'envoi vient de Resend sans domaine (bloc D). À vérifier : la tâche de 3 h (comptes refusés).
- [x] Secret du Cron : il apparaît en clair dans les journaux Postgres (requête collée dans le SQL Editor). Codé : migration 0028 (`verifier_secret_cron`, réservée à service_role ; le collage tire un nouveau secret dans le coffre), `_shared/cron.ts` dans `rappel-revision` et `rapport-hebdo`, `cron/rappels.sql` sans collage ; TEST 222 à 224. 0028 collée et vérifiée, fonctions en v3 ; passage de 19 h UTC accepté (200). Reste à Gauthier : supprimer `CRON_SECRET` des secrets des fonctions.
- [x] **Page « Séance » en temps réel** : codée. Migration 0029 (`seances_direct`, `seance_reponses`, `pousser_en_seance` réservée au professeur du créneau, de 30 min avant à 1 h après le cours ; lecture par le professeur et les inscrits ; tables dans Realtime) ; `corriger` mode « seance » (inscrit, séance ouverte, exercice en cours, une réponse par tour, hors progression) ; écran `/seance/:slotId` (prof : choisir, envoyer, voir juste ou faux ; élève : carte ou exercice en direct) ; liens « Séance en direct » dans l'agenda, le calendrier et /travail pendant la fenêtre. TEST 225 à 231, 3 tests unitaires, 1 test de contrat. 0029 en base (Realtime, politiques, droits vérifiés), `corriger` v24 identique au local. Reste : test manuel n° 24.
- [x] **Bilan mensuel** : carte « Mon mois » (mois en cours ou précédent) sur /travail, dans l'espace parent et sur /prof/eleves/:id ; `lib/bilanMois` (4 tests). Les contrôles ne sont pas marqués en base : la carte montre exercices et super exercices réussis, et les compétences travaillées dans le mois et acquises aujourd'hui. Limite : 200 dernières réponses de l'élève.
- [ ] **Photo du profil professeur** : codée (migration 0028, bucket public `photos-profs`, 512 Ko, JPEG ; écriture dans son seul dossier, professeurs seulement ; `teachers.photo_chemin` borné à ce dossier ; `lib/photo` réduit à 400 px et retire les métadonnées) ; affichée sur le profil public, les créneaux et « Mes professeurs » ; TEST 219 à 221, 3 tests unitaires. 0028 en base (bucket, politiques, colonne vérifiés). Reste : test manuel n° 23.
- [ ] Revue de sécurité indépendante faite (`_travail/revue_securite_C3.md`) : 1 haute, 3 moyennes, 2 basses. Corrigé : XSS par une formule qui fait planter KaTeX (texte échappé, `maxExpand`, réponses affichées en texte simple ; test RichText) ; corrigé de séance compté comme un échec pour le délai de 24 h (`dernierEchecSur`) ; migration 0030 (ligne `teachers` réservée aux profs, dépôt de photo `<id>/<chiffres>.jpg`, 3 fichiers au plus, séance réservée au prof vérifié ; TEST 232 à 234). 0030 en base, `corriger` v25 identique au local. Décisions de Gauthier : photo validée par l'administrateur (migration 0031 en base, colonne `photo_attente`, TEST 235 et 236) ; pas d'inscription à un cours commencé (migration 0032, TEST 237). Le lanceur des tests SQL compte désormais un résultat vide comme un échec. Reste : collage de 0032, puis clôture du sprint.

## Questions ouvertes pour Gauthier

Aucune.

## Blocages

Aucun.
