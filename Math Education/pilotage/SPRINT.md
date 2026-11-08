# Sprint en cours : C14 à C18, le code de la refonte

> Ouvert le 8 novembre 2026. Bloc C (application). Plafond de ce fichier : 6 Ko. Source : `PLAN_ACCUEIL.md` et les maquettes validées (artefact https://claude.ai/artifact/3YrNrxsDZerFYBLZ9QscGX, sources `Management de Projet/maquettes/refonte/project/`). Règles : `.claude/rules/app.md`.

**But :** l'application ressemble aux maquettes, téléphone et ordinateur. Un commit par fonctionnalité ; tests, lint et build verts avant chaque commit.

## Cases

**C14, moteur de séance (Claude)**
- [x] Planning : séances passées (jours travaillés, flammes) et à venir (jours du rythme, « environ N min »), semaine tenue.
- [x] Bandeau révision : mode contrôle ou « à débloquer », chapitres prêts, phrase « pourquoi ».
- [x] Exercices jamais vus d'abord ; redescente (exemple résolu après deux erreurs, marche d'en dessous après trois, d'un domaine à l'autre).
- [x] Notifications sans message de perte avant 15 ans (Q7).

**C15, le contrôle de bout en bout (Claude)**
- [x] Test de 15 questions dégressif jusqu'à la racine ; plan jusqu'à la date ; contrôle blanc ; question du lendemain (ressenti, note). Commits 88d887a et c66534e.
- [ ] Migration 0039 (résultat du test, ressenti, note) écrite et testée (TEST 277 à 281) : **à coller par Gauthier**.

**C16, l'accueil (Claude)**
- [x] Logo, planning, bandeau révision (Go, Comprendre ma révision), Réserver un cours (collège) ; ordinateur plus riche.
- [x] Onglets Accueil, Graphe, Cartable, Profil ; rythme demandé à l'arrivée (/rythme).

**C17, graphe par domaine et Comprendre ma révision (agent)**
- [x] Graphe d'un domaine en plein écran, liens vers les autres domaines, fiche ; ordinateur avec fiche à gauche (79b542c).
- [x] Comprendre ma révision : chemin animé de la racine à la cible (fb259be).

**C18, Cartable et Profil (agent)**
- [x] Cartable : recherche, domaines, chapitres, chapitre en quatre onglets (9002a9d).
- [x] Profil : « Mes progrès » et « Mes réglages » (f651464) ; ressenti et note des contrôles passés ajoutés après la fusion.

**Fin**
- [ ] Fusion, planche de captures, tests manuels ajoutés, questions pour Gauthier.

## Questions ouvertes pour Gauthier

Gardées pour la fin du sprint (demande du 8 novembre). Recommandation entre parenthèses.
1. Racine choisie : la plus ancienne du cursus (« Soustraction simple » pour Pythagore chez Léa) ou la plus proche de la cible ? (la plus proche, plus parlante)
2. Cartable : une notion dont un prérequis manque est « Plus tard » et ne s'ouvre pas ; on garde ce verrou ? (non : on l'ouvre, avec « Il faut d'abord … »)
3. Un nom court par compétence, écrit par Marius (le graphe coupe le libellé au premier « : ») ? (oui, avec les phrases « pourquoi » d'A6)
4. Ordinateur : garder le rail latéral ou la barre du haut des maquettes ? (barre du haut, comme validé)
5. Une séance = un jour avec au moins une réponse, ou une séance Go terminée ? (un jour avec réponse, plus simple et déjà en base)
6. Enregistrer quand l'élève ouvre « Voir autrement » (migration), pour « Ce qui marche pour toi » ? (oui, quand le contenu existera)
7. Un chemin par contrôle, ou un par chapitre, dans Comprendre ma révision ? (un par contrôle)

**Pas encore fait :** colonne de suivi pendant la séance sur ordinateur ; levée du verrou du grand problème sous la classe (Q8, fonction serveur à redéployer) ; contenu « Voir autrement » et phrases « pourquoi » (A6 à A8, Marius) ; réparations de « Voir le dessin » (Métro, Constellation).

## Blocages

Aucun.

## En attente de clôture

- **C11** : essai de Gauthier (n° 36, retour Android sur son téléphone) et relecture de `lib/mots.ts` par Marius.
- **C10** : essais n° 35 et n° 33 refait. En attente aussi, sans bloquer : n° 31 (web, C8) ; réinstallation Android et tests sur téléphone (n° 25 à 29, n° 30 côté téléphone, n° 32, n° 34).
