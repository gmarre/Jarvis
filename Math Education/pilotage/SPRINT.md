# Sprint en cours : C11, vérité et premier jour

> Ouvert le 7 novembre 2026. Bloc C (application). Plafond de ce fichier : 6 Ko. Règles : `.claude/rules/app.md`. Source : `AUDIT_UX.md` §10 et `_travail/audit_ux/09_arbitrage.md` (§6.1 et §7), recommandations acceptées le 7 novembre (`DECISIONS.md`).

**But :** l'application ne dit plus rien de faux, le premier jour d'un CM2 tient en peu d'écrans, les mots sont les mêmes partout, le primaire ne voit pas ce qui ne le concerne pas. Aucune migration, aucune fonction serveur redéployée.

**Hors sprint (C12 et après) :** les quatre bandeaux de /travail, la fin de journée, la palette et l'avatar de l'en-tête, la redescente, le verrou du grand problème, les notifications de perte.

## Cases

- [x] **Coquille** : remontée en haut à chaque changement d'adresse et au second toucher d'un onglet ; onglets Travail, Parcours, Leçons, Profs, Profil ; Profs caché au primaire ; loupe retirée de l'en-tête, recherche en tête de Leçons.
- [x] **Lexique** `lib/mots.ts` : à débloquer, rappel, leçon, grand problème, test de départ, Profs ; appliqué aux écrans élève.
- [x] **Premier contact** : /connexion (promesse vraie, « jusqu'à deux classes en arrière », Google caché sur Android) ; /bienvenue (« Dernière étape », envoie au test) ; test (« Étape N », ni classe ni rouge, ni correction en direct) ; résultat en un écran, chaîne de trois cases, sans semaines, détail « Pour ton parent ».
- [x] **Exercice** : ni étiquettes de niveau ni chrono ; champ ambre ; « Quitter ne perd rien » ; « ne compte pas encore » réécrit ; « Voir l'effet sur mon graphe » retiré ; `Button sm` à 44 px.
- [x] **Textes faux** : liste de `AUDIT_UX.md` §2.2 et de `02_ui_web.md` §5.5 ; estimation en semaines retirée partout, parent compris ; « Débloque N » et les classes cachés à l'élève ; « Contenu en cours de relecture » réservé aux relecteurs.
- [x] **Primaire** : abonnement et « visible des professeurs » cachés ; grand problème sans « noté sur N points ».
- [x] **Flamme à la semaine** : séances de la semaine sur le rythme choisi en chiffre principal.
- [x] **Accord du parent** : ligne neutre au lieu de l'encadré jaune ; après l'accord, la page invite le parent à créer son espace.
- [x] **Retour Android** : `@capacitor/app`, retour à l'écran précédent, réduction depuis /travail ; sortie d'exercice sans retour dans l'exercice fini.
- [x] Tests : 592 unitaires, lint à zéro, build, 24 parcours e2e (dont le résultat du test visible sans défiler au téléphone et les masquages du primaire) ; test manuel n° 36.
- [ ] Gauthier essaie (n° 36, retour Android sur son téléphone), Marius relit `lib/mots.ts` et les textes ; leurs retours ferment le sprint.

## Questions ouvertes pour Gauthier

Aucune : recommandations acceptées le 7 novembre.

## Reporté à C12 ou C14, volontairement

- « Bonjour », « Mon mois », l'anneau « Ma progression » et la palette restent sur /travail jusqu'aux bandeaux (C12) ; « Où j'en suis » dans Profil part avec le bandeau des domaines (C12).
- Les classes à gauche de « Mon chemin » partent avec les étapes pliées par classe (C14) ; la sélection d'office dans le graphe et le dessin Racines aussi (C14).
- Le rythme demandé sur /bienvenue : non fait (le défaut de 3 jours s'applique), à reprendre en C12 si utile.

## Blocages

Aucun.

## C10, en attente de clôture

Tout est codé et vérifié (migration 0038 en base, `accord-parental` v7). Reste l'essai de Gauthier (n° 35, et n° 33 refait) ; ses retours ferment C10. En attente aussi, sans bloquer : n° 31 (web, C8) ; réinstallation Android et tests sur téléphone (n° 25 à 29, n° 30 côté téléphone, n° 32, n° 34).
