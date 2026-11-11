# Reprise : où en est le chef de projet (11 novembre 2026, nuit)

> À lire en premier à l'ouverture d'une nouvelle discussion. Le suivi détaillé du contenu est dans `PLAN_CONTENU.md` (plan validé par Gauthier le 10 novembre : « ok pour tout », cible **brevet de juin 2027**). Tout est commité (dernier commit `1495782`), rien n'est poussé.

## 1. Ce qui est fait (10 et 11 novembre)

- **Application installée** sur le téléphone de Gauthier (avant les changements du soir ; à réinstaller, §3).
- **A10, exercices de 3e** : lots F (algèbre), J (fonctions) et mixte (B023, C008, E013, K008, K013, K047, L008, L024, P038) écrits, relus (2,4 %, 0 %, 3,7 % d'erreurs avant relecture), fusionnés et **en ligne** : 2 194 exercices publiés, correction en ligne identique au code sur F, J, B, C, E, K, L, P. Lot pilote de 6e (E) en ligne aussi.
- **A7, A8, « Voir autrement »** : schémas, validateur, figure `modele_barres`, `merge_autrement.py`, migration **0044** écrite et testée, verso codé (deux colonnes sur ordinateur, « La règle » et « Autrement » au téléphone, « Cherche d'abord » en tête de partie). Pilote Fractions : 51 explications sur MM-C-01 à 06, 47 exercices et 35 défis étiquetés, relus et **fusionnés** (pas visibles en ligne avant 0044).
- **A12, annales** : migration **0045** (`content_sujets`, `content_sujet_keys`, `sujet_attempts`), fonction **`rendre-sujet` v1 déployée**, chaîne du contenu (`content/sujets/dnb/`, `scripts/controle_sujets.py`, figure `planisphere`), écrans `/annales` et `/sujet/:id` (épreuve chronométrée, mode guidé, parties du format 2027, corrigé, auto-évaluation, bilan par compétence), raccourci du Cartable dès la 3e. **6 sujets type brevet relus** dans le contenu : 4 d'après 2018, 2 au format 2027 (10 automatismes puis 4 problèmes). Lettre au ministère prête : `_travail/A12_annales/lettre_ministere.md`.
- **Décision 17 vérifiée** : les brevets 2027 et 2028 portent sur l'ancien programme (le nouveau programme de 3e entre en vigueur à la rentrée 2028).
- **Texte à 14 px** au moins (étiquettes à 12 px), 72 parcours e2e sur 72.
- **Correction** : « 32 secteurs » n'est plus lu comme une durée (`correction.ts`, commit `4786609`) ; **pas encore redéployée** (§2).
- Outillage : détecteur de données reprises (« 15, 18 »), `check_lot.py` accepte un lot d'étiquettes seules, contrôle des angles qui lit les coordonnées en texte.

## 2. À faire par Claude, dans cet ordre

1. **Redéployer `corriger`, `rendre-super` et `rendre-sujet`** (skill `deployer-fonction`) : `correction.ts` a changé. L'agent lancé le 10 au soir s'est arrêté (limite d'usage) sans rendre compte : vérifier d'abord les versions en ligne (`list_edge_functions` ; attendu avant : `corriger` v28, `rendre-super` v11, `rendre-sujet` v1), puis déployer ce qui manque, contrôle 401, puis `node supabase/tests/comparer-correction.mjs --domaines P` et `E`. Mettre les versions dans `ETAT.md` §3.
2. **Finir les relectures A10 de 3e** interrompues par la limite d'usage :
   - lot A (`_travail/A10_3e/lot_A/`) : copie `lot_A_relu.json` et scripts `_relu` commencés, pas de `relecture_lot_A.md` ;
   - lot G2 (`lot_G2/`) : `lot_G2_relu.json`, `figures_relu/` et scripts commencés, pas de rapport ;
   - lot G1 (`lot_G1/`) : relecture pas commencée.
   Relancer un relecteur par lot avec `_travail/A10_3e/consigne_relecteur.md` (il reprend la copie `_relu` existante s'il y en a une et termine le rapport). Puis fusion (`merge_lot.py` simulation puis `--apply`, avec `--figures figures_relu` ou `figures`), `set_review_status.py --status relu_agent` par compétence, validateur, `contenu.py export-app`, tests, commit, `publier.py --apply`, comparaison en ligne des domaines A et G, 10 exercices tirés au hasard par lot ajoutés à l'essai n° 49 de `TESTS_MANUELS.md`. La 3e sera alors complète (258 exercices).
3. **Quand Gauthier a collé 0044 puis 0045** : vérifier en base par `execute_sql` en lecture (`pg_get_functiondef('publier_contenu'::regproc)` contient `autrement` et `sujets` ; tables `content_sujets`, `sujet_attempts`), puis `publier.py --apply` (doit publier 51 explications et 6 sujets, sans l'avertissement « migration 0045 pas encore collée »), mettre `ETAT.md` §3 à jour (migrations appliquées).
4. **Rebâtir l'APK** et l'installer sur le téléphone branché, depuis `Math_Edu_Application`, avec `JAVA_HOME="C:/Program Files/Microsoft/jdk-21.0.12.101-hotspot"` et `ANDROID_HOME=$LOCALAPPDATA/Android/Sdk` : `npm run build`, `npx cap sync android`, `android/gradlew.bat assembleDebug -q` (dans `android/`), puis `"$ANDROID_HOME/platform-tools/adb.exe" install -r android/app/build/outputs/apk/debug/app-debug.apk`, et `gradlew --stop`. Vérifier avant qu'aucun serveur Vite ne tourne (Gauthier a dit de le fermer s'il en trouve un).
5. **Suite du plan** (`PLAN_CONTENU.md`, phase 2) : A10 reste de la 6e (125 exercices, domaines P, G, D, L, B, C, K), puis 4e, puis 5e ; A12 : 8 sujets 2027 de plus (cible 10), domaine « pensée informatique » (Scratch), variantes par exercice ; A8 : « Voir autrement » sur les 73 autres leçons ; A11 devoirs blancs après la 6e. Chaque lot : rédacteur, relecteur indépendant, fusion, publication, comparaison en ligne.

Petites dettes notées : `verif_exemples_C.py` ne connaît pas `modele_barres` ; `recette.py` ne vise pas encore une explication par son identifiant ; `check_lot.py` vérifie la figure de la banque quand une figure du lot porte le même nom ; « 1 sur 1 » de MM-C-01-A02 et la charte §4 (exemple MM-C-02-A06 modifié à la relecture) à mettre à jour.

## 3. À faire par Gauthier

1. Coller **0044** puis **0045** dans le SQL Editor (fichiers seuls, dans cet ordre ; ne jamais rejouer 0044, 0022, 0016 ou 0014 après 0045). Le dire à Claude.
2. Envoyer la lettre au ministère (`_travail/A12_annales/lettre_ministere.md`, compléter les crochets).
3. Créer le mot de passe de son compte Google dans Profil (ordinateur), pour se connecter au téléphone.
4. Essais de `TESTS_MANUELS.md` : n° 41 à 46 (en attente), **47** (Voir autrement, après 0044), **48** (annales, après 0045), **49** (10 exercices par lot de 3e à relire).
