# Sprint en cours : C12, /travail en quatre bandeaux

> Ouvert le 7 novembre 2026. Bloc C (application). Plafond de ce fichier : 6 Ko. Règles : `.claude/rules/app.md`. Source : `AUDIT_UX.md` §3, `_travail/audit_ux/09_arbitrage.md` §3.2 à §3.5 ; recommandations acceptées le 7 novembre, arbitrages du sprint dans `DECISIONS.md`.

**But :** /travail tient en quatre bandeaux et un bouton, sans défiler à 360 x 640 ; le bouton fait le prochain pas ; la journée finit vraiment. Aucune migration, aucune fonction serveur redéployée.

**Hors sprint :** le test avec cinq enfants (avant C13) ; C13 moteur (redescente, verrou du grand problème, notifications de perte) ; C14 parcours et graphe (vue Programme, étapes pliées par classe, Racines retiré).

## Cases

- [x] **`lib/prochainPas.ts`** (pur, 18 tests) : test, contrôle, devoir, trois rappels au plus par séance, compétence à débloquer ou grand problème, sinon fin ; « Continuer (2 sur 4) ».
- [x] **Fin de journée** : contrôle du jour fait, rappels de la séance faits, un jeu de six réponses (réussi ou non) ; `isDayDone` la suit (notifications comprises).
- [x] **Quatre bandeaux** (`components/travail/Bandeaux.tsx`) : flammes (« Ta première flamme t'attend », « Content de te revoir ») ; contrôle, devoir ou cours, ou « Un contrôle bientôt ? » ; à débloquer (« Tu en as besoin pour », « 2 rappels puis 6 exercices », « Puis N autres ») ; domaines du CP à sa classe.
- [x] **Un seul bouton plein**, fixé au-dessus des onglets au téléphone, sous le bandeau 3 sur ordinateur ; « Ma leçon » en contour.
- [x] **Ordinateur en deux colonnes** (retour de Gauthier : la colonne du téléphone laissait l'écran vide) : à gauche les trois bandeaux, le bouton et « Ta séance d'aujourd'hui » ; à droite les domaines nommés, « À débloquer ensuite », « Dans les 7 jours ». Téléphone inchangé.
- [x] **Retraits** : Bonjour, minutes, anneau, « Mon mois » (en bas de Mon chemin), quatre tableaux de bord, palette et avatar de l'en-tête (ambiance dans Profil), carte de série du rail, « Où j'en suis » de Profil ; « À revoir aujourd'hui » en tête de Leçons.
- [x] **Bilan d'exercice et fin de défi** : une seule suite, « Terminer pour aujourd'hui » ; l'effort (« 6 exercices faits »), plus « 0 bonne réponse sur 6 ».
- [x] **Planche de captures** : `npm run planche`, 9 états à 360 x 640 dans `Management de Projet/captures/c12/` (non suivi par git).
- [x] Tests : 612 unitaires, lint à zéro, build, 30 parcours e2e (dont E1, E2, E5 à 360 x 640 : tout tient sans défiler) ; test manuel n° 37.
- [ ] Gauthier regarde la planche et essaie (n° 37) ; ses retours ferment le sprint, puis le test avec cinq enfants.

## Questions ouvertes pour Gauthier

Aucune : recommandations acceptées le 7 novembre. Deux choix restent au test des enfants (`AUDIT_UX.md` §3.6) : forme du bandeau 4, ce qu'annonce le bandeau 3.

## Limites connues

- Pas encore d'état sur la planche pour E8 (grand problème), E9 (contenu manquant), E11 (cours dans 30 min) : codés et testés dans `prochainPas`, pas photographiés.
- Le rythme demandé sur /bienvenue (reporté de C11) n'est pas fait : le défaut de 3 jours s'applique.

## Blocages

Aucun.

## En attente de clôture

- **C11** : essai de Gauthier (n° 36, retour Android sur son téléphone) et relecture de `lib/mots.ts` par Marius.
- **C10** : essais n° 35 et n° 33 refait. En attente aussi, sans bloquer : n° 31 (web, C8) ; réinstallation Android et tests sur téléphone (n° 25 à 29, n° 30 côté téléphone, n° 32, n° 34).
