---
type: adr
numero: "0028"
source: docs/adr/0028-travaux-du-senat.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0028-travaux-du-senat.md` : toute modification passe par une PR sur ce fichier.

# ADR 0028 — Travaux du Sénat et fiche d'un sénateur : ce qui est montré, ce qui ne l'est pas

- Date : 16 décembre 2026
- Statut : **accepté** (porteur, 16/12/2026, 18 h 26 : les quatre compromis ci-dessous sont validés). Les données et
  leurs conditions avaient été acceptées le même jour (15 h 48 puis 16 h 34, conditions 1 à 8).
- Condition ajoutée le même jour : moins de 200 px avant la première carte sur téléphone. Les filtres passent dans une
  feuille (voir « Filtres compacts » plus bas).
- N'amende aucun invariant. S'appuie sur D27 (ADR 0004) pour les photos et sur les invariants 3, 4, 5, 8 et 9.

## Ce qui est construit

- Un écran « Travaux du Sénat » (`/senat-travaux`). Il a huit catégories dans un ordre fixe : séances publiques,
  textes et propositions de loi, rapports, auditions, commissions d'enquête, questions, ordre du jour, travaux en
  commission.
- Une catégorie n'est demandée qu'à son ouverture. Les textes et les rapports sont découpés par année, les questions
  par mois.
- L'écran a quatre filtres et une recherche dans les titres :
  - le thème, quand le Sénat en publie un ;
  - l'organisme (la commission), quand il est publié ;
  - la période (année ou mois) ;
  - le sénateur.
- Une fiche par sénateur (`/senateur?m=<matricule>`), demandée à son ouverture. Elle montre :
  - la photo libre et son crédit, sinon les initiales ;
  - le groupe, la circonscription et le début du mandat en cours ;
  - les organismes dont il est membre ;
  - ses travaux rattachés, par catégorie ;
  - le lien vers sa fiche officielle.
- Chaque entrée s'ouvre sur une fiche détaillée : date, type, organisme, auteurs, résumé publié par le Sénat s'il
  existe, lien officiel et source.

## Les compromis à valider

1. **Photos : sur la fiche seulement, pas dans la liste des 348.**
   - La liste du Parlement garde les initiales.
   - Une vignette pèse jusqu'à 25 Ko, et la liste en ferait lire environ 200. Ce poids n'a pas été mesuré : le
     conteneur ne joint ni Commons ni le site publié.
   - Les photos sont publiées une par fichier (`senat/photos/<matricule>.json`), avec un index des matricules. La fiche
     ne demande que la sienne.
2. **L'agenda dit qu'il n'a pas de licence précisée.**
   - Le flux iCal de senat.fr n'en déclare aucune. L'écran écrit « Source : Sénat — licence non précisée par le Sénat
     pour ce flux » plutôt que d'inventer la Licence Ouverte.
   - Repère n'en reprend que le titre, la date, l'heure, l'organisme et le lien, comme le prévoit la condition 4.
3. **Les travaux publiés vont du plus récent au plus ancien ; l'agenda suit l'ordre du calendrier.**
   - Aucun ordre par nombre.
   - Le fichier d'index porte le nombre d'entrées de chaque catégorie, pour la chaîne et le banc. Ce nombre n'est
     jamais affiché, et aucun nombre n'est attaché à un sénateur.
   - « Voir plus » ne dit pas combien il en reste.
4. **Le filtre « commission » est le nom de l'organisme publié.**
   - Il n'apparaît que lorsque la catégorie en publie plus d'un : rapports, enquêtes, auditions, réunions de commission.
   - Un texte ou une question n'a pas d'organisme dans les données ouvertes. Repère n'en déduit aucun.

## Ce qui reste interdit, et comment c'est gardé

`apps/mobile/tests/senat-travaux-web.mjs` mesure ces règles sur un téléphone de 390 px. Les fichiers du test sont
produits par la fonction de découpage réelle.

- **Aucun compteur par sénateur ; ni présence, ni absence, ni patrimoine, ni rang.** Preuve : un compteur ajouté à la
  fiche fait tomber le contrôle.
- **Aucun titre coupé sans « Lire tout ».** La coupure est mesurée sur le rendu, en hauteur et en largeur. Preuve :
  des titres forcés sur une ligne, sans « Lire tout », font tomber trois contrôles.
- **Un auteur non rattaché reste écrit tel que publié, sans lien.** Le rattachement se fait par nom unique parmi les
  sénateurs en fonction.
- **Commission d'enquête** : le résumé du Sénat et le lien vers le rapport sont donnés, avec la mention « composition
  non disponible dans les données actuelles ». Aucune composition n'est déduite.
- **Source et date de mise à jour par le Sénat sur chaque écran.** Sans date publiée, l'écran donne la date du relevé
  par Repère.
- **Agenda injoignable à la collecte : l'écran le dit.** Il n'affiche pas une liste vide muette.
- **Clés du magasin.** `sen-t:`, `sen-f:` et `sen-p:` sont admises avec un nom de fichier ou un matricule du Sénat
  (cinq chiffres et une lettre). Un code de commune est refusé, preuve faite (`tests/magasin-cles.test.mjs`).

## Plus tard (hors de cette décision)

- La composition historique des commissions d'enquête.
- L'historique des séances publiques, à tirer des comptes rendus intégraux.

## Filtres compacts (porteur, 16/12/2026, 18 h 26)

- **Constat.** Il y avait environ 520 px de filtres avant la première carte (titre, phrase d'introduction, période, recherche,
  sénateur, thèmes).
- **Correctif.**
  - Sous le titre : les catégories, puis une ligne avec la recherche et un bouton « Filtres ». Le bouton affiche la
    période (« 2026 », « décembre 2026 ») et le nombre de filtres en plus.
  - La période, le sénateur, le thème et l'organisme sont dans une feuille.
  - Un filtre actif revient en puce amovible. Cette rangée n'apparaît que s'il y en a.
  - La phrase d'introduction passe au pied de l'écran, près de la source.
- **Mesure à 390 px** (`senat-travaux-web.mjs`).
  - Du titre à la première carte : 180 px, pour un plafond de 200 px.
  - Depuis le haut de la fenêtre : 268 px, contre 544 px avant. La barre de navigation et la date de publication sont
    comprises : elles sont communes à tous les écrans.
