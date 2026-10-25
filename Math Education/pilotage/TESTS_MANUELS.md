# Tests manuels à faire avec Gauthier

> Gardés pour une seule séance commune (demande du 20 octobre 2026). Toute livraison qui demande un test manuel ajoute une ligne ici. Rayer un test une fois passé, avec la date.

**Prérequis :** Cron posé pour le test 10 ; pour le test 13, un professeur vérifié (Jean-Marc l'est, pas `+prof1`). Migrations 0023 et 0024 et étape 8 : en ligne depuis le 23 octobre 2026.

1. Consentement parental de bout en bout : création d'un compte de moins de 15 ans, email Resend reçu sur l'adresse de Gauthier, accord puis refus, modification de date de naissance soumise à accord.
2. Correction en ligne (`corriger`) sur un vrai compte : « 7,7° » pour une température en °C, « n = 13 », « 1,496 fois 10^8 », « 225 cm^2 », « 6/(-10) » acceptés ; « -3/-7 » refusé pour 3/7 ; espaces de milliers dans le corrigé.
3. Maîtrise sur 5 (migration 0013) : 5 ronds visibles, contrôle proposé dans « À réviser », contrôle raté qui rouvre la compétence.
4. Passage manuel complet sur téléphone (iPhone compris) : bouton « ± », saisie d'une fraction en texte, cartes mentales de l'étape 6.
5. Recette de Marius : exemples inhabituels des cartes de puissances (√16 900 = 130, 10¹⁴), convention « 0 est positif et négatif ».
6. Un défi (`/defi/<compétence>`), retourner, « je savais » ou non, la carte revient le lendemain dans « À réviser » ; un super exercice (`/super/<id>`) rendu, score et corrigés, passage enregistré ; en relire quelques-uns avec figure sur téléphone (G011, G021, C034).
7. Correction algébrique en ligne : « 5 + 3x » accepté pour 3x + 5 quand la forme est réduite, « (x+3)(x-3) » pour une factorisation, « x >= -4 », « ±7 ».
8. Écrans d'engagement : série qui pardonne, bilan « niveau 2 → 4 », fin de journée.
9. Règle du super exercice : une compétence aux exercices réussis reste à 3, le super exercice réussi la passe à 4 (bilan de /super), le bouton du panneau de /parcours change de libellé ; un super exercice sans faute après les contrôles donne 5.
10. Rythme et rappels (après le Cron) : choisir 3 jours dans /profil, voir « N séances sur 3 » dans /travail ; compte de moins de 15 ans : « Demander à mon parent », email reçu, /rappels/:jeton accepte puis « Ne plus recevoir » ; compte de 15 ans et plus : activation directe, rappel reçu un jour choisi sans séance.
11. Étape 7 sur un vrai compte : saisir « 5 + 3x », « (x+3)(x-3) », « P = 6x », « S = {-4 ; 2} » dans les exercices F, au téléphone compris.
12. Progression côté serveur : un exercice réussi fait monter le niveau, rechargement de la page compris ; un super exercice rendu affiche son score et passe la porteuse à 4 ; le test de positionnement d'un nouveau compte se clôt sans bandeau d'erreur ; une carte mentale revue avance son échéance ; `npm run check:db` vert.
13. Créneaux (après 0024 et la vérification des professeurs) : un professeur ouvre un créneau, l'écran ne dit « publié » qu'après la réponse du serveur, le créneau apparaît dans `/cours` d'un élève.
14. Étape 8 sur un vrai compte, téléphone compris : figures de vecteurs et de transformations lisibles à 360 px, saisie de « 36π » ou « 36pi », d'une valeur approchée au dixième, de « km/h ».
15. Étape 9 sur un vrai compte, téléphone compris (`corriger` v18, `rendre-super` v4) : repères à courbes lisibles à 360 px, tableaux de valeurs qui tiennent dans l'écran, saisie de « f(x) = 2x + 3 », « x ↦ 2x + 3 », « f(1,5) = 27 », « x ⩾ 2 », « 15 % » ; un super exercice J rendu affiche son score.
16. Étape 10 sur un vrai compte, téléphone compris (`corriger` v19, `rendre-super` v5, publication 84ef8b0) : diagrammes en barres, circulaires, arbres et boîtes à moustaches lisibles à 360 px, aucune valeur cherchée écrite ; saisie de « 2, 4, 6 » et « 1,2,3 » pour une liste d'issues, « 0,25 », « 1/4 » et « 25 % » pour une probabilité, « 135° » pour un secteur ; un super exercice K ou L rendu affiche son score.
17. Étape 11 sur un vrai compte, téléphone compris (publication 8b1b03c) : un super exercice de fin de cycle (CM2 ou 6e) et un façon brevet (3e) lisibles à 360 px, tableaux qui tiennent dans l'écran, rendus avec leur score ; un super exercice du CP (A002) lisible par un enfant qui lit peu.
18. Sprint A5 sur un vrai compte, téléphone compris (publication 7bda84f) : plans du CP (G001) à pictogrammes lisibles à 360 px ; écart visible sous la règle (EX-G004-D-01) et sous l'équerre (EX-G009-E-02, EX-G009-M-01, EX-G016-E-01) ; carte MM-A-09 affichée pour A007, A009, A010, A028 ; « 1,25 » refusé et « 10/8 » accepté en EX-C030-D-01.
19. Application Android (Capacitor) : activer « Notifications sur ce téléphone » dans Mon rythme, accepter l'autorisation du téléphone ; la notification arrive le jour de travail suivant à l'heure choisie, et le jour d'un contrôle ; aucune le jour même une fois la journée faite ; compte de moins de 15 ans : réglage bloqué tant que le parent n'a pas accepté les rappels.
