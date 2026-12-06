---
type: dashboard
tags: [meta, dashboard]
---

# Repère — tableau de bord

## ADR

```dataview
TABLE numero AS "N°", statut AS "Statut", file.mtime AS "Mis à jour"
FROM "01-ADR"
WHERE type = "adr"
SORT numero ASC
```

## Retours testeurs — P0 puis P1

```dataview
TABLE issue AS "Issue", gravite AS "Gravité", statut AS "Statut", date AS "Date"
FROM "03-Retours-Testeurs"
WHERE type = "retour" AND contains(["p0", "p1"], lower(gravite))
SORT choice(lower(gravite) = "p0", 0, 1) ASC, date DESC
```

## Specs en cours

```dataview
TABLE statut AS "Statut", date AS "Date"
FROM "02-Specs"
WHERE type = "spec" AND statut != "livrée" AND statut != "abandonnée"
SORT date DESC
```

## TODO critiques des reprises

```dataview
TASK
FROM "00-Meta/Handovers"
WHERE !completed AND (text includes "P0" OR text includes "P1")
SORT file.name DESC
```

## Santé et couverture des données

- [Rapport de couverture des communes](../../coverage.md)
