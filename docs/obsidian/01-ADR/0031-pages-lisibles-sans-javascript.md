---
type: adr
numero: "0031"
source: docs/adr/0031-pages-lisibles-sans-javascript.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0031-pages-lisibles-sans-javascript.md` : toute modification passe par une PR sur ce fichier.

# ADR 0031 — Des pages lisibles sans JavaScript, écrites à la construction

- Date : 23 décembre 2026
- Statut : **accepté** par le porteur le 23 décembre 2026, option A, en deux temps (voir « Décision »)
- Demande : mandat du 23/12/2026, P2 (« sans JS, la page affiche titre + donnée sourcée + date »).

## Le constat

- L'application web est une page unique (`web.output: "single"`). Depuis #222, `index.html` porte un écran d'ouverture ;
  sans JavaScript, il n'y a ni donnée, ni source, ni date.
- Les notes de vitesse sont déjà tenues (90 à 93 sur mobile avec commune, 23/12) : ce chantier ne se justifie pas par elles.
  Il sert les moteurs de recherche, les vieux appareils, les réseaux coupés en route et l'accès sans script.

## Ce qui bloque la demande telle quelle

**Une fiche par commune (Melun et 2 ou 3 autres) demande une adresse propre à la commune.** L'invariant 2 dit : « Aucune
adresse réseau ne porte un code de commune ». Qui ouvre `/commune/melun` dit au réseau quelle commune l'intéresse. C'est la
même objection que pour les pages de commune côté serveur, écrites à la construction ou non.

## Les options

| | Ce que c'est | Pour | Contre |
|---|---|---|---|
| A. Trois pages communes à tous | « Calendrier », « Sources et dates », « Ce que fait Repère », en HTML simple, écrites à chaque publication | Aucun invariant touché ; environ 200 lignes ; rien à hydrater | Pas de fiche de commune |
| B. A, plus une page **par département** | Les communes d'un département dans une même page | Même règle que les données : « découpées par département » | Pages lourdes ; Paris et 7 départements |
| C. Pages par commune | La demande d'origine | Meilleure porte d'entrée depuis un moteur | **Amende l'invariant 2** |
| D. Rendu statique d'Expo pour toute l'application | `web.output: "static"` | Un seul code | Réécriture des écrans qui lisent l'appareil au premier rendu ; risque de décalage à l'hydratation |

Les fiches Sénat portent le nom d'un élu, pas celui d'une commune : elles entrent dans A si le porteur le veut, **toutes ou
aucune**. En choisir trois serait mettre trois élus en avant (invariant 3).

## Décision

1. **Calendrier seul d'abord.** Fait avec cet ADR.
2. **Ensuite** (fait, seconde PR) : les pages sans commune dans l'adresse, accueil, Parlement, dictionnaire, fiche sénateur
   (identifiant du sénateur). Toutes les fiches de sénateurs ou aucune : en choisir quelques-unes les mettrait en avant (invariant 3).
3. **Interdit** : `/commune/{code}`, `/melun` et toute adresse qui dit une commune. L'invariant 2 n'est pas amendé.

## Comment

- Le contenu est écrit dans la balise `<noscript>` de la page de l'écran (`scripts/sans-js.mjs`, `scripts/seo.mjs`). Aucune
  adresse nouvelle ; avec JavaScript, rien ne change et aucun texte figé ne se montre.
- La page dit quand elle a été écrite, qu'elle ne se met pas à jour seule, et la date du relevé de chaque agenda (invariant 9).
  Agenda absent à la construction : la page le dit et donne le lien officiel (invariant 5).
- Mêmes calculs que l'écran, par `@repere/core`. Aucun script, aucune image. Le service worker ne la garde pas.
- **Défaut trouvé en route** : Cloudflare Pages suit une réécriture avant de regarder les fichiers. Les neuf pages par écran
  écrites depuis le 26/11 (titre, description) n'étaient jamais servies : `/a-venir` répondait l'accueil. Un écran qui a sa
  page n'a plus de réécriture (`scripts/cloudflare.mjs`).

## Les fiches de sénateurs

- `/senateur/{identifiant du Sénat}` et `/senateurs` (liste alphabétique) : des pages entières, sans script, qui mènent à
  l'application. Écrites à la construction, toutes ou aucune ; un sénateur qui quitte le Sénat perd sa page à la publication
  suivante.
- Elles montrent le groupe, la circonscription, le début du mandat, les organismes, la source et la date. Jamais un nombre de
  travaux, une présence, un patrimoine (invariants 3 et 8), ni une photo.
- Elles ne sont pas dans `sitemap.xml` : à décider par le porteur.
- Invariant 2 vérifié par un test : aucune adresse écrite ne porte une commune.

## Limite

Un moteur qui exécute JavaScript lit l'application, pas `<noscript>`. Le gain porte sur les lecteurs et outils sans script,
et sur les aperçus de lien, qui reçoivent enfin le titre de l'écran.
