# Repère

Application civique française et neutre : pour une commune, **qui décide chez moi** et **où va mon argent**, chaque chiffre avec sa source officielle et sa date.

[![Collecte quotidienne](https://github.com/Repere0/repere-citoyen/actions/workflows/collecte.yml/badge.svg?branch=main)](https://github.com/Repere0/repere-citoyen/actions/workflows/collecte.yml)
[![CodeQL](https://github.com/Repere0/repere-citoyen/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/Repere0/repere-citoyen/actions/workflows/codeql.yml)
[![Licence : AGPL-3.0](https://img.shields.io/badge/licence-AGPL--3.0-blue.svg)](LICENSE)
[![Node 22](https://img.shields.io/badge/node-22-339933.svg)](.github/workflows/mobile.yml)
![Statut : bêta Île-de-France](https://img.shields.io/badge/statut-b%C3%AAta%20%C3%8Ele--de--France-orange.svg)

**Zéro compte · zéro traceur · zéro publicité · gratuite et sans fin · code ouvert (AGPL-3.0).**

- **Essayer la bêta** : https://repere-enq.pages.dev (Cloudflare Pages). Mode démonstration : « Laisser un avis » ouvre votre messagerie avec un message pré-rempli, rien n'est envoyé ailleurs.
- Après le premier chargement, l'application fonctionne hors ligne et peut s'installer sur l'écran d'accueil (PWA).
- La bêta couvre les 1 266 communes d'Île-de-France. L'application n'est pas encore publiée sur les magasins.
- **Le Manifeste** (huit principes, sept promesses vérifiables) : [`docs/MANIFESTE.md`](docs/MANIFESTE.md) ; ce que Repère refuse : [`docs/charte-de-refus.md`](docs/charte-de-refus.md), les règles qui ne bougent pas dans [`CLAUDE.md`](CLAUDE.md), les décisions dans [`docs/adr/`](docs/adr/).

## Architecture : deux hébergeurs, deux rôles

```
sources officielles ──► GitHub Actions (collecte.yml, chaque matin)
                              │
                              ├─► Netlify  (repereapp.netlify.app) : les DONNÉES publiées (/data),
                              │            l'ancien site y renvoie vers l'application
                              │
                              └─► crochet ─► Cloudflare Pages (repere-enq.pages.dev) : l'APPLICATION web
                                             (export Expo de mono/apps/mobile), qui recopie /data
                                             depuis Netlify à sa construction (cloudflare.yml)
```

- **Sur le web (la bêta)**, le navigateur ne contacte que Cloudflare : les données sont servies depuis la même adresse que l'application.
- **L'application installée** (Expo, pas encore publiée) télécharge les données depuis Netlify.
- La collecte est surveillée par `veille-collecte.yml` (deux fois par jour, alerte au-delà de 40 h sans réussite).
- Aucun serveur applicatif, aucune base de données : tout est statique et découpé par département (invariant 2).

### `apps/mobile` et `apps/web` : lequel sert ?

| Dossier | Rôle aujourd'hui |
|---|---|
| `mono/apps/mobile` | **L'application.** Expo (React Native, TypeScript). Son export web est ce que voient les testeurs sur Cloudflare ; le même code donnera les applications iOS et Android. Tout nouvel écran se fait ici. |
| `mono/apps/web` | **Ancien site** (Vite/Preact), encore construit par `outils/pipeline.sh` pour ses contrôles, plus publié depuis le 26/12/2026 : son adresse renvoie vers l'application. Gelé : aucun développement nouveau. |

### Dette technique assumée : `app_repere_v18_20.html`

L'application historique tenait dans un seul fichier de 17 Mo. Ses blocs `REPERE_*` alimentent encore une partie des données de base (lus par `mono/scripts/extract-html.js`). C'est une **dette temporaire** :
- ne jamais éditer un bloc à la main ;
- aucune donnée nouvelle n'entre par ce fichier (skill `ingerer-une-source`) ;
- objectif : remplacer chaque bloc par une collecte sourcée, puis supprimer le fichier.

## Démarrage rapide

Prérequis : Node.js 22 et npm ; Expo Go sur un téléphone pour l'essayer sur mobile.

```sh
git clone https://github.com/Repere0/repere-citoyen.git
cd repere-citoyen/mono/apps/mobile
npm ci              # l'application a son propre package-lock.json, hors du workspace pnpm
npm run web         # version navigateur
npm run start       # ou : Expo Go, scanner le QR code
npm run verifier    # vérification des types (tsc --noEmit)
```

Tests, depuis `mono/` :

```sh
npx pnpm@8.15.9 install --frozen-lockfile
npm test            # tests du monorepo ; les tests navigateur (*-web.mjs) demandent Playwright
```

La liste exacte des contrôles lancés en intégration continue est dans `.github/workflows/mobile.yml`.

## Où est quoi

| Dossier | Contenu |
|---|---|
| `mono/apps/mobile` | L'application : écrans `src/app`, composants `src/ui`, logique `src/lib`. |
| `mono/packages/core` | Logique partagée (dates à l'heure de Paris, formats, calculs), paquet `@repere/core`. |
| `mono/scripts`, `outils/` | Chaîne de collecte (`outils/pipeline.sh`). |
| `data/` | Fil éditorial validé (`evenements/`), brouillons machine (`auto/`, jamais affichés), contenus, corpus d'essai (`corpus-ia/`, jamais publié). |
| `docs/` | Manifeste, décisions (`adr/`), procédures (`CORRECTION_DONNEES.md`, `CHECKLIST_BETA.md`, `ASSOCIATION.md`), coffre Obsidian (`obsidian/`). |

`BLOCAGES.md` liste ce qui n'est pas fait, pas vérifié, ou attend une décision.

## Contribuer

- Toute modification passe par une pull request vers `main`, rejouée par la CI. Rien n'est fusionné sans l'accord du porteur du projet.
- Une donnée fausse ? Suivez [`docs/CORRECTION_DONNEES.md`](docs/CORRECTION_DONNEES.md).
- Règles de neutralité : aucun classement, aucune note, aucune opinion ; chaque chiffre porte sa source et sa date.

## Licence

Code sous AGPL-3.0 ([`LICENSE`](LICENSE)). Textes éditoriaux écrits par Repère : [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr) (attribution + partage à l'identique). Données reprises sous la licence de leur producteur (Licence Ouverte Etalab 2.0 le plus souvent), citée à côté de chaque chiffre.
