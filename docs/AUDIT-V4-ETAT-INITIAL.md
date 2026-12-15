# Audit V4 — état initial du dépôt (avant toute écriture)

Relevé le **15/12/2026 à 00 h 12 UTC** (01 h 12 à Paris), par Claude, dans un clone de travail du conteneur cloud.
Ce document fige l'état de départ de l'audit de la Phase 0. Pendant l'audit, **aucun fichier de code n'est modifié**.
Seuls des fichiers sont créés dans `docs/`.

## Ce qui a été relevé, et d'où

| Élément | Valeur | Comment |
|---|---|---|
| Dépôt | `Repere0/repere-citoyen` (public) | `list_repos` + clone `--depth 50` |
| Branche courante du clone | `main` | `git branch --show-current` |
| SHA de `HEAD` (= dernier commit de `main`) | `3f2407d6a47871aa5833df920b2669fbec17ee8f` | `git rev-parse HEAD` |
| Dernier commit sur `main` | 14/12/2026 07:00 UTC, « Coffre Obsidian : synchro du 14/12/2026 » (bot `Collecte Repere`) | `git log -1` |
| Dernier commit humain fusionné sur `main` | `cb39073`, 10/12/2026 16:41, « Jauge : un bronze plus foncé pour les salaires en clair, 4:1 (#119) » | `git log` |
| Statut | arbre propre, `main` à jour avec `origin/main` | `git status` |
| Branches sur GitHub | 125 | API `branches`, deux pages |
| Branche de travail de l'audit | `docs/audit-v4`, créée depuis `3f2407d` | `git checkout -b` |

**Non relevé (inconnu)** : l'état du dépôt local du porteur sur son PC (`C:\Users\APina\…`). Cette session n'a pas
d'accès à son ordinateur. S'il y a des modifications locales non poussées, cet audit ne les voit pas.

## Pull requests ouvertes (12)

| PR | Branche | Ouverte le | Objet |
|---|---|---|---|
| #124 | `docs/data-audit` | 11/12 | Audit de la donnée (`docs/DATA-AUDIT.md`) |
| #122 | `fix/deliberations-dates-compactes` | 11/12 | Dates de Cachan lues (251 → 1 054 décisions) |
| #121 | `fix/collecte-test-recherche` | 11/12 | Le banc n'échoue plus sur un délai de 300 ms |
| #120 | `fix/mobile-scroll-regression` | 10/12 | Accueil téléphone en deux écrans (2 585 → 1 629 px) |
| #116 | `fix/desktop-ux-p0` | 10/12 | Ordinateur P0 (défilement dans les cartes, carte IDF, menu) |
| #106 | `feat/deliberations-epci` | 09/12 | Délibérations de l'intercommunalité |
| #84 | `dependabot/github_actions/…` | 07/12 | Mise à jour de 3 actions GitHub |
| #83 | `feat/codex-infrastructure` | 06/12 | Infrastructure Codex |
| #82 | `feat/analyse-tendances-resistance` | 04/12 | Analyse des budgets, fuzzing |
| #81 | `feat/automation-sante-projet` | 04/12 | Tableau de santé Obsidian |
| #80 | `feat/obsidian-second-brain-handover` | 03/12 | Coffre Obsidian, reprises automatiques |
| #76 | `feat/export-donnees-pro` | 03/12 | Recherche globale et exports |

Point d'attention : **#120 n'est pas fusionnée**. L'accueil du téléphone en production est donc encore celui
d'avant la correction (2 585 px mesurés par la PR). Voir l'audit 0.1.

## Dernières exécutions de la CI sur `main` (lues par l'API, 15/12 00 h 10 UTC)

| Workflow | Résultat | Date (UTC) | Run |
|---|---|---|---|
| Collecte quotidienne | succès (passage du soir : « collecte du 14/12 déjà enregistrée ») | 14/12 23:30 | 49420033241 |
| Collecte quotidienne (passage complet, banc compris) | succès | 14/12 03:59 | 49209152081 |
| Cloudflare Pages | succès | 14/12 23:30 | 49420063377 |
| CodeQL, Recherche de secrets | succès | 14/12 21:04 | 49392421875 / 49392502196 |
| Veille de la collecte | succès | 14/12 09:42 | 49256953848 |

Le workflow « Mobile » ne tourne **que sur les pull requests** (et à la main), jamais sur `main`. Dernier échec :
PR Dependabot #84, étape « Parcours dans un navigateur », le 14/12.

## Engagement pour la suite

- Aucune modification de code. Création de fichiers uniquement dans `docs/`.
- Les seuls fichiers créés sont `docs/AUDIT-V4-ETAT-INITIAL.md`, `docs/AUDIT-V4-COMPLET.md` et, si besoin,
  `docs/audit-captures/`.
- Les fichiers produits dans le conteneur pour mesurer (`mono/data/`, `dist/`, `node_modules/`) ne sont pas
  versionnés (ignorés par Git) et ne sont pas poussés.
- Aucune fusion, aucune PR fusionnée, aucun push sur `main`.
- Contrôle final : `git diff --stat 3f2407d` ne doit lister que des fichiers de `docs/`.
