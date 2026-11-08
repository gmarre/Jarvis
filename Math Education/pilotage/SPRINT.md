# Sprint en cours : C14 à C18, le code de la refonte

> Ouvert le 8 novembre 2026. Bloc C (application). Plafond de ce fichier : 6 Ko. Source : `PLAN_ACCUEIL.md` et les maquettes validées (artefact https://claude.ai/artifact/3YrNrxsDZerFYBLZ9QscGX, sources `Management de Projet/maquettes/refonte/project/`). Règles : `.claude/rules/app.md`.

**But :** l'application ressemble aux maquettes, téléphone et ordinateur. Un commit par fonctionnalité ; tests, lint et build verts avant chaque commit.

## Cases

**C14, moteur de séance (Claude)**
- [ ] Planning : séances passées (jours travaillés, flammes) et à venir (jours du rythme, « environ N min »), semaine tenue.
- [ ] Bandeau révision : mode contrôle ou « à débloquer », chapitres prêts, phrase « pourquoi ».
- [ ] Exercices jamais vus d'abord ; redescente (exemple résolu après deux erreurs, marche d'en dessous après trois, d'un domaine à l'autre).
- [ ] Notifications sans message de perte avant 15 ans (Q7).

**C15, le contrôle de bout en bout (Claude)**
- [ ] Test de 15 questions dégressif jusqu'à la racine ; plan jusqu'à la date ; contrôle blanc ; question du lendemain (ressenti, note).
- [ ] Migration 0039 (résultat du test, ressenti, note), à coller par Gauthier.

**C16, l'accueil (Claude)**
- [ ] Logo, planning, bandeau révision (Go, Comprendre ma révision), Réserver un cours (collège) ; ordinateur plus riche.
- [ ] Onglets Accueil, Graphe, Cartable, Profil ; rythme demandé à l'arrivée.

**C17, graphe par domaine et Comprendre ma révision (agent)**
- [ ] Graphe d'un domaine en plein écran, liens vers les autres domaines, fiche ; ordinateur avec fiche à gauche.
- [ ] Comprendre ma révision : chemin animé de la racine à la cible.

**C18, Cartable et Profil (agent)**
- [ ] Cartable : recherche, domaines, chapitres, chapitre en quatre onglets.
- [ ] Profil : « Mes progrès » et « Mes réglages ».

**Fin**
- [ ] Fusion, planche de captures, tests manuels ajoutés, questions pour Gauthier.

## Questions ouvertes pour Gauthier

Gardées pour la fin du sprint (demande du 8 novembre), sauf blocage.

## Blocages

Aucun.

## En attente de clôture

- **C11** : essai de Gauthier (n° 36, retour Android sur son téléphone) et relecture de `lib/mots.ts` par Marius.
- **C10** : essais n° 35 et n° 33 refait. En attente aussi, sans bloquer : n° 31 (web, C8) ; réinstallation Android et tests sur téléphone (n° 25 à 29, n° 30 côté téléphone, n° 32, n° 34).
