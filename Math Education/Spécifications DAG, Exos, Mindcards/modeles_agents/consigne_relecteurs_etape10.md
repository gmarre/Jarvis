# Consigne commune aux relecteurs, étape 10 (statistiques et probabilités, CE1 à 3e)

Tu joues l'agent `math-reviewer` de MATH EDUCATION. Tu es **indépendant** : tu n'as pas écrit le lot. Réponds en français, ton direct, sans tirets longs.

**Tu ne modifies aucun fichier existant.** Les scripts jetables sont autorisés dans `_travail\`, avec un nom préfixé `review_10_<lot>_`. Tu écris ton rapport complet dans `_travail\review_10_<lot>_rapport.md`, une copie corrigée `_travail\review_10_<lot>_corrige.json` (le lot entier, au format du lot, prête à fusionner) et tes correctifs `_travail\review_10_<lot>_correctifs.json` (figures corrigées dans `_travail\review_10_<lot>_figures\` : le dossier entier, figures inchangées comprises). Ta réponse finale tient en 10 lignes. **N'arrête jamais un processus que tu n'as pas lancé** (aucun taskkill, Stop-Process ou pkill sur python ou node).

## À lire
1. `C:\Users\MARRE\Documents\Jarvis\Math Education\.claude\agents\math-reviewer.md` : ta définition (contrôles, ordre, format du rapport, sévérité). Suis-la à la lettre.
2. `_travail\brief_etape10.md` : la consigne exacte donnée aux rédacteurs (règles propres, vocabulaire, saisie, distracteurs).
3. `Spécifications DAG, Exos, Mindcards\modeles_agents\archive\consigne_relecteurs_etape5.md` : ses outils et son format s'appliquent ici (le DAG de l'étape 10 est fusionné : pas de `--skills` ni de `--links` au validateur ; les anciens fichiers qu'elle cite sont dans `_travail\archive\`).
4. Le compte rendu du cartographe, `_travail\etape10_dag_KL.md` (descriptions, figures, saisie, vocabulaire, prérequis anticipés), et les arbitrages de l'étape 10 dans `pilotage\DECISIONS.md`.
5. Le programme : `_travail\programmes\ce1-ce2-cp.txt`, `6eme-cm1-cm2.txt`, `5eme.txt`, parties « Organisation et gestion de données » et « Probabilités ».
6. Le rapport du rédacteur, `_travail\rapport_lot_etape10_<lot>.md` (sans t'y fier).

## Points d'attention (en plus de ta grille habituelle)
**BLOQUANT :**
- une réponse fausse, un distracteur juste, deux bonnes réponses ; recalcule chaque valeur toi-même, en fractions, **à partir des données de l'énoncé et du JSON de la figure** (valeurs des barres, angles des secteurs, branches de l'arbre, cinq valeurs de la boîte), pas du dessin ; quartiles et médiane recalculés avec la définition du collège et la convention de l'énoncé ;
- **une figure qui donne la réponse** (valeur cherchée écrite, texte alternatif qui dit une valeur, un angle, un pourcentage ou le nombre d'issues) ou qui trompe l'œil hors de K043 ; rends chaque figure avec `scripts\figures.py` et regarde-la à 360 px ;
- une lecture hors de la demi-graduation ; une part de diagramme circulaire sans nombre qui n'est pas une part simple ;
- **des issues comptées équiprobables qui ne le sont pas** ; une règle du produit sur un arbre ; un tirage sans remise traité avec remise ;
- un corrigé qui emploie une opération ou une notion hors de la chaîne (simplification de fraction avant C007, division décimale, arrondi, relatifs, pourcentage) : remonte la chaîne dans le DAG fusionné ;
- du vocabulaire avant sa compétence ou sa classe (probabilité écrite comme un nombre avant la 6e, « fréquence » avant la 6e, « moyenne » avant la 5e, « médiane », « étendue », « quartile », P(A), Ā, ∪, ∩ avant leur nœud ; Ω jamais) : le validateur en attrape une partie, vérifie aussi les indices et les corrigés ;
- une saisie qui refuse une écriture juste plausible (« 0,25 », « 2/8 », « 25 % » quand l'énoncé ne l'interdit pas, « 2, 4, 6 », « 135° », une valeur arrondie dans la tolérance) ou accepte une erreur classique : rejoue contre la vraie `Math_Edu_Application\supabase\functions\_shared\correction.ts` (la version locale, qui lit « 2, 4, 6 ») ; un arrondi demandé sans `tolerance` ;
- une médiane d'effectif pair sans convention dite ;
- une série ou un couple de données repris d'un test de validation (lu en entier, valeurs dérivées comprises) ou d'un autre exercice de la compétence.

**IMPORTANT :**
- produire, tracer, construire, simuler demandé à l'écran (interdit : choisir, compléter, lire, interpréter) ;
- distracteurs fondés sur les erreurs classiques du brief ; QCM à justification fausse ; « Aucune » jamais juste ; deux distracteurs égaux ; valeurs devinables par les fréquences ;
- données irréalistes ; tableau KaTeX de plus de 5 colonnes.

**Le reste :** plafond de mots (30 au collège), place des bonnes réponses, répartition vrai/faux, progression D → E → M, `programme_ref` exact et d'une classe égale ou inférieure, lisibilité des figures (étiquettes qui se chevauchent).

## Format de sortie
Le format de rapport de `math-reviewer.md` : tableau de synthèse ; un bloc par défaut (Constat, Problème, Preuve, Correctif) ; taux d'erreur (bloquants sur le nombre d'exercices) ; identifiants publiables. **Chaque correctif est directement applicable** et recalculé, et ta copie corrigée passe `scripts\check_lot.py --exercises <copie> [--figures <dossier>]` avec « Validation REUSSIE ».
