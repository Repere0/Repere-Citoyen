---
type: adr
numero: "0024"
source: docs/adr/0024-non-votants.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0024-non-votants.md` : toute modification passe par une PR sur ce fichier.

# ADR 0024 — Dire combien de députés n'ont pas pris part à un scrutin

- Date : 15 décembre 2026
- Statut : **proposé, NON appliqué**. Décision du porteur du 15/12/2026 : rédiger, ne pas appliquer ; à reprendre après
  le retour du Concierge MVP.
- Amenderait : invariant 8 (« jamais de donnée de présence ou d'absence »).
- Ce qui est appliqué à la place (V10.1 P0-2, même jour) : « 296 députés ont voté. L'Assemblée compte 574 députés en
  exercice au 15 décembre 2026. » Deux faits publiés, chacun daté, aucune soustraction (`phraseVotants`, @repere/core).

## Le constat (mesuré le 15/12/2026 sur les fichiers publiés par Repère)

- Le champ `nv` de l'index des scrutins est le nombre de **votants**, pas de non-votants : scrutin n° 10426,
  220 pour + 0 contre + 76 abstentions = 296 = `nv`.
- Le fichier des groupes (AMO, relevé du 15/12) compte 574 députés en exercice.
- Repère ne publie, par scrutin, ni la liste officielle des « non-votants » ni l'effectif en exercice le jour du vote.

## Ce que l'ADR permettrait

Écrire, sous le décompte d'un scrutin ordinaire ou solennel :
« 278 députés n'ont pas pris part à ce vote (calcul Repère : effectif en exercice moins votants). »

## Pourquoi ce n'est pas anodin (à trancher avant d'appliquer)

1. **C'est une donnée d'absence**, au sens exact de l'invariant 8. Le lecteur la lira comme « absents », même si la
   phrase dit « n'ont pas pris part ».
2. **L'effectif du jour du vote n'est pas publié par Repère.** Avec le fichier d'aujourd'hui, un scrutin de juillet
   serait calculé sur l'effectif de décembre (sièges vacants, remplacements) : le chiffre serait faux pour les anciens
   scrutins. Il faudrait l'effectif à la date du scrutin, donc une donnée nouvelle.
3. **« Ne pas prendre part » ne veut pas dire « absent ».** Le président de séance ne vote pas par usage ; un député peut
   être présent et ne pas voter ; un autre, absent, peut voter par délégation (son vote compte parmi les votants).
   L'Assemblée publie elle-même une liste de « non-votants » qui n'est pas la différence effectif − votants.
4. **Le risque d'un classement implicite** (invariant 3) : un nombre d'absents par scrutin appelle sa comparaison
   d'un scrutin à l'autre, puis d'un groupe à l'autre, puis d'un député à l'autre.

## Conditions proposées si le porteur l'accepte

- Jamais au niveau d'un groupe ni d'un député : un seul nombre, pour le scrutin entier.
- L'effectif **à la date du scrutin**, lu dans une source officielle avec sa date ; à défaut, rien.
- La phrase dit « n'ont pas pris part au vote », jamais « absents », et rappelle la délégation de vote.
- Mention « Calcul Repère » et méthode en clair (invariant 4).
- Une garde : aucune ligne de code ne soustrait `nv` d'un effectif sans passer par la fonction unique de cette ADR.

## Garde en vigueur tant que l'ADR n'est pas appliquée

`apps/mobile/tests/votants-web.mjs` : sur la page des votes, aucun « n'ont pas pris part », « absent(s) »,
« non-votants » ni la différence calculée n'apparaît ; `tests/votants.test.mjs` : `phraseVotants` n'écrit que le nombre
de votants et l'effectif daté.
