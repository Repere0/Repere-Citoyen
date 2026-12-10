---
type: adr
numero: "0021"
source: docs/adr/0021-couleurs-loin-des-groupes.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0021-couleurs-loin-des-groupes.md` : toute modification passe par une PR sur ce fichier.

# ADR 0021 — Aucune couleur de donnée ou d'interface ne ressemble à une couleur de groupe

- Date : 10 décembre 2026
- Statut : accepté (décisions du porteur du 10/12/2026, après la mesure de `docs/DESIGN.md` § 3.3)
- Amende : invariant 7 (jauge du budget en sombre) ; remplace la décision du 12/11/2026 sur la couleur du badge
  « Déclaration de candidature » ; complète l'ADR 0018 (l'ambre quitte les liens textuels).

## Le constat (mesuré, ΔE CIE76)

| Couleur | Valeur | Groupe le plus proche | ΔE |
|---|---|---|---|
| Filet du badge « Déclaration de candidature » (clair) | `#FB923C` | DEM `#F28C28` | 5,7 |
| Or des salaires, jauge du budget (sombre) | `#D4AF37` | EPR `#FFC83D` | 15,1 |
| Accent ambre des liens (sombre) | `#E89B4A` | DEM `#F28C28` | 16,3 |

Le badge s'affiche sur des candidats : l'invariant 7 y interdit toute couleur de parti. Les filets du badge étaient en
outre sous 3:1 contre leur fond (1,98:1 en clair, 2,85:1 en sombre).

## Les décisions

1. **Badge « Déclaration de candidature »** : gris neutre. Filet Zinc-500 `#71717A`, texte `#3F3F46` (clair) et
   `#D4D4D8` (sombre), fond `#F4F4F5` / `#27272A`. L'icône (porte-voix) et le mot écrit portent le sens.
2. **Salaires de la jauge en sombre** : bronze désaturé `#A68A64`. ΔE 50 et plus de toute couleur de groupe, 37 des
   investissements, 29 des autres, 5,4:1 sur la carte. L'exemple gris chaud `#A8A29E` a été écarté : ΔE 8 du gris des
   non-inscrits et 19 seulement des investissements (les deux parts se seraient confondues).
3. **Liens textuels** : plus d'ambre (ADR 0018 amendé) ; blancs ou noirs, soulignés (`TYPO.lien`).
4. **Accueil de l'ordinateur** : la répartition du budget passe d'un anneau partiel à la barre `BarreBudget` (règle
   « aucun arc partiel », `docs/DESIGN.md` § 7).

## Garde

`apps/mobile/tests/decisions-ux.test.mjs` : aucune couleur de la jauge ni du badge à moins de ΔE 20 d'une couleur de
groupe (hors gris des non-inscrits et « Inconnu », qui ne disent aucun bord) ; texte du badge à 4,5:1, filet à 3:1.
Vue rouge sur la palette d'avant (EPR 15,1 ; DEM 5,7 ; filets 1,98 et 2,85:1), verte sur la nouvelle.

## Complément du 10 décembre 2026 (après-midi) : le clair aussi

Décision du porteur : le bleu lavande des salaires en clair (`#8B9DC3`) est contraire à « zéro bleu » ; il prend le même
bronze `#A68A64`. Mesuré : 3,26:1 sur la carte du téléphone (`#FFFFFF`), **2,97:1 sur la carte de l'ordinateur
(`#F4F4F5`), juste sous le seuil de 3:1** (WCAG 1.4.11) ; l'ancien lavande y était plus bas encore. Les deux autres parts
du clair (`#A3C9A8`, `#D3D3D3`) sont à 1,8:1 et 1,5:1 sur la carte depuis le 09/11/2026 : la jauge claire n'a jamais
tenu 3:1, le sens est porté par la légende écrite (mot et montant). Écart avec les autres parts : ΔE 33 et 36.

## Complément du 10 décembre 2026 (16 h) : un bronze plus foncé en clair

Décision du porteur : 2,97:1 ne passe pas. Le clair prend son propre bronze, **`#8F7450`** ; le sombre garde `#A68A64`.
Mesuré : 4,00:1 sur la carte de l'ordinateur (`#F4F4F5`), 4,39:1 sur la carte du téléphone (`#FFFFFF`), 4,21:1 sur
son fond (`#FAFAFA`). Distinct des autres parts (ΔE 38 des investissements `#A3C9A8`, 42 des autres `#D3D3D3`), du gris
des non-inscrits (ΔE 34) et de tout groupe (ΔE 49 et plus) ; aucune dérive vers le bleu. C'est une exception assumée :
deux bronzes, un par thème, pour une seule part (les salaires). Garde : `apps/mobile/tests/decisions-ux.test.mjs`.
