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
- Statut : **proposé**. Rien n'est codé. Pilote possible en janvier 2027, après décision du porteur.
- Toucherait à : ADR 0005 (site de mairie en lien externe, contenu jamais lu, PDF compris), invariant 8 (jamais de présence ni d'absence).
- Numéro : demandé comme « 0039 », déjà pris par les critères de neutralité des photos.

## Contexte

Mesuré le 26/12/2026 sur data.gouv.fr : 430 jeux de données répondent à « délibérations » ; 46 viennent d'une collectivité d'Île-de-France. Ceux que Repère
ne lit pas sont presque tous des PDF ou des pages web (Les Lilas, Jouarre, Nogent-sur-Marne, Plaine Vallée), souvent sans licence déclarée.
Les données ouvertes en tableau ne couvriront donc pas la plupart des 1 266 communes.

## Ce qui est proposé

Une IA lit un PDF officiel pendant la collecte et en tire quatre champs : numéro, date, objet, matière. L'application n'appelle jamais d'IA : elle reçoit
un fichier public, comme aujourd'hui (invariant 1).

1. **Extraire, jamais résumer.** L'objet est recopié mot pour mot. Un champ absent du PDF reste vide.
2. **Un contrôle sans IA.** L'objet, le numéro et la date sont recherchés dans le texte du PDF. Introuvables à l'identique : la ligne est rejetée.
3. **La présence n'entre jamais.** Les listes de présents, d'absents et de pouvoirs sont retirées du texte avant l'envoi au modèle, et un test le prouve.
4. **La source à côté.** Chaque ligne porte le lien du PDF, la date de lecture et la mention « Extrait automatiquement du document officiel ».
5. **Une relecture.** Au pilote, chaque ligne est relue par le porteur avant publication.
6. **Un périmètre fermé.** Seulement des PDF déposés sur une plateforme de données ouvertes, sous licence ouverte déclarée. Aucun site de mairie parcouru.

## Ce qu'il faut trancher avant de coder

- **Droit** : une délibération peut nommer des habitants (aides, contentieux, personnel). La réutilisation et l'envoi à un prestataire d'IA relèvent du RGPD.
  À faire relire par un juriste ; Repère ne conclut pas.
- **ADR 0005** : l'amender pour les seuls PDF des plateformes de données ouvertes, ou non.
- **Coût** : non mesuré. Le pilote dirait le prix d'une commune avant tout élargissement, sous les plafonds de `docs/AI-WORKSHOP.md`.
- **Seuil d'arrêt** : proposition, moins de 98 % de lignes exactes sur 200 relues à la main, on abandonne.

## Pilote proposé

Une ou deux communes aux PDF sous Licence Ouverte (Les Lilas publie ceux de 2016 à 2018), 200 délibérations, aucune mise en ligne avant le bilan.

## Autre voie, sans IA

Demander aux communes de publier leur liste de délibérations au format national (SCDL). Plus lent, mais la donnée est alors celle de la commune.
