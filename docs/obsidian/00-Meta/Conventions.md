---
type: meta
tags: [meta]
---

# Conventions du coffre

## Deux coffres, deux rôles

| coffre | sert à | publié dans l'app ? |
|---|---|---|
| `data/` | les faits, résumés et brouillons de contenu (le geste éditorial) | oui, après relecture |
| `docs/obsidian/` (ici) | décisions, specs, retours testeurs, journal de bord | non |

Ne jamais déplacer une note d'un coffre à l'autre : la collecte lit `data/`, pas `docs/obsidian/`.

## Noms de fichiers

| dossier | nom | exemple |
|---|---|---|
| `01-ADR` | `NNNN-titre-court.md` (numéro suivant de `docs/adr/`) | `0015-coffre-obsidian.md` |
| `02-Specs` | `AAAA-MM-JJ-sujet.md` | `2026-12-02-calendrier-filtres.md` |
| `03-Retours` | `AAAA-MM-JJ-Tnn-ecran.md` | `2026-12-02-T03-calendrier.md` |
| `04-Journal` | `AAAA-MM-JJ.md` (note du jour, Ctrl+P → « Note du jour ») | `2026-11-28.md` |

## La chaîne de traçabilité

retour testeur → spec → ADR (si un invariant bouge) → PR → commit → journal

Chaque maillon cite le précédent par un lien `[[…]]` ou un numéro `#NN`. Dans un titre de PR ou de
commit, écrire « ADR 0014 » suffit : la synchro le transforme en lien vers la note de l'ADR.

## Ce qui est généré (ne pas modifier à la main, ce serait écrasé)

- `01-ADR/*` portant `genere: true` (copie de `docs/adr/`, qui reste la référence) ;
- `00-Meta/github-etat.md` ;
- `09-Sources/*` (depuis `docs/DATA-CATALOG.md` et le journal de la collecte : modifier le catalogue, pas la note) ;
- le frontmatter de `03-Retours/Testeurs/*` (depuis `00-Meta/testeurs.json` ; le texte sous le frontmatter est gardé) ;
- `03-Retours/github/*` ;
- dans `04-Journal/AAAA-MM-JJ.md`, le bloc entre `<!-- sync-github:debut -->` et `<!-- sync-github:fin -->`.

Créé une fois, jamais réécrit (08/12/2026) : on peut les compléter à la main.

- `06-Decisions/AAAA-MM-JJ-<PR>.md` : une note par PR fusionnée (`scripts/sync-decision-log.mjs`) ;
- `07-Veille/AAAA-MM-JJ-titre.md` : un texte officiel repéré, statut `à traiter` (`scripts/veille-citoyenne.mjs`).

## Le wiki public des testeurs (08/12/2026)

Une note de `02-Specs` ou `03-Retours` est publiée sur le wiki (Cloudflare Pages, `deploy-wiki.yml`) **si et
seulement si** son frontmatter contient `public: true`. Avant de le poser : aucun nom de testeur, aucune adresse,
rien qui identifie une personne. L'accueil du wiki est `00-Meta/Wiki-Accueil.md`.

## Tags des retours

`#retour/a-trier` · `#retour/bug` · `#retour/comprehension` · `#retour/donnee` · `#retour/accessibilite` ·
`#retour/idee` · `#retour/neutralite` — un seul par retour, plus la gravité `p0` à `p3` en propriété.

## Ce qu'on n'écrit jamais ici

Le dépôt est **public** et Git garde tout. Jamais : nom, prénom, courriel, téléphone ou ville d'un testeur ;
secret, jeton, clé ; capture d'écran qui montre une notification, un contact ou une adresse. Les testeurs
sont T01 à T10 ; la correspondance reste hors du dépôt.
