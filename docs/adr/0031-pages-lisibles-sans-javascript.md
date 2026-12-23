# ADR 0031 — Des pages lisibles sans JavaScript, écrites à la construction

- Date : 23 décembre 2026
- Statut : **proposé**, en attente du porteur. Rien n'est appliqué.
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

## Recommandation

**A**, d'abord avec le seul Calendrier, puis mesurer. Conditions :

1. Chaque page écrit sa date de construction et la date de sa source. Une page gardée après sa publication ne se dit jamais
   actuelle (invariant 9).
2. Le service worker ne la met pas en cache : `estDocument` l'exclut déjà, un test le garde.
3. Mêmes données, mêmes phrases que l'application, par les fonctions de `@repere/core`. Aucun texte écrit à la main.
4. Un lien vers l'application, aucun script, aucune image distante.

## Questions au porteur

1. A seule, ou A puis B ?
2. Les 348 fiches de sénateurs : dedans ou dehors ?
3. C reste-t-il exclu ? Un oui à C amende l'invariant 2 et demande un ADR propre.
