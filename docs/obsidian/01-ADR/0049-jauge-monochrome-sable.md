---
type: adr
numero: "0049"
source: docs/adr/0049-jauge-monochrome-sable.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0049-jauge-monochrome-sable.md` : toute modification passe par une PR sur ce fichier.

# ADR 0049 — La jauge du budget en monochrome sable

- **Date** : 31 décembre 2026
- **Statut** : accepté (décision du porteur, sprint final du 31/12, point 1)
- **Amende** : l'invariant 7 (jauge du budget) ; remplace les couleurs de l'ADR 0021 (bronze) et de l'ADR 0015 (gris des investissements et des autres).

## Contexte

Retour du porteur sur la capture de Gagny (31/12) : la palette bronze, vert sauge et gris de l'infographie « Exercice par exercice » paraît terne et sans lien entre ses trois parts. Décision : trois nuances d'une seule famille, gris chaud et sable, sans bleu-gris ni couleur saturée.

## Décision

| Part | Clair | Sombre |
|---|---|---|
| Salaires | `#4A4236` | `#F2EBE0` |
| Investissements | `#9C8B73` | `#CFC1A8` |
| Autres | `#DDD5C8` | `#756856` |

En clair, les parts vont du plus foncé au plus pâle ; en sombre, du plus clair au plus foncé. La légende écrite (mot et montant) porte toujours le sens : la couleur seule ne dit rien.

## Mesures (contraste WCAG ; ΔE CIE76)

- **Clair, sur la carte blanche** : 9,89:1 ; 3,30:1 ; 1,46:1. « Autres » reste sous 3:1, comme l'ancien gris `#D3D3D3` (1,5:1).
- **Sombre, sur la carte `#18181B`** : 14,96:1 ; 9,99:1 ; 3,27:1. Investissements contre autres : 3,06:1 (garde de l'ADR 0015 tenue). Salaires contre investissements : 1,5:1 seulement (ΔE 16,9) : limite assumée, la légende distingue ces deux parts.
- **Distance aux couleurs de groupes** : ΔE 21,2 et plus pour chaque teinte (seuil de 20, `tests/decisions-ux.test.mjs`). Les plus proches : le gris « Inconnu » et celui des non-inscrits. Le gris chaud `#A8A29E`, à ΔE 8 des non-inscrits (ADR 0021), reste écarté.
- **Accent d'interface** : l'ambre sombre `#E89B4A` reste à ΔE 51 des salaires (garde de `tests/theme.test.mjs`).

## Conséquences

- Toutes les vues qui lisent `JAUGE` changent ensemble : barre « Sur 100 € », infographie « Exercice par exercice », accueil, règles 2027.
- CLAUDE.md et AGENTS.md : la ligne de l'invariant 7 sur la jauge est corrigée (elle citait encore les couleurs d'avant l'ADR 0021) ; l'empreinte `.claude/invariants.sha256` est rescellée dans la même PR.
- Variante daltonienne : non nécessaire, les trois parts se distinguent par la luminance et non par la teinte.

## Contraste entre segments (porteur, 31/12/2026, 11 h 27)

Le porteur demandait 3:1 entre salaires et investissements en sombre (WCAG 1.4.11). C'est impossible avec les gardes
de l'ADR 0015 : sur la carte `#18181B`, « autres » à 3:1, puis investissements à 3:1 au-dessus, puis salaires à 3:1
au-dessus demanderaient une luminance relative de 1,55 (le blanc vaut 1). Mesuré : salaires contre investissements
1,50:1 en sombre, 2,99:1 en clair.

Décision appliquée (plan B du porteur) : un séparateur entre segments, et la légende écrite. Il existait déjà dans les
quatre jauges empilées (2 px dans l'app, 3 px sur la carte de partage) ; il est désormais gardé. Sa couleur est le voile
du rail (`#27272A` en sombre) ou la carte derrière les colonnes de l'évolution : en sombre, 12,58:1 face aux salaires et
8,40:1 face aux investissements ; en clair, 9,00:1 et 3,01:1. Garde : `tests/theme.test.mjs`, « un séparateur contrasté
entre salaires et investissements », vue rouge en retirant l'espace de `BarreSegments`.
