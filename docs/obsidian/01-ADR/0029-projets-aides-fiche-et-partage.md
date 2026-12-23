---
type: adr
numero: "0029"
source: docs/adr/0029-projets-aides-fiche-et-partage.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0029-projets-aides-fiche-et-partage.md` : toute modification passe par une PR sur ce fichier.

# ADR 0029 — Projets aidés : une ligne par projet, une fiche, une carte à partager

- Date : 23 décembre 2026
- Statut : **accepté** par le porteur le 23/12/2026 à 9 h 23, après contrôle des invariants (neutralité, ni compteur ni
  classement, D27, ni page de commune côté serveur ni traceur) (demande du 23/12/2026, 1 h 52 : « ergonomie horrible, scrolling trop
  long, plus compact et compréhensible, pouvoir partager en carte chaque projet, le mettre plus en avant »).
- N'amende aucun invariant. Amende l'ADR 0027 sur la forme de la liste et de l'aperçu ; ses règles de fond restent
  (titre accentué, intitulé officiel gardé, thème attribué par Repère, ordre de la source).

## Le constat (Paris et Melun, 390 × 844)

- Titre, recherche et deux rangées de filtres occupaient plus de la moitié de l'écran : **un seul projet visible**.
- Le premier projet, ouvert d'office, disait trois fois le même montant.
- Le partage d'un projet n'existait pas.

## La décision

1. **Aperçu dans Finances** : la somme en grand, puis trois projets récents à feuilleter (ordre de la source, jamais
   par montant). Chacun ouvre sa fiche. Hauteur inchangée : 318 px à Melun.
2. **Liste** : une ligne par projet (thème, titre, montant, part du coût), groupée par année. Les filtres passent
   derrière « Filtrer ».
3. **Fiche d'un projet** : le montant, « 80 € sur 100 € du coût déclaré viennent de l'État (calcul Repère) » avec sa
   barre, la phrase du site, le nom complet de l'aide, l'intitulé officiel, la source.
4. **Carte de partage** : l'accroche est un fait, toujours le même : « tant d'euros de l'État pour ce projet ». Aucune
   accroche écrite par une machine, aucun superlatif.

## Conséquence sur les contrôles

Le détail n'est plus ouvert d'office : `meme-verite.mjs` ouvre la fiche du projet le plus récent avant de lire la phrase.
L'exigence ne change pas, elle est à un geste de plus.
