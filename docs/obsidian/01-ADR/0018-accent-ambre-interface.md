---
type: adr
numero: "0018"
source: docs/adr/0018-accent-ambre-interface.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0018-accent-ambre-interface.md` : toute modification passe par une PR sur ce fichier.

# ADR 0018 — Un accent ambre réservé à l'interface (version ordinateur)

- Date : 3 décembre 2026
- Statut : accepté (décision du porteur du 03/12/2026, 18 h 55 : « Un ambre réservé à l'interface »)
- Amende : invariant 7 (« l'interface reste neutre (noir, ivoire, gris) »)

## Le constat

Le porteur trouve la version ordinateur « trop triste » : tout est gris. Il demandait l'or de la jauge du budget
ou un vert doux pour les liens, icônes et boutons d'action. Les deux brouillent le sens des données :
- l'or `#D4AF37` est la part **salaires** de la jauge du budget (sombre) : un lien doré à côté d'une jauge dorée ;
- un vert doux se confond avec le vert **pour** des votes (`#00A896`) et le vert **juste** du quiz (`#4A7C59`).

## La décision

Une couleur d'accent **réservée à l'interface**, jamais à une donnée :
- thème sombre : **`#E89B4A`** (ambre), 7,8:1 sur la carte `#18181B`, 9,7:1 sur le fond ;
- thème clair : **`#9A5B13`** (ambre foncé), 5,2:1 sur `#FAFAFA`, 5,4:1 sur `#FFFFFF`.

Teinte 31°, loin de l'or des salaires (46°). Lisible en texte (≥ 4,5:1) dans les deux thèmes.

Usage : liens, flèches, icônes d'action, entrée active de la barre latérale, filet des cartes au survol, cercle
intérieur des illustrations d'état vide — sur la version ordinateur (≥ 1 024 px ou dp) seulement. Le téléphone est inchangé.

Interdit : coder un vote, une position, un parti, un budget, un territoire ; remplacer une couleur de donnée.

## Écarté

- L'or de la jauge tel quel : liens et part « salaires » de même couleur.
- Un vert doux : confusion avec les votes et le quiz.
- Rester neutre : la demande du porteur était explicite ; l'ambre la satisfait sans toucher au sens des données.

## Où

`ACCENT_INTERFACE_PAR_MODE` dans `mono/apps/mobile/src/lib/palette.ts`, exposé en `couleurs.accent` et en variable
CSS `--accent` (posée par `_layout.tsx`).

## Amendement du 8 décembre 2026 : la tablette en paysage

- Décision du porteur (08/12/2026, 19 h 36) : « la tablette prend la version Desktop en entier, accent ambre inclus.
  L'ADR 0018 est amendé pour inclure les tablettes en paysage. On ne crée pas de troisième interface. »
- Origine : bench fictif du 08/12/2026 (Claire, Pixel Tablet) ; PR #90, où `estBureau` ne regarde plus le système :
  toute fenêtre de 1 024 dp et plus, native comprise, prend la version ordinateur, rendu compris.
- Écarté : donner à la tablette la barre latérale sans le thème de l'ordinateur. Cela aurait créé une troisième
  interface (composants de l'ordinateur, ambre sur le fond clair du téléphone), jamais vue ni testée.
- Inchangé : le téléphone, et l'interdit (l'ambre ne code jamais une donnée).

## Amendement du 10 décembre 2026 : plus d'ambre sur un texte cliquable

- Décision du porteur (10/12/2026) : « On retire l'ambre des liens textuels. » Mesuré : l'ambre `#E89B4A` est à ΔE 16,3
  de l'orange du groupe Démocrate `DEM #F28C28` ; un lien ambre à côté d'un badge DEM pouvait se lire comme une couleur
  de parti. Ce risque n'avait pas été vérifié le 03/12 (seuls l'or et le vert avaient été comparés).
- Les liens textuels deviennent blancs (sombre) ou noirs (clair), gras, soulignés en gris secondaire (`TYPO.lien`).
- L'ambre reste permis pour les icônes non politiques et les accents structurels (filet de survol, bordure de carte
  active, état vide). Garde : `apps/mobile/tests/decisions-ux.test.mjs`. Inventaire complet : `docs/DESIGN.md` § 3.
