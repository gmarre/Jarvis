# Sprint en cours : B1, application installable (PWA)

> Ouvert le 25 octobre 2026. Bloc B (mobile), après la clôture du bloc A. Plafond de ce fichier : 6 Ko ; à la clôture, le skill `cloture-sprint` le résume dans `pilotage/archive/sprints.md` et ouvre le suivant (B2, TWA sur Google Play, ou C0 selon la feuille de route). Règles de l'application : `.claude/rules/app.md`.

**But :** l'application s'installe sur l'écran d'accueil (icône, plein écran) et fonctionne hors ligne pour ce qui est déjà en cache ; notifications web préparées (rappels), sans notification nocturne.

## Reste à faire

- [ ] Arbitrage d'ouverture (question ci-dessous) ; plan présenté à Gauthier avant de coder.
- [ ] Manifeste, icônes 192 et 512 px (logo `Math_Edu_Application/logos/`, variantes `public/brand/`).
- [ ] Service worker : cache du code et du contenu publié ; jamais de réponse de correction en cache.
- [ ] Notifications web par Edge Function (rappels), coupées la nuit (garde-fou CNIL pour les mineurs) ; règle « jamais de bouton inerte » : l'option ne s'affiche que si le navigateur la permet.
- [ ] Tests, lint, build, `test:e2e` ; test manuel d'installation à ajouter dans `TESTS_MANUELS.md`.

## Questions ouvertes pour Gauthier

1. **Déploiement avancé ou non.** Une PWA s'installe sur un téléphone seulement depuis un site en HTTPS. Mais `localhost` compte comme sûr pour le navigateur : on peut coder et tester la PWA (installation sur ordinateur, service worker, notifications) en local, sans rien déployer. *Recommandation :* tout faire en local maintenant ; l'installation sur téléphone et les notifications réelles se vérifient au bloc D, une fois le domaine et Netlify en place. Le déploiement reste en dernier, comme tu l'as voulu.

## Blocages

Aucun.
