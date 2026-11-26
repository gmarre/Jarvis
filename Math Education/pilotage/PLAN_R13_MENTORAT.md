# Plan R13 et R14 : mentorat et cours ponctuels, messages et notifications

> Écrit le 26 novembre 2026 par le chef de projet, à partir des retours du 25 novembre (`RETOURS_25NOV.md` §1 à §3 et §13 ; cases E1 à E5, M1 à M7, C1 à C5, P3). Les décisions de Gauthier du 25/11 s'appliquent : messages, devoirs et objectifs réservés au mentorat ; étoiles en moyenne publique, commentaire au seul professeur. R13 et R14 partagent **une seule migration (0053)**, car tous deux touchent `messages_suivi`.

## 1. Ce qui existe aujourd'hui (constaté dans le code)

- Un **suivi** (`suivis`, 0020) relie un professeur et un élève : il ouvre les messages (`messages_suivi`), les devoirs et objectifs (`devoirs`, `objectifs_periode`, 0027), les messages types (R9 P6) et la lecture de la progression (`est_prof_de`).
- Le **mentorat** (`mentorats`, 0050) se pose **sur** un suivi actif : objectifs (1 à 3), point de la semaine, bilans 3, 6, 9.
- Les **comptes rendus de cours** (`comptes_rendus`, 0049) existent, sans note de l'élève.
- Aucune trace de lecture des messages : pas de compte de non-lus possible.

## 2. La cible

| | Hors mentorat (ancien élève, cours ponctuel) | Mentorat |
|---|---|---|
| Se trouver | « Mes anciens profs » et « Mes anciens élèves », d'après les cours passés | idem, puis « Proposer un mentorat » |
| Messages, questions de l'élève | **non** (les anciens restent lisibles) | oui, dans les deux sens |
| Devoirs, objectifs | **non** | oui, plus les jalons |
| Après un cours | compte rendu du professeur à chaque élève, **note sur 5 étoiles** et commentaire de l'élève | idem |
| Progression de l'élève | seulement pour préparer un cours où il est inscrit (règle actuelle d'`est_prof_de`) | oui, graphe, statistiques, sujets |
| Créneaux | le professeur choisit : à tous, à ses anciens élèves, à ses mentorés | idem |

## 3. Migration 0053 (une seule, à coller par Gauthier)

1. `anciens_eleves()` et `anciens_profs()` : des cours **finis** avec au moins une réservation commune (security definer, sans nom de famille ni photo côté élève, comme l'annuaire de 0038).
2. `mentorats.suivi_id` facultatif : un mentor propose directement à un ancien élève (vérifié, 2 mentorés au plus, accord du parent avant 15 ans, règles de 0050 inchangées).
3. Écritures de `messages_suivi`, `devoirs`, `objectifs_periode` **réservées à un mentorat actif** entre les deux (politiques et fonctions remplacées ; la lecture des anciens fils reste).
4. `avis_cours` : une note de 1 à 5 et un commentaire facultatif (500 caractères) par élève et par séance finie, écrits une fois, dans les 14 jours ; vue `note_moyenne_prof` (moyenne et nombre, publiques à partir de 3 avis) ; le commentaire n'est lu que par le professeur.
5. `availability_slots.ouvert_a` : `tous` (par défaut), `anciens`, `mentores` ; `peut_voir_creneau` en tient compte.
6. `lectures_fil` (utilisateur, fil, `lu_jusqu_au`) et `mes_non_lus()` : le compte de messages non lus par fil, pour l'icône Messages (R14).
**Points de code relevés le 26/11 (avant d'écrire 0053) :**
- `suit_activement(eleve)` (0027) garde à elle seule les écritures de `devoirs` et `objectifs_periode`, et la lecture des contrôles prévus (0036) : la redéfinir sur un **mentorat actif** change ces trois règles d'un coup ; vérifier les devoirs d'entraînement de 0049.
- `messages_suivi_insert` (0020) : remplacer « suivi actif » par « mentorat actif entre le professeur et l'élève du suivi » (le parent écrit aussi aujourd'hui).
- `est_prof_de` (0020) donne au professeur **et** la progression **et** le profil (prénom) par `peut_lire_eleve` ; sa branche « réservation » vaut pour tout cours, passé compris. La décision 1 (graphe seulement avant un cours à venir) demande de séparer le prénom (comptes rendus après le cours, agenda) de la progression : ne pas restreindre `est_prof_de` sans un chemin dédié pour le prénom, sinon le compte rendu de 0049 perd ses élèves.
- `peut_voir_creneau_ligne(prof, reserve_suivi)` (0024) : y ajouter `ouvert_a`.

7. Tests SQL sous `set role authenticated` pour chaque règle, dont : un ancien élève non mentoré ne reçoit ni message ni devoir ; un avis s'écrit une fois ; un créneau « mentorés » est invisible des autres.

## 4. Écrans

**R13 (élève, professeur, parent)**
- Élève : « Mes profs » devient deux listes, mes mentors et mes anciens profs ; sur un ancien prof, ses comptes rendus et « Noter le cours » ; plus de champ de message hors mentorat.
- Après un cours fini : une carte « Note ton cours » sur l'accueil (5 étoiles en un geste, commentaire facultatif), une fois.
- **Fiche synthèse du mentorat** à l'acceptation (M1) : premier contact (date du premier rendez-vous), le graphe en bulles avec les objectifs, le détail des objectifs et jalons, le point de la semaine (jour fixé), les moyens de communication (messages Racine, visio quand Digital Samba sera là), le calendrier des bilans 3, 6, 9 semaines ; la phrase « Ce n'est pas de la chance, c'est de l'organisation et du travail. »
- **Espace partagé** (M3, M4) : objectifs, jalons, ce qu'on travaille, exercices donnés, questions de l'élève, l'avancement ; le même écran pour l'élève, le mentor et le parent (lecture).
- Professeur : le tableau de bord sépare **Mes mentorés** (fiche synthèse de chacun : objectifs, régularité, progression, dernier point, prochain bilan) et **Mes anciens élèves** (comptes rendus, « Proposer un mentorat ») (M6, P3) ; à la création d'un créneau, « Ouvert à : tous, mes anciens élèves, mes mentorés » (C5) ; sur sa fiche publique, la moyenne des étoiles.

**R14 (notifications)**
- Icône Messages dans la barre (téléphone et ordinateur) avec une pastille du nombre de non-lus (E2).
- Sur l'accueil, le dernier message du mentor en tête, en carte de couleur avec l'icône (E1).
- Bannière qui glisse à l'arrivée d'un message ou d'un devoir pendant que l'application est ouverte (E3).
- Notifications du téléphone (E4) : **poussées dès R14** (décision du 26/11) : `@capacitor/push-notifications`, Firebase Cloud Messaging, table des jetons d'appareil (dans 0053), envoi par une Edge Function à l'écriture d'un message ou d'un devoir ; Gauthier fournit `google-services.json` et la clé de service Firebase (secret de la fonction, jamais commitée).

## 5. Ordre et taille

1. 0053 et ses tests SQL (M) ; Gauthier la colle.
2. R13 écrans élève et professeur (L), puis la fiche synthèse et l'espace partagé (M).
3. R14 icône, pastille, carte d'accueil, bannière (M) ; notifications du téléphone après (S à M selon le choix).

## 6. Questions pour Gauthier : tranchées le 26 novembre 2026 (`DECISIONS.md`) : 1 et 2 comme recommandé ; 3, **notifications poussées maintenant** (Firebase)

1. Un professeur voit-il encore le **graphe d'un ancien élève** hors mentorat ? *Recommandation : seulement s'il est inscrit à un de ses cours à venir* (pour préparer le cours, règle actuelle), jamais après.
2. Les **messages hors mentorat déjà envoyés** : lisibles seulement, ou archivés ? *Recommandation : lisibles, sans réponse possible*, avec la phrase « Les messages s'ouvrent avec un mentorat ».
3. **Notifications poussées** sur le téléphone : maintenant (Firebase, gratuit, une configuration de 30 minutes de ton côté) ou au bloc D ? *Recommandation : au bloc D* ; d'ici là, notifications locales et bannières.
