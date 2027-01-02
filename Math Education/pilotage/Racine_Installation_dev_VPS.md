# Racine : poste de développement sur le VPS

Version 1.3 du 29/12/2026 (RAC-08, Android compilé sur le serveur ; RAC-09, sauvegarde de nuit ; v1.1 du 20/12/2026 : serveur réel : VPS-3, plafond de RAM ramené à 4 Go). Destinataires : Claude Code de MATH EDUCATION (Racine), et Gauthier pour les étapes marquées ✋. À ranger dans `pilotage/` du dépôt Jarvis.

---

## 0. Ce qu'on fait, et ce qu'on ne fait pas

**On fait** : déplacer le **poste de développement** de Racine (dépôt, Claude Code, tests, serveur Vite de développement) sur un serveur Linux, pour travailler depuis le PC ou le téléphone, avec des sessions Claude Code qui survivent à une coupure réseau.

**On ne fait pas** :

- **Aucune mise en ligne.** Le site des élèves ne sera **jamais** servi par ce serveur. La mise en ligne (bloc D) se fera plus tard chez un hébergeur de site statique (Netlify, Cloudflare Pages ou Vercel), à décider à ce moment-là.
- **Rien ne change côté Supabase.** Base, comptes, fonctions, cron et migrations restent chez Supabase, avec les mêmes règles qu'aujourd'hui (CLAUDE.md §3). Le workflow GitHub `supabase-keepalive` reste tel quel.
- **Pas d'installation par câble depuis le serveur.** L'application Android s'y compile (RAC-08), mais le téléphone se branche au PC.
- **Pas de nouvel outil** (Docker, Supabase en local, base de données) sans accord de Gauthier.

---

## 1. Le serveur en bref

- VPS OVH à Strasbourg, Ubuntu 24.04 LTS, 6 vCores, 12 Go de RAM, disque NVMe de 100 Go (le projet hôte utilise aussi un second disque à part).
- Nom sur le réseau privé Tailscale : **`noam-vps`**. Ce nom est celui de la machine, il ne concerne pas Racine.
- **Serveur partagé** avec un autre projet personnel, installé sous un autre utilisateur Linux. Racine n'a pas à le connaître ni à le lire : le projet reste étanche, comme l'exige CLAUDE.md.
- **Aucun port ouvert sur Internet.** Le serveur n'est joignable que par Tailscale, depuis le PC et le téléphone de Gauthier.
- Racine vit sous l'utilisateur Linux **`racine`**, **sans droits d'administration**. Ses ressources sont plafonnées (4 Go de RAM, priorité processeur réduite) pour ne pas ralentir l'autre projet.

---

## 2. Qui fait quoi

| Qui | Quoi |
|---|---|
| **Gauthier ✋** | RAC-01 (création du compte, seule étape avec sudo), ajout de la clé GitHub (RAC-03), copie des secrets (RAC-04), dépendances système de Playwright (RAC-05), réglages Supabase Auth si besoin (RAC-06), clé de débogage (RAC-08), bucket OVH et clés de sauvegarde (RAC-09). |
| **Claude Code de Racine**, connecté en `racine` | RAC-02 à RAC-09. |

### Règles pour Claude Code sur ce serveur

1. **Jamais de `sudo`**, jamais de mot de passe d'administration. Si une commande l'exige, l'écrire pour Gauthier et s'arrêter.
2. **Rester chez soi** : ne rien lire ni écrire hors de `/home/racine` et de `/tmp`. Ne pas explorer `/srv`, `/etc`, `/home` des autres utilisateurs, les services ou les processus des autres.
3. **Ne jamais toucher** au pare-feu, à Tailscale, à Caddy, à systemd, ni à la configuration du système. Seule exception : le minuteur du compte `racine` (`systemctl --user`, RAC-09).
4. **Ports** : seulement 5173 (Vite), 4173 (`vite preview`) et 9323 (rapport Playwright). Le temps des tests seulement, et en écoute sur `localhost` uniquement : 5199 (`npm run test:e2e`) et 5288 (`npm run ecrans`). Les ports 8000, 8080 et 8081 sont pris par l'autre projet.
5. **Secrets** : mêmes règles que sur le PC (CLAUDE.md §3). `.env.local` en droits 600, jamais affiché (ni `cat`, ni `echo`, ni dans un log), jamais commité.
6. **Un seul poste de travail à la fois** : avant de quitter une machine, commit et push ; en arrivant sur l'autre, `git pull`.

---

## 3. Avant de commencer

- ✋ Gauthier confirme que le serveur est prêt : Tailscale actif, pare-feu en place, connexion SSH par clé.
- ✋ **Sur le PC**, dans `Math Education` :
  - `git status` est propre et tout est poussé (`git push`) ;
  - `git status --ignored --short` liste les fichiers **non suivis par git**. Repérer ceux qui sont utiles et qu'il faudra copier à la main (RAC-04). Au minimum `Math_Edu_Application/.env.local`. Vérifier aussi `_travail/` et `.claude/settings.local.json`. Ne pas copier `node_modules/`, `dist/`, les sorties de build Android, ni les rapports de tests ;
  - noter la version de Node (`node --version`), l'identité git (`git config user.name` et `git config user.email`) et les serveurs MCP utilisés par Claude Code (`claude mcp list`).

---

## 4. Tâches

### RAC-01 Compte `racine` ✋ (Gauthier, depuis le compte administrateur, une commande à la fois)

```bash
sudo adduser --disabled-password --gecos "" racine
sudo mkdir -p /home/racine/.ssh
sudo cp ~/.ssh/authorized_keys /home/racine/.ssh/          # même clé que le PC
sudo chown -R racine:racine /home/racine/.ssh
sudo chmod 700 /home/racine/.ssh
sudo chmod 600 /home/racine/.ssh/authorized_keys
sudo chmod 750 /home/racine
sudo systemctl set-property user-$(id -u racine).slice MemoryMax=4G CPUWeight=50
```

Puis, depuis le PC : `ssh racine@noam-vps`.

**Acceptation** : la connexion fonctionne ; `groups` (en `racine`) n'affiche que `racine` ; `sudo -v` est refusé.

### RAC-02 Outils, dans le compte `racine` (sans sudo)

1. **Node.js** : même version majeure que sur le PC, avec **nvm** installé dans le compte. Suivre l'installeur officiel (github.com/nvm-sh/nvm), puis :
   ```bash
   nvm install <version du PC>
   nvm alias default <version du PC>
   ```
2. **Python** (seulement si `scripts/` en a besoin, voir `GUIDE.md` et `README.md`) : **uv** installé dans le compte (`curl -LsSf https://astral.sh/uv/install.sh | sh`), environnement virtuel propre au projet. Jamais de `pip install` dans le Python du système.
3. **Identité git**, la même que sur le PC :
   ```bash
   git config --global user.name "<nom du PC>"
   git config --global user.email "<e-mail du PC>"
   ```
4. **Claude Code**, installeur natif dans le compte :
   ```bash
   curl -fsSL https://claude.ai/install.sh | bash
   ```
   Première connexion avec le compte de Gauthier (lien à ouvrir dans le navigateur du PC).

`git` et `tmux` sont déjà installés sur le serveur.

**Piège connu du serveur** : Google refuse les connexions IPv6 de ce VPS (« service not available in your location »). Le serveur est réglé pour préférer l'IPv4, ce qui suffit en général. Si un téléchargement depuis un service Google échoue quand même avec une erreur 403, relancer la commande ou forcer l'IPv4 (`curl -4`).

Si une commande d'installation ne correspond plus à la documentation officielle de l'outil, suivre la documentation officielle et le noter dans le compte rendu.

**Acceptation** : `node --version` (même version majeure que le PC), `npm --version`, `claude --version`.

### RAC-03 Clé GitHub et clone

Une **clé de déploiement** propre au serveur, qui ne donne accès **qu'au dépôt Jarvis** :

```bash
ssh-keygen -t ed25519 -C "racine-vps" -f ~/.ssh/id_ed25519_jarvis -N ""
cat ~/.ssh/id_ed25519_jarvis.pub
```

✋ Gauthier : GitHub, dépôt `gmarre/Jarvis`, Settings, Deploy keys, **Add deploy key**. Coller la clé publique et cocher **Allow write access**. La clé n'a pas de phrase de passe : c'est acceptable parce qu'elle ne vaut que pour ce dépôt et que Gauthier peut la révoquer à tout moment.

Fichier `~/.ssh/config` (droits 600) :

```
Host github-jarvis
    HostName github.com
    User git
    IdentityFile ~/.ssh/id_ed25519_jarvis
    IdentitiesOnly yes
```

```bash
git clone git@github-jarvis:gmarre/Jarvis.git ~/Jarvis
```

**Attention** : le dossier du projet contient un espace (`Math Education`). Toujours mettre les chemins entre guillemets.

**Acceptation** : dépôt cloné ; `git fetch` fonctionne.

### RAC-04 Secrets et fichiers non suivis ✋ (Gauthier)

Les secrets ne passent **jamais** par une conversation ni par git. Copie directe du PC vers le serveur, par Tailscale, depuis PowerShell :

```powershell
cd "<dossier du dépôt sur le PC>\Math Education\Math_Edu_Application"
scp .env.local racine@noam-vps:~/env.local.tmp
```

Puis, sur le serveur, en `racine` :

```bash
mv ~/env.local.tmp "$HOME/Jarvis/Math Education/Math_Edu_Application/.env.local"
chmod 600 "$HOME/Jarvis/Math Education/Math_Edu_Application/.env.local"
```

Même méthode (`scp -r` pour un dossier, dépôt dans `~`, puis `mv`) pour les autres fichiers utiles repérés au §3.

**Serveurs MCP de Claude Code** : reprendre ceux du PC (liste du §3), avec `claude mcp add` en `racine`. Les jetons sont saisis par Gauthier dans le terminal ; ils restent dans la configuration de Claude Code du compte `racine`, jamais dans le dépôt. Les règles d'usage ne changent pas : `deploy_edge_function`, `get_edge_function` et `execute_sql` en lecture seulement, jamais `apply_migration`.

**Acceptation** : `ls -l` montre `.env.local` en `-rw-------` ; Claude Code voit les mêmes serveurs MCP que sur le PC.

### RAC-05 Installation et tests

```bash
cd "$HOME/Jarvis/Math Education/Math_Edu_Application"
npm ci
npm test && npm run lint && npm run build
npx playwright install chromium
npx playwright install-deps --dry-run chromium
```

La dernière commande **n'installe rien** : elle affiche la commande `apt` des bibliothèques système dont Chromium a besoin. ✋ Gauthier la lance avec `sudo` depuis le compte administrateur. Ensuite :

```bash
npm run test:e2e
```

`npm run test:sql` : lire d'abord ce que demande la commande (`GUIDE.md`). Si elle exige Docker ou un Supabase local, **ne rien installer** et le signaler à Gauthier.

**Acceptation** : `npm test`, `npm run lint` (zéro avertissement), `npm run build` et `npm run test:e2e` verts sur le serveur.

### RAC-06 Serveur de développement et accès

Lancer le serveur Vite dans tmux :

```bash
tmux new -s racine-dev
cd "$HOME/Jarvis/Math Education/Math_Edu_Application"
npm run dev -- --host 0.0.0.0 --port 5173
```

**Depuis le PC (méthode recommandée)** : un tunnel SSH, qui rend le serveur de dev disponible sur `localhost` comme avant.

```powershell
ssh -N -L 5173:localhost:5173 racine@noam-vps
```

Puis ouvrir `http://localhost:5173`. Tout se comporte comme sur le PC : mêmes URL de redirection Supabase, même contexte sécurisé du navigateur. VS Code Remote-SSH fait ce transfert de port tout seul.

**Depuis le téléphone** : `http://noam-vps:5173`, Tailscale actif.

- Si Vite affiche « Blocked request. This host is not allowed », ajouter `noam-vps` à `server.allowedHosts` dans `vite.config.ts`, dans un commit à part. Autre solution : utiliser l'adresse Tailscale du serveur (100.x.y.z).
- ✋ Si la connexion à un compte redirige vers une URL refusée, ajouter `http://noam-vps:5173/**` aux Redirect URLs de Supabase Auth (et à la configuration Google, si la connexion Google est concernée).
- Certaines fonctions du navigateur (service worker, presse-papiers) exigent HTTPS ou `localhost`. Si l'une d'elles échoue sur le téléphone, c'est la cause : tester ce point depuis le PC par le tunnel.

**Acceptation** : l'application de dev s'ouvre depuis le PC (tunnel) et depuis le téléphone ; connexion d'un compte de test réussie.

### RAC-07 Travail courant et documentation

1. **Claude Code dans tmux**, ouvert **dans `Math Education`** pour que `CLAUDE.md` et `.claude/rules/` se chargent :
   ```bash
   tmux new -s racine
   cd "$HOME/Jarvis/Math Education"
   claude
   ```
   Se rattacher après une coupure : `tmux attach -t racine`.
2. **Documentation** :
   - dans `Math_Edu_Application/GUIDE.md`, une section « Poste de développement sur le VPS » : connexion, tunnel, ports, tmux, règle du poste unique ;
   - une ligne datée dans `pilotage/DECISIONS.md` : « Développement possible sur le VPS (utilisateur `racine`, sans mise en ligne ; Android reste sur le PC) » (Android : remplacé par RAC-08) ;
   - **rien dans `CLAUDE.md`** au-delà d'une ligne qui renvoie à `GUIDE.md` (plafond de 10 Ko).

**Acceptation** : une session Claude Code complète menée sur le serveur (une tâche du sprint en cours), commit poussé depuis le serveur, puis `git pull` réussi sur le PC.

---

### RAC-08 Android compilé sur le VPS (ajouté le 29/12/2026)

Décision de Gauthier : l'application Android se compile sur le serveur, plus sur le PC. Le PC ne sert plus qu'à l'installation par câble.

**Installé dans le compte, sans sudo** (versions alignées sur `android/variables.gradle` et `android/build.gradle`) :

| Outil | Version | Emplacement |
|---|---|---|
| JDK Temurin | 21 (archive Adoptium, somme de contrôle vérifiée) | `~/.local/opt/jdk-21` |
| SDK Android | command-line tools, `platforms;android-36`, `build-tools;35.0.0` | `~/Android/Sdk` |
| Gradle | 8.14.3, par le wrapper du dépôt | `~/.gradle` |

- `JAVA_HOME`, `ANDROID_HOME` et le `PATH` sont posés dans `~/.bashrc`.
- **Mémoire** : `~/.gradle/gradle.properties` (hors du dépôt, il prime sur celui du projet) limite Gradle à 2 Go (`org.gradle.jvmargs=-Xmx2g`), deux tâches à la fois, sans démon résident. Il force aussi l'IPv4 (piège Google du RAC-02).
- **Horaires** : jamais de compilation pendant la construction de nuit de l'autre projet, de 01:30 à 03:00, heure de Paris. `~/.gradle/init.gradle` la refuse dès 01:15.

**Fichiers hors de git** (droits 600, jamais affichés, jamais commités) :

| Fichier | Emplacement | Origine |
|---|---|---|
| `google-services.json` | `android/app/` | copié du PC |
| `config.xml` | `android/app/src/main/res/xml/` | régénéré par `npx cap sync android` |
| `debug.keystore` ✋ | `~/.android/` | à copier du PC, voir plus bas |
| clé de publication (`.jks`) et ses mots de passe | hors du dépôt | n'existe pas encore, créée au bloc D (`GUIDE_DEPLOIEMENT.md`, 13c) |

**✋ Clé de débogage** : Android refuse de mettre à jour une application signée par une autre clé. Celle du téléphone est signée par la clé de débogage du PC (`%USERPROFILE%\.android\debug.keystore`). La copier sur le serveur, sinon il faut désinstaller l'application avant d'installer un APK du serveur.

**Compiler et installer** : `Math_Edu_Application/GUIDE.md` §2. `assembleRelease` attend la clé de publication.

**Mesures du 29/12/2026** : première compilation en 3 min 22 s, 1,8 Go de mémoire au plus, 2,6 Go de disque en tout (dont 1,4 Go de cache Gradle), APK de 11 Mo.

**Acceptation** : `assembleDebug` réussit sur le serveur ; l'APK s'installe sur le téléphone par-dessus l'application existante ; aucun de ces fichiers dans git.

---

### RAC-09 Sauvegarde de nuit (ajoutée le 29/12/2026)

`_travail/` et les fichiers Android ne sont pas dans git : sans sauvegarde, le serveur est leur seule copie.

- **Contenu** : `_travail/`, `debug.keystore`, `google-services.json`, `config.xml`. Pas `.env.local` ni la clé Firebase, qui vivent dans le gestionnaire de mots de passe de Gauthier.
- **Quand** : chaque nuit à 04:30, heure de Paris, après la construction de nuit de l'autre projet. Minuteur systemd **du compte** (`~/.config/systemd/user/`), pas du système.
- **Où** : bucket OVH `racine-backup`, avec un utilisateur S3 réservé à Racine, jamais celui de l'autre projet.
- **Comment** : une archive complète par nuit (307 Mo le 29/12), chiffrée par rclone avant l'envoi. 30 jours gardés, soit environ 9 Go. Le ménage ne se fait qu'après un envoi vérifié.
- **Code** : `scripts/sauvegarde_vps/`. rclone est dans `~/.local/bin`, sa configuration dans `~/.config/rclone/rclone.conf` (droits 600).

**✋ Gauthier, une seule fois**

1. Console OVHcloud, projet Public Cloud, **Object Storage**, onglet **Utilisateurs**, **Créer un utilisateur** (`racine-backup`). Copier la clé d'accès et la clé secrète dans le gestionnaire de mots de passe.
2. Onglet **Conteneurs**, **Créer un conteneur d'objets** : **API compatible S3**, nom `racine-backup`, **1-AZ**, région **Gravelines (GRA)** pour ne pas dépendre de Strasbourg où est le serveur, versioning et Object Lock désactivés, utilisateur `racine-backup`.
3. Inventer une phrase de passe d'au moins 20 caractères et la ranger dans le gestionnaire de mots de passe. **Perdue, les sauvegardes sont illisibles.**
4. En `racine`, dans un terminal : `bash "$HOME/Jarvis/Math Education/scripts/sauvegarde_vps/configurer.sh"`.
5. Depuis le compte administrateur : `sudo loginctl enable-linger racine`. Sans cela, le minuteur ne tourne que lorsque `racine` est connecté.

**Mise en service** (Claude) : première sauvegarde, `tester`, puis `systemctl --user enable --now racine-sauvegarde.timer`.

**Au quotidien**, avec `scripts/sauvegarde_vps/sauvegarde.sh` : `lister`, `tester` (restaure à part et compare), `restaurer DOSSIER [ARCHIVE]` (n'écrase jamais rien), `alerte` (une ligne si rien n'a réussi depuis 36 h). Journal : `journalctl --user -u racine-sauvegarde`.

**Acceptation** : une sauvegarde partie seule à 04:30 ; une restauration depuis le bucket identique au serveur.

---

## 5. Retour arrière

**Le PC n'est plus le poste de secours.** Tout se reconstruit à partir de :

| Quoi | Où |
|---|---|
| Code, contenu, pilotage | GitHub, à condition d'avoir poussé. **Pousser souvent.** |
| Comptes, progression, contenu publié | Supabase |
| `_travail/` et fichiers Android | sauvegarde de nuit (RAC-09) |
| `.env.local`, clé Firebase, `client_secret`, clés S3, phrase de passe de la sauvegarde | gestionnaire de mots de passe de Gauthier |

**Reconstruire un poste**, sur un serveur neuf ou un PC sous Linux : RAC-02 à RAC-05, puis `configurer.sh` et `sauvegarde.sh restaurer DOSSIER` (RAC-09), et remettre les fichiers à leur place. On perd au plus une journée de `_travail/`.

**Ne pas vider le PC** avant la première restauration réussie depuis le bucket. Y garder ensuite la clé SSH (`.ssh`) et `adb`.

---

## 6. Liste de contrôle (fin d'installation)

Contrôlée le 2 janvier 2027. Reste à voir : RAC-07 (une vraie tâche menée depuis le serveur) et RAC-09 (une sauvegarde partie seule à 04:30).

- [x] `racine` sans sudo, plafonné à 4 Go de RAM.
- [x] Clé de déploiement limitée au dépôt Jarvis.
- [x] `.env.local` en 600, absent de git, jamais affiché.
- [x] Aucun port public ; dev joignable seulement par Tailscale ou par le tunnel.
- [x] Tests, lint, build et e2e verts sur le serveur.
- [x] Android compilé sur le serveur, jamais de 01:30 à 03:00 (heure de Paris) ; aucune mise en ligne depuis le serveur.
- [x] Sauvegarde de nuit active, restauration depuis le bucket vérifiée.
- [x] `GUIDE.md` et `pilotage/DECISIONS.md` à jour.
