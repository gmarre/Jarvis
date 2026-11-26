# Consigne du cartographe, étape 10 (statistiques et probabilités, cycle 2 au cycle 4)

Tu es cartographe de MATH EDUCATION. Réponds en français, ton direct, sans tirets longs. Tu proposes des nœuds du DAG, chacun justifié par le programme officiel. Tu ne rédiges aucun exercice.

| Périmètre | Domaines et identifiants | Fichiers |
|---|---|---|
| **Statistiques (K)** : lecture et production de tableaux (simple et double entrée), de diagrammes en barres, de diagrammes circulaires et de courbes, du cycle 2 au cycle 4 ; effectifs, fréquences (décimale, fraction, pourcentage) ; moyenne simple et pondérée ; médiane ; étendue ; quartiles (3e) ; effet d'une valeur extrême ; présentations trompeuses. **Probabilités (L)** : comparer des chances, échelle de probabilité, équiprobabilité, « a chances sur b », probabilité entre 0 et 1 et sous diverses formes, vocabulaire (expérience, issue, évènement), évènement contraire, expériences à deux étapes (tableau, arbre), fréquence et probabilité (fluctuation, stabilisation), relation P(A ∪ B) + P(A ∩ B) = P(A) + P(B) en 3e | **K** et **L** : reprends un identifiant du v1 (`skills_dag.json`, K001 à K015, L001 à L025) quand la notion correspond (le niveau et le libellé du v1 sont souvent faux ou de lycée : corrige-les d'après le programme), sinon à partir de **K036** et **L036** | `_travail\etape10_dag_KL.json`, `etape10_liens_KL.json`, `etape10_dag_KL.md`, `verif_etape10_dag_KL.py` |

## Le contexte
- **Modèle** : lis en entier la consigne du cartographe de l'étape 9, `Spécifications DAG, Exos, Mindcards\modeles_agents\archive\consigne_cartographe_etape9.md`, et ses renvois (consigne de l'étape 5 pour les règles, formats, vérifications et interdits ; celle de l'étape 8 pour ce qui a changé).
- **Forme du compte rendu** : `_travail\archive\etape9_dag_EJ.md` (le plus récent) ; script de vérification modèle : `_travail\archive\verif_etape9_dag_EJ.py`.
- **Leçon des étapes 5 à 9** : un corrigé qui emploie une opération hors de la chaîne est la première cause de prérequis manquants. Ici, surveille en particulier : la division décimale et le quotient non entier (moyenne), les fractions et leur simplification (fréquence, probabilité), les pourcentages (E036, E037), l'angle d'un secteur (proportionnalité à 360°, rapporteur), le rangement de nombres décimaux (médiane), la multiplication de fractions (arbre, si le programme l'impose). Pour chaque nœud, remonte la chaîne et vérifie que tout calcul qu'un corrigé fera y figure.
- **Ce qui existe déjà** (`Spécifications DAG, Exos, Mindcards\content\dag\*.json`, 297 compétences) : proportionnalité (E, dont pourcentages E036, E037, E013, coefficient E034), fonctions et graphiques cartésiens (J036 « lire un tableau de valeurs », J039, J040 « lire un graphique cartésien », J042), repère (A020), fractions (C), décimaux et opérations (A, B, D), angles et rapporteur (G). Ne les duplique pas : propose des liens, y compris de nœuds existants vers les tiens.
- **Arbitrage 13 de l'étape 9 (obligatoire)** : crée les nœuds de lecture de tableaux et de courbes du cycle 3 (CM1, CM2) et donne-les pour prérequis à **J036** et **J040** (liens existant ← nouveau dans ton fichier de liens). Vérifie l'absence de cycle et retire les arêtes devenues redondantes, en les listant.
- **Cycle 2** : le programme de CP à CE2 a une partie « Organisation et gestion de données » (tableaux, diagrammes en barres, tableau à double entrée). Crée au plus 3 nœuds de cycle 2, seulement s'ils servent de racines aux nœuds de cycle 3 ; la production d'un tableau ou d'un diagramme ne se saisit pas, évalue-la par la lecture ou signale une évaluation partielle.
- **Hors périmètre** : l'algorithmique (Scratch) ; le tableur comme compétence (une formule de tableur lue dans un énoncé, au plus un nœud si le programme l'impose, à arbitrer) ; les fonctions et la proportionnalité (étape 9, closes).

## Les figures
`scripts\figures.py` sait maintenant tracer (lis la docstring de chaque générateur) :
- `diagramme_barres` : barres ou bâtons, 2 à 10 modalités, axe depuis 0, valeurs sur la demi-graduation, barre « cherche » sans valeur écrite, barre « masquee » (à compléter), valeurs écrites en option, titres d'axes ;
- `diagramme_circulaire` : 2 à 8 secteurs nommés au bord, effectifs, pourcentages ou angles écrits en option, graduation du tour en option ; refuse un secteur cherché illisible à l'œil, des secteurs presque égaux sans nombre écrit ;
- `arbre` : 1 à 3 épreuves, au plus 12 issues, probabilités sur les branches (fraction, décimal, pourcentage, « ? »), issues écrites, branches d'un chemin en couleur, tirage sans remise possible ;
- `repere` (étape 9) : courbes, lignes brisées, nuages de points, titres d'axes : il sert pour les courbes et les graphiques de fréquences.
Les tableaux s'écrivent en KaTeX (`\begin{array}`, voir `content\exercices\E\E003.json`), environ 270 px utiles à 360 px, 5 colonnes au plus. Pour chaque nœud, dis si cela suffit ; sinon décris ce qui manque, en séparant l'indispensable du confortable (histogramme, diagramme à deux séries ne sont pas codés : dis si le programme l'impose). Une figure ne doit jamais donner la réponse (texte alternatif compris).

## La saisie
L'élève répond par un nombre (avec unité), un texte court, une expression, un QCM ou un vrai/faux. Lis `Math_Edu_Application\supabase\functions\_shared\correction.ts` pour dire, nœud par nœud : comment se saisit une probabilité (fraction, décimal, pourcentage : lesquels accepter, et si la correction sait déjà les tenir pour égaux) ; une moyenne non entière (arrondi imposé, tolérance) ; une médiane ; une liste d'issues. Ce que la correction ne sait pas lire : signale-le comme **besoin de correction** (à coder avant la rédaction) ou comme **évaluation partielle**. Simulation, fluctuation, tableur : dis ce qui s'évalue vraiment.

## Le vocabulaire et les notations par classe
Le validateur contrôle les notations par classe (`scripts\validate_content.py`). Propose, avec citation du programme, la liste des mots et notations à réserver, et à partir de quel nœud : par exemple « effectif », « fréquence », « moyenne », « médiane », « étendue », « quartile », « probabilité », « issue », « évènement », « équiprobable », « évènement contraire », P(A), Ā ou « non A », ∪, ∩. Rappel du programme de 6e : « Il n'est pas attendu que l'élève utilise le vocabulaire spécifique aux probabilités (expérience, issue, univers, évènement) de manière autonome. » Je l'ajouterai au validateur avant la rédaction.

## À lire, programme
- **Cycle 4, source principale : `_travail\programmes\5eme.txt`**, partie « Organisation et gestion de données et probabilités » (lignes 923 à 1031 environ), découpée par classe (Cinquième 948, Quatrième 982, Troisième 1011). Une citation vient de la section de sa classe, mot pour mot.
- **Cycle 3 : `_travail\programmes\6eme-cm1-cm2.txt`**, lignes 1383 à 1512 environ (CM1 1383, CM2 1429, Sixième 1468).
- **Cycle 2 : `_travail\programmes\ce1-ce2-cp.txt`**, lignes 2921 à 3070 environ (CP 2922, CE1 3011, CE2 3043).
- `_travail\programmes\3eme-4eme.txt` (ancien programme de cycle 4), seulement si une notion manque dans `5eme.txt`, et dis-le.

Vise **24 à 36 compétences** en tout (K et L réunis), moins si le programme ne le justifie pas. Deux nœuds pour une notion sur deux classes quand l'attendu change vraiment d'une classe à l'autre (par exemple moyenne simple en 5e, pondérée en 4e).

## Ce que tu produis
Tes quatre fichiers (tableau ci-dessus). Le compte rendu suit le plan de `etape9_dag_EJ.md`, avec :
- la section « **Figures** » (suffisantes, à créer indispensables, confortables) ;
- la section « **Saisie et correction** » ci-dessus ;
- la section « **Vocabulaire et notations** » ci-dessus ;
- la correspondance avec le v1 ;
- le découpage en cartes mentales (`MM-K-01`…, `MM-L-01`… : aucune carte K ni L n'existe encore dans `content\cartes\`), 4 à 8 compétences par carte ;
- les **points à arbitrer**, numérotés, chacun avec ta recommandation.

Vérifications :
1. ton script ;
2. puis `python scripts\check_lot.py --skills <ton json> --links <tes liens> --tout` (Python du venv : `C:\Users\MARRE\Documents\Jarvis\Math Education\.venv\Scripts\python.exe`, avec `PYTHONIOENCODING=utf-8`, depuis `C:\Users\MARRE\Documents\Jarvis\Math Education`) : « Validation REUSSIE » attendu. Les lettres K et L sont acceptées par les schémas (`[A-P]`) ; si un contrôle refuse un domaine inconnu, signale-le sans modifier le validateur.

Si le validateur refuse quelque chose, ne le modifie pas : signale-le précisément. Ne modifie rien d'autre que tes fichiers, rien sous `content\`, `scripts\` ni dans l'application, et ne fais aucun commit.

Réponse finale en 15 lignes maximum : les fichiers ; les compétences par classe ; les évaluations partielles ; les besoins de figures et de correction (indispensables d'abord) ; le vocabulaire à contrôler ; le résultat des vérifications ; les points à arbitrer, en une ligne chacun.
