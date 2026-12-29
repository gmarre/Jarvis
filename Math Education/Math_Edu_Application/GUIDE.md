# Guide de l'application MATH EDUCATION

> Manuel de travail sur le code. Destiné à Gauthier et Marius.
>
> **Où en est le projet et ce qui reste à faire : `../pilotage/`** (`ETAT.md`,
> `SPRINT.md`, `FEUILLE_DE_ROUTE.md`, `DECISIONS.md`). Règles et pièges de
> l'application : `../.claude/rules/app.md`. Contexte produit : `../CLAUDE.md`.
> Les paragraphes d'état de ce guide datent du début d'octobre 2026.
>
> Ce guide-ci répond à une seule question : comment travailler sur ce code.

---

## 1. Ce que c'est

L'application web MATH EDUCATION, nom de produit **Racine**. C'est une
**application** (comptes, base de données, logique métier), pas un site vitrine.

**Où en est le projet, en une phrase.** Les 13 écrans fonctionnent, adossés au
vrai contenu de Marius, le moteur est couvert par 176 tests, et Supabase est
entièrement branché (authentification Google et email, base Postgres, politiques
RLS). Manquent les emails, le contenu en base, le déploiement et l'espace parent.
État à jour : `../pilotage/ETAT.md`.

**Les briques en place :**

| Brique | Rôle | Statut |
|--------|------|--------|
| React 18 | Construire les écrans | En place |
| Vite 5 | Serveur de dev rapide, build de production | En place |
| TypeScript | Typage (moins de bugs, autocomplétion) | En place |
| Tailwind CSS 3 | Mise en forme sans écrire de CSS | En place |
| react-router 6 | Naviguer entre les écrans, avec gardes de rôle | En place, 13 routes |
| KaTeX | Rendu des formules mathématiques | En place |
| react-flow | Visualisation du DAG de compétences | En place |
| Markmap | Rendu des cartes mentales | En place |
| **Supabase** | Base de données, comptes, sécurité (RLS) | **Branché et validé** |
| Vitest | Tests du moteur et du repository | En place, 176 tests |
| Docker | Postgres jetable pour tester le schéma SQL | Utilisé par `npm run test:sql` |

---

## 2. Prise en main (5 minutes)

### Prérequis

- **Node.js ≥ 18.18** aujourd'hui (version épinglée dans `.nvmrc`).
  **Attention :** `supabase-js` exige un WebSocket natif, donc Node 22 minimum,
  pour tout script Node. Le script `supabase/tests/integration.mjs` a été écrit
  en `fetch` pur pour contourner, mais le script de seed du sprint 3 butera
  dessus. Montée en Node 24 prévue, marche à suivre dans `../pilotage/archive/ROADMAP.md` §7.
- **Docker** si vous voulez lancer `npm run test:sql`. Inutile sinon.

### Première fois

```bash
npm install
```

### Lancer l'application

```bash
npm run dev
```

Puis **http://localhost:5173**. La page se recharge à chaque modification.
`Ctrl + C` pour arrêter.

### Se connecter

**Avec un projet Supabase configuré** (`.env.local` renseigné) : bouton
« Continuer avec Google », ou inscription et connexion par email et mot de passe.
Un compte créé par Google passe d'abord par `/bienvenue`, qui réclame le niveau
scolaire et la date de naissance. Sans eux, on ne peut ni bâtir un parcours, ni
appliquer la règle des 15 ans, puisque Google ne fournit que l'identité.

**Sans clés** : l'application bascule en mode démonstration, et un encart
apparaît en bas de l'écran de connexion avec un compte élève déjà diagnostiqué
(Léa, 4e) et un compte professeur. Cet encart est **invisible** dès que les clés
sont présentes, il n'a rien à faire devant un vrai utilisateur.

Le rôle décide de l'espace : élève, professeur ou parent. Chacun est cloisonné,
personne ne peut ouvrir l'espace d'un autre en tapant l'URL.

### Tester sur un vrai téléphone, sans rien déployer

Le téléphone ouvre l'application servie par l'ordinateur, sur le Wi-Fi de la
maison. Rien ne sort sur Internet.

1. **Même Wi-Fi.** L'ordinateur et le téléphone sont sur le même réseau (pas le
   réseau « invité » de la box, qui isole les appareils).
2. **Lancer le serveur ouvert au réseau local**, dans le dossier
   `Math_Edu_Application` :
   ```bash
   npm run dev -- --host
   ```
   Vite affiche deux adresses. Garder celle de la ligne **Network**, par exemple
   `http://192.168.1.23:5173`. Le nombre change selon la box.
3. **Pare-feu Windows.** Au premier lancement, Windows demande si Node.js peut
   communiquer sur le réseau : cocher **Réseaux privés**, puis **Autoriser**. Si
   la fenêtre a été refusée par erreur : Paramètres Windows > Confidentialité et
   sécurité > Sécurité Windows > Pare-feu > Autoriser une application > Node.js,
   cocher la colonne « Privé ».
4. **Sur le téléphone**, taper l'adresse **Network** dans le navigateur, avec
   `http://` et le `:5173`.
5. **Se connecter par email et mot de passe.** Google ne marche pas encore
   depuis le téléphone : Supabase ne renvoie qu'aux adresses qu'il connaît, et
   `192.168.x.x` n'en fait pas partie. Pour l'ajouter le temps des tests :
   tableau de bord Supabase > Authentication > URL Configuration > Redirect URLs
   > Add URL, coller `http://192.168.1.23:5173/**` (avec votre adresse), Save.
   À retirer après les tests.
6. **Mode démonstration** (sans toucher à la vraie base) : lancer plutôt
   `VITE_USE_MOCK=true npm run dev -- --host` depuis Git Bash. Les comptes de
   démonstration apparaissent sous le formulaire de connexion.

Ce qui demande du HTTPS ne marche pas sur l'adresse `http://192.168.x.x` : pour
l'instant seulement `crypto.randomUUID`, déjà contourné (`src/lib/id.ts`). Le
jour où l'application installable (PWA) ou la caméra seront testées, ajouter un
certificat local avec le plugin `@vitejs/plugin-basic-ssl`.

**Ce qu'on regarde sur le téléphone :** aucun défilement horizontal, des boutons
assez grands pour le pouce, le clavier qui ne masque pas le champ en cours de
saisie, la barre du bas au-dessus de la barre système (iPhone), le retour à
l'application après un passage dans une autre.

### Poste de développement sur le VPS

Depuis le 28 décembre 2026, on peut aussi développer sur un serveur privé, avec
l'utilisateur Linux `racine` (sans sudo). Installation et règles :
`../pilotage/Racine_Installation_dev_VPS.md`. **Rien n'y est mis en ligne.**
L'application Android s'y compile aussi (voir plus bas).

**Un seul poste à la fois.** Avant de quitter une machine : commit et push. En
arrivant sur l'autre : `git pull`. `_travail/` et `.env.local` ne passent pas par
git : ils se copient à la main (`scp`).

**Se connecter** (Tailscale actif), puis ouvrir ou retrouver la session Claude
Code, qui survit à une coupure réseau :

```bash
ssh racine@noam-vps
tmux new -A -s racine
cd "$HOME/Jarvis/Math Education"
claude
```

`Ctrl + B` puis `D` quitte tmux sans rien arrêter.

**Serveur de développement**, dans sa propre session tmux :

```bash
tmux new -A -s racine-dev
cd "$HOME/Jarvis/Math Education/Math_Edu_Application"
npm run dev -- --host 0.0.0.0 --port 5173 --strictPort
```

Pour l'arrêter : `tmux kill-session -t racine-dev`. Avec `--host 0.0.0.0`, seul le
pare-feu du serveur protège l'adresse publique : le lancer quand on s'en sert, pas
en permanence.

- **Depuis le PC** : `ssh -N -L 5173:localhost:5173 racine@noam-vps` dans
  PowerShell (la fenêtre reste ouverte), puis `http://localhost:5173`.
- **Depuis le téléphone**, Tailscale actif : `http://noam-vps:5173`. L'adresse est
  admise par `server.allowedHosts` (`vite.config.ts`) et par les Redirect URLs de
  Supabase, donc la connexion Google marche.

| Port | Usage |
|---|---|
| 5173 | serveur de développement |
| 4173 | `npm run preview` |
| 9323 | rapport Playwright |
| 5199, 5288 | `npm run test:e2e` et `npm run ecrans`, sur `localhost`, le temps des tests |

**Python** : `PYTHONIOENCODING=utf-8 .venv/bin/python scripts/...`, depuis
`Math Education`.

**Application Android.** Elle se compile sur le serveur (JDK 21 et SDK dans le
compte), **jamais entre 01:30 et 03:00, heure de Paris** : l'autre projet du
serveur se construit à ce moment-là, et Gradle refuse de démarrer dès 01:15.

```bash
cd "$HOME/Jarvis/Math Education/Math_Edu_Application"
npm run build && npx cap sync android
(cd android && ./gradlew assembleDebug)
mkdir -p ~/apk && cp android/app/build/outputs/apk/debug/app-debug.apk ~/apk/racine-debug.apk
```

Puis sur le PC, dans PowerShell, téléphone branché et débogage USB activé :

```powershell
scp racine@noam-vps:apk/racine-debug.apk "$env:USERPROFILE\Downloads\"
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r "$env:USERPROFILE\Downloads\racine-debug.apk"
```

`INSTALL_FAILED_UPDATE_INCOMPATIBLE` : l'APK n'est pas signé par la même clé de
débogage que l'application du téléphone. Clés, versions et réglages de Gradle :
`../pilotage/Racine_Installation_dev_VPS.md`, RAC-08.

**Sauvegarde.** `_travail/` et les fichiers Android partent chiffrés, chaque nuit à
04:30, vers un bucket OVH. Mise en service, contrôle et restauration :
`../pilotage/Racine_Installation_dev_VPS.md`, RAC-09.

**Piège, Chromium de Playwright** : après une montée de version,
`npx playwright install chromium` échoue avec une erreur 403, car Google refuse
l'IPv6 de ce serveur et Playwright l'essaie quand même. Forcer l'IPv4 :

```bash
cat > /tmp/ipv4.cjs <<'FIN'
const dns = require('node:dns')
const lookup = dns.promises.lookup.bind(dns.promises)
dns.promises.lookup = async (hote, o = {}) =>
  o.family === 6 ? [] : lookup(hote, { ...o, family: 4 })
FIN
NODE_OPTIONS="--require /tmp/ipv4.cjs" npx playwright install chromium
```

---

## 3. Les commandes disponibles

| Commande | Ce qu'elle fait | Quand |
|----------|-----------------|-------|
| `npm run dev` | Serveur de développement (port 5173) | Au quotidien |
| `npm test` | Tests unitaires du moteur et du repository | Avant de committer |
| `npm run test:watch` | Relance les tests à chaque sauvegarde | Pendant qu'on code le moteur |
| `npm run test:sql` | Rejoue **toutes** les migrations et les politiques RLS dans un Postgres jetable (PGlite, en WebAssembly : ni Docker ni installation, marche dans le terminal de VS Code). `bash supabase/tests/run.sh` fait la même chose avec Docker | Après toute modif de `supabase/migrations/` |
| `python ../scripts/publier.py --apply` | Publie le contenu (Git) dans la base Supabase, après validation, en une transaction | Après chaque étape de contenu commitée |
| `npm run check:supabase` | Vérifie que le projet Supabase réel répond et que les tables sont là | En cas de doute sur la base |
| `npm run check:db` | Triggers, RLS, escalade de privilège et capacité, contre le **vrai** projet | Après une migration appliquée |
| `npm run build` | Vérifie les types puis fabrique `dist/` | Avant de déployer |
| `npm run preview` | Sert le build de production | Tester le build final |
| `npm run lint` | ESLint, **zéro warning toléré** | Avant de committer |
| `npm run format` | Prettier | Quand le code est mal indenté |

**Avant tout commit : `npm test && npm run lint && npm run build`.** Les trois
doivent passer. Le zéro warning est volontaire.

### Les quatre niveaux de vérification

Du plus isolé au plus réel. Comprendre ce que chacun prouve évite de croire qu'on
a testé quelque chose qu'on n'a pas testé.

1. `npm test` : le moteur en isolation. Ne touche **pas** à Supabase.
2. `npm run test:sql` : le schéma et les politiques, dans Docker. Prouve que le
   SQL est correct, pas qu'il est appliqué.
3. `npm run check:supabase` : le projet réel est réveillé et les tables sont là.
4. `npm run check:db` : crée de vrais comptes, joue les scénarios, puis nettoie.
   C'est le seul qui prouve que les triggers et les politiques fonctionnent.
   Nécessite `SUPABASE_SERVICE_ROLE_KEY`.

**Aucun des quatre ne teste l'interface.** Les parcours navigateur restent à
dérouler à la main, la liste est dans `../pilotage/TESTS_MANUELS.md` (Playwright couvre 8 parcours depuis le 21 octobre 2026).

---

## 4. La structure des fichiers

```
Math_Edu_Application/
│
├── index.html            ← Point d'entrée HTML. Charge src/main.tsx.
├── package.json          ← Dépendances et commandes npm.
├── vite.config.ts        ← Vite : port, alias @/..., tests, découpage des chunks.
├── tailwind.config.js    ← Jetons de couleur de la marque.
├── .env.local            ← VOS clés (IGNORÉ par Git, ne part jamais en ligne).
│
├── supabase/
│   ├── migrations/       ← LE SCHÉMA. Un fichier par changement, numéroté.
│   └── tests/            ← Harnais SQL rejouable (run-pglite.mjs, run.sh, integration.mjs).
│
└── src/
    │
    ├── main.tsx          ← Démarre React, le routeur et le SessionProvider.
    ├── App.tsx           ← Les routes et les gardes d'accès.
    ├── index.css         ← Styles globaux (Tailwind, KaTeX, markmap).
    │
    ├── pages/            ← Un fichier = un écran = une URL.
    │   ├── LoginPage            /connexion            public
    │   ├── WelcomePage          /bienvenue            complétion après Google
    │   ├── PlacementTestPage    /test                 élève
    │   ├── WorkspacePage        /travail              élève, plan du jour
    │   ├── PathPage             /parcours             élève, graphe et chemin
    │   ├── ExercisePage         /exercice/:skillId    élève
    │   ├── MindmapListPage      /cartes               élève
    │   ├── MindmapPage          /cartes/:id           élève
    │   ├── SchedulePage         /cours                élève, réservation
    │   ├── TeacherSchedulePage  /prof/cours           professeur
    │   ├── ParentPage           /parent               parent
    │   ├── SubscriptionPage     /abonnement           connecté
    │   └── ProfilePage          /profil               connecté
    │
    ├── components/
    │   ├── ui/                     Design system : Button, Card, Badge, Field...
    │   ├── layout/AppShell         Navigation (rail desktop, barre du bas mobile)
    │   ├── layout/SyncErrorBanner  Avertit quand une écriture a échoué
    │   ├── dag/                    DagGraph (react-flow), DagPath, SkillDetailPanel
    │   ├── exercise/AnswerInput    Saisie selon le type d'exercice
    │   └── mindmap/MindmapView     Rendu Markmap
    │
    ├── lib/              ← LE MOTEUR. Pur, sans React, testé.
    │   ├── dag.ts               Progression : déblocage, maîtrise, redescente
    │   ├── placement.ts         Test de positionnement adaptatif
    │   ├── exercise.ts          Correction d'une réponse
    │   ├── age.ts               Âge et seuil de consentement parental
    │   ├── id.ts                Identifiants, avec repli hors contexte sécurisé
    │   ├── redirect.ts          Nettoyage des destinations de redirection
    │   ├── format.ts            Dates, durées, euros, niveaux scolaires
    │   ├── mindmapTree.ts       Markdown hiérarchique → arbre Markmap
    │   ├── supabase.ts          Client Supabase
    │   └── *.test.ts            Les tests de ce moteur
    │
    ├── state/
    │   ├── SessionProvider      Session, progression, réservations, erreurs d'écriture
    │   ├── session.ts           Contrat et hooks useSession
    │   ├── usePlan.ts           Le plan du jour (dérivé du DAG)
    │   └── useBookings.ts       Réservations et créneaux enrichis
    │
    ├── data/             ← LA COUTURE. Tout l'état élève passe par là.
    │   ├── repository.ts           L'interface, une mutation par intention
    │   ├── supabaseRepository.ts   L'implémentation réelle
    │   ├── mockRepository.ts       L'implémentation factice (localStorage)
    │   └── index.ts                Choisit le repository actif
    │
    ├── content/          ← Le contenu pédagogique de Marius (3 JSON) et son index.
    ├── mocks/mockData.ts ← La seule source de données inventées.
    └── types/            ← content.ts (contenu) et domain.ts (état élève).
```

### Les principes à retenir

- **Le moteur est dans `lib/`, il est pur, il est testé.** Aucun composant React
  dedans, aucune dépendance au navigateur. C'est ce qui permettra de le déplacer
  côté serveur au sprint 3 sans le réécrire.
- **Aucun composant ne contient de donnée en dur.** Tout passe par `data/` ou
  `content/`.
- **`data/repository.ts` expose une mutation par intention, jamais une
  sauvegarde en bloc.** L'ancienne version réécrivait toute la session à chaque
  changement d'état : tenable contre `localStorage`, intenable contre Postgres où
  une seule réponse d'exercice aurait réécrit les 38 lignes de progression.
- **Le repository actif est choisi automatiquement** dans `data/index.ts` :
  Supabase dès que les clés sont là, le mock sinon. `VITE_USE_MOCK=true` force le
  mock malgré des clés valides, pour faire une démonstration sans toucher aux
  vraies données.
- Le raccourci `@/` pointe vers `src/`. Exemple : `import { skills } from '@/content'`.

---

## 5. Le backend Supabase

### Les clés

Dans `.env.local`, ignoré par Git. Modèle dans `.env.example`.

| Variable | Rôle | Envoyée au navigateur |
|----------|------|------------------------|
| `VITE_SUPABASE_URL` | URL du projet | oui, publique |
| `VITE_SUPABASE_ANON_KEY` | Clé publishable (ex « anon »), protégée par les RLS | oui, publique |
| `VITE_USE_MOCK` | `true` force les données factices | oui |
| `SUPABASE_SERVICE_ROLE_KEY` | Clé secrète, scripts locaux uniquement | **non, jamais** |

Où les trouver : **Project Settings → API**. La publishable key va dans
`VITE_SUPABASE_ANON_KEY`, la `service_role` (appelée « secret key » dans la
nouvelle interface) dans `SUPABASE_SERVICE_ROLE_KEY`.

### Mémo administrateur

- **Confirmation d'email obligatoire** : Authentication > Sign In / Providers >
  Email > activer **Confirm email**, Save. Sans domaine, le SMTP par défaut de
  Supabase n'envoie que quelques emails par heure : suffisant pour tester.
- **Créer un compte déjà confirmé** (test, dépannage) : Authentication > Users >
  Add user > Create new user, saisir email et mot de passe, cocher **Auto
  Confirm User**. Le profil est créé élève : il complète ensuite `/bienvenue`.
- **Accord parental (Edge Function `accord-parental`)** : il faut la migration
  0011 appliquée, la fonction déployée avec `verify_jwt: false` (le parent n'a
  pas de compte), et ces secrets dans Edge Functions > Secrets :
  - `RESEND_API_KEY` : clé d'un compte Resend gratuit (resend.com > API Keys).
    Sans domaine vérifié, Resend n'écrit **qu'à l'adresse du titulaire** du
    compte : pour tester, mettre cette adresse comme email du parent ;
  - `APP_URL` : `http://localhost:5173` en développement (adresse de base des
    liens envoyés au parent) ;
  - `RESEND_FROM` : facultatif, `Racine <onboarding@resend.dev>` par défaut.
  Sans `RESEND_API_KEY`, l'application dit que l'envoi n'est pas configuré :
  rien ne part, rien n'est faussement annoncé.

### Le schéma

Il vit dans `supabase/migrations/`, un fichier par changement, numéroté. Chaque
fichier explique ce qu'il fait et pourquoi. Pour l'appliquer : Supabase → **SQL
Editor** → New query → coller → Run. Les fichiers sont rejouables, les relancer
par erreur ne casse rien.

**Règle absolue : ne jamais modifier une migration déjà appliquée.** On en crée
une nouvelle. Sinon la base et le dépôt divergent, et plus personne ne sait ce
qui tourne réellement.

### ⚠ Cinq pièges à connaître

**1. Les variables d'environnement au déploiement.** `.env.local` ne part jamais
sur Git ni en ligne. Au moment de déployer, il faut recopier chaque variable
`VITE_*` dans les Variables d'environnement de l'hébergeur. C'est le bug n°1 :
tout marche en local, rien ne marche en ligne.

**2. Le préfixe `VITE_` n'est pas cosmétique.** Tout ce qui le porte est embarqué
dans le JavaScript envoyé au navigateur. La clé `service_role` contourne toutes
les politiques RLS : dans le bundle, elle donnerait à n'importe quel visiteur un
accès total en lecture et en écriture.

**3. Les politiques RLS qui se lisent entre elles partent en récursion
infinie**, avec une erreur illisible. C'est la première cause de perte de temps
sur Supabase. Toutes les jointures d'autorisation sont donc isolées dans des
fonctions `security definer` (`est_prof_de`, `est_parent_de`, `role_actuel`,
`peut_lire_eleve`, `nb_places_prises`). Faire pareil pour toute nouvelle règle.

**4. Une règle qui doit valoir pour tout le monde doit être `security
definer`.** Deux bugs de production sont venus de là : un trigger qui lisait une
table sous les droits de l'élève ne voyait rien, et une vue qui comptait des
lignes filtrées par le RLS du lecteur donnait un total faux. Si une fonction doit
voir la vérité indépendamment de qui appelle, elle est `security definer`.

**5. Le tier gratuit met un projet en pause après une semaine d'inactivité**,
puis finit par le supprimer. Un projet a déjà été perdu comme ça. Le workflow
`.github/workflows/supabase-keepalive.yml` fait une requête hebdomadaire et
alerte par email si le projet ne répond plus.

---

## 6. Comment ajouter quelque chose

### Ajouter une page

1. Créer `src/pages/MaPage.tsx`, composant React exporté par défaut.
2. La déclarer dans **`src/App.tsx`** (et non `main.tsx`), chargée à la demande
   si elle embarque une grosse dépendance :
   ```tsx
   const MaPage = lazy(() => import('@/pages/MaPage'))
   ```
3. Ajouter la route avec la garde qui convient :
   ```tsx
   <Route
     path="/ma-page"
     element={
       <RequireAuth roles={ELEVE}>
         <MaPage />
       </RequireAuth>
     }
   />
   ```
   `roles` est optionnel : sans lui, la page est ouverte à tout compte connecté.
   `RequireAuth` redirige aussi vers `/bienvenue` tant que le profil est
   incomplet.
4. Si la page doit apparaître dans la navigation, l'ajouter au bon tableau de
   `src/components/layout/AppShell.tsx` (`STUDENT_NAV`, `TEACHER_NAV`,
   `PARENT_NAV`).

### Toucher au schéma de la base

1. **Créer un nouveau fichier** `supabase/migrations/000N_ce_que_ca_fait.sql`.
   Ne jamais modifier un fichier déjà appliqué.
2. Le rendre rejouable : `create table if not exists`, `create or replace
   function`, et `drop policy if exists` avant chaque `create policy`.
3. Écrire en tête du fichier **ce qu'il corrige et pourquoi**. Les quatre
   migrations existantes sont le modèle à suivre.
4. Ajouter les assertions correspondantes dans `supabase/tests/`, **sous
   `set role authenticated` avec un JWT**, jamais en propriétaire de table.
5. `npm run test:sql`, puis appliquer dans le SQL Editor, puis `npm run check:db`.

### Ajouter une écriture en base

Passer par `data/repository.ts` : ajouter une méthode à l'interface, l'implémenter
dans **les deux** repositories (Supabase et mock), et ajouter son test de contrat
dans `data/mockRepository.test.ts`. Le provider appelle la mutation et met l'état
local à jour, jamais l'inverse.

### Ajouter un composant réutilisable

Regarder d'abord dans `src/components/ui/` : le design system existe (Button,
Card, Badge, Field, Notice, EmptyState, Progress, Avatar, Toggle...). N'en créer
un nouveau que si rien ne colle.

### Toucher au moteur

Toute modification de `lib/dag.ts`, `lib/placement.ts` ou `lib/exercise.ts`
**s'accompagne d'un test**. Ces trois fichiers décident de ce qu'un élève voit et
de ce qui est compté juste : une régression silencieuse y coûte très cher.
Lancer `npm run test:watch` pendant qu'on y travaille.

### Ajouter un style

Classes Tailwind directement dans le JSX. Les couleurs sont des jetons de la
marque (`text-ink`, `bg-accent`, `border-line`...), définis dans
`tailwind.config.js`. **Ne jamais écrire une couleur en dur.**

---

## 7. Règles de travail

- **Une fonctionnalité = une session Claude Code = un commit.**
- **Jamais de clé sur Git.** Vérifier avec `git status` qu'aucun `.env.local`
  n'apparaît avant de committer.
- **`npm test && npm run lint && npm run build` avant de committer.**
- **Jamais de bouton inerte.** Un bouton non branché ne s'affiche pas : mieux
  vaut absent que mort.
- **Jamais de texte mensonger.** Ne pas annoncer à l'écran ce que le code ne fait
  pas, par exemple « un email a été envoyé » alors que rien n'en envoie.
- **Jamais de correction silencieuse.** Une écriture qui échoue est dite à
  l'utilisateur, via `SyncErrorBanner` : un élève qui a travaillé pour rien doit
  l'apprendre.
- **Toute assertion SQL tourne sous le contexte d'un vrai utilisateur.** Le
  propriétaire de table contourne le RLS, donc un test qui s'exécute en
  propriétaire ne teste rien. Deux bugs sont passés par cet angle mort.
- **Le contenu pédagogique reste du JSON versionné.** Cette app le consomme, elle
  ne le modifie pas. Git reste la source de vérité, même après le seed en base.
- **Fin de sprint : skill `cloture-sprint`** (met `../pilotage/` à jour). C'est ce qui permet de reprendre
  après une interruption.

---

## 8. Prochaines étapes

**Historique (début octobre 2026), ne plus suivre** : la suite à jour est dans
**`../pilotage/FEUILLE_DE_ROUTE.md`**. Résumé d'époque :

1. **Sprint 2b** : Node 24, domaine, Resend, consentement parental enfin
   obtenable. C'est le blocage réglementaire n°1.
2. **Sprint 3** : contenu en base et correction côté serveur (faits le 4 octobre
   2026) ; restent la progression écrite côté serveur et TanStack Query.
3. **Sprint 4** : dépôt dédié, Netlify, domaine, PWA, landing et politique de
   confidentialité.
4. **Sprint 5** : espace parent réel.
5. **Sprint 6** : Playwright et `/security-review`, avant le premier élève.

**Côté contenu (Marius) :** la relecture humaine des 69 exercices, puis les
exercices des **15 compétences qui n'en ont aucun**. Le code sait les contourner
sans casser, mais elles dégradent la précision du diagnostic.
