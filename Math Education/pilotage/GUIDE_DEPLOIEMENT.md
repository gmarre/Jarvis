# Guide pas à pas du bloc D : mettre Racine en ligne

> Préparé le 14 novembre 2026, sans rien exécuter. Source : `pilotage/FEUILLE_DE_ROUTE.md`, bloc D, points 1 à 12. Gauthier suit ce guide, Claude est à côté et fait la partie « dépôt ». Rapport et points incertains : `rapport.md` dans ce dossier.
>
> **Règles de ce guide.** Aucune valeur secrète n'y est écrite : les clés sont désignées par le nom de leur variable. Les menus des services changent souvent ; si un libellé ne correspond pas, chercher le mot le plus proche, ou demander à Claude avant de cliquer au hasard. **G** = Gauthier, **C** = Claude.
>
> **Valeurs d'exemple utilisées partout** (à remplacer par les vraies après la décision D1) :
> - domaine : `mondomaine.fr` ;
> - site vitrine : `https://www.mondomaine.fr` (le domaine nu redirige vers `www`) ;
> - application : `https://app.mondomaine.fr` (voir la décision D2) ;
> - expéditeur des emails : `Racine <bonjour@mondomaine.fr>` ;
> - identifiant Android : `fr.mondomaine.app` ;
> - projet Supabase : celui de `pilotage/ETAT.md` §3 (sa référence est désignée ici par `<ref>`).

---

## 0. À décider par Gauthier avant de commencer

Rien ne peut démarrer sans D1 à D4. Compter 30 minutes de discussion avec Claude. Chaque réponse fait une ligne datée dans `pilotage/DECISIONS.md`.

| # | Décision | Options | Recommandation de Claude |
|---|---|---|---|
| D1 | **Nom de domaine** | un nom court, en `.fr` (réservé aux résidents de l'UE, environ 7 à 15 € TTC par an chez OVH, vérifier le prix du **renouvellement**, pas seulement de la première année) | Vérifier la disponibilité sur OVH, et que « Racine » ou le nom retenu n'est pas déjà une marque déposée en classe 41 (éducation) sur la base de l'INPI (data.inpi.fr, gratuit). Prévoir deux ou trois noms de repli. |
| D2 | **Où vit l'application** | (a) `https://app.mondomaine.fr`, sous-domaine ; (b) `https://mondomaine.fr/app`, comme écrit dans la feuille de route | **(a), le sous-domaine.** Rien à changer dans le code (le routeur, les liens de retour Supabase et l'application Android supposent tous que l'application est à la racine de son adresse) ; deux sites Netlify gratuits indépendants ; le référencement de la vitrine est le même. L'option (b) demande de modifier Vite (`base`), le routeur (`basename`), les URL de retour, et une construction à part pour Android. Revient sur le point 9 de la feuille de route : à acter. |
| D3 | **Adresse d'expéditeur** des emails | `bonjour@`, `contact@`, `ne-pas-repondre@` | `bonjour@mondomaine.fr`, nom affiché « Racine ». Décider aussi **où arrivent les réponses** des parents (voir D7). |
| D4 | **Budget annuel du déploiement** | voir le tableau des coûts, §2 | Domaine seul la première année (environ 10 à 15 €), plus 25 $ pour Google Play. Tout le reste en offre gratuite pendant la bêta. |
| D5 | **Compte Google Play à 25 $** (une fois) | oui maintenant, ou après la bêta web | **Oui, dès la première séance** : la vérification d'identité prend plusieurs jours, et un compte personnel neuf doit faire **un test fermé de 14 jours avec au moins 12 testeurs** avant de pouvoir publier pour tous (règle Google vérifiée le 14 novembre 2026). La bêta fermée peut servir de test. |
| D6 | **Identifiant Android définitif** | `fr.mondomaine.app`, ou autre | Dérivé du domaine. **Il ne pourra plus jamais changer** une fois la première version envoyée à Google Play. |
| D7 | **Recevoir des emails sur le domaine** (réponses des parents, demandes RGPD) | (a) redirection OVH vers la boîte Gmail ; (b) aucune réception, adresse Gmail dans les mentions | (a) si OVH la fournit avec le domaine (à vérifier à l'achat) ; sinon (b) pour la bêta. |
| D8 | **Supabase Pro ou ping hebdomadaire** (point 10) | Pro : 25 $ par mois (environ 280 € par an) ; ping : gratuit | **Ping hebdomadaire** pendant la bêta : Pro mangerait plus de la moitié du budget total de 500 €. Pro quand il y aura des abonnés payants. Question ouverte de `DECISIONS.md` §1. |
| D9 | **Notifications envoyées par le serveur (Firebase)** dans la première version Android | (a) dans la v1 ; (b) dans une mise à jour | **(b)** : les notifications programmées sur le téléphone marchent déjà (B1). Firebase demande une table, une fonction et un secret de plus. La v1 Android = connexion Google native, liens qui rouvrent l'app, icônes, identifiant. |
| D10 | **Logo sur l'écran de connexion Google** | (a) sans logo : passage en production immédiat ; (b) avec logo : vérification de la marque par Google, 2 à 3 jours ouvrés | (a) pour la bêta. Voir l'étape 9 et le point incertain n° 3 du rapport (le domaine Supabase affiché). |
| D11 | **Identité dans les mentions légales** | nom et adresse personnels, ou seulement le nom de l'hébergeur (permis à un éditeur non professionnel) | À trancher par Gauthier. Claude rédige, Gauthier relit ; ce n'est pas un avis juridique. |
| D12 | **Accès au dépôt pour Marius** (point 1) | oui, non | La feuille de route le prévoit ; `CLAUDE.md` dit que Gauthier travaille seul depuis le 9 novembre. À confirmer. |

---

## 1. Table des étapes

Durées pour quelqu'un qui découvre les services, attentes comprises. « Prérequis » renvoie aux numéros d'étape.

| N° | But | Point de la feuille | Durée | Coût | Prérequis | Qui |
|---|---|---|---|---|---|---|
| 1 | Décisions D1 à D12 | | 30 min | 0 | | G avec C |
| 2 | Préparer le dépôt (fichiers de déploiement, vitrine, textes légaux) | 1, 3, 9 | 1 session C | 0 | 1 | C, relu par G |
| 3 | Ouvrir le compte Google Play (vérification en tâche de fond) | 8 | 20 min, puis plusieurs jours d'attente | 25 $ | 1 (D5) | G |
| 4 | Acheter le domaine chez OVH | 2 | 20 min | 7 à 15 € par an | 1 (D1) | G |
| 5 | Dépôt GitHub privé dédié, secrets du ping | 1, 10 | 40 min | 0 | 2 | G clique, C fait le git |
| 6 | Deux sites Netlify (application, vitrine) | 3 | 40 min | 0 | 5 | G |
| 7 | Tous les enregistrements DNS en une fois (Netlify, Resend, Search Console), puis HTTPS | 4, 5, 9 | 45 min, puis 15 min à quelques heures d'attente | 0 | 4, 6 | G |
| 8 | Resend vérifié, secrets des fonctions, SMTP de Supabase Auth, modèles d'emails | 5 | 45 min | 0 | 7 | G |
| 9 | URL de Supabase Auth et de Google, écran Google en production | 6, 7 | 30 min | 0 | 7, vitrine en ligne | G |
| 10 | Search Console et sitemap | 9 | 15 min | 0 | 7 | G |
| 11 | Secret du Cron comparé en temps constant, ménage des secrets | 11 | 20 min | 0 | | C écrit, G colle |
| 12 | Vérification finale téléphone, tablette, ordinateur (web) | 12 | 45 min | 0 | 8, 9 | G avec C |
| 13 | Application Android sur Google Play (code, test interne, test fermé de 14 jours, production) | 8 | 3 à 4 séances, plus 14 jours | 0 de plus | 3, 9, 12 | C code, G clique |
| 14 | iOS | 8 | plus tard | environ 99 $ par an | 13 | à replanifier |

---

## 2. Coûts

| Service | Offre | Prix | Limite qui compte pour Racine |
|---|---|---|---|
| OVH | nom de domaine `.fr` | environ 7 à 15 € TTC par an (renouvellement à vérifier) | |
| GitHub | dépôt privé | 0 | les tâches planifiées sont désactivées après 60 jours sans commit |
| Netlify | Free | 0 | **300 crédits par mois** ; un déploiement en production coûte 15 crédits, 1 Go de bande passante 20 crédits (page de prix lue le 14 novembre 2026). Soit une vingtaine de mises en ligne par mois au plus : d'où la branche `en-ligne`, étape 2 |
| Resend | Free | 0 | environ 3 000 emails par mois, **100 par jour**, un seul domaine (à revérifier sur leur page de prix) ; tous les emails comptent : inscriptions, accords parentaux, rappels, rapports du dimanche |
| Supabase | Free | 0 | pause après 7 jours sans activité (d'où le ping), pas de sauvegarde téléchargeable, pas de protection contre les mots de passe compromis (Pro seulement) |
| Google Cloud (connexion Google), Search Console, Firebase | | 0 | |
| Google Play | compte développeur | 25 $ une fois | |
| Apple | Apple Developer Program | environ 99 $ par an | plus tard |

**Total la première année, sans iOS ni Supabase Pro : environ 35 à 40 €.**

---

## 3. Étape 1 : les décisions

Voir le §0. À la fin : D1 à D12 tranchées, une ligne datée par décision dans `pilotage/DECISIONS.md` (C l'écrit). Remplacer `mondomaine.fr` et `fr.mondomaine.app` dans ce guide par les vraies valeurs (C le fait).

---

## 4. Étape 2 : Claude prépare le dépôt (avant la première séance)

Une session de Claude en autonomie, après les décisions. Un commit par sujet, tests, lint et build verts avant chaque commit (`npm test && npm run lint && npm run build`). Rien n'est mis en ligne à ce stade.

**Fichiers que Claude change ou crée :**

| Fichier | Ce qui change | Pourquoi |
|---|---|---|
| `.gitignore` à la racine du futur dépôt (dossier `Math Education`) | y reporter les règles qui vivent aujourd'hui dans le `.gitignore` de Jarvis : `_travail/`, `.venv/`, `tools/`, `__pycache__/`, `*.tmp`, `*.bak`, `~$*`, `*.log`, `.env*` sauf `.env.example`, `client_secret*.json`, `*.jks`, `*.keystore` | une fois sorti de Jarvis, le dépôt ne profite plus des règles de Jarvis : sans ce report, `_travail/` et des fichiers de travail partiraient sur GitHub |
| `Math_Edu_Application/android/.gitignore` | décommenter `*.jks` et `*.keystore` (lignes 57 et 58 aujourd'hui commentées) | la clé de signature Android ne doit jamais être commitée |
| `Math_Edu_Application/.nvmrc` et `engines` de `package.json` | `.nvmrc` passe de `18.18.0` à `24`, `engines` à `>=22` | Netlify lit `.nvmrc` : avec `18.18.0`, la construction en ligne prendrait Node 18 alors que react-router 7 exige Node 20 au moins. **Node 20 est en fin de vie depuis avril 2026** : on vise 24, la version locale |
| `Math_Edu_Application/netlify.toml` (nouveau) | commande `npm run build`, dossier publié `dist`, `NODE_VERSION = "24"`, règle `/*` vers `/index.html` en 200 (sinon un rechargement sur `/travail` ou un lien d'email `/accord/...` donne une erreur 404), cache long sur `/assets/*`, en-têtes de sécurité simples (`X-Frame-Options`, `Referrer-Policy`, `X-Content-Type-Options`), règle « ignorer la construction si `Math_Edu_Application/` n'a pas changé » | une seule source de réglages, versionnée ; la politique CSP stricte est laissée pour plus tard (le script d'ambiance de `index.html` et KaTeX la compliquent) |
| `Math_Edu_Application/public/robots.txt` (nouveau) | `Disallow: /` | l'application n'a rien à faire dans Google ; seule la vitrine est référencée |
| `site/` (nouveau, à la racine du dépôt) | vitrine en HTML simple (pas d'Astro : plus court) : `index.html` (présentation, bouton « Ouvrir Racine » vers `https://app.mondomaine.fr`), `confidentialite.html`, `mentions-legales.html`, `suppression-compte.html` (exigée par Google Play), `sitemap.xml`, `robots.txt`, favicon et logo copiés de `public/brand/`, `netlify.toml` (domaine nu redirigé vers `www`, pages sans `.html`) | point 9 ; la politique de confidentialité en ligne débloque l'écran Google (étape 9) et Google Play |
| Politique de confidentialité (contenu) | responsable du traitement, données collectées (compte, niveau, date de naissance, travail, messages du suivi), finalités, consentement du parent avant 15 ans, durée de conservation, droits (export et suppression existent déjà dans Profil), sous-traitants : Supabase (région du projet à vérifier, point incertain n° 1), Netlify (États-Unis, voit les adresses IP), Resend (région UE choisie à l'étape 8), Google (connexion), Jitsi (visio des cours), plus tard Firebase | RGPD et mineurs ; **Gauthier relit et valide**, ce n'est pas un avis juridique |
| `src/pages/SubscriptionPage.tsx` (ligne 137) et `src/pages/ParentPage.tsx` (ligne 96) | l'adresse Gmail personnelle écrite en dur devient l'adresse du domaine (D7) | déjà prévu dans l'ancienne feuille de route |
| `supabase/migrations/0049_...sql` | point 11, voir l'étape 11 | |
| Modèles d'emails en français | texte prêt à coller des six modèles de Supabase Auth (étape 8), dans `_travail/D_deploiement/` | les modèles par défaut sont en anglais |
| `.github/workflows/supabase-keepalive.yml` | copié de la racine de Jarvis vers la racine du futur dépôt | il ne tournera que dans le nouveau dépôt |
| `pilotage/TESTS_MANUELS.md` | une ligne pour la vérification finale (étape 12) | règle du projet |

**Contrôle de fin :** les trois commandes vertes ; `git status` ne montre ni `.env.local`, ni `client_secret*.json`, ni fichier de `Charter Diving` ; G a relu la vitrine, la politique de confidentialité et les mentions légales dans son navigateur (C les ouvre en local).

**Décision technique à acter :** la branche mise en ligne. Recommandation : Netlify publie la branche **`en-ligne`**, pas `main`. Claude continue de commiter sur `main` ; une mise en ligne = Claude fusionne `main` dans `en-ligne` quand Gauthier le demande. Sans ça, chaque commit coûterait 15 crédits Netlify sur 300.

---

## 5. Étape 3 : ouvrir le compte Google Play (à lancer tôt)

**Sous la main :** le compte Google qui sera propriétaire (le compte Gmail de Gauthier, ou un compte dédié à Racine créé avant), une pièce d'identité (photo), une carte bancaire, un téléphone Android, 20 minutes.

1. Aller sur `play.google.com/console/signup`, se connecter avec le compte Google choisi.
2. Type de compte : **« Pour vous-même »** (compte personnel). « Une organisation » demande un numéro D-U-N-S, donc une société.
3. Remplir : nom de développeur public (par exemple « Racine », c'est ce que voient les familles sur la fiche), nom légal (celui de la pièce d'identité), adresse, email et téléphone de contact (vérifiés par code).
4. Répondre aux questions sur l'expérience Android et le nombre d'applications prévues (sans conséquence).
5. Payer les **25 $**.
6. Lancer la **vérification d'identité** : envoyer la photo de la pièce d'identité.
7. Installer l'application **Google Play Console** sur le téléphone Android et s'y connecter avec le même compte : Google demande de prouver l'accès à un vrai appareil Android.

**Contrôle de fin :** la console affiche « Vérification en cours » ou « Votre compte est vérifié ». La suite (étape 13) attend la fin de la vérification.

**Erreurs fréquentes :**
- nom légal différent de la pièce d'identité : refus, à corriger dans Paramètres, Détails du compte, puis renvoyer ;
- photo floue ou coupée : refus, en renvoyer une autre ;
- compte Google partagé ou peu utilisé : préférer un compte où la validation en deux étapes est activée (Google la demande pour la console).

---

## 6. Étape 4 : acheter le domaine (point 2)

**Sous la main :** D1 (nom et deux replis), une carte bancaire, l'adresse postale exacte (exigée par l'AFNIC pour un `.fr`), 20 minutes.

1. Aller sur `ovhcloud.com/fr`, rubrique **Noms de domaine**. Taper le nom choisi, **Rechercher**.
2. Le `.fr` est disponible : **Ajouter au panier**. Refuser les extensions proposées en plus (`.com`, `.net`…) sauf si D4 les prévoit.
3. Écran des options :
   - **hébergement web : non** (Netlify héberge) ;
   - **email** : ne rien prendre de payant ; noter si une redirection email gratuite est incluse (D7) ;
   - **DNSSEC** : laisser activé s'il est gratuit ;
   - **serveurs DNS** : garder ceux d'OVH (DNS « OVHcloud », pas d'option anycast payante) ;
   - durée **1 an**, **renouvellement automatique activé** (un domaine expiré casse le site, les emails et la connexion Google d'un coup).
4. **Continuer**, créer le compte OVH (ou se connecter). Contact propriétaire : **particulier**, nom et adresse réels. Pour un particulier, l'AFNIC masque ces données dans l'annuaire public par défaut.
5. Payer.
6. **Ouvrir l'email de vérification** reçu sur l'adresse du contact propriétaire et cliquer le lien. Sans ce clic, le domaine est suspendu au bout de quelques jours.

**Contrôle de fin :** dans l'espace client OVH, onglet **Web Cloud**, menu **Noms de domaine**, le domaine apparaît avec l'état « Actif » (de quelques minutes à quelques heures après le paiement), et l'onglet **Zone DNS** est visible.

**Erreurs fréquentes :**
- le domaine reste « En cours de création » plus de 24 h : ouvrir l'onglet des tâches en cours du domaine ; si une pièce est demandée, l'envoyer ;
- l'email de vérification n'arrive pas : regarder les indésirables, puis le renvoyer depuis l'espace client (contacts du domaine).

---

## 7. Étape 5 : le dépôt GitHub dédié (points 1 et 10)

**Sous la main :** le compte GitHub de Gauthier, 40 minutes, Claude.

**Choix de méthode (C l'explique, G valide) :** le dossier `Math Education` reste exactement où il est (les mémoires et les chemins de Claude restent valides). Claude extrait son historique du dépôt Jarvis (commande `git subtree split`, qui ne garde que les commits du dossier `Math Education`, donc aucun fichier de Charter Diving), en fait un dépôt à part dans ce même dossier, puis retire `Math Education/` du suivi de Jarvis (ajout au `.gitignore` de Jarvis). Avant tout envoi, Claude cherche dans tout l'historique extrait une trace de clé (`service_role`, `sb_secret_`, clés Resend, `client_secret`) et s'arrête s'il en trouve une. Une copie de sauvegarde du dossier est faite avant.

**Côté Gauthier, sur github.com :**
1. En haut à droite, **+**, puis **New repository**.
2. Owner : ton compte. Repository name : `math-education`. Visibilité : **Private**.
3. **Ne rien cocher** (ni README, ni `.gitignore`, ni licence) : le dépôt doit être vide.
4. **Create repository**. Garder la page ouverte : elle affiche l'adresse du dépôt, à donner à Claude.

**Côté Claude (avec l'accord de Gauthier pour chaque commande git) :** extraction, vérification des secrets, branchement du dépôt distant, envoi de `main`, création et envoi de la branche `en-ligne`. Au premier envoi, Windows ouvre une fenêtre « Sign in with your browser » (Git Credential Manager) : G clique, se connecte à GitHub, autorise.

**Secrets du ping hebdomadaire (point 10, si D8 = ping) :**
5. Sur la page du dépôt : **Settings**, puis dans la colonne de gauche **Secrets and variables**, **Actions**.
6. **New repository secret** : Name `SUPABASE_URL`, Secret : l'URL du projet (Supabase, **Project Settings**, **API**, ou la ligne `VITE_SUPABASE_URL` de `.env.local`, que G ouvre lui-même). **Add secret**.
7. **New repository secret** : Name `SUPABASE_ANON_KEY`, Secret : la clé publishable (même endroit, ou la ligne `VITE_SUPABASE_ANON_KEY`). **Add secret**. **Jamais la clé `service_role` ici.**
8. Onglet **Actions** du dépôt. Si GitHub demande d'activer les workflows : **I understand my workflows, go ahead and enable them**. Cliquer **Supabase keepalive**, puis **Run workflow**, branche `main`, **Run workflow**.

**Accès Marius (si D12 = oui) :** **Settings**, **Collaborators**, **Add people**, son identifiant GitHub, rôle **Write**. Il reçoit une invitation par email.

**Contrôle de fin :** la page du dépôt montre les dossiers `Math_Edu_Application`, `pilotage`, `site`… sur `main` et sur `en-ligne` ; aucun dossier `_travail` ni fichier `.env.local` ; l'exécution du ping est **verte** dans l'onglet Actions. Dans Jarvis, `git status` ne montre plus `Math Education`.

**Erreurs fréquentes :**
- ping rouge « secrets non configurés » : le nom du secret est mal écrit (majuscules exactes) ;
- ping rouge sur le contrôle d'authentification : le projet Supabase est en pause, le réveiller (**Restore project**) ;
- envoi refusé « file exceeds 100 MB » : un gros fichier est dans l'historique, Claude l'identifie (rien de tel trouvé le 14 novembre, mais l'historique pèse environ 46 Mo compressé) ;
- rappel : GitHub coupe le ping après **60 jours sans commit**. Dans ce cas, onglet Actions, réactiver le workflow.

---

## 8. Étape 6 : les deux sites Netlify (point 3)

**Sous la main :** le dépôt de l'étape 5, l'URL du projet Supabase et la clé publishable (comme à l'étape 5), 40 minutes.

### 6a. Créer le compte
1. `app.netlify.com`, **Sign up**, **Sign up with GitHub** (le plus simple : Netlify voit les dépôts). Offre **Free**.

### 6b. Site de l'application

2. **Add new project** (ou « Add new site »), **Import an existing project**, **GitHub**.
3. GitHub demande d'installer l'application Netlify : choisir **Only select repositories**, cocher `math-education`, **Install**.
4. Choisir `math-education`. Écran des réglages de construction :

| Champ | Valeur |
|---|---|
| Project name | `racine-app` (donne `racine-app.netlify.app` ; si pris, `racine-app-2`…) |
| Branch to deploy | `en-ligne` |
| Base directory | `Math_Edu_Application` |
| Build command | `npm run build` (prérempli par `netlify.toml`) |
| Publish directory | `Math_Edu_Application/dist` (prérempli) |
| Functions directory | vide |

5. **Avant de cliquer Deploy** : bouton **Add environment variables** (sur le même écran), **New variable**, deux fois :
   - Key `VITE_SUPABASE_URL`, Value : l'URL du projet Supabase ;
   - Key `VITE_SUPABASE_ANON_KEY`, Value : la clé publishable.

   **Ne pas créer** `VITE_USE_MOCK` (l'application passerait en démonstration), **ne jamais créer** `SUPABASE_SERVICE_ROLE_KEY` (tout ce que lit la construction peut finir dans le JavaScript public). `NODE_VERSION` est déjà dans `netlify.toml`. Si Claude a ajouté une variable `VITE_APP_URL` à l'étape 2 ou 13, l'ajouter ici avec `https://app.mondomaine.fr`.
6. **Deploy**. La construction dure 2 à 4 minutes : **Deploys**, cliquer la ligne en cours pour voir le journal.

**Contrôle de fin :** le journal finit par « Site is live » ; `https://racine-app.netlify.app` ouvre l'écran de connexion **sans** l'encart des comptes de démonstration (s'il apparaît, les variables ne sont pas lues) ; recharger la page sur `https://racine-app.netlify.app/connexion` ne donne pas d'erreur 404. La connexion ne marche pas encore ici (Supabase ne connaît pas cette adresse) : normal jusqu'à l'étape 9.

### 6c. Site de la vitrine

7. **Add new project**, **Import an existing project**, **GitHub**, `math-education` à nouveau.
8. Project name `racine-site`, Branch `en-ligne`, Base directory `site`, Build command **vide**, Publish directory `site`. Pas de variable. **Deploy**.

**Contrôle de fin :** `https://racine-site.netlify.app` montre la vitrine ; `/confidentialite` et `/mentions-legales` s'ouvrent.

### Réglages communs (les deux sites)
9. **Project configuration** (ou Site configuration), **Build & deploy**, **Branches and deploy contexts** : Branch deploys **None**, Deploy previews **None** (pas de demandes de fusion dans ce projet).
10. **Notifications** (facultatif) : **Add notification**, Email, **Deploy failed**, adresse de Gauthier.

**Erreurs fréquentes :**
- **écran blanc, ou encart de démonstration en ligne** : variables `VITE_*` absentes ou ajoutées après la construction. Les ajouter (**Project configuration**, **Environment variables**), puis **Deploys**, **Trigger deploy**, **Clear cache and deploy project**. Une variable ajoutée ne s'applique qu'à la construction suivante ;
- « Cannot find module @rollup/rollup-linux-x64-gnu » : défaut connu de npm avec un `package-lock.json` produit sous Windows ; Claude corrige le fichier verrou ;
- erreur TypeScript « Cannot find module './Composant' » qui n'existe pas en local : Netlify tourne sous Linux, sensible à la casse des noms de fichiers, Windows ne l'est pas ; Claude corrige l'import ;
- « Node version » ou erreur de react-router : vérifier dans le journal la ligne « Now using node v24 » ; sinon `.nvmrc` ou `NODE_VERSION` n'est pas pris ;
- « Page not found » sur la vitrine : Publish directory faux (`site`, pas `site/dist`) ;
- la construction est « Skipped » : la règle « ignorer si rien n'a changé » a joué, normal ; pour forcer, **Trigger deploy**.

---

## 9. Étape 7 : le DNS chez OVH, puis HTTPS (points 4, 5 et 9)

Principe : **une seule visite** dans la zone DNS pour tout poser, car chaque enregistrement met de quelques minutes à quelques heures à se propager. On récupère d'abord les valeurs à coller.

**Sous la main :** 45 minutes ; trois onglets ouverts : Netlify, Resend, Google Search Console ; l'espace client OVH.

### 7a. Récupérer les valeurs

1. **Netlify, site `racine-app`** : **Domain management**, **Add a domain**, **Add a domain you already own**, taper `app.mondomaine.fr`, **Verify**, **Add domain**. Netlify affiche « Awaiting External DNS » et la cible : `racine-app.netlify.app`.
2. **Netlify, site `racine-site`** : même chemin avec `www.mondomaine.fr`. Netlify propose d'ajouter aussi `mondomaine.fr` : accepter. Mettre **`www.mondomaine.fr` en domaine principal** (Options, **Set as primary domain**) : Netlify le conseille quand le DNS n'est pas chez lui. Cibles : `racine-site.netlify.app` pour `www`, et l'adresse `75.2.60.5` pour le domaine nu (vérifié dans la documentation Netlify le 14 novembre 2026).
3. **Resend** : `resend.com`, **Sign in** (le compte existe déjà, `RESEND_API_KEY` vient de lui). **Domains**, **Add Domain**, Name `mondomaine.fr`, Region **EU (Ireland, eu-west-1)** (les données restent en Europe), **Add**. Resend affiche 3 ou 4 enregistrements. Forme habituelle (**copier les valeurs exactes de l'écran Resend, pas celles-ci**) :

| Type | Nom chez Resend | Valeur (forme) | Rôle |
|---|---|---|---|
| MX | `send` | `feedback-smtp.eu-west-1.amazonses.com`, priorité 10 | retours d'erreur |
| TXT | `send` | `v=spf1 include:amazonses.com ~all` | SPF |
| TXT | `resend._domainkey` | `p=` suivi d'une longue clé | DKIM |
| TXT (conseillé) | `_dmarc` | `v=DMARC1; p=none;` | DMARC, évite le dossier indésirables chez Gmail |

4. **Google Search Console** : `search.google.com/search-console`, **Ajouter une propriété**, type **Domaine** (à gauche), taper `mondomaine.fr` (sans `www`, sans `https`), **Continuer**. Google affiche un enregistrement TXT `google-site-verification=...` : **Copier**. Laisser la fenêtre ouverte.

### 7b. Poser les enregistrements chez OVH

5. Espace client OVH, **Web Cloud**, **Noms de domaine**, `mondomaine.fr`, onglet **Zone DNS**.
6. **Supprimer d'abord** les entrées posées par OVH qui gêneraient (icône « … » ou crayon au bout de la ligne, **Supprimer l'entrée**) :
   - le **A** du domaine nu (sous-domaine vide) qui pointe vers la page de parking d'OVH ;
   - le **A** ou **CNAME** de `www`, et tout **AAAA** sur le domaine nu ou `www` ;
   - le **TXT** `www` « 3|welcome » s'il existe ;
   - **garder** les **MX** et le TXT SPF d'OVH (`include:mx.ovh.com`) si D7 = redirection OVH ; les supprimer sinon.
7. **Ajouter une entrée**, une par ligne du tableau. Dans le champ **Sous-domaine**, ne taper **que la partie avant le domaine** (OVH ajoute `.mondomaine.fr` tout seul). TTL : laisser par défaut.

| Type | Sous-domaine | Cible |
|---|---|---|
| A | (vide) | `75.2.60.5` |
| CNAME | `www` | `racine-site.netlify.app.` |
| CNAME | `app` | `racine-app.netlify.app.` |
| MX | `send` | valeur Resend, priorité 10 |
| TXT | `send` | valeur SPF de Resend |
| TXT | `resend._domainkey` | valeur DKIM de Resend, en entier |
| TXT | `_dmarc` | `v=DMARC1; p=none;` |
| TXT | (vide) | `google-site-verification=...` |

   Pour chaque entrée : **Suivant**, relire l'aperçu, **Valider**.

**Contrôle intermédiaire :** la zone liste les 8 entrées. Relire l'aperçu de chaque CNAME : la cible doit être `racine-app.netlify.app.` (avec le point final) et **pas** `racine-app.netlify.app.mondomaine.fr.`

### 7c. Attendre et valider

8. Attendre 15 minutes (jusqu'à 24 h dans le pire cas, OVH l'annonce). Vérifier sur `dnschecker.org` : taper `app.mondomaine.fr`, type CNAME ; puis `mondomaine.fr`, type A.
9. **Search Console** : **Valider**. Si « Échec de la validation », réessayer une heure plus tard (Google laisse la propriété en attente).
10. **Resend**, page du domaine : **Verify DNS Records**. L'état passe à « Verified » (quelques minutes à quelques heures).
11. **Netlify**, chaque site, **Domain management** : l'état passe de « Awaiting External DNS » au vert. Section **HTTPS** : **Verify DNS configuration**, puis **Provision certificate** si le bouton existe (souvent automatique). Le certificat Let's Encrypt arrive en quelques minutes à une heure.

**Contrôle de fin :**
- `https://app.mondomaine.fr` ouvre l'application, cadenas fermé dans la barre d'adresse ;
- `http://app.mondomaine.fr` bascule tout seul en `https` ;
- `https://mondomaine.fr` bascule sur `https://www.mondomaine.fr`, qui montre la vitrine ;
- Resend « Verified », Search Console « Propriété validée ».

**Erreurs fréquentes :**
- **domaine doublé** (`app.mondomaine.fr.mondomaine.fr`) : le nom complet a été tapé dans « Sous-domaine », ou le point final manque à la cible ; supprimer et refaire ;
- « Un enregistrement CNAME ne peut pas coexister avec un autre enregistrement » : il reste un A ou un TXT sur `www` ou `app` ; le supprimer d'abord ;
- Netlify reste en « Awaiting External DNS » après plusieurs heures : vérifier sur dnschecker.org ; un ancien AAAA vers OVH fait souvent échouer le certificat ;
- certificat « bloqué » : **Renew certificate** dans la section HTTPS, après avoir vérifié qu'aucun AAAA ne traîne ;
- DKIM « Failed » chez Resend : la valeur a été coupée au collage, ou des guillemets ont été ajoutés ; recoller la valeur entière telle quelle.

---

## 10. Étape 8 : les emails pour de vrai (point 5)

**Sous la main :** Resend « Verified » (étape 7), le tableau de bord Supabase, les modèles d'emails préparés par Claude, 45 minutes.

**Quelles fonctions envoient des emails** (lu dans `supabase/functions/`) : `accord-parental` (accord du parent, modifications de profil), `rappel-revision` (rappels, par le Cron), `rapport-hebdo` (résumé du dimanche, par le Cron). Toutes trois lisent `RESEND_API_KEY`, `RESEND_FROM` et `APP_URL`. Les autres (`corriger`, `rendre-super`, `rendre-sujet`, `supprimer-compte`) n'envoient rien. Les emails de compte (confirmation d'inscription, changement d'adresse) partent de **Supabase Auth**, d'où le SMTP.

### 8a. Deux clés Resend dédiées
1. Resend, **API Keys**, **Create API Key** : Name `racine-fonctions`, Permission **Sending access**, Domain `mondomaine.fr`, **Add**. Copier la clé (affichée une seule fois) dans le gestionnaire de mots de passe.
2. Recommencer avec Name `racine-smtp-auth`. Deux clés : on peut en révoquer une sans couper l'autre.

### 8b. Secrets des fonctions
3. Supabase, projet `<ref>`, menu de gauche **Edge Functions**, **Secrets** (selon la version : **Project Settings**, **Edge Functions**).
4. Modifier ou ajouter :

| Nom | Nouvelle valeur |
|---|---|
| `RESEND_API_KEY` | la clé `racine-fonctions` |
| `RESEND_FROM` | `Racine <bonjour@mondomaine.fr>` |
| `APP_URL` | `https://app.mondomaine.fr` (sans barre oblique finale) |

5. Supprimer `CRON_SECRET` (inutile depuis la migration 0028, `ETAT.md` §3).
6. Dans Resend, révoquer l'ancienne clé (celle d'avant le domaine) une fois le test 8e réussi.

Les fonctions lisent les secrets à chaque appel : pas de redéploiement à faire (à confirmer par le test 8e, point incertain n° 4).

### 8c. SMTP de Supabase Auth
7. Supabase, **Authentication**, **Emails** (ou **Email Templates**), onglet **SMTP Settings**, activer **Enable Custom SMTP**.

| Champ | Valeur |
|---|---|
| Sender email | `bonjour@mondomaine.fr` |
| Sender name | `Racine` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | la clé `racine-smtp-auth` |
| Minimum interval between emails | laisser 60 secondes |

8. **Save**.
9. **Authentication**, **Rate Limits** : la limite d'emails passe à 30 par heure avec un SMTP personnel. La laisser à 30 pendant la bêta (Resend gratuit plafonne à 100 par jour pour tout le projet).

### 8d. Modèles en français
10. **Authentication**, **Emails**, onglet **Templates** : pour **Confirm signup**, **Change email address**, **Reset password**, **Magic link**, **Invite user**, **Reauthentication**, coller l'objet et le corps préparés par Claude, **Save** à chaque fois. Garder tel quel le lien `{{ .ConfirmationURL }}` (ou le code `{{ .Token }}`) des modèles.

### 8e. Test
11. Sur `https://app.mondomaine.fr`, s'inscrire par email avec une adresse jamais utilisée (par exemple un alias Gmail `prenom+test1@gmail.com`). L'email de confirmation doit venir de `bonjour@mondomaine.fr`, en français, et son lien ramener sur `https://app.mondomaine.fr` (si le lien mène à `localhost`, l'étape 9 n'est pas faite : la faire, puis refaire ce test).
12. Créer un compte élève de moins de 15 ans avec, comme email du parent, une **autre** adresse que celle du compte Resend : l'email d'accord doit arriver (avant le domaine, Resend n'écrivait qu'à l'adresse de son titulaire). Le lien ouvre `https://app.mondomaine.fr/accord/...`.
13. Dans Gmail, sur l'email reçu : **⋮**, **Afficher l'original** : lignes **SPF : PASS**, **DKIM : PASS**, **DMARC : PASS**.

**Contrôle de fin :** les deux emails reçus, hors indésirables, les trois PASS.

**Erreurs fréquentes :**
- « Error sending confirmation email » à l'inscription : mot de passe SMTP faux, ou adresse d'expéditeur hors du domaine vérifié ; lire **Logs**, **Auth** dans Supabase ;
- l'email d'accord ne part pas et l'application dit « L'email n'a pas pu partir » : lire **Edge Functions**, `accord-parental`, **Logs** (le détail de Resend y est écrit) ; souvent `RESEND_FROM` mal formé (il faut `Nom <adresse>`) ;
- email arrivé dans les indésirables : normal les premiers jours d'un domaine neuf ; vérifier le DMARC, tester sur `mail-tester.com` ;
- « rate limit exceeded » pendant les essais : attendre une heure, ou monter un moment la limite de 8c.

---

## 11. Étape 9 : URL de Supabase Auth et de Google, écran Google en production (points 6 et 7)

**Sous la main :** la vitrine en ligne avec sa politique de confidentialité (étape 7), l'accès à la console Google Cloud du projet qui porte la connexion Google, 30 minutes.

### 9a. Supabase Auth
1. Supabase, **Authentication**, **URL Configuration**.
2. **Site URL** : `https://app.mondomaine.fr`. **Save**.
3. **Redirect URLs**, **Add URL**, une par une :
   - `https://app.mondomaine.fr/**`
   - garder `http://localhost:5173/**` (travail en local) ;
   - **supprimer** les adresses `http://192.168...` laissées par d'anciens essais sur téléphone (`GUIDE.md` §2).
4. **Save**.

### 9b. Google Cloud
5. `console.cloud.google.com`, en haut, le sélecteur de projet : choisir le projet de la connexion Google de Racine.
6. Menu **Google Auth Platform** (ancien nom : « API et services », « Écran de consentement OAuth »).
7. **Branding** :

| Champ | Valeur |
|---|---|
| App name | `Racine` |
| User support email | adresse de Gauthier |
| App logo | **vide** si D10 = (a) |
| Application home page | `https://www.mondomaine.fr` |
| Application privacy policy link | `https://www.mondomaine.fr/confidentialite` |
| Application terms of service link | vide pendant la bêta (ou la page si Claude l'a écrite) |
| Authorized domains | `mondomaine.fr` ; garder `supabase.co` s'il y est déjà (le retour passe par `<ref>.supabase.co`) |
| Developer contact information | adresse de Gauthier |

   **Save**.
8. **Data Access** : vérifier que seuls `openid`, `.../auth/userinfo.email` et `.../auth/userinfo.profile` sont listés (c'est ce que demande le code). Aucun autre.
9. **Clients**, ouvrir le client « Web » existant :
   - **Authorized JavaScript origins** : **Add URI**, `https://app.mondomaine.fr` (sans effet nuisible, utile plus tard) ;
   - **Authorized redirect URIs** : **ne rien changer**. L'adresse `https://<ref>.supabase.co/auth/v1/callback` doit rester : c'est Supabase qui reçoit la réponse de Google, puis renvoie vers l'application.
   - **Save**.
10. **Audience** : Publishing status « Testing », bouton **Publish app**, **Confirm**. L'état devient « In production ».

**Contrôle de fin :** sur `https://app.mondomaine.fr`, en navigation privée, **Continuer avec Google** avec un compte Google qui n'était **pas** dans la liste des testeurs : la connexion aboutit sur `/bienvenue`. L'écran de Google affiche « continuer vers `<ref>.supabase.co` » : attendu sans logo ni domaine Supabase personnalisé (point incertain n° 3).

**Erreurs fréquentes :**
- retour sur `http://localhost:5173` après Google : Site URL pas enregistrée, ou `https://app.mondomaine.fr/**` absent des Redirect URLs ;
- « Erreur 400 : redirect_uri_mismatch » : l'adresse de rappel Supabase a été modifiée ou supprimée au point 9 ; la remettre telle qu'indiquée dans Supabase (**Authentication**, **Sign In / Providers**, **Google**, champ « Callback URL ») ;
- « Accès bloqué : l'application n'a pas été validée » : un champ d'application d'API sensible a été ajouté ; revenir à `openid`, `email`, `profile` ;
- Google refuse **Publish app** : un champ obligatoire de Branding manque (lien de confidentialité qui ne s'ouvre pas, par exemple).

---

## 12. Étape 10 : Search Console et sitemap (point 9)

**Sous la main :** propriété validée (étape 7), 15 minutes.

1. `search.google.com/search-console`, choisir la propriété `mondomaine.fr`.
2. Menu **Sitemaps**, champ « Ajouter un sitemap » : `https://www.mondomaine.fr/sitemap.xml`, **Envoyer**.
3. Menu **Inspection de l'URL**, coller `https://www.mondomaine.fr/`, **Entrée**, puis **Demander une indexation**.
4. Vérifier que `https://app.mondomaine.fr/robots.txt` affiche bien `Disallow: /`.

**Contrôle de fin :** le sitemap passe à « Opération effectuée » (de quelques heures à quelques jours). La page d'accueil apparaît dans Google sous une à deux semaines : rien à faire pendant ce temps.

**Erreurs fréquentes :** « Impossible de récupérer le sitemap » : l'adresse renvoie une erreur 404 (fichier absent de `site/`, ou site non republié) ; l'ouvrir dans le navigateur pour voir.

---

## 13. Étape 11 : secret du Cron, ménage (point 11)

**Claude** écrit la migration `0049` par le skill `migration` : `verifier_secret_cron` compare l'**empreinte SHA-256** du secret reçu et celle du secret du coffre (fonction `sha256` intégrée à Postgres, sans extension), au lieu de comparer les deux textes directement (`0028`, ligne 83). Comparer deux empreintes ne renseigne plus un attaquant, caractère par caractère, sur la longueur du début juste. Tests du `18_photo_prof_secret_cron.sql` rejoués sous PGlite (`npm run test:sql`).

**Gauthier** :
1. Supabase, **SQL Editor**, **New query**, coller le fichier `0049` entier, **Run**.
2. Coller la requête de contrôle que donne Claude, **Run** : elle doit rendre `true`.

**Contrôle de fin :** contrôle à `true` ; dimanche suivant, le rapport hebdomadaire part (ou Claude lit les journaux de `rapport-hebdo` : statut 200, pas 401).

---

## 14. Étape 12 : vérification finale sur trois appareils (point 12)

**Sous la main :** un ordinateur, le téléphone Android, une tablette (ou un iPad), deux adresses email neuves, 45 minutes. Claude coche avec Gauthier, puis note le résultat dans `TESTS_MANUELS.md`.

| # | Vérification | Ordinateur | Téléphone | Tablette |
|---|---|---|---|---|
| 1 | `https://www.mondomaine.fr` s'ouvre, cadenas fermé, bouton vers l'application | | | |
| 2 | `https://app.mondomaine.fr/travail` rechargé ne donne pas d'erreur 404 | | | |
| 3 | Inscription par email, email de confirmation reçu, lien qui revient sur l'application | | | |
| 4 | Connexion Google (navigateur, pas l'application Android) | | | |
| 5 | Compte de moins de 15 ans : email d'accord reçu par le parent, accord donné | | | |
| 6 | Test d'entrée, un exercice corrigé, une carte mentale, sans erreur rouge (`SyncErrorBanner`) | | | |
| 7 | Hors ligne puis en ligne : le contenu revient sans attente (cache) | | | |
| 8 | Lien d'un email de rappel (`/rappels/...`) et du rapport (`/rapport/...`) | | | |
| 9 | Pages confidentialité, mentions légales, suppression de compte | | | |
| 10 | Pas de défilement horizontal, boutons au pouce, clavier qui ne cache pas le champ | | | |
| 11 | Suppression du compte de test (Profil, mot SUPPRIMER) | | | |

Puis : supprimer les comptes de test restants (**Authentication**, **Users**).

---

## 15. Étape 13 : l'application Android sur Google Play (point 8)

Le plus long, en plusieurs séances, et **14 jours de test fermé obligatoires** pour un compte personnel neuf. À démarrer dès que le web marche (étape 12).

### 13a. Code (Claude, une ou deux sessions)

| Travail | Fichiers | Remarque |
|---|---|---|
| Identifiant définitif (D6) | `capacitor.config.ts` (`appId`), `android/app/build.gradle` (`namespace`, `applicationId`), dossier Java `android/app/src/main/java/fr/racine/app/` déplacé, `android/app/src/main/res/values/strings.xml` (`package_name`, `custom_url_scheme`) | l'application installée par câble devient une autre application : désinstaller l'ancienne sur le téléphone |
| Numéros de version | `android/app/build.gradle` (`versionCode`, `versionName`) | `versionCode` augmente de 1 à **chaque** envoi à Google Play |
| Icônes et écran de démarrage | générés depuis `public/brand/` (outil `@capacitor/assets`) | |
| Connexion Google native | extension Capacitor de connexion Google, puis `signInWithIdToken` de Supabase ; le bouton web n'est plus montré dans l'application | règle « jamais de bouton inerte » |
| Retours des emails vers l'application | adresses de retour fondées sur `https://app.mondomaine.fr` et non sur l'origine de la vue web (`supabaseRepository.ts`, lignes 486, 524, 546, 1102 : `window.location.origin` vaut `https://localhost` dans l'application) | peut ajouter `VITE_APP_URL`, à reporter dans Netlify (étape 6) |
| Liens qui rouvrent l'application | filtre d'intention `autoVerify` sur `https://app.mondomaine.fr` dans `AndroidManifest.xml`, et `public/.well-known/assetlinks.json` (empreinte SHA-256 de la clé de signature de Google Play, connue après le premier envoi) | |
| Notifications serveur (si D9 = a) | Firebase, table des jetons (migration), envoi dans `rappel-revision` | sinon : mise à jour suivante |
| Fiche du store | textes (titre, description courte de 80 caractères, description longue), captures téléphone et tablette (outil `npm run planche` adapté), image de présentation 1024 x 500 | Claude rédige, G valide |

### 13b. Clients Google pour la connexion native (Gauthier, 15 minutes)
1. Google Cloud, **Google Auth Platform**, **Clients**, **Create client**, type **Android**, Package name `fr.mondomaine.app`, empreinte **SHA-1** de la clé de débogage (Claude la lit avec `gradlew signingReport`). **Create**.
2. Après le premier envoi à Google Play (13d) : Play Console, **Test et publication**, **Intégrité de l'application**, onglet **Signature d'application**, copier le **SHA-1** et le **SHA-256** de la « clé de signature d'application ». Créer un second client Android avec ce SHA-1 ; donner le SHA-256 à Claude (pour `assetlinks.json`).
3. Supabase, **Authentication**, **Sign In / Providers**, **Google** : champ des identifiants de client autorisés, ajouter les identifiants des clients (le Web d'abord, puis les Android si l'extension l'exige ; Claude précise). **Save**.

### 13c. Clé de signature et paquet (Gauthier avec Claude, 30 minutes)
4. Android Studio, **File**, **Open**, le dossier `Math_Edu_Application/android`.
5. **Settings**, **Build, Execution, Deployment**, **Build Tools**, **Gradle**, **Gradle JDK** : choisir le **JDK 21** (`C:/Program Files/Microsoft/jdk-21...`). Le Java 25 livré avec Android Studio fait échouer Gradle 8.14 (`.claude/rules/app.md`).
6. Claude lance avant : `npm run build` puis `npx cap sync android`.
7. **Build**, **Generate Signed App Bundle or APK**, **Android App Bundle**, **Next**.
8. **Create new...** : Key store path **hors du dépôt** (par exemple un dossier `Documents/cles-racine/racine-upload.jks`), deux mots de passe, Alias `upload`, Validity 25 ans au moins, First and Last Name. **OK**, **Next**, variante **release**, **Create**.
9. **Ranger le fichier `.jks` et les deux mots de passe** dans le gestionnaire de mots de passe et sur une sauvegarde. Perdus, il faut demander une réinitialisation à Google (possible grâce à la signature par Google Play, mais lente).

**Contrôle :** `android/app/release/app-release.aab` existe ; `git status` ne montre ni `.jks` ni `.aab`.

### 13d. Créer l'application dans la console (Gauthier, 1 h)
10. Play Console, **Créer une application** : nom `Racine`, langue par défaut **Français (France)**, **Application**, **Gratuite**, cocher les déclarations, **Créer**.
11. **Tableau de bord**, section « Configurer votre application », une tâche après l'autre :
    - **Règles de confidentialité** : `https://www.mondomaine.fr/confidentialite` ;
    - **Accès à l'application** : « Tout ou partie des fonctionnalités sont soumises à restriction », ajouter un compte de test (email et mot de passe d'un compte élève déjà confirmé, profil complété, créé par Authentication, **Add user**, « Auto Confirm User ») ;
    - **Annonces** : non ;
    - **Classification du contenu** : catégorie éducation, répondre au questionnaire (pas de violence ; **messagerie entre utilisateurs : oui**, le suivi à trois) ;
    - **Public cible et contenu** : tranches d'âge à cocher avec Claude (8 à 15 ans pour la bêta du CE2 à la 3e) ; dès qu'une tranche sous 13 ans est cochée, le **règlement Familles** de Google s'applique (point incertain n° 6) ;
    - **Sécurité des données** : Claude prépare les réponses (données collectées, chiffrées en transit, suppression possible, lien `https://www.mondomaine.fr/suppression-compte`) ;
    - applications gouvernementales, fonctionnalités financières, santé, actualités : non.
12. **Présence sur le Play Store**, **Fiche principale** : textes et images de 13a, icône 512 x 512.
13. **Test et publication**, **Tests**, **Test interne** : **Créer une release**, accepter la **signature d'application par Google Play**, déposer le `.aab`, notes de version, **Suivant**, **Enregistrer et publier**. Onglet **Testeurs** : liste avec l'adresse de Gauthier, copier le lien d'inscription, l'ouvrir sur le téléphone, installer.

**Contrôle :** l'application installée depuis le Play Store s'ouvre, connexion Google native comprise (après 13b, point 2).

### 13e. Test fermé de 14 jours, puis production
14. **Tests**, **Test fermé**, **Créer un canal** (ou utiliser « Alpha ») : release avec le même `.aab` (ou un `versionCode` supérieur), liste de **12 testeurs au moins** (comptes Google : familles de la bêta, proches), envoyer à chacun le lien d'inscription. Google relit la release (quelques heures à quelques jours).
15. Les 12 testeurs doivent rester inscrits **14 jours d'affilée**. Les relancer pour qu'ils ouvrent l'application.
16. **Tableau de bord**, **Demander l'accès à la production** : questionnaire sur le test (qui a testé, ce qui a changé). Réponse de Google : quelques jours.
17. **Production**, **Créer une release**, `.aab` avec `versionCode` supérieur, pays : France (plus Belgique, Suisse, Luxembourg si voulu), **Envoyer pour examen**.

**Erreurs fréquentes :**
- « Le code de version 1 a déjà été utilisé » : augmenter `versionCode` (Claude) et refaire 13c ;
- « Votre paquet est signé en mode débogage » : la variante **release** n'a pas été choisie au point 8 ;
- connexion Google native en erreur « 10 » ou « DEVELOPER_ERROR » : SHA-1 ou nom de paquet du client Android faux, ou client de la clé Google Play manquant (13b, point 2) ;
- release refusée pour le règlement Familles : lire le motif dans la boîte de réception de la console, Claude propose la correction.

---

## 16. Étape 14 : iOS (plus tard)

Compte Apple Developer (environ 99 $ par an, à peser contre le budget de 500 €), compilation en ligne faute de Mac (Codemagic ou équivalent), règles Apple pour les applications de mineurs à revérifier, connexion « Sign in with Apple » probablement exigée dès qu'on propose Google. À replanifier après la sortie Android.

---

## 17. Où Claude intervient, et ce qui se commite

| Moment | Claude fait | Se commite ? |
|---|---|---|
| Étape 1 | lignes de `DECISIONS.md`, valeurs réelles dans ce guide | oui (`pilotage/`) |
| Étape 2 | `.gitignore` fusionné, `android/.gitignore`, `.nvmrc`, `engines`, `netlify.toml`, `public/robots.txt`, `site/` entier (vitrine, confidentialité, mentions légales, suppression de compte, `sitemap.xml`), adresse du domaine dans `SubscriptionPage.tsx` et `ParentPage.tsx`, copie du workflow du ping, ligne de `TESTS_MANUELS.md` | oui, un commit par sujet |
| Étape 2 | modèles d'emails en français | non (`_travail/`, collés dans Supabase) |
| Étape 5 | extraction de l'historique, recherche de secrets, envoi de `main` et `en-ligne`, retrait de `Math Education` du suivi de Jarvis | dépôt neuf ; dans Jarvis, `.gitignore` seulement |
| Chaque mise en ligne | fusion de `main` dans `en-ligne` à la demande de Gauthier | oui |
| Étape 6, en cas d'échec de construction | correction (casse d'un import, `package-lock.json`) | oui |
| Étape 11 | migration `0049` et ses tests | oui ; collée par Gauthier dans le SQL Editor |
| Étape 13 | identifiant, versions, icônes, connexion native, liens qui rouvrent l'application, `assetlinks.json`, textes du store | oui ; **jamais** le `.jks`, ses mots de passe, un `.aab`, ni un fichier `client_secret*.json` |
| Fin du bloc | `ETAT.md` (« déployé », adresses, secrets posés), `CLAUDE.md` §2, `FEUILLE_DE_ROUTE.md`, `.claude/rules/app.md` (pièges réglés : Netlify, emails sans domaine) | oui |

**Jamais dans un commit ni dans ce guide :** `SUPABASE_SERVICE_ROLE_KEY`, les clés Resend, le fichier `.jks` et ses mots de passe, le compte de test donné à Google, `client_secret*.json`, le compte de service Firebase.

---

## 18. Ordre conseillé et séances

Ordre imposé par les dépendances : décisions, puis compte Google Play (la vérification tourne pendant tout le reste), domaine, dépôt, Netlify, DNS en une fois, emails, URL et Google, Search Console, Cron, vérification finale, Android.

### Avant la première séance
- Décisions D1 à D12 (30 minutes, par message ou en début de séance si D1 est déjà tranchée).
- Claude fait l'étape 2 en autonomie ; Gauthier relit la vitrine et les textes légaux.

### Séance 1, 4 h : le site en ligne avec de vrais emails

| Heure | Quoi | Étape |
|---|---|---|
| 0:00 | Compte Google Play, vérification d'identité lancée | 3 |
| 0:20 | Achat du domaine, clic dans l'email de vérification | 4 |
| 0:40 | Dépôt GitHub, envoi par Claude, secrets du ping, ping vert | 5 |
| 1:20 | Deux sites Netlify, construits sur leurs adresses `netlify.app` | 6 |
| 2:00 | Valeurs Netlify, Resend, Search Console, puis toute la zone DNS OVH | 7a, 7b |
| 2:45 | Pause : propagation | |
| 3:00 | Validations (Search Console, Resend, HTTPS Netlify) | 7c |
| 3:15 | Clés Resend, secrets des fonctions, SMTP, URL de Supabase Auth | 8a à 8c, 9a |
| 3:45 | Premier test : inscription par email et email d'accord | 8e |

Si la propagation traîne, faire 9a et les modèles d'emails (8d) pendant l'attente ; le test 8e glisse en séance 2.

**Fin de séance 1 :** points 1 à 6 faits, ping posé (10), application et vitrine en HTTPS, emails réels.

### Séance 2, environ 2 h 30
Modèles d'emails (8d), Google (9b), Search Console (10), migration du Cron (11), vérification finale sur trois appareils (12). **Fin : le web est prêt pour la bêta** (points 1 à 7 et 9 à 12).

### Séances 3 à 5, plus 14 jours
Android : Claude code (13a) entre deux séances ; séance 3 : clients Google, clé, paquet, création de l'application et test interne (13b à 13d) ; séance 4 : test fermé lancé avec les familles de la bêta (13e) ; 14 jours plus tard, séance 5 : demande de production, puis release.

### Puis
La bêta fermée (5 à 10 élèves) peut commencer **dès la fin de la séance 2** sur le web, et les mêmes familles servent de testeurs Android. Date à replanifier à ce moment-là, comme prévu.
