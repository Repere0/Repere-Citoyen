---
type: adr
numero: "0041"
source: docs/adr/0041-extraction-par-ia-au-build.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0041-extraction-par-ia-au-build.md` : toute modification passe par une PR sur ce fichier.

# ADR 0041 — Extraire des données de PDF publics par IA, à la construction

- Date : 26 décembre 2026
- Statut : **accepté par le porteur le 26 décembre 2026** (14 h 44). Rien n'est codé ; le pilote attend les deux conditions écrites plus bas.
- Amende : ADR 0005, pour les seuls PDF décrits au point 6. Un site de mairie reste un lien externe, son contenu n'est pas lu.
- Ne change aucun invariant : l'application n'appelle aucune IA (1), chaque fait garde sa source (4), la présence n'entre jamais (8).
- Numéro : demandé comme « 0039 », déjà pris par les critères de neutralité des photos.

## Décision

> « IA autorisée en extraction sourcée au build uniquement (GitHub Actions + Mistral API), jamais en résumé/interprétation au runtime. Chaque fait extrait cite le PDF source (lien + date + page). » (le porteur)

- **Extraire n'est pas résumer.** Repère recopie un numéro, une date, un objet. Il n'écrit pas ce que la délibération veut dire, ni à la construction, ni dans l'application.
- **La construction n'est pas l'application.** L'IA tourne une fois, dans GitHub Actions. Le lecteur reçoit un fichier public, sans appel à un service.
- **La clé de l'API** vit dans les secrets GitHub, jamais dans le dépôt, les journaux ou les rapports.
- Les résumés « En clair » gardent leur propre règle : relus et validés par le porteur avant toute publication.

## Contexte

Mesuré le 26/12/2026 sur data.gouv.fr : 430 jeux de données répondent à « délibérations » ; 46 viennent d'une collectivité d'Île-de-France. Ceux que Repère
ne lit pas sont presque tous des PDF ou des pages web (Jouarre, Nogent-sur-Marne, Champagne-sur-Seine, Les Lilas depuis 2019), souvent sans licence déclarée.
Les données ouvertes en tableau ne couvriront donc pas la plupart des 1 266 communes.

## Les règles

Une IA lit un PDF officiel pendant la collecte et en tire quatre champs : numéro, date, objet, matière. L'application n'appelle jamais d'IA : elle reçoit
un fichier public, comme aujourd'hui (invariant 1).

1. **Extraire, jamais résumer.** L'objet est recopié mot pour mot. Un champ absent du PDF reste vide.
2. **Un contrôle sans IA.** L'objet, le numéro et la date sont recherchés dans le texte du PDF. Introuvables à l'identique, ou l'objet absent de la page citée : la ligne est rejetée. La matière est recopiée mot pour mot, jamais choisie par l'IA ; absente du PDF, elle reste vide.
3. **La présence n'entre jamais.** Les listes de présents, d'absents et de pouvoirs sont retirées du texte avant l'envoi au modèle, et un test le prouve.
4. **La source à côté.** Chaque ligne porte le lien du PDF, sa date, le numéro de page, la date de lecture et la mention « Extrait automatiquement du document officiel ».
5. **Une relecture.** Au pilote, chaque ligne est relue par le porteur avant publication.
6. **Un périmètre fermé.** Seulement des PDF déposés sur une plateforme de données ouvertes, sous licence ouverte déclarée. Aucun site de mairie parcouru.

## Deux conditions avant le premier envoi à l'API

1. **Droit.** Une délibération peut nommer des habitants (aides, contentieux, personnel). La réutilisation et l'envoi à un prestataire d'IA relèvent du RGPD. À faire relire par un juriste ; Repère ne conclut pas.
2. **Coût.** Non mesuré. Un plafond est écrit avant de lancer, sous ceux de `docs/AI-WORKSHOP.md` ; aucune dépense sans la signaler d'abord.

## Pilote (janvier 2027)

Dix communes au plus, 200 délibérations, aucune mise en ligne avant le bilan. Audit du 26/12/2026 sur data.gouv.fr : les PDF franciliens sous licence déclarée se limitent aux Lilas (2016 à 2018, déjà lus sans IA dans un classeur), aux recueils d'actes de Rosny-sous-Bois et à une synthèse de Champagne-sur-Seine. **Dix communes ne sont donc pas atteignables aujourd'hui** sans qu'une commune déclare sa licence ; le pilote commence par le leur demander.

**Seuil d'arrêt** : moins de 98 % de lignes exactes sur 200 relues à la main, on abandonne.

## Autre voie, sans IA

Demander aux communes de publier leur liste de délibérations au format national (SCDL). Plus lent, mais la donnée est alors celle de la commune.
