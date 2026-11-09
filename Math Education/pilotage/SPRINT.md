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
- [x] Migration 0039 (résultat du test, ressenti, note), testée (TEST 277 à 281), collée par Gauthier et vérifiée en base le 9 novembre.

**C16, l'accueil (Claude)**
- [x] Logo, planning, bandeau révision (Go, Comprendre ma révision), Réserver un cours (collège) ; ordinateur plus riche.
- [x] Onglets Accueil, Graphe, Cartable, Profil ; rythme demandé à l'arrivée (/rythme).

**C17, graphe par domaine et Comprendre ma révision (agent)**
- [x] Graphe d'un domaine en plein écran, liens vers les autres domaines, fiche ; ordinateur avec fiche à gauche (79b542c).
- [x] Comprendre ma révision : chemin animé de la racine à la cible (fb259be).

**C18, Cartable et Profil (agent)**
- [x] Cartable : recherche, domaines, chapitres, chapitre en quatre onglets (9002a9d).
- [x] Profil : « Mes progrès » et « Mes réglages » (f651464) ; ressenti et note des contrôles passés ajoutés après la fusion.

**C19, séance Go complète (ajoutée le 9 novembre)**
- [x] La séance enchaîne ses étapes réelles (rappels, leçon si la notion est nouvelle, cartes défi, exercices ou grand problème) : « C'est parti » la lance, chaque écran propose « Continuer (2 sur 4) » ; /go n'annonce plus rien qu'elle ne fasse.
- [x] Un grand problème par chapitre prêt du contrôle, en plus du contrôle blanc de la veille.

**C20, chargement léger (9 novembre)**
- [x] Mesure sur le téléphone de Gauthier : le cache du stockage local (5 Mo) débordait, le contenu venait du réseau à chaque ouverture (0,9 à 1,3 s, trois sur trois).
- [x] Cache dans IndexedDB, servi tout de suite ; nouvelle publication téléchargée en arrière-plan pour l'ouverture suivante : contenu prêt en 74 à 113 ms, ouverture hors ligne possible.
- Écarté : ne charger que la classe de l'élève (le Cartable ouvre les années supérieures, décision du 9 novembre) ; fichier unique par publication (inutile après la mesure).

**Fin**
- [ ] Fusion, planche de captures, tests manuels ajoutés, questions pour Gauthier.

## Questions ouvertes pour Gauthier

Aucune : les sept questions de fin de sprint sont tranchées le 9 novembre (`DECISIONS.md`). À coder : Cartable sans verrou (« Il faut d'abord … »), barre du haut sur ordinateur, ouverture de « Voir autrement » enregistrée (avec le contenu).

**Pas encore fait :** colonne de suivi pendant la séance sur ordinateur ; levée du verrou du grand problème sous la classe (Q8, fonction serveur à redéployer) ; contenu « Voir autrement » et phrases « pourquoi » (A6 à A8, Marius) ; réparations de « Voir le dessin » (Métro, Constellation).

## Blocages

Aucun.

## En attente de clôture

- **C11** : essai de Gauthier (n° 36, retour Android sur son téléphone) et relecture de `lib/mots.ts` par Marius.
- **C10** : essais n° 35 et n° 33 refait. En attente aussi, sans bloquer : n° 31 (web, C8) ; réinstallation Android et tests sur téléphone (n° 25 à 29, n° 30 côté téléphone, n° 32, n° 34).
