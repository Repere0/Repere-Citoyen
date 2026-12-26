---
type: adr
numero: "0042"
source: docs/adr/0042-accueil-sans-barriere.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0042-accueil-sans-barriere.md` : toute modification passe par une PR sur ce fichier.

# ADR 0042 — L'accueil d'abord : plus aucun écran avant, et le prénom à la demande

- Date : 26 décembre 2026
- Statut : **accepté** (porteur, 26/12/2026)
- Amende : l'ADR 0009 (question du prénom à la première ouverture) et l'ADR 0017 (moment où elle est posée). Le contenu de `repere.profil` ne change pas (invariant 2).

## Contexte

À la première ouverture, un écran couvrait l'accueil : le logo, la promesse, « Comment doit-on vous appeler ? » et « Commencer ». Sur ordinateur, une
introduction en trois points le précédait. Le Manifeste promet un accès « sans condition ». Un écran à passer, même facultatif, en est une.

## Décision

- Plus rien ne couvre l'accueil. La promesse en est le titre, le seul de niveau 1, et la recherche de commune suit.
- Le prénom reste facultatif. Il se donne dans Réglages (« Choisir un prénom ») ou par « Personnaliser » sur un lien partagé. « Bonjour » et le prénom s'affichent alors.
- Sans commune, l'accueil montre l'agenda du Parlement de la semaine et un lien « Voir un exemple : Cachan ». L'exemple n'est pas retenu sur l'appareil.
- Le tour en trois étapes de l'ordinateur ne s'ouvre plus de lui-même ; « Comment ça marche » l'ouvre.
- La date de publication s'écrit « Mise à jour le 26 décembre 2026 » au lieu de « Éd. 26 déc. 2026 ». C'est la date de la publication de Repère ;
  chaque donnée garde la sienne (invariants 4 et 9).

## Conséquence

Rien n'est écrit sur l'appareil tant que le lecteur n'a rien choisi. Les profils déjà gardés ne changent pas.

## Preuve

`mono/apps/mobile/tests/onboarding-web.mjs` (390 et 1 440 px) et `chaine.test.mjs` : aucun écran avant l'accueil, un seul titre de niveau 1, rien de gardé.
