---
type: dashboard
tags: [meta, dashboard]
---

# Repère — tableau de bord

## Santé du projet

![[Sante-Projet]]

```dataview
TABLE actualise_le AS "Actualisé", pr_ouvertes AS "PR ouvertes", issues_p0 AS "P0", issues_p1 AS "P1", ci_statut AS "CI main", site_http AS "HTTP prod", collecte_age_heures AS "Collecte (h)", collecte_statut AS "État collecte"
FROM "00-Meta"
WHERE type = "sante-projet"
SORT file.mtime DESC
LIMIT 1
```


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
