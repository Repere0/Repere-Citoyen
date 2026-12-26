---
type: adr
numero: "0044"
source: docs/adr/0044-cartes-commune-et-dictionnaire.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0044-cartes-commune-et-dictionnaire.md` : toute modification passe par une PR sur ce fichier.

# ADR 0044 — Deux cartes à partager de plus : le résumé d'une commune, un mot du dictionnaire

- Date : 26 décembre 2026
- Statut : **accepté** (porteur, 26/12/2026)
- Complète : les règles des cartes en image du 25/12/2026 (`packages/core/src/cartes.js`), inchangées.

## Décision

- **Résumé d'une commune.** Une formule fixe, la même partout : dépense par habitant du dernier exercice publié, médiane des communes d'Île-de-France
  de sa taille, premier projet aidé du relevé le plus récent. Source et date en pied. Une ligne absente ne s'écrit pas.
- **Un mot du dictionnaire.** Le mot, sa définition entière, son texte officiel et la date de relecture. Seulement les mots dont la référence a été relue.
- Fond `#0A0A0A`, 1080 × 1920, logo. La carte ne se dessine qu'à l'ouverture de la feuille de partage.
- Aucun texte pré-écrit n'accompagne l'image.

## Exceptions

- **Paris** : pas de carte-résumé. Commune et département à la fois, elle serait comparée à tort aux autres.
- **« Suffrage universel »** : le contrôle des cartes prend « ont voté » pour un vote et refuse la carte. Le contrôle reste strict ; ce mot n'a pas d'image.

## Limite dite au porteur

Une dépense par habitant placée à côté d'une médiane peut servir d'argument dans une campagne municipale, dans un sens ou dans l'autre. La carte ne
nomme aucun élu, n'écrit ni écart ni adjectif, et la même formule vaut pour toutes les communes. Si l'usage la détourne, elle se retire.
