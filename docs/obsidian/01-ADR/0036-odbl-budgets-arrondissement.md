---
type: adr
numero: "0036"
source: docs/adr/0036-odbl-budgets-arrondissement.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0036-odbl-budgets-arrondissement.md` : toute modification passe par une PR sur ce fichier.

# ADR 0036 — Utilisation de l'ODbL pour les budgets d'arrondissement

- Date : 24 décembre 2026
- Statut : **accepté** par le porteur le 24 décembre 2026, sous quatre conditions. **À faire relire par un juriste avant publication
  définitive.** Ce document n'est pas un avis juridique ; le texte de la licence fait foi.
- Les numéros 0033 à 0035 sont ceux de brouillons non retenus, gardés hors du dépôt.

## Le constat

- Paris a 17 budgets d'arrondissement (« états spéciaux ») : Paris Centre, puis le 5e au 20e. La Ville les publie sur Open Data Paris,
  sous Open Database License (ODbL) 1.0. Aucune source sous Licence Ouverte ne les donne.
- Le portail va jusqu'à l'exercice **2023**. La copie de data.gouv.fr s'arrête en 2021 : elle n'est pas utilisée.
- Le portail annonce une dernière modification le 25/11/2021, alors que le jeu porte 2023. Cette date n'est donc pas affichée ; l'écran donne
  l'exercice et la date de notre relevé.
- Recoupé : 10e, 8 557 862 €, le montant exact du procès-verbal du conseil du 3 novembre 2022 ; 14e, 39 € d'écart avec sa délibération.

## Ce que la licence demande, et comment Repère le fait

| Objet | Ce que c'est, selon l'ODbL 1.0 | Ce que fait Repère |
|---|---|---|
| `paris-budgets.json` : sommes par arrondissement et par section | **Base dérivée** (extraction et arrangement d'une partie substantielle) | publiée sous ODbL, licence et méthode écrites dans le fichier (4.4 et 4.6) ; le script est public |
| La carte à l'écran | Œuvre produite (*Produced Work*) | mention visible : « Source : Ville de Paris — Open Data Paris — ODbL — 2023 », avec le lien vers la licence (4.3) |
| Les autres fichiers de Repère | Bases indépendantes, réunies dans une collection | leur licence ne change pas, **parce que** le budget reste dans son propre fichier |
| `couverture-idf.json` | ne reprend que l'année du dernier budget, aucun montant | mention affichée quand même |

## Les calculs de Repère sont-ils une base dérivée ?

- **Les sommes : oui.** Elles sont donc sous ODbL, et le Manifeste le dit.
- **Médianes, évolutions, comparaisons : aucune n'est faite avec ce jeu aujourd'hui.** Si l'une l'était : enregistrée dans un fichier, elle
  serait une base dérivée, à publier sous ODbL ; calculée à l'écran seulement, une œuvre produite, à mentionner.
- **Règle** : jamais ce jeu et une donnée sous une autre licence dans un même fichier.

## Garde-fous

1. La collecte s'arrête si le portail n'annonce plus l'ODbL. Passage à la Licence Ouverte 2.0 dès que la Ville la choisit.
2. Seule une année où les 17 unités sont présentes est publiée. Une année passée est dite « données 2023, pas le budget actuel ».
3. Budget absent : « Données non publiées pour cet arrondissement », jamais un zéro.

## À corriger dans nos têtes : le chômage de l'Insee

L'Insee diffuse en général sous Licence Ouverte. Mais le fichier de chômage que Repère lit est une republication d'un autre service public
(« Tableau de bord des mobilités durables »), sous **ODbL** (page du jeu relue le 24/12/2026). La mention affichée est donc juste et reste.
Lire le taux directement chez l'Insee ferait tomber cette contrainte : à étudier.

## À poser au juriste

1. L'attribution à l'écran suffit-elle, le lien vers la licence étant sur le mot « ODbL » ?
2. Les sommes publiées forment-elles bien une base dérivée, et le fichier séparé suffit-il à ne pas étendre l'ODbL au reste ?
