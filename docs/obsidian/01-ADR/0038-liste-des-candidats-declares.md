---
type: adr
numero: "0038"
source: docs/adr/0038-liste-des-candidats-declares.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0038-liste-des-candidats-declares.md` : toute modification passe par une PR sur ce fichier.

# ADR 0038 — Liste des candidats déclarés, cadrage de neutralité

- Date : 25 décembre 2026
- Statut : **accepté** par le porteur le 25/12/2026. Le point « nom et étiquette » reste **à faire relire par un juriste**.
- Remplace : ADR 0008 (photos des candidats) ; la décision du matin du 25/12/2026, qui ne nommait personne avant la liste officielle.

## Pourquoi

Savoir qui se présente est une question légitime. Un nom est un fait. Le lien de campagne, la photo et le programme posaient problème, pas le nom.

## Ce que montre une ligne, la même pour tous

1. le nom ;
2. la date de la déclaration ;
3. l'étiquette, en texte gris : « Se présente sous l'étiquette : X », ou « Aucune étiquette indiquée » ;
4. un lien vers la source.

Jamais : photo, logo, couleur, site de campagne, programme, biographie, sondage, famille politique, tri par parti, mise en avant, badge sur une fiche
d'élu. Aucune ligne n'est commentée.

**« Sous condition »** (décision du porteur) : écrit sur la ligne quand la personne a elle-même lié sa candidature à une condition qui n'est pas
tombée. Une procédure de justice n'est jamais écrite. La règle
est la même pour tous ; rien n'oblige à ce que plusieurs personnes portent la mention. Au 25/12 : une ligne. Les quatre candidatures liées à une primaire de la droite et du centre ne
portent plus la mention : refus d'un participant le 17/11, abandon constaté par un autre le 14/12, candidatures maintenues.

En tête : « Liste non officielle — déclarations publiques. Liste officielle attendue mars 2027. »

## Qui entre dans la liste

Le Conseil constitutionnel ne publie rien avant le décret de convocation, et aucune liste de déclarations tenue par l'État n'a été trouvée. Règle :

- **définition** : celle de l'Arcom pour 2027, une personne qui « a manifesté publiquement sa volonté de concourir à l'élection », même sous
  condition (recommandation du 4 novembre 2026, point 1.2, relue le 25/12) ;
- **référence** : la liste de LCP-Assemblée nationale, chaîne parlementaire, qui range à part les candidatures potentielles ;
- **preuve** : pour chaque ligne, une source datée. Avec une date : l'article qui la rapporte. Sans date : la liste de LCP.

**Divergence de sources (décision du porteur, 25/12/2026, après-midi)** : un nom que LCP range parmi les candidatures potentielles entre dans la liste
si au moins deux autres médias, indépendants l'un de l'autre, le disent déclaré ; ils sont nommés sur la ligne. La règle vaut pour tous. Au 25/12, elle
fait entrer Delphine Batho et Olivier Becht (Public Sénat, Toute l'Europe). Elle ne fait entrer ni Xavier Bertrand (Toute l'Europe : intention, pas
déclaration) ni Gilles Platret (une seule des deux sources). La page écrit toujours que d'autres personnes ont pu se déclarer.

Écartés : les sites de comparaison, de sondage ou de test, même quand leur fichier est sous licence ouverte.

## L'ordre (le point fragile)

L'ordre chronologique dépend d'une date que les sources ne donnent pas toujours, ou donnent différemment, parfois à plus d'un an d'écart. Choisir une
date, c'est donc choisir une place. Règle :

- la date est celle de la **première déclaration publique faite par la personne elle-même**, jamais celle d'une désignation par un parti ;
- deux dates différentes dans deux sources sérieuses, ou un mois sans jour : « date non établie », à la fin, par ordre alphabétique ;
- même jour : ordre alphabétique. La règle est écrite sur la page.

## Les retraits

Une candidature retirée quitte la liste et passe sous « Candidatures retirées », avec sa date et sa source, sans dire au profit de qui.

## La tenue à jour

La liste supprimée le 25/12 n'avait pas été relue depuis le 11/11 : elle montrait encore des candidatures retirées. Donc :

- relecture à la main au moins une fois par semaine, date écrite sur la page (« Liste relue le… ») ;
- au-delà de 10 jours sans relecture, la page le dit en tête (invariant 9).

## Le passage à la liste officielle

Quand la liste arrêtée par le Conseil constitutionnel est saisie et relue, la page devient « Candidats officiels (Conseil constitutionnel) », avec les
parrainages validés, dans l'ordre officiel. Les déclarations restent accessibles par « Voir les déclarations initiales ». La bascule de l'écran est
automatique ; la saisie ne l'est pas : une ligne fausse ce jour-là toucherait un candidat.

## À faire relire par un juriste

Associer un nom à une étiquette est une donnée d'opinion politique. La personne l'a rendue publique elle-même, ce que le règlement européen admet ; ce
point, et le droit de réponse, sont à confirmer.

## Test de neutralité

« Un directeur de campagne pourrait-il utiliser cette page pour soutenir un candidat ? » Non, si toutes les lignes ont la même forme et si l'ordre suit
une règle écrite. Le risque restant est l'ordre lui-même.

## Où c'est, et les preuves

Relevé : `mono/apps/mobile/src/lib/candidats-declares.json` (l'ordre se calcule, il n'est pas dans le fichier). Preuves : `campagne-2027.test.mjs` (même
forme, source datée, personne en double) et `hub-2027-web.mjs` (ordre refait par le test, aucune image ni couleur propre à une ligne, retraits à part,
alerte de retard, bascule sur une liste officielle d'essai).

Reste à retirer : la recherche de photos de candidats dans `collecte-photos-elus.mjs`, sans effet tant que la liste officielle est vide.
