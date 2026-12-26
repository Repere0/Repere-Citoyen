---
type: adr
numero: "0043"
source: docs/adr/0043-quiz-sans-jeu.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0043-quiz-sans-jeu.md` : toute modification passe par une PR sur ce fichier.

# ADR 0043 — Le quiz civique sans points, sans rangs, sans partage

- Date : 26 décembre 2026
- Statut : **accepté** (porteur, 26/12/2026)
- Remplace : l'ADR 0010 (points et rangs au quiz). Amende les invariants 2 (`points` sort de `repere.profil`) et 6 (plus aucune exception).

## Contexte

Depuis le 13 novembre, le quiz donnait dix points par réponse juste, dix rangs de « Néo-citoyen » à « Sage », une série et une carte à partager. Le
Manifeste dit que Repère n'est ni un jeu ni un classement. Une exception, même cantonnée au vocabulaire, le contredisait.

Le porteur garde le quiz si au moins dix questions sont justes. Relues une par une le 26 décembre : 46 définitions, dont trois reformulées
(« Promulgation » pouvait se lire « votée par le président », « Sénat » se réduisait à « L'autre chambre », la motion de censure est déposée par des députés).

## Décision

- Une série de cinq questions : une définition, quatre mots, un seul juste.
- Après chaque réponse : l'explication du dictionnaire et le texte officiel qui la fonde, en lien.
- À la fin : les notions à revoir, chacune avec sa définition. Aucun chiffre de réussite.
- Une question n'est posée que si son mot a une référence officielle relue (`packages/core/src/references-mots.js`) : 31 mots.
- Retirés : points, rangs, série, jauge, trophées, phrases de félicitation, carte de partage.

## Conséquences

- `repere.profil` ne garde plus de total. Un ancien total n'est plus lu et disparaît au prochain réglage enregistré.
- Les articles budgétaires du code général des collectivités territoriales ne sont pas cités : leurs numéros ont changé au 1er janvier 2026.
- Le vert et le rouge du quiz restent (ADR 0009), avec la coche et le mot écrits.

## Preuve

`mono/apps/mobile/tests/quiz.test.mjs`, `quiz-ecran-web.mjs` et `mono/tests/profil.test.mjs`.
