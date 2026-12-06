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
WHERE type = "retour"
SORT choice(gravite = "p0", 0, choice(gravite = "p1", 1, choice(gravite = "p2", 2, 3))) ASC, date DESC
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
\n## Santé et couverture des données\n\n- [[Sante-Projet|État de santé du projet]]\n- [Rapport de couverture des communes](../../coverage.md)\n