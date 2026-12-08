---
type: adr
numero: "0019"
source: docs/adr/0019-plafonds-de-taille-de-texte.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0019-plafonds-de-taille-de-texte.md` : toute modification passe par une PR sur ce fichier.

# ADR 0019 — Deux plafonds de taille de texte : les très grands titres et l'action critique

- Date : 8 décembre 2026
- Statut : accepté (décision du porteur du 08/12/2026, 22 h 56)
- Amende : la règle D-5 du 05/11/2026 (« aucun plafond de taille de texte hors des libellés d'onglets »), gardée par
  `mono/apps/mobile/tests/conformite.test.mjs`

## Le constat

Bench fictif du 08/12/2026 (run 48133321470), Martine sur iPhone SE, texte d'accessibilité au plus grand :
- l'en-tête de l'accueil se coupait en « Re / pèr / e » et « Publi / catio / n » ;
- le bouton « Commencer » débordait (« Commen / cer », première lettre rognée) ;
- les titres se coupaient au milieu des mots (« publ / ique », « habite / z- / vous ») ; l'écran de bienvenue faisait
  sept écrans de haut.

À cette taille, un mot plus large que l'écran se coupe forcément : aucune mise en page ne l'évite sans plafond.

## La décision

Le porteur : « On autorise `maxFontSizeMultiplier` uniquement sur les très grands titres (accueil) et les boutons
d'action critiques (Commencer). Le corps du texte reste librement zoomable. »

- Deux plafonds nommés, et seulement eux : `PLAFOND_TEXTE = { grandTitre: 1.5, actionCritique: 2 }`
  (`mono/apps/mobile/src/lib/theme.ts`).
- `grandTitre` : « La vie publique, près de chez vous. » (bienvenue), « Où habitez-vous ? » et la marque « Repère »
  (accueil). À 1,5 fois, ces titres restent plus grands que tout le texte courant agrandi.
- `actionCritique` : le libellé « Commencer » (et « Continuer ») de la bienvenue ; le bouton grandit avec son texte.
- En très grand texte (échelle de police ≥ 1,6), les outils de l'en-tête passent sous la marque au lieu de l'écraser.

## Ce qui reste interdit

- Tout autre plafond, tout nombre nu (`maxFontSizeMultiplier={1.2}`), et `adjustsFontSizeToFit` partout.
- Les deux plafonds hors de `ui/bienvenue.tsx` et `app/index.tsx`.
- La garde le vérifie, et prouve qu'elle attrape un plafond interdit (`conformite.test.mjs`).

## Écarté

- Garder la règle sans exception : l'en-tête et le bouton restaient cassés au plus grand texte.
- `adjustsFontSizeToFit` : la taille varierait d'un écran à l'autre, sans règle lisible.
- Un plafond global : contraire au Dynamic Type, et à la promesse d'un texte librement agrandi.
