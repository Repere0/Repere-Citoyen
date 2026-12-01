# Repère — rapport de sécurité (méga-patch du 1er décembre 2026)

Audit et modèle de menace d'origine : `claude/Repere_Audit_Securite_Threat_Model_01_12_2026.md` (projet claude.ai).
Décisions du porteur du 01/12/2026 : ordre A → B → C → D ; intégrité par **liste des empreintes dans Git** (pas de
clé de signature) ; suppression de `mono/apps/api` ; vérification des 2FA et des accès Expo par le porteur.

## 1. Ce qu'on protège

Il n'y a ni compte ni donnée personnelle à voler. **La cible, c'est la confiance** : faire afficher un faux fait
civique (un vote inversé, un budget faux, un faux résumé) sous l'autorité de Repère, ou détourner l'application.

Chemin des données : sources officielles → runner GitHub (`collecte.yml`) → Netlify (`repereapp.netlify.app/data`,
lu aussi par le téléphone) → recopie au build Cloudflare (`miroir-donnees.mjs`) → `repere-enq.pages.dev/data` → client.

Les trois clés, par ordre de pouvoir : la clé privée de l'App `repere-collecte` (seule exception au ruleset de
`main`), `NETLIFY_AUTH_TOKEN`, `CLOUDFLARE_API_TOKEN`.

## 2. Constats et état

| # | Constat (audit) | État | Où | Preuve |
|---|---|---|---|---|
| P0-1 | Aucune intégrité entre Netlify et l'écran | **Corrigé** | `mono/scripts/empreintes.mjs`, `miroir-donnees.mjs`, `build-web.mjs`, `data-utils/src/client.js`, `empreinte.js` | `tests/empreintes.test.mjs`, `tests/empreintes-client.test.mjs`, `apps/mobile/tests/miroir.test.mjs` |
| P0-2 | Le bot peut pousser du code sur `main` | **Surévalué dans l'audit** : une liste blanche existait (inline, non testée). Extraite et testée. | `mono/scripts/garde-commit-bot.mjs` | `tests/garde-commit-bot.test.mjs` |
| P0-3 | Secrets au niveau du job, `netlify-cli` sans version | **Corrigé** | `collecte.yml`, `cloudflare.yml`, `sync-obsidian.yml` | `tests/workflows-securite.test.mjs` |
| P0-4 | Actions épinglées par étiquette | **Corrigé** (32 SHA) | `.github/workflows/*`, `mono/ci/banc.yml` | idem |
| P0-5 | `persist-credentials` absent (7 checkouts) | **Corrigé** | idem | idem |
| P0-6 | Portée npm `@repere` détenue par un tiers | **Corrigé** | `mono/.npmrc`, `mono/apps/mobile/.npmrc` | `tests/supply-chain.test.mjs` |
| P0-7 | Injection de consigne dans Mistral | **Corrigé (garde)** | `generer_resumes.mjs`, `resumes-clairs.mjs` | `tests/injection-ia.test.mjs` |
| P0-8 | Comptes Expo / EAS | **Au porteur** (2FA, membres) ; aucun canal OTA (`expo-updates` absent) | — | — |
| P1-1 | Liens issus des données sans contrôle de schéma | **Corrigé** | `src/lib/lien-sur.js`, `src/lib/ouvrir-lien.ts` (29 fichiers) | `apps/mobile/tests/liens.test.mjs` |
| P1-2 | CSP Cloudflare sans COOP/CORP | **Corrigé** | `apps/mobile/scripts/cloudflare.mjs` | `apps/mobile/tests/cloudflare.test.mjs` |
| P1-3 | Netlify sans aucun en-tête de sécurité | **Corrigé** | `mono/scripts/entetes-netlify.mjs`, `apps/web/package.json` | idem + rendu Chromium sous CSP : 0 violation |
| P1-4 | Service worker : pas d'interrupteur d'urgence | **Documenté** (procédure dans `SECURITY.md`) ; fichier d'urgence non écrit | — | — |
| P1-5 | `npm audit` / `pnpm audit` | **Corrigé** : 0 haute, 0 critique | verrous, `mono/package.json` (`preact` 10.27.3, `vite` 6.4.6, `source-map-js` ≥ 1.2.2), suppression de `mono/apps/api` | `audit --audit-level high` |
| P1-6 | Stockage local | **Conforme** (lecture du code ; non vérifié sur appareil) | `cache.ts`, `memoire.ts` | — |
| P2-1 | `CLAUDE.md` disait `main` non protégée | **Corrigé** | `CLAUDE.md`, `AGENTS.md` | `outils/derive_contexte.mjs` |
| P2-2 | `SECURITY.md` citait Vercel | **Corrigé**, procédure d'urgence ajoutée | `SECURITY.md` | — |
| P2-3 | Veille limitée à la fraîcheur de la collecte | **Non fait** (hors des lots décidés le 01/12) | — | — |

## 3. Comment fonctionne l'intégrité

1. **Collecte** (étape « Empreintes des données publiées ») : SHA-256 de chaque fichier de `site_engendre/data`,
   écrit dans `site_engendre/data/empreintes.json` (publié) **et** dans `data/empreintes-publication.json` (commité
   par le bot). Git devient l'ancre : un jeton Netlify volé ne suffit plus.
2. **Build Cloudflare** : chaque fichier recopié depuis Netlify doit avoir l'empreinte du manifeste de Git. Un fichier
   différent ou absent du manifeste n'est pas copié, et **rien n'est déployé**. En CI, un manifeste absent ou invalide
   bloque aussi. Le build calcule ensuite `dist/data/empreintes.json` sur tout ce qu'il sert.
3. **Client** (site et téléphone ; SHA-256 en JavaScript pur, car Hermes n'a pas `crypto.subtle`) : un fichier
   différent du manifeste servi est refusé. Il n'est jamais affiché ni gardé. Une copie déjà vérifiée est servie à sa
   place, marquée « publication précédente » (invariant 9).

**Limites, écrites et non arrondies :**
- la couche client ne protège pas contre un attaquant maître de l'origine (il réécrirait le fichier et son
  empreinte) : c'est le rôle de l'ancre Git, vérifiée au build Cloudflare. Le **téléphone** lit Netlify directement ;
  pour lui, seule la couche client s'applique ;
- `index.json` n'est pas vérifié côté client : il est lu avant tout choix, et le vérifier chargerait le manifeste sur
  le premier écran, plafonné à 120 Ko. Il ne porte que la génération et la liste des départements ;
- manifeste absent côté client (publications antérieures au 01/12/2026) : vérification impossible, fichier servi
  comme avant ;
- celui qui détient la clé de l'App `repere-collecte` peut commiter un faux manifeste **avec** de fausses données.
  La signature Ed25519 couvrirait ce cas ; elle a été écartée (décision du porteur : pas de clé à gérer).

**Au premier déploiement après la fusion dans `main`** : le build Cloudflare échoue tant que la collecte n'a pas
commité `data/empreintes-publication.json`. La fusion relance la collecte (`collecte.yml` change). Pendant ce temps,
la production reste sur la version en ligne.

## 4. Écarts assumés aux décisions

- **Décision n° 5 (bot limité à `data/` et `mono/data/`)** : le bot garde le droit d'écrire, nommés un par un, les
  fichiers de **données** qu'il réécrit déjà chaque matin hors de ces dossiers : `docs/schema_*.md`,
  `outils/{agenda_an,evenements,scrutins_an,circos,senateurs_idf}.json`,
  `mono/scripts/{deputes,noms-communes,projets,scrutins}.json`, `app_repere_v18_20.html`, `site_donnees/*`.
  C'est la liste mesurée sur les commits du bot du 25 au 30/11/2026. Sans eux, la collecte échouerait, le manifeste
  ne serait plus commité, et Cloudflare refuserait de déployer. Jamais de motif large sur un dossier de code ;
  `mono/apps/`, `.github/` et tous les scripts sont refusés.
- **Résumés : la consigne du porteur reste mot pour mot en tête**, suivie d'une clause anti-injection. Elle n'a pas
  été mise dans un second message système, parce que l'acceptation de plusieurs messages système par l'API Mistral
  n'a pas pu être vérifiée.

## 5. Non vérifié depuis le conteneur de développement

- Les en-têtes **réellement servis** par `repere-enq.pages.dev` et `repereapp.netlify.app` (le conteneur ne joint
  ni l'un ni l'autre). À contrôler après déploiement : `curl -I https://repere-enq.pages.dev/` et
  `curl -I https://repereapp.netlify.app/`.
- `npx expo install --check` (service Expo injoignable) : la CI `mobile.yml` rejoue l'export iOS, Android et web.
- La résistance réelle de Mistral à l'injection : les tests prouvent la **garde**, avec un modèle simulé qui obéit
  à l'injection (le pire cas). La validation à la main par le porteur reste le dernier rempart.
- Le comportement sur appareil physique (non simulé, par consigne).
- `tests/runtime.test.mjs` dans le conteneur : 8 échecs du calendrier, **identiques avant et après le patch** (les
  données d'agenda ne sont collectées que sur le runner). Sa garde de poids (120 Ko) passe.

## 6. Ce qui reste à faire

1. **Porteur** : 2FA sur GitHub, Netlify, Cloudflare et Expo ; membres du compte Expo ; jeton Cloudflare limité au
   seul projet Pages ; rotation des jetons Netlify et Cloudflare (saine après le lancement de la bêta).
2. ~~Après la première collecte post-fusion : manifeste commité, build Cloudflare qui passe~~ : **fait le
   01/12/2026** (§ 8). Reste au porteur : les en-têtes servis (`curl -I`, § 5).
3. Non fait, à décider : veille de disponibilité de l'application et des empreintes servies (P2-3) ; fichier
   `sw.js` d'urgence prêt à déployer (P1-4) ; HSTS le jour de `repere-citoyen.fr` ; trois alertes npm **modérées**
   (`minimatch` via Expo), dont le seul correctif proposé ramène Expo au SDK 52 (refusé).

## 7. Les gardes qui empêchent un retour en arrière

| Garde | Ce qu'elle refuse |
|---|---|
| `mono/tests/workflows-securite.test.mjs` | `pull_request_target`, secret au niveau d'un job, checkout qui garde le jeton, `npx netlify-cli`/`wrangler` sans version, action non épinglée par SHA |
| `mono/tests/supply-chain.test.mjs` | verrou qui résout un `@repere/*` vers un registre, `.npmrc` absent, paquet `@repere/*` non privé |
| `mono/tests/empreintes.test.mjs`, `empreintes-client.test.mjs`, `apps/mobile/tests/miroir.test.mjs` | fichier altéré servi, copié ou gardé ; manifeste illisible traité comme une absence |
| `mono/tests/garde-commit-bot.test.mjs` | tout chemin de code dans un commit du bot |
| `mono/tests/injection-ia.test.mjs` | lien, balise, appel à l'action, consigne recopiée dans un résumé |
| `mono/apps/mobile/tests/liens.test.mjs` | schéma autre que `https:`/`mailto:`, `Linking.openURL` ou `window.open` hors de `ouvrir-lien.ts` |
| `mono/apps/mobile/tests/cloudflare.test.mjs` | CSP affaiblie, COOP/CORP absents, `_headers` Netlify non produit au build |

Chaque garde a été vue rouge sur l'état fautif, ou cassée volontairement, avant d'être tenue pour bonne.

## 8. Bilan des fusions et vérification après fusion (01/12/2026)

**Fusions** (commits de fusion, règle du porteur du 23/11/2026), dans `feat/mega-patch-securite` :
#46 (lot A), #47 (lot B), #48 (lot C), #49 (lot D), #51 (correctif : le site construit par la chaîne porte son
manifeste, trouvé par l'épreuve de #50). Puis **#50 dans `main`** (`281b201`, 12 h 08 heure de Paris), avec l'accord
du porteur et ses 8 contrôles verts : épreuve, mobile, CodeQL (Python, Actions, JavaScript/TypeScript), gitleaks,
revue des dépendances. L'écart sur la liste blanche du bot (§ 4) a été validé par le porteur.

**Vérifié sur `main` après la fusion, le même jour :**

| Étape | Résultat | Preuve |
|---|---|---|
| Build Cloudflare déclenché par la fusion | **Échec attendu** : « aucun manifeste d'empreintes dans Git » | run 46633551565 |
| Collecte relancée par la fusion (`collecte.yml` modifié) | **Verte**, 21 étapes ; secrets par étape, liste blanche et publication Netlify fonctionnent | run 46633552533 |
| Manifeste commité par le bot | `data/empreintes-publication.json`, 558 fichiers, généré le 01/12/2026 à 11 h 23 UTC | commit `8a0ee62` |
| Build Cloudflare déclenché par la collecte | **Vert** : 311 fichiers recopiés de Netlify, tous conformes au manifeste de Git ; 557 fichiers dans le manifeste client ; déployé | run 46636137403 |
| Synchro du coffre Obsidian (checkout sans jeton) | Verte : le push passe par le jeton de l'App, remis à la seule étape qui pousse | commits `20537e4`, `cea1a13` |

**Hors patch, constaté ce jour :** `senateurs.json` absent de la publication du 01/12. senat.fr ne répondait pas au
runner (`ETIMEDOUT`) ; l'étape non bloquante l'a signalé, et l'onglet Sénat dit que la liste n'est pas disponible.
Elle n'est pas remplacée en silence par la publication précédente (décision du porteur du 07/10/2026). L'alerte
s'ouvre si cela dure deux jours.

**Code gelé** (décision du porteur du 01/12/2026) : on attend les retours des testeurs de la bêta. Prochaine phase
prévue : le panel UX des 15 profils, à la demande du porteur.

