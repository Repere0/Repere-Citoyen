---
type: adr
numero: "0020"
source: docs/adr/0020-teintes-bijou-des-echelons.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0020-teintes-bijou-des-echelons.md` : toute modification passe par une PR sur ce fichier.

# ADR 0020 — Cinq teintes « bijou » pour les échelons

- Date : 9 décembre 2026
- Statut : accepté (décision du porteur du 09/12/2026, 01 h 41, puis choix « teintes bijou » au lieu de teintes vives)
- Amende : la règle « cinq couleurs d'échelon gelées » (`packages/data-utils/src/invariants.js`), et remplace les
  décisions C9 (« aucun bleu ni bleu-sarcelle ») et C14 (« la commune en gris ») du méga-bench UX du 01/12/2026

## Le constat

Sur téléphone, le porteur trouve les cercles de « Qui décide » « fades » : la commune et l'intercommunalité étaient
deux gris, et le trait de 3 px se voyait mal. Il demande cinq couleurs distinctes, vibrantes mais premium, non
politiques, et un effet de profondeur.

## Ce qui a été signalé avant d'exécuter

- Les couleurs d'échelon étaient gelées par ses propres décisions C9 et C14.
- Des teintes vives (rouge, rose, vert, bleu, orange) évoquent chacune un parti en France : risque de lecture politique.
Trois options lui ont été proposées ; il a choisi des teintes profondes, « bijou », loin des couleurs de partis.

## La décision

| Échelon | Teinte | Valeur | sous texte blanc | sur carte sombre | sur fond clair |
|---|---|---|---|---|---|
| Commune | ardoise | `#626a8a` | 5,32:1 | 3,33:1 | 5,10:1 |
| Intercommunalité | pétrole | `#0e7490` | 5,36:1 | 3,31:1 | 5,13:1 |
| Département | cuivre (inchangé) | `#b45309` | 5,02:1 | 3,53:1 | 4,81:1 |
| Région | prune | `#a8409e` | 5,40:1 | 3,28:1 | 5,17:1 |
| Parlement | encre (inchangé) | `#1d1d1f` | — | encre du thème en sombre | — |

- Deux contraintes à la fois, mesurées : au moins 4,5:1 sous le texte blanc des pastilles d'initiales, au moins 3:1
  sur la carte sombre pour les traits (WCAG 1.4.11). L'exception documentée de la région en sombre (2,49:1) disparaît.
- Distance à chaque couleur de donnée (votes et variante daltonienne, jauge du budget, quiz, badge de candidature,
  ambre) mesurée en écart de couleur : l'ardoise a été déplacée (première valeur à 3,1 de l'abstention daltonienne,
  quasi identique) ; la plus proche donnée est désormais à 14 au moins pour les trois nouvelles teintes. Le cuivre,
  inchangé, reste proche du « contre » daltonien (écart 4,7), comme avant cet ADR.
- Teintes de fond (`TEINTES_PAR_MODE`) recalculées sous l'amplitude 22 (règle des neutres).
- Profondeur : chaque anneau est un disque plein de la teinte de fond de son échelon, trait de 5 px, ombre douce.
- Le nom de l'échelon reste toujours écrit : la couleur ne porte rien seule, et n'est jamais celle d'un parti.

## Ce qui ne change pas

Les couleurs de vote, de la jauge, du quiz, du Hub et l'ambre de l'ordinateur ; le principe : l'interface reste neutre,
les couleurs ne servent qu'à identifier.
