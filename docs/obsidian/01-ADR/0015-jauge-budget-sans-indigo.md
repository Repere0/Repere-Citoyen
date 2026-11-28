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
- Statut : accepté (décisions du porteur du 28/11/2026, 18:27 pour l'indigo, 19:14 pour l'ardoise)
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

## Complément (28/11/2026, 19:14) : l'ardoise aussi

Le porteur : « Si on enlève le bleu, on l'enlève jusqu'au bout. » Le segment « autres » du sombre passe de l'ardoise
bleutée `#475569` au **gris pur `#6B6B6B`** :
- sur la carte : 3,32:1 (l'ardoise faisait 2,34:1, sous le seuil de 3:1) ;
- contre « investissements » `#D4D4D8` : 3,61:1 ;
- contre « salaires » (or) : 2,53:1, différence portée aussi par la teinte et par la légende écrite.

Écartés : `#52525B` (2,29:1 sur la carte), `#71717A` (bleu +9), `#78716C` (gris chaud : tenait les seuils, le gris pur a
été préféré pour la neutralité stricte).

## Ce qui ne change pas

- Le thème clair de la jauge (pastels `#8B9DC3`, `#A3C9A8`, `#D3D3D3`).
- Le segment « salaires » (or) du sombre.
- Les couleurs de vote, d'échelon et de groupe.

## Gardes

- `apps/mobile/tests/theme.test.mjs` : les segments « investissements » et « autres » du sombre ne tirent pas vers le
  bleu et tiennent 3:1 sur la carte ; « investissements » tient 3:1 contre « autres » (vu rouge sur l'indigo, puis sur
  l'ardoise).
- `tests/invariants.test.mjs` : la liste des couleurs de la jauge.
- `CLAUDE.md` (invariant 7) et `.claude/invariants.sha256` mis à jour dans la même PR.
