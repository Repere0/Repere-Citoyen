---
type: adr
numero: "0015"
source: docs/adr/0015-jauge-budget-sans-indigo.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0015-jauge-budget-sans-indigo.md` : toute modification passe par une PR sur ce fichier.

# ADR 0015 — La jauge du budget sans indigo (thème sombre)

- Date : 28 novembre 2026
- Statut : accepté (décision du porteur du 28/11/2026, 18:27)
- Amende : invariant 7 (couleurs de la jauge du budget, thème sombre)
- Précédent : refonte neutre de la palette, PR #43 (famille Zinc, « zéro bleu dans l'interface »)

## Le constat

Après la PR #43, le fond de l'application est noir et gris neutres. Le bleu le plus visible restait l'**indigo
`#818CF8`** du segment « investissements » de la jauge du budget, en thème sombre. Pour un outil citoyen neutre,
une couleur bleue franche sur un chiffre public peut être lue comme une couleur politique.

## La décision

Le segment « investissements » de la jauge, en thème sombre, passe de `#818CF8` au gris neutre **Zinc-300 `#D4D4D8`**.

Mesures (contraste WCAG) :
- sur la carte sombre `#18181B` : 12,0:1 (élément graphique, seuil 3:1) ;
- contre le segment « autres » `#475569` : 5,1:1 ;
- contre le segment « salaires » `#D4AF37` : 1,42:1 en luminosité ; la différence est portée par la teinte (or contre gris
  neutre), et **la légende écrit chaque part en toutes lettres** : la couleur ne porte jamais seule le sens.

Écarté : `#A1A1AA` (2,96:1 contre « autres », sous le seuil de 3:1).

## Ce qui ne change pas

- Le thème clair de la jauge (pastels `#8B9DC3`, `#A3C9A8`, `#D3D3D3`).
- Les segments « salaires » (or) et « autres » (`#475569`) du sombre. Note : `#475569` est une ardoise légèrement
  bleutée ; elle n'est pas visée par cette décision.
- Les couleurs de vote, d'échelon et de groupe.

## Gardes

- `apps/mobile/tests/theme.test.mjs` : le segment « investissements » du sombre ne tire pas vers le bleu, et tient 3:1
  sur la carte et contre « autres » (vu rouge sur `#818CF8`).
- `tests/invariants.test.mjs` : la liste des couleurs de la jauge.
- `CLAUDE.md` (invariant 7) et `.claude/invariants.sha256` mis à jour dans la même PR.
