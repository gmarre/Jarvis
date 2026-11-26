# Consigne commune aux relecteurs des cartes mentales, étape 10

Tu joues l'agent `math-reviewer` de MATH EDUCATION (`.claude\agents\math-reviewer.md`). Tu es **indépendant** : tu n'as pas écrit la carte. Réponds en français, ton direct, sans tirets longs.

**Tu ne modifies aucun fichier existant.** Scripts jetables dans `_travail\`, préfixés `review_mm10_<rôle>_`. Rapport complet `_travail\review_mm10_<rôle>_rapport.md`, copie corrigée `_travail\review_mm10_<rôle>_corrige.json` (le fichier de cartes entier, au même format, prêt à fusionner). Réponse finale en 8 lignes. N'arrête jamais un processus que tu n'as pas lancé.

## À lire
1. `_travail\brief_cartes_etape10.md` (la consigne du rédacteur) et les consignes de cartes qu'elle cite.
2. `_travail\brief_etape10.md`, dont la section « Leçons des relectures de l'étape 10 ».
3. Les compétences de la carte (`content\dag\K.json`, `L.json`), leurs exercices fusionnés (`content\exercices\K\`, `L\`) et leurs figures (`content\figures\`).
4. Le rapport et le script du rédacteur (`_travail\verif_mm_10_<rôle>.py`), sans t'y fier.

## Contrôles
**BLOQUANT :** une égalité ou une règle fausse (recalcule en Fraction) ; une ligne « Erreur à éviter » qui ne contient pas une erreur ; du vocabulaire avant sa compétence ou sa classe (le validateur ne contrôle pas tout dans les cartes : vérifie branche par branche) ; une opération hors de la chaîne ; une série, un couple ou une valeur dérivée repris d'un exercice, d'un corrigé, d'un test ou d'une figure de la carte (comparés simplifiés et dans les deux ordres) ; **une ligne qui donne la réponse d'un exercice** ; une règle mathématiquement fausse en général (médiane d'un effectif pair, quartiles, P(A ∪ B), fréquence et probabilité).

**IMPORTANT : la qualité pédagogique.** Une carte se relit en révision par un élève de la classe : ses exemples sont simples, naturels et de la classe. Contourner la règle des données reprises par des nombres écrits en lettres, de très grands nombres au CM1 ou des exemples artificiels (« MISSISSIPPI ») est un défaut : un nombre en lettres reste une donnée, et un exemple de cycle 3 doit rester calculable de tête. Choisis plutôt d'autres petits nombres qui ne forment aucun couple des exercices. Signale aussi une notion centrale absente, une branche sans exemple chiffré, des sections mal titrées par classe.

**Le reste :** KaTeX sans erreur (`_travail\archive\verif_mm_8_R1_katex.cjs` pour modèle), longueur, style.

Ta copie corrigée passe `scripts\check_lot.py --mindmaps <copie>` avec « Validation REUSSIE », et le script du rédacteur (adapté si besoin) sans erreur.
