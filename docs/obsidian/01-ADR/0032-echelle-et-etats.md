---
type: adr
numero: "0032"
source: docs/adr/0032-echelle-et-etats.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0032-echelle-et-etats.md` : toute modification passe par une PR sur ce fichier.

# ADR 0032 — Échelle typographique et surfaces : garder l'échelle du 25/11, ajouter les jetons qui manquent

- Date : 24 décembre 2026
- Statut : **accepté** par le porteur le 24 décembre 2026, option A. Le public visé a souvent plus de 50 ans : 15 et 13 px
  dégraderaient la lecture.
- **Amendé (porteur, 26 décembre 2026)** : le texte courant et les liens passent de 16 à 17 px, interligne 25. Les titres, les notes, les boutons et les
  pages denses de l'ordinateur ne changent pas. Même raison qu'en A : la lisibilité d'abord.
- Demande : mandat « Accessibilité et finition premium », P1 (échelle 12/13/15/17/21/26/34, surfaces, bordures, textes).

## Le constat

- L'échelle en place compte six tailles : 12, 14, 16, 20, 28, 40 (Step Up, 25/11/2026), et un test refuse les autres.
- L'échelle demandée en compte sept et remplace cinq des six.
- Elle fait passer le texte courant de 16 à 15 px, les notes de 14 à 13 px, le chiffre héros de 40 à 34 px.

## Ce qui gêne

1. **Le texte rétrécit dans un chantier d'accessibilité.** Le lecteur peut agrandir, mais la taille de départ baisse.
2. **Safari sur iPhone zoome tout seul sur un champ de moins de 16 px.** Les champs devraient donc rester à 16, hors échelle.
3. Les hauteurs vérifiées par test (accueil en deux écrans, Ma commune sans défilement sur ordinateur) seraient à remesurer.

## Les options

| | Ce qui change | Pour | Contre |
|---|---|---|---|
| **A. Garder l'échelle, compléter les jetons** (recommandée) | `trait` décoratif et `TRAIT_FORT` à 3:1 (déjà livrés), états survol, enfoncé, désactivé et focus nommés | aucune perte de lisibilité, aucun écran redessiné | l'échelle demandée n'est pas appliquée |
| B. L'échelle demandée, telle quelle | cinq tailles sur six | conforme à la demande | les trois points ci-dessus |
| C. L'échelle demandée, texte courant et champs à 16 | 12/13/16/17/21/26/34 | plus de nuances dans les titres | 16 et 17 se confondent ; notes à 13 px |

## Hors de cette décision

Aucune teinte bleutée décorative nouvelle, pas d'or : déjà tranché. L'ardoise des abstentions vient de l'invariant 7 et ne change pas.
Le mode clair existe et reste (décision du même jour) : les correctifs valent pour les deux modes.

## Conséquence

- L'échelle reste 12, 14, 16, 20, 28, 40, gardée par `tests/echelle.test.mjs`.
- Un seul tableau d'états, `ETAT` (`lib/theme.ts`) : enfoncé, éteint, atténué, en retrait. Avant : dix opacités d'appui et trois
  boutons éteints différents, écrits à la main. Une garde refuse toute valeur en dur.
- Un texte atténué reste à 4,5:1 au moins. Avant, la légende des hémicycles tombait à 0,4 d'opacité quand un groupe était choisi.
