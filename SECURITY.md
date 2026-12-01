# Politique de sécurité

Repère n'a ni compte, ni serveur applicatif, ni donnée personnelle transmise : l'application lit des fichiers publics et garde deux réglages sur l'appareil (voir `CLAUDE.md`, invariants 1 et 2). Une faille reste possible, et elle compte d'autant plus que l'application affiche des informations civiques.

## Versions suivies

| Version | Suivie |
|---|---|
| `main` (bêta Île-de-France, application 0.1.0) | oui |
| `app_repere_v18_*.html` (ère mono-fichier, avant le 23/09/2026) | non |

## Signaler une vulnérabilité

**N'ouvrez pas d'issue publique.** Deux voies, au choix :

1. Le signalement privé de GitHub : onglet **Security** du dépôt, puis **Report a vulnerability**.
2. Un courriel à **repere0@protonmail.com**, objet commençant par `[SÉCURITÉ]`.

Indiquez la version ou le commit, les étapes pour reproduire, et l'effet constaté. N'envoyez aucune donnée personnelle d'un tiers.

## Délais

Le projet est tenu par une seule personne, bénévolement. Les délais sont des engagements raisonnables, pas des garanties :

- accusé de réception : sous 7 jours ;
- premier diagnostic : sous 14 jours ;
- correctif ou contournement publié : dès que possible, et la personne qui a signalé est tenue informée.

## Dans le périmètre

- l'application (`mono/apps/mobile`) et ses versions web publiées ;
- la chaîne de collecte et les workflows GitHub (`outils/`, `mono/scripts/`, `.github/workflows/`) ;
- toute altération possible d'un chiffre, d'une source ou d'une date affichés ;
- toute transmission de donnée qui contredirait l'invariant 2 (aucun compte, traceur ni cookie).

## Hors périmètre

- les sites des producteurs de données (data.gouv.fr, Assemblée nationale, Sénat, etc.) : signalez-leur directement ;
- les hébergeurs eux-mêmes (Cloudflare Pages, Netlify, GitHub) : signalez-leur directement une faille de leur plateforme ;
- une erreur dans une donnée publique elle-même : c'est un signalement ordinaire, voir `CONTRIBUTING.md`.

La personne qui signale peut être remerciée nommément dans le correctif si elle le souhaite.

## Protections en place (méga-patch sécurité du 1er décembre 2026)

Le détail, les preuves et les limites sont dans [`docs/SECURITY-AUDIT.md`](docs/SECURITY-AUDIT.md).

- **Intégrité des données.** Chaque matin, la collecte calcule l'empreinte SHA-256 de chaque fichier publié et la **commite dans Git** (`data/empreintes-publication.json`). Le build de l'application web refuse tout fichier de Netlify qui ne correspond pas : rien n'est déployé. L'application (site et téléphone) refuse aussi un fichier altéré : elle ne l'affiche jamais et ne le garde jamais.
- **Bot de collecte.** C'est la seule identité qui contourne la protection de `main`. Il ne peut commiter que des fichiers de données nommés (`mono/scripts/garde-commit-bot.mjs`), jamais du code.
- **Secrets.** Chaque secret n'est remis qu'à l'étape qui le consomme, jamais à un job entier ni à une installation de paquets. Les checkouts ne gardent pas le jeton (`persist-credentials: false`). Aucun workflow ne tourne sur `pull_request_target`.
- **Chaîne d'approvisionnement.** Toutes les actions GitHub sont épinglées par SHA. La portée npm `@repere` appartient à un tiers : un `.npmrc` la rend irrésoluble, et une garde vérifie que les verrous ne pointent que vers nos dossiers. `npm audit` et `pnpm audit` : aucune alerte haute ni critique au 01/12/2026.
- **Navigateur.** CSP stricte (aucun script en ligne non haché, aucune connexion vers un autre site, aucune image tierce), cadres interdits, aucun référent, isolation d'origine (COOP, CORP), sur Cloudflare **et** sur Netlify.
- **Liens.** L'application n'ouvre que des adresses `https:` et `mailto:` (`src/lib/ouvrir-lien.ts`).
- **IA.** Les résumés Mistral sont des brouillons (`valide: false`). Un contrôle refuse un lien, une balise, un appel à l'action ou une consigne recopiée. Rien ne s'affiche sans la validation humaine du porteur.
- Les gardes du banc échouent si l'une de ces règles est cassée : `mono/tests/workflows-securite.test.mjs`, `supply-chain.test.mjs`, `empreintes*.test.mjs`, `garde-commit-bot.test.mjs`, `injection-ia.test.mjs`, `apps/mobile/tests/liens.test.mjs`.

## En cas de compromission (procédure d'urgence)

1. **Arrêter la publication** : désactiver les workflows `Collecte quotidienne` et `Cloudflare Pages` (onglet Actions, « Disable workflow »).
2. **Révoquer les jetons**, dans cet ordre : clé privée de l'App `repere-collecte` (elle contourne la protection de `main`), `NETLIFY_AUTH_TOKEN`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_DEPLOY_HOOK`, `MISTRAL_API_KEY`. En créer de nouveaux, puis mettre à jour les secrets du dépôt.
3. **Revenir à une version saine** : Cloudflare Pages et Netlify gardent leurs déploiements précédents (« Rollback »). La référence est le dernier commit de `main` dont le manifeste d'empreintes est connu bon.
4. **Service worker** : `sw.js` n'est jamais mis en cache (`no-cache`), et le navigateur le revérifie au moins toutes les 24 h. Un correctif déployé remplace donc une version compromise à la visite suivante ; les anciens caches sont supprimés à l'activation.
5. **Dire ce qui s'est passé**, dans le journal public des corrections.
