# Sprint en cours : C10, mise en relation et mentorat

> Ouvert le 3 novembre 2026. Bloc C (application). Plafond de ce fichier : 6 Ko. Règles : `.claude/rules/app.md`. Retours d'origine : n° 13, 14 et 3 bis de `FEUILLE_DE_ROUTE.md`.

**But :** l'élève trouve un professeur qui couvre sa classe et ses domaines faibles ; le professeur trouve des élèves d'un niveau qui acceptent d'être vus ; chacun peut proposer un suivi, l'autre l'accepte. En séance, le professeur voit une carte avant de la montrer.

**Décisions déjà prises :** élèves vus d'un professeur seulement s'ils ont choisi « visible des professeurs », avec l'accord du parent avant 15 ans ; prénom, classe et domaines à travailler, ni nom, ni photo, ni graphe avant l'acceptation (2 novembre) ; ouvert à tous pendant la bêta, l'écran le dit (2 novembre). Arbitrages du chef de projet du 3 novembre dans `DECISIONS.md` (Gauthier a demandé d'avancer sans lui).

## Cases

- [x] **Migration 0038** : `visible_profs` sur le profil (activé directement à 15 ans et plus, par l'accord du parent avant, retiré librement) ; suivi proposé par l'élève ou par le professeur (`demande_par`), accepté par l'autre ; `proposer_suivi` (professeur vérifié, élève visible, 10 propositions par jour au plus, pas de relance avant 30 jours après un refus) ; `eleves_visibles` (prénom, classe, trois domaines à travailler). Tests SQL.
- [x] Gauthier colle 0038 dans le SQL Editor (vérifiée en base le 5 novembre).
- [x] **`accord-parental` v7** : champ « visible des professeurs » (email au parent, page /accord), déployée par l'outil `deploy_edge_function` (v7, 4 novembre, contrôle 401 fait).
- [x] **Élève** : « Visible des professeurs » dans /profil (demande au parent avant 15 ans) ; annuaire /profs filtré par classe et domaines à travailler, tri par domaines couverts ; propositions reçues dans « Mes professeurs », à accepter ou refuser.
- [x] **Professeur** : « Trouver des élèves » (/prof/trouver) par classe, proposer un suivi ; « Mes élèves » sépare demandes reçues et propositions envoyées.
- [x] **Séance** : aperçu d'une carte mentale chez le professeur avant de la montrer.
- [x] Bandeau « ouvert à tous pendant la bêta » sur les deux annuaires.
- [x] Tests (584 unitaires, 24 parcours e2e, SQL jusqu'au TEST 276), test manuel n° 35.
- [ ] Gauthier essaie (n° 35, et n° 33 refait) ; ses retours ferment le sprint.

## Questions ouvertes pour Gauthier

Aucune bloquante : arbitrages du chef de projet à confirmer (`DECISIONS.md`, 3 novembre).

## Blocages

Aucun. En attente côté Gauthier, sans bloquer : n° 31 (web, C8), n° 33 (web, C9, à refaire) ; réinstallation Android et tests sur téléphone (n° 25 à 29, n° 30 côté téléphone, n° 32, n° 34).
