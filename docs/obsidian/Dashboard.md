---
type: meta
tags: [meta, tableau-de-bord]
---

# Tableau de bord du coffre

> [!info] Les tableaux ci-dessous demandent le module communautaire **Dataview** (Paramètres → Modules
> complémentaires de la communauté → Dataview). Sans lui, Obsidian affiche le code de la requête.

## Veille citoyenne : les 5 dernières

```dataview
TABLE WITHOUT ID file.link AS "Texte", date AS "Publié le", statut AS "Statut", source AS "Source"
FROM "07-Veille"
WHERE type = "veille"
SORT date DESC
LIMIT 5
```

## Veille : ce qui reste à traiter

```dataview
LIST
FROM "07-Veille"
WHERE statut = "à traiter"
SORT date DESC
```

## Journal des décisions : les 5 dernières PR fusionnées

```dataview
TABLE WITHOUT ID file.link AS "PR", date AS "Fusionnée le", auteur AS "Auteur"
FROM "06-Decisions"
WHERE type = "PR"
SORT date DESC
LIMIT 5
```
