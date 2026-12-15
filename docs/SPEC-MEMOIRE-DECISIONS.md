# Spécification — La mémoire des décisions

*Rédigée le 15/12/2026. Aucune ligne de code. À valider par le porteur, de préférence après le bilan du test
« Concierge » (`docs/CONCIERGE-MVP/`).*

## 1. Concept

Une décision publique locale passe par des étapes, publiées par des producteurs différents et à des dates différentes.
Aujourd'hui, Repère montre chaque étape là où elle est publiée : un projet aidé dans « Où va mon argent », une
délibération dans « Délibérations », un vote dans « Parlement ». Le citoyen doit les relier seul.

**La mémoire des décisions relie ces pièces en un seul fil, dans l'ordre**, et dit pour chaque étape si elle est
documentée ou non :

```
Annonce  →  Vote  →  Financement  →  Exécution  →  Bilan
```

| Étape | Question à laquelle elle répond | Exemple (dossier Capucins) |
|---|---|---|
| **Annonce** | Quand l'intention est-elle devenue publique ? | Inscription au budget, nov. 2023 |
| **Vote** | Qui a décidé, quand, avec quel résultat ? | Conseil municipal du 23/05/2024 |
| **Financement** | Qui paie quoi ? | DPV de l'État, 73 336 € sur 91 670 € HT |
| **Exécution** | A-t-on fait ce qui était décidé ? | Marché lancé ; réalisation non documentée |
| **Bilan** | À quel coût final, avec quel résultat constatable ? | Non documenté |

**Ce que la mémoire n'est pas.**
- Elle ne fait **pas d'évaluation** : pas de note, pas de « tenu / pas tenu », pas de couleur de réussite. Invariants 3
  et 6 : aucun classement, rien qui gamifie.
- Elle n'est **pas un suivi de promesses**. Promesse ≠ position ≠ vote ≠ action : une annonce n'est qu'une étape
  publiée par une source officielle, jamais une promesse de campagne.

## 2. Modèle de données (proposition)

Un **fil** par décision ; chaque fil porte des **étapes** ; chaque étape porte au moins une **pièce** sourcée.

```
Fil {
  id            : identifiant stable (ex. "77288-dpv-2024-capucins-maternelle")
  commune       : code Insee (rattachement principal ; jamais deviné, voir § 5)
  objet         : intitulé neutre, repris d'une source (jamais réécrit par une IA)
  theme         : un thème de la liste fixe existante (école, sécurité, logement…), choisi par règle de mots-clés
  etapes        : Etape[5]   (toujours les cinq, dans l'ordre)
  maj           : date de la dernière vérification du fil
}

Etape {
  type          : "annonce" | "vote" | "financement" | "execution" | "bilan"
  statut        : "documente" | "non_documente"
  pieces        : Piece[]    (vide si non documenté)
  note_absence  : phrase vraie quand non documenté (ex. "Aucun avis d'attribution trouvé dans les sources ouvertes")
}

Piece {
  date          : date de l'acte (AAAA-MM-JJ), à l'heure de Paris
  fait          : une phrase factuelle, montants compris
  montant       : nombre en euros, avec "HT" ou "TTC" explicite, ou null
  source        : { producteur, licence, url, publie_le, releve_le }   (invariant 4)
  primaire      : true | false   (secondaire = agrégateur, presse)
  rapprochement : "identifiant" | "montant_et_intitule" | "manuel"
}
```

**Stockage** :
- Un fichier par département, comme les délibérations : `/data/fils/<dep>.json`. L'adresse ne dit jamais la commune
  lue (invariant 2).
- Rien n'est stocké sur l'appareil hors du magasin existant (`store.js`).

## 3. Statuts factuels

Deux statuts seulement, par étape :

- **« documenté »** : au moins une pièce, avec sa source, sa date et son lien, dit que l'étape a eu lieu.
- **« non documenté »** : aucune pièce trouvée dans les sources ouvertes. La phrase dit *où on a cherché*, jamais que
  l'étape n'a pas eu lieu (doctrine du vide, invariant 5).

**Statuts refusés, et pourquoi.**

| Statut refusé | Raison du refus |
|---|---|
| « en retard », « tenu », « non tenu », « abandonné » | Ce sont des jugements. Ils supposent une date ou un engagement que la source ne donne pas toujours. |
| « en cours » | Il exigerait de savoir que l'étape a commencé et pas fini : deux faits rarement publiés. |
| Une barre de progression (3/5) | Un score déguisé (invariant 3). Les cinq étapes s'affichent toujours, chacune avec son statut écrit. |

La **fraîcheur** (invariant 9) s'applique au fil entier : « vérifié le JJ mois AAAA ». Un fil non revérifié depuis la
dernière publication de ses sources est dit « publication précédente ».

## 4. Sources possibles, par étape

| Étape | Source | Déjà dans Repère ? | Licence | Remarque |
|---|---|---|---|---|
| Annonce | Budget primitif, décisions modificatives (PDF de la ville) | Non | Variable | PDF de mairie : **interdit au produit** (ADR 0005). Manuel seulement. |
| Annonce | Délibérations SCDL (« inscription », « programme ») | Oui, 10 communes (#137 vise 30) | Celle du jeu | Seule voie automatisable aujourd'hui. |
| Vote | Délibérations SCDL | Oui, même couverture | Celle du jeu | Le SCDL porte souvent le résultat du vote, pas le décompte. |
| Financement | Projets aidés par l'État (DGCL : DETR, DSIL, DPV, DSID) | **Oui, toute l'Île-de-France** | Licence Ouverte 2.0 | La pièce la plus fiable et la plus couverte : **point de départ naturel d'un fil**. |
| Financement | Comptes de la commune (OFGL) | Oui | Licence Ouverte | Agrégés : ne rattachent pas une dépense à un projet. |
| Exécution | Données essentielles des marchés publics (DECP) | Non (reporté par décision du porteur) | Licence Ouverte | Volume trop lourd sans agrégation ; c'est l'unique source ouverte d'attribution. |
| Exécution | Avis BOAMP | Non | Licence Ouverte | À vérifier ; ne couvre pas toutes les procédures adaptées. |
| Bilan | Compte administratif de la commune | Non (OFGL l'agrège) | Licence Ouverte | Pas de détail par opération dans les données ouvertes. |
| Bilan | Procès-verbal de réception de travaux | Non | — | Rarement publié ; document administratif communicable sur demande. |

**Lecture** : les étapes Annonce, Vote et Financement sont accessibles par des données ouvertes, au moins pour une
partie des communes. Les étapes Exécution et Bilan ne le sont pratiquement jamais : la plupart des fils auront deux
étapes « non documenté ». C'est vrai, utile à dire, et c'est la limite principale du concept (§ 6).

## 5. Rapprochement des pièces : la difficulté technique centrale

Relier une délibération à une ligne de la DGCL n'est pas donné : aucun identifiant commun. Trois niveaux, du plus sûr au
moins sûr :

1. **Identifiant** : une référence explicite (numéro de délibération cité dans un jeu de données). Rare.
2. **Montant et intitulé** : même commune, même année, montant identique, intitulés proches.
   - Exemple Capucins : 73 336 € et 91 670 € dans les sources A et B.
   - Seul rapprochement automatique acceptable, et il doit être **affiché comme tel** (« rapprochés par le montant »).
3. **Manuel** : rapprochement fait par une personne, daté, signé « vérifié par Repère ». Nécessite une validation du
   porteur, comme le fil éditorial (`data/evenements/`, skill `valider-un-fait`).

**Interdit** : rapprocher par similarité sémantique produite par une IA (« utiliser l'IA pour générer du contenu affiché »
est exclu). Un rapprochement incertain n'est pas fait ; l'étape reste « non documenté ».

## 6. Limites

1. **Couverture.** Les délibérations ouvertes couvrent 10 communes sur 1 266 (#137 vise 30). Pour toutes les autres, les
   étapes Annonce et Vote seront « non documenté » par défaut. Melun, par exemple, n'est pas couverte.
2. **Exécution et bilan quasi absents des données ouvertes.** Le fil sera souvent à moitié vide. C'est honnête, mais le
   test Concierge doit dire si un fil à moitié vide reste utile.
3. **Coût éditorial.** Le rapprochement manuel coûte du temps : le dossier exemple a demandé de trouver et recouper quatre documents de trois producteurs (la durée n'a pas été mesurée). Un fil
   automatique sans validation risque l'erreur de rattachement, la plus grave pour la confiance.
4. **Neutralité du choix des fils.** Choisir quelles décisions suivre est un acte éditorial. Règle proposée : un fil naît
   de **toute** ligne de projet aidé de la commune, jamais d'une sélection, et ne se « met en avant » jamais.
5. **Invariants touchés.** Un nouveau fichier publié par département ne touche aucun invariant. Une nouvelle clé de
   stockage sur l'appareil en toucherait un (invariant 2) : aucune n'est prévue.
6. **Pas d'ADR maintenant** (consigne du porteur). Si le concept est retenu, une ADR fixera les statuts (§ 3) et les
   règles de rapprochement (§ 5) avant le code.

## 7. Première tranche proposée (après validation, pas cette semaine)

**Fils construits à partir des projets aidés par l'État seulement**, déjà publiés pour toute l'Île-de-France :

- l'étape Financement est documentée ;
- les quatre autres sont « non documenté », avec la phrase d'absence ;
- dans les 10 à 30 communes couvertes, la délibération est rapprochée par le montant quand il est identique.

**Aucune donnée nouvelle.** Elle répond au test central pour Melun : « qu'a décidé ma commune pour les écoles ? » rend
cinq projets datés et chiffrés, chacun avec son fil.
