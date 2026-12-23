---
type: adr
numero: "0030"
source: docs/adr/0030-qui-decide-liste-et-anneaux.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0030-qui-decide-liste-et-anneaux.md` : toute modification passe par une PR sur ce fichier.

# ADR 0030 — Qui décide sur téléphone : la liste d'abord, les anneaux en repère

- Date : 23 décembre 2026
- Statut : **accepté** par le porteur le 23/12/2026 à 9 h 23, après contrôle des invariants (neutralité, ni compteur ni
  classement, D27, ni page de commune côté serveur ni traceur) (demande du 23/12/2026, 1 h 49 : « idée sympa mais pas charmé par les
  couleurs, le rond est difficilement cliquable, ergonomie pas folle, pas assez clair »).
- N'amende aucun invariant. Remplace, sur téléphone, « les cercles restent » de l'ADR 0025. L'ordinateur ne change pas.

## Le constat (Melun, 390 × 844)

- Le dessin prenait 400 px. Ses anneaux font 24 px de large : sous les 44 px d'une cible tactile.
- Ses cinq couleurs ne servaient à rien d'autre qu'à lui, et la liste du dessous répétait les mêmes niveaux.
- La page faisait 2 339 px, au-dessus du plafond de 2 110 px de l'ADR 0025.

## La décision

1. Le grand dessin et ses pastilles de légende disparaissent du téléphone.
2. Chaque niveau de la liste porte **les cinq anneaux du logo en petit**, en gris ; celui du niveau est en encre.
   L'idée reste : chez vous au centre, puis de plus en plus loin. Même trait pour tous, aucun rang (invariant 3).
3. La ligne entière du niveau se touche. Le nom de l'élu reste un lien direct vers sa fiche, et les trois pastilles de
   compétences restent (décisions du 16/12/2026).
4. « Qui s'occupe de… » (écoles, déchets, transports, lois) passe en tête.

Mesuré : **1 875 px à Melun**, 1 695 px à Paris. La garde passe de 2 400 à 1 950 px.
