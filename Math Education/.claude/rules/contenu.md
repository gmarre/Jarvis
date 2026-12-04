---
paths:
  - "Spécifications DAG, Exos, Mindcards/**"
  - "scripts/**"
  - "_travail/**"
---

# Règles du contenu

> Chargé quand on touche le contenu, les scripts ou `_travail/`. Circuit pas à pas d'une étape : skill `etape-contenu`. Plan d'ensemble : `Spécifications DAG, Exos, Mindcards/PLAN_CONTENU.md`.

## Principes

- **Erreurs mathématiques :** le circuit à double relecture et le recalcul de chaque réponse par script sont non négociables. Un lot dont plus de 5 % des exercices ont un défaut bloquant impose de revoir la consigne.
- Chaque étape repart du programme officiel (`_travail/programmes/*.txt`), citations exactes. Le DAG v1 (`skills_dag.json`) ne sert que de mémoire.
- **Arbitrage de Gauthier** (questions groupées) avant toute rédaction, sauf délégation explicite (`pilotage/DECISIONS.md`).
- 6 exercices par compétence : 2 découverte, 2 entraînement, 2 maîtrise. Seuil de maîtrise `{3, 4}`.
- Tout reste `brouillon` ou `relu_agent` jusqu'à la recette de Marius.

## Règles tirées des relectures (au validateur ou dans les consignes)

- notations contrôlées par classe (`<` et `>` libres dès le CP, 25/10/2026) : ×, ÷, virgule, %, ², ³, °, π, cos, sin, tan, vecteur, AB², ⩽ ⩾, et le vocabulaire des statistiques et probabilités (étape 10 ; « médiane » permise après K006 ou G053) ;
- vocabulaire interdit selon la classe : « produit en croix », « formule » et « tableau de conversion » avant la 6e, « rapporteur » avant la 6e, [AB] seul avant la 6e ;
- figure indispensable, et « peut-on répondre en regardant la figure sans la lire ? » ; le générateur refuse une figure qui trompe l'œil (angle codé droit qui ne l'est pas, angle presque droit, points presque alignés, longueurs codées égales qui ne le sont pas) ; un angle que l'élève calcule n'est jamais dessiné à sa mesure (5° d'écart au moins, même type, même ordre, « la figure n'est pas à l'échelle »), un angle qu'il mesure au rapporteur l'est (décision du 12 novembre 2026) ;
- un « vérifier » porte sur la figure, sans « car » ni « donc » ;
- une lettre citée dans une proposition n'est jamais la pastille d'une autre ;
- les étapes d'un corrigé n'utilisent que des opérations couvertes par les prérequis ;
- dans les cartes, aucun couple de données repris d'un exercice de la même carte ;
- leçons de l'étape 8 (détail dans `modeles_agents/archive/consigne_redacteurs_etape8.md`) : position d'un objet vérifiée sur les coordonnées, QCM à justification fausse, « Aucune » jamais juste, division de fraction C017, angle droit non donné.
- leçons de l'étape 9 (détail dans `modeles_agents/archive/consigne_redacteurs_etape9.md`) : couples comparés simplifiés, dans les deux ordres et contre les valeurs dérivées d'un test lu en entier ; règle de calcul sur une lettre seulement avec le calcul littéral dans la chaîne ; unité demandée imposée ; carte défi qui ne tranche pas un exercice ; environ 270 px utiles pour un tableau.
- leçons de l'étape 10 (détail dans `modeles_agents/consigne_redacteurs_etape10.md` et `qualite/10_etape10_statistiques_probabilites.md`) : données reprises jugées par « permet de répondre » (valeurs dérivées et fractions simplifiées comprises, petits entiers isolés exemptés, jamais de nombre en lettres ni d'exemple artificiel pour esquiver) ; courbe de fréquences réalisable ; forme d'écriture demandée en QCM ; aucune simplification de fraction avant C007 ; carte défi qui ne tranche pas un QCM par élimination ; question qui précède la porteuse sans la donner.
- leçons de l'étape 11 (super exercices de convergence, détail dans `modeles_agents/consigne_super_etape11.md` et `qualite/11_etape11_super_exercices_convergence.md`) : compétences et notations d'une classe antérieure permises, porteuse à la moitié des points, 3 à 4 domaines reliés par des données communes ; réponse jamais donnée ailleurs (présupposé, proposition, indice, nombre affiché ou en lettres, erreur type ou ligne voisine qui tombe juste) ; plusieurs super exercices d'une porteuse : situations, pièges et gabarits de finale tous différents.
- leçons de l'étape 13 (seconde suite, détail dans `qualite/13_etape13_seconde_vecteurs_droites.md`, aucun calcul faux, bloquants presque tous des reprises) : **descriptions de compétences (exemples chiffrés compris) et prérequis directs lus comme sources** ; aucun item du test déductible de la description affichée ; données comparées au signe, au miroir et à un facteur près (couples, vecteurs, droites), valeurs dérivées comprises (x² = k, triplets à tout facteur, puissances négatives, unités au facteur 10) ; réponse égale à celle d'un exercice d'une associée changée ; question à forme d'item du test : autre sous-tâche ; « Voir autrement » : jamais l'exemple d'un exercice de la carte, ligne « Erreur » qui n'écarte aucune proposition de QCM.
- leçons de l'étape 14 (fin de la seconde, détail dans `qualite/14_etape14_seconde_fin.md`, aucune réponse fausse) : **reprises contrôlées sur toute la chaîne des ancêtres**, pas seulement les prérequis directs, et **refaites après chaque correctif** ; une opération n'entre que si la compétence ou un ancêtre l'enseigne en toutes lettres ; tableau d'élimination des cartes défi contre les QCM de tous les ancêtres (Scratch compris) et des descendantes, pas de doublon d'un défi d'ancêtre ; super exercices : chaque question, porteuse et associées, passe le contrôle de forme d'item (reprendre un calcul central est permis par une vraie étape de lecture du contexte ; c'est l'item tel quel si sa seule étape en plus a été faite par une question précédente) ; une carte défi peut redire une règle de la carte mentale si elle ne tranche rien.
- leçons de l'étape 12 (lycée, pilote de seconde, détail dans `_travail/archive/L1/relu_*/relecture.md` et `_travail/archive/L1/croissante/rapport.md`) : un item du test de positionnement peut être une affirmation ou un point, jamais donné ailleurs ; réponse unique imposée par l'énoncé ; pas de bonne conclusion à raison fausse en découverte ; propositions de QCM en texte seul ; **« croissante » et « décroissante » au sens large** (a < b ⇒ f(a) ⩽ f(b)), **« strictement » dès qu'on en tire une inégalité stricte, une unicité ou une équivalence** ; fonctions de référence et affines énoncées au sens strict ; flèche de tableau de variations lue strictement monotone. **Cartes défi du lycée (16,7 % et 9,8 % de bloquants au pilote, tous de ce type) : pour chaque QCM et vrai/faux de la compétence, relire toutes ses cartes défi ensemble : le choix doit encore dépendre des nombres (élimination par plusieurs cartes et complément compris) ; une compétence peut rester sans carte sur sa règle centrale.** Super exercices du lycée (17,6 % au pilote) : contrôle des reprises sans seuil sur les petits entiers (84 ÷ 12 = 7 reprenait 84/7 d'un test) ; chaque réponse tapée rejouée dans toutes les écritures apprises dans la chaîne (pourcentage, coefficient, fraction, décimal).

## Outils

- **Python :** venv du projet `Math Education/.venv` (ignoré par git). Le recréer au besoin : `C:\Python312\python.exe -m venv .venv`, puis `.venv\Scripts\python.exe -m pip install -r scripts/requirements.lock.txt` ; lancer avec `PYTHONIOENCODING=utf-8`. Ne jamais garder un venv dans un dossier temporaire.
- Tests de l'application quand la machine manque de mémoire : `npx vitest run --maxWorkers=1`.
- Validation : `scripts/validate_content.py` ; un lot seul : `scripts/check_lot.py`. Coordination (difficulté, longueur des énoncés) : `scripts/build_review_sheet.py`, qui n'écrit plus de fichier.
- Tous les scripts lisent le contenu par `scripts/contenu.py`, jamais à la main.
- **Figures :** types `demi_droite`, `droite_graduee`, `repere` (points, courbes affine, carré, second degré quelconque à sommet sur un nœud, inverse, racine, cube, `exponentielle` (1re : y = a × base^x + b ou a e^{kx} + b, tracé exact, lecture aux seuls nœuds exacts), `lisse` (lycée : passe par des points donnés, toute valeur lue est un point donné et figure dans `lectures`), et ligne brisée, lectures d'image et d'antécédent, titres d'axes ; `grand_texte` d'office au lycée), `cercle_trigo` (1re : points images des multiples de π/6 et π/4, pointillés vers les axes, rayons, arcs orientés, graduations ; aucune valeur écrite sauf `angle_ecrit`), `tableau_variations`, `tableau_signes`, `droite_graduee` du lycée (intervalles, réels hors graduation `reels` sans valeur approchée, `sans_zero`) (lycée, 26 novembre 2026, format dans `_travail/L0a_figures/rapport.md`), `regle`, `horloge`, `quadrillage` (pictogrammes du plan du CP), `partage`, `bandes`, `monnaie`, `geometrie` (vecteurs, images par transformation, équerre et règle posées), `rapporteur`, `solide`, `cubes`, `diagramme_barres` (barres ou bâtons), `histogramme` (2nde, K049 : classes de même amplitude, bornes aux limites des classes, effectif cherché jamais écrit), `diagramme_circulaire`, `arbre` (probabilités, 1 à 3 épreuves), `boite_moustaches`, `modele_barres` (barres de Singapour, A7 ; 20 morceaux au plus, morceaux inégaux par `morceaux` depuis le 24 novembre 2026), `planisphere` (sujets d'examen), `scratch` (programmes Scratch 3 en blocs, domaine Q : 340 px au plus, scripts l'un sous l'autre, détail dans `_travail/A12_scratch/figure/rapport.md`) ; axe tronqué volontaire (`trompeur`) réservé à K043. Regarder chaque figure à 360 px.
- **Modèles de consignes :** les plus récents sont ceux de la dernière étape close (`modeles_agents/consigne_*_etape<N>.md`) ; règles de figures : `consigne_*_etape4b.md` ; défis et super exercices : `consigne_defis.md`, `consigne_super.md` (puis `consigne_super_etape11.md`, et `consigne_super_etape13.md` au lycée), `consigne_relecture_*.md`. Les plus anciennes sont dans `modeles_agents/archive/`.
- **Bilans :** `QUALITY.md` est un index ; ne lire que `qualite/<étape>.md` utile.

## Recette du contenu (Marius)

1. Créer un compte élève dédié.
2. L'inscrire comme relecteur dans le SQL Editor :
   ```sql
   insert into content_reviewers (user_id) select id from auth.users where email = '...' on conflict (user_id) do nothing;
   ```
3. Marius juge dans `/recette`.
4. Reporter les verdicts : `python scripts/recette.py --apply`. Accepté devient `valide` ; invalidé devient `brouillon` et part dans `RECETTE.md`, à reprendre par les agents.
