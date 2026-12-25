---
type: adr
numero: "0040"
source: docs/adr/0040-dictionnaire-point-d-interrogation.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0040-dictionnaire-point-d-interrogation.md` : toute modification passe par une PR sur ce fichier.

# ADR 0040 — Dictionnaire : un « ? » après le terme, jamais un soulignement

- Date : 25 décembre 2026
- Statut : **accepté** (porteur, 25/12/2026)
- Confirme : la décision du 9 novembre 2026, aucun terme souligné vers le dictionnaire.

## Contexte

Le brief « Transmission » du 25/12 demandait un lien texte souligné à la première occurrence d'un terme. La décision du 9/11 l'interdit. Le porteur
tranche : celle du 9/11 prime.

## Décision

- Un terme défini garde l'apparence du texte. Une petite icône « ? » le suit, sur la même ligne.
- Son nom lu et son infobulle : « Comprendre ce terme : » suivi du terme. Zone tactile de 48 px.
- À la première occurrence sur la page seulement.
- Un seul composant : `mono/apps/mobile/src/ui/aide-terme.tsx`.

## Portée

Posé d'abord sur la fiche d'un sénateur, après « Commission permanente » et « Commission d'enquête ». Les boutons « Définition : … » déjà en place sous une phrase
(Qui décide, Finances) ne sont pas soulignés et restent ; les remplacer est un choix à faire en janvier.
