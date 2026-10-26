# Feuille de route, du sprint en cours jusqu'à la bêta

> Mise à jour le 26 octobre 2026 (clôture de C2). Ordre validé par Gauthier : **bloc A (contenu, clos), puis B (mobile, B1 clos), puis C (application), puis D (sprint final)**. Sprints courts numérotés A1, A2… ; un sprint dure environ 2 semaines à 4 h par semaine. Le sprint en cours est détaillé dans `SPRINT.md` ; ce fichier ne garde que ce qui reste à faire.

---

## Bloc A : contenu (le « mathématique pur »)

Chaque étape suit le circuit du skill `etape-contenu`. Le DAG v1 (`skills_dag.json`, 414 compétences, niveaux souvent faux) ne sert que de mémoire : chaque étape repart du programme officiel (`_travail/programmes/5eme.txt`, `3eme-4eme.txt`), avec les mêmes lettres de domaine que le v1 quand elles correspondent.

Bloc A clos le 25 octobre 2026 (CP à 3e). Reprises éventuelles après la recette de Marius (`RECETTE.md`), par le même circuit.

**Arbitrages à reconduire à chaque étape :** algorithmique et programmation (Scratch) hors évaluation, sauf un nœud de lecture si le programme l'impose ; seuil de maîtrise `{3, 4}` ; 6 exercices par compétence.

---

## Bloc B : application mobile

**Décidé le 25 octobre 2026 :** l'application mobile est l'application React actuelle emballée par Capacitor (un seul code pour le site, Android et iOS). B1 a validé le confort sur deux téléphones Android et ajouté les notifications programmées sur le téléphone. Le reste se fait avec le bloc D, car les stores exigent une politique de confidentialité en ligne et le site déployé (liens des emails) :
- connexion Google native (Google refuse la connexion dans une vue web intégrée) puis `signInWithIdToken` de Supabase ;
- notifications envoyées par le serveur (Firebase Cloud Messaging, gratuit ; Apple pour iOS), avec le Cron des rappels ;
- liens qui rouvrent l'application (consentement, rappels), icônes et écran de démarrage, identifiant définitif (remplace `fr.racine.app`) ;
- Google Play (25 $ une fois) ; iOS ensuite (environ 99 €/an, compilation en ligne faute de Mac), règles Apple pour les apps de mineurs à revérifier.

---

## Bloc C : application

**C3 (en cours, voir `SPRINT.md`)** : page « Séance » en temps réel (Supabase Realtime, table `seance_etat`) ; bilan mensuel (dans l'application d'abord, par email après le bloc D) ; photo du profil professeur (stockage Supabase) ; Cron des rappels (`supabase/cron/rappels.sql`, `pg_cron`, `CRON_SECRET`), avec Gauthier.

**C4, test d'entrée par domaine** (demande de Gauthier du 26 octobre 2026, règles dans `DECISIONS.md`) : réécrire `lib/placement.ts`. Classe et date de naissance confirmées au début du test ; une question obligatoire par domaine qui a du contenu près de la classe de l'élève (11 domaines) ; par domaine, deux questions au plus : la classe d'en dessous, puis sa classe si c'est juste, ou deux classes en dessous sur le même chemin du graphe si c'est faux ; jamais plus bas ; tout ce qui est en dessous du dernier succès, et sous la compétence ratée, est supposé acquis (niveau 4). Pause et reprise possibles (une vingtaine de questions). Garder la règle serveur (`enregistrer_positionnement` n'accepte que les compétences réussies pendant le test et leurs prérequis), en vérifiant qu'elle couvre « supposé acquis sous la compétence ratée ». Tests du moteur sur les 9 classes, e2e, test manuel. Les erreurs ensuite pendant les exercices déclenchent la recherche de la lacune dans le graphe (déjà en place, `lib/dag.ts`).


---

## Bloc D : sprint final, déploiement et référencement, puis bêta

**Gauthier connaît mal le sujet** : produire un **guide pas à pas**, avec chaque clic, chaque écran et chaque valeur à saisir, et le dérouler avec lui.
1. dépôt GitHub privé dédié `math-education`, avec accès pour Marius ;
2. achat du domaine (OVH, environ 12 €/an, nom à choisir avec Gauthier) ;
3. Netlify relié au dépôt, avec les variables `VITE_*` recopiées **avant** le premier build, et `NODE_VERSION=20` (react-router 7) ;
4. DNS du domaine vers Netlify, puis HTTPS ;
5. Resend avec le domaine vérifié (SPF, DKIM), branché comme SMTP de Supabase Auth et utilisé par les Edge Functions d'emails ;
6. URL de redirection de Supabase Auth et de Google OAuth sur le domaine ;
7. passage de l'écran Google en Production (exige la politique de confidentialité) ;
8. application mobile publiée (bloc B, reste à faire listé plus haut) : Google Play d'abord, iOS ensuite ;
9. **référencement** : landing statique séparée sur la racine du domaine (Astro ou HTML), application sur `/app`, politique de confidentialité, mentions légales, `sitemap.xml`, Google Search Console. Ne pas migrer la SPA pour le SEO ;
10. Supabase Pro (pas de mise en pause, protection contre les mots de passe compromis), ou ping hebdomadaire actif (`supabase-keepalive.yml`) ;
11. secret du Cron comparé en temps constant (mineur, relevé par la revue de sécurité du sprint 6) ;
12. vérification finale sur téléphone, tablette et ordinateur.

**Puis la bêta fermée** : 5 à 10 élèves, date à replanifier à ce moment.

---

## En parallèle, côté Gauthier (sans code)

- Valider les 8 hypothèses du business plan (`Management de Projet/Business_plan.md`, §9).
- Une seule séance pour les tests manuels (`TESTS_MANUELS.md`).
- Recette du contenu par Marius dans `/recette`, au fil des publications.

---

## Plus tard

- **Lycée** (seconde, première et terminale spécialité, programmes déjà extraits dans `_travail/programmes/`) : domaines H (géométrie analytique), I (trigonométrie), J (fonctions), M (suites), N (analyse), O (espace et vecteurs), K et L. **À ne pas commencer avant que le collège soit fini et testé par de vrais élèves.**
- **Version « classe »** pour les professeurs de mathématiques (niveau de chaque élève, forces et faiblesses, devoirs personnalisés). Vente aux établissements par le **GAR** et contraintes RGPD fortes. C'est un autre produit : rien avant que l'offre élève fonctionne.
- Rien de l'« itération 2 » (paiement, classe entière) avant de vrais élèves. Pas de paiement tant que la progression n'est pas entièrement côté serveur.

## Risques à garder en tête

- **Effet tunnel :** mieux vaut le collège excellent que le lycée bâclé.
- **Accessibilité :** le texte alternatif d'une figure ne donne pas la réponse, donc un élève aveugle ne peut pas faire les exercices à figure. À traiter avec Marius.
- **RGPD et mineurs :** consentement avant 15 ans, export et suppression faits ; hébergement UE.
- **Poids du bundle** (148 ko gzippés au premier chargement) ; cache du contenu en `localStorage` (environ 5 Mo), à passer sur IndexedDB au-delà de quelques milliers d'exercices : **le seuil approche** (2 002 exercices, 478 super exercices).
