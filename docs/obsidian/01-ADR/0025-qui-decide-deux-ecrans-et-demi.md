---
type: adr
numero: "0025"
source: docs/adr/0025-qui-decide-deux-ecrans-et-demi.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0025-qui-decide-deux-ecrans-et-demi.md` : toute modification passe par une PR sur ce fichier.

# ADR 0025 — Qui décide sur téléphone : 2,5 écrans au plus, les cercles gardés

- Date : 15 décembre 2026
- Statut : **accepté** (décision du porteur, 15/12/2026, 23 h 48) ; **amendé le 16/12/2026** (D-3 et lien direct, plafond non tenu, voir plus bas).
- N'amende aucun invariant. Remplace, pour la seule page Qui décide sur téléphone, l'objectif « 2 écrans » (1 688 px à
  390 × 844).

## Le constat (mesuré à 390 × 844, Melun, données du dépôt)

| État | Hauteur | Écrans |
|---|---|---|
| Avant V10.1 P1-3 | 2 913 px | 3,5 |
| Après l'accordéon (PR #148) | 1 965 px | 2,3 |
| Après le préfet sur une ligne | 1 909 px | 2,3 |
| Objectif « 2 écrans » | 1 688 px | 2,0 |

Il reste 221 px au-dessus de l'objectif. Ils viennent des cercles de Qui décide (environ 400 px).

## La décision

- Les cercles restent : ils sont l'identité de Qui décide et répondent au logo (porteur, 15/12/2026).
- La carte du préfet passe sur une ligne (nom et titre), avec la précision « ce n'est pas le préfet de votre
  département » et la source à un geste. Le titre se lit en entier : la ligne peut passer à deux lignes pour un nom
  long, jamais une ellipse.
- La règle « 1 900 px au plus » du porteur n'est pas tenue (1 909 px) : Qui décide est accepté à **2,5 écrans au plus**
  (2 110 px) sur téléphone.
- L'ordinateur ne change pas (version PC gelée, décision du 10/12/2026).

## La garde

`apps/mobile/tests/qui-decide-court-web.mjs` :

- la page ne dépasse pas 1 950 px (mesure du jour plus une marge de 41 px). Elle empêche de revenir en arrière, sans
  prétendre que l'objectif de 2 écrans est atteint ;
- la ligne du préfet porte son nom et « Préfet de région », sans texte coupé ; le bloc tient en 150 px ; « Source et
  contrôle » reste présent.

Preuve : sur le rendu d'avant, les deux contrôles tombent (1 965 px ; bloc de 200 px) ; sur un rendu intermédiaire où
le titre était coupé (« Préfet de régi… »), le contrôle d'ellipse tombe. Verts après le correctif.

## Amendement du 16 décembre 2026 : D-3 et le lien direct reviennent, le plafond n'est pas tenu

Décision du porteur (16/12/2026, 0 h 59) : sur les niveaux repliés du téléphone, les pastilles « ce que ça décide pour
vous » (D-3, 02/12/2026) et le nom de l'élu en **lien direct** vers sa fiche (parcours V11 commune → élu en un geste)
reviennent. Le lien est un frère du bouton d'accordéon (`aria-expanded`, `aria-controls`), jamais imbriqué dedans.

Pour limiter la hauteur sans retirer D-3 : sur téléphone replié, l'étiquette « Ce que ça décide pour vous » n'est plus
affichée (elle reste dans le nom accessible du groupe) et les pastilles sont plus serrées (26 px). Aucun texte coupé.

| État (390 × 844, Melun) | Hauteur | Écrans |
|---|---|---|
| Préfet sur une ligne (15/12) | 1 909 px | 2,3 |
| D-3 + lien direct, pastilles normales | 2 549 px | 3,0 |
| D-3 + lien direct, pastilles compactes (retenu) | 2 339 px | 2,8 |
| Plafond de cette ADR | 2 110 px | 2,5 |

**Écart : 229 px au-dessus du plafond.** D-3 n'est pas retirée (consigne du porteur). La garde de hauteur passe à
2 400 px : elle empêche de revenir en arrière, elle ne prétend pas que le plafond est tenu. À trancher par le porteur :
relever le plafond à 3 écrans, ou réduire ailleurs (les cercles, environ 400 px).

## Ce qui reste ouvert

- Passer sous 1 688 px demanderait de réduire les cercles. Ce n'est pas décidé.
- La donnée est celle du **préfet de région** : le libellé « Préfet du département » serait faux tant que la liste
  des préfets de département n'est pas publiée par Repère.
