# ADR 0050 — La progression dans le parcours Présidentielle 2027

- Date : 2 janvier 2027
- Statut : **accepté** par le porteur le 02/01/2027 (option A : gardée sur l'appareil ; l'option B était « aucune progression gardée »)
- Amende : invariant 2 (contenu de `repere.profil`)

## Le besoin

Le parcours Présidentielle 2027 compte six étapes. Un lecteur qui ferme l'application doit retrouver la sienne.

## Ce qui est gardé

Un seul champ de plus dans `repere.profil`, `progression2027`, avec deux valeurs :

- `entree` : le point d'entrée choisi, parmi trois (`decouvrir`, `voter`, `comprendre`) ;
- `vues` : les étapes vues, parmi six (`election`, `voter`, `institutions`, `verifier`, `agir`, `campagne`).

L'étape en cours se déduit : la première qui n'est pas vue. Elle n'est pas gardée à part.

## Ce qui n'est pas gardé

- Aucune date : ni jour de début, ni jour de fin. Le récapitulatif dit « dans ce parcours ».
- Aucune réponse au quiz, aucune notion à revoir (ADR 0043). Elles vivent le temps de la session : ce qu'une personne ne sait pas ne regarde qu'elle.
- Rien de la simulation : ni candidat choisi, ni vote fictif.
- Aucun compteur, aucune série, aucun pourcentage (invariants 3 et 6).

## Les règles

- Le champ vaut `null` tant que le lecteur n'a pas choisi un point d'entrée. Ouvrir la page n'écrit rien.
- Il n'est jamais transmis, ni porté par une adresse. Toujours deux clés de stockage.
- « Effacer ma progression dans le parcours 2027 », dans Réglages, le remet à `null`.
- Toutes les étapes restent ouvertes, dans n'importe quel ordre : la progression repère, elle ne verrouille pas.

## Le point juridique

L'article 82 de la loi Informatique et Libertés vise toute écriture sur l'appareil, même jamais transmise. Elle se passe de consentement si elle est strictement
nécessaire à un service expressément demandé. Ici, le lecteur commence lui-même un parcours en plusieurs étapes, et rien n'est écrit avant.

*Lecture faite par un agent, pas par un juriste : à faire relire, avec l'ADR 0037.*

## Preuve

- `mono/tests/profil.test.mjs` : `null` par défaut, listes fixes, date, score et réponses jetés (vu rouge avant le code).
- `CLAUDE.md` (invariant 2), son sceau et la page Confidentialité changent dans la même PR que le champ.
- À l'écran, avec le parcours : rien d'écrit avant le choix, reprise à la bonne étape, effacement dans Réglages.
