# Schema reel du fichier des scrutins de l'Assemblee nationale

Produit par `outils/echantillon_scrutins.py` a partir du fichier telecharge
par la collecte quotidienne. **Ce document est engendre : ne le modifie pas a la main.**

- Fichiers dans l'archive : **20364**
- Fichiers ouverts pour le tirage : **3000** (pas de 6)
- Fichiers decrits : **3000** — tous ceux qui ont ete ouverts
- Cles distinctes trouvees : **95**
- Fichier montre en entier plus bas : `QANR5L17QE3059.json` (le plus riche de l'echantillon)

## Arborescence des cles

`vu` = nombre d'OCCURRENCES de la cle, tous fichiers confondus — pas un
nombre de fichiers : une cle situee dans une liste est comptee une fois par
element. Une cle vue beaucoup moins souvent que les autres est un cas
particulier, et l'ingestion doit la traiter comme facultative. Les cles vues
une seule fois sont reprises a part, plus bas.

| chemin | type | vu | exemples |
|---|---|---|---|
| `question.@xmlns` | texte | 3000 | http://schemas.assemblee-nationale.fr/referentiel |
| `question.@xmlns:xsi` | texte | 3000 | http://www.w3.org/2001/XMLSchema-instance |
| `question.@xsi:type` | texte | 3000 | QuestionEcrite_Type |
| `question.uid` | texte | 3000 | QANR5L17QE1 · QANR5L17QE10002 |
| `question.identifiant.numero` | texte | 3000 | 1 · 10002 |
| `question.identifiant.regime` | texte | 3000 | 5eme Republique |
| `question.identifiant.legislature` | texte | 3000 | 17 |
| `question.type` | texte | 3000 | QE |
| `question.indexationAN.rubrique` | texte | 3000 | administration · sécurité routière |
| `question.indexationAN.teteAnalyse` | vide | 3000 |  |
| `question.indexationAN.analyses.analyse` | texte | 3000 | Assermentation des gardes particuliers · Évaluation comparée du 80 km/h et du 90 km/h sur les routes départementales |
| `question.auteur.identite.acteurRef` | texte | 3000 | PA794946 · PA793254 |
| `question.auteur.identite.mandatRef` | texte | 3000 | PM843311 · PM842432 |
| `question.auteur.groupe.organeRef` | texte | 3000 | PO845401 · PO845470 |
| `question.auteur.groupe.abrege` | texte | 3000 | RN · HOR |
| `question.auteur.groupe.developpe` | texte | 3000 | Rassemblement National · Horizons & Indépendants |
| `question.minInt.organeRef` | texte | 3000 | PO847641 · PO855123 |
| `question.minInt.abrege` | texte | 3000 | Justice · Transports |
| `question.minInt.developpe` | texte | 3000 | Ministère de la justice · Ministère auprès du ministre de l’aménagement du territoire et de la décentralisation, ... |
| `question.minAttribs.minAttrib.infoJO.typeJO` | texte | 1650 | JO_QUESTION |
| `question.minAttribs.minAttrib.infoJO.dateJO` | texte | 1650 | 2024-10-01 · 2024-10-15 |
| `question.minAttribs.minAttrib.infoJO.pageJO` | vide | 1650 |  |
| `question.minAttribs.minAttrib.infoJO.numJO` | vide | 1650 |  |
| `question.minAttribs.minAttrib.infoJO.urlLegifrance` | vide | 1650 |  |
| `question.minAttribs.minAttrib.infoJO.referenceNOR` | vide | 1650 |  |
| `question.minAttribs.minAttrib.denomination.organeRef` | texte | 1650 | PO847641 · PO847661 |
| `question.minAttribs.minAttrib.denomination.abrege` | texte | 1650 | Justice · Agriculture, souveraineté alimentaire et forêt |
| `question.minAttribs.minAttrib.denomination.developpe` | texte | 1650 | Ministère de la justice · Ministère de l’agriculture, de la souveraineté alimentaire et de la forêt |
| `question.textesQuestion.texteQuestion.infoJO.typeJO` | texte | 2999 | JO_QUESTION |
| `question.textesQuestion.texteQuestion.infoJO.dateJO` | texte | 2999 | 2024-10-01 · 2025-09-30 |
| `question.textesQuestion.texteQuestion.infoJO.pageJO` | texte | 2999 | 5016 · 8338 |
| `question.textesQuestion.texteQuestion.infoJO.numJO` | texte | 2999 | 20240025 · 20250039 |
| `question.textesQuestion.texteQuestion.infoJO.urlLegifrance` | vide | 2999 |  |
| `question.textesQuestion.texteQuestion.infoJO.referenceNOR` | vide | 2999 |  |
| `question.textesQuestion.texteQuestion.texte` | texte | 2999 | M. Antoine Villedieu attire l'attention de M. le garde des sceaux, ministre de la justi... · M. Julien Rancoule attire l'attention de M. le ministre auprès du ministre de l'aménage... |
| `question.textesReponse.texteReponse.infoJO.typeJO` | texte | 1888 | JO_QUESTION |
| `question.textesReponse.texteReponse.infoJO.dateJO` | texte | 1888 | 2024-12-10 · 2026-06-23 |
| `question.textesReponse.texteReponse.infoJO.pageJO` | texte | 1888 | 6668 · 5733 |
| `question.textesReponse.texteReponse.infoJO.numJO` | texte | 1888 | 20240035 · 20260025 |
| `question.textesReponse.texteReponse.infoJO.urlLegifrance` | vide | 1888 |  |
| `question.textesReponse.texteReponse.infoJO.referenceNOR` | vide | 1888 |  |
| `question.textesReponse.texteReponse.texte` | texte | 1888 | Le décret n° 2020-128 du 18 février 2020, pris en application de la loi n° 2019-222 du ... · L'évaluation de l'abaissement de la vitesse maximale autorisée (VMA) à 80 km/h sur le r... |
| `question.cloture.codeCloture` | texte | 1977 | REP_PUB · FM |
| `question.cloture.libelleCloture` | texte | 1977 | Réponse publiée · Fin de mandat |
| `question.cloture.dateCloture` | texte | 1977 | 2024-12-10 · 2026-06-23 |
| `question.cloture.infoJO.typeJO` | texte | 1888 | JO_QUESTION |
| `question.cloture.infoJO.dateJO` | texte | 1888 | 2024-12-10 · 2026-06-23 |
| `question.cloture.infoJO.pageJO` | texte | 1888 | 6668 · 5733 |
| `question.cloture.infoJO.numJO` | texte | 1888 | 20240035 · 20260025 |
| `question.cloture.infoJO.urlLegifrance` | vide | 1888 |  |
| `question.cloture.infoJO.referenceNOR` | vide | 1888 |  |
| `question.signalement` | vide | 2845 |  |
| `question.renouvellements` | vide | 2673 |  |
| `question.minAttribs.minAttrib[]` | liste | 1350 | de 2 a 8 entrees |
| `question.minAttribs.minAttrib[].infoJO.typeJO` | texte | 3793 | JO_QUESTION · JO_LOI_DECRET |
| `question.minAttribs.minAttrib[].infoJO.dateJO` | texte | 3793 | 2025-09-30 · 2025-10-07 |
| `question.minAttribs.minAttrib[].infoJO.pageJO` | vide | 3793 |  |
| `question.minAttribs.minAttrib[].infoJO.numJO` | vide | 3793 |  |
| `question.minAttribs.minAttrib[].infoJO.urlLegifrance` | vide | 3793 |  |
| `question.minAttribs.minAttrib[].infoJO.referenceNOR` | vide | 3793 |  |
| `question.minAttribs.minAttrib[].denomination.organeRef` | texte | 3793 | PO855123 · PO855077 |
| `question.minAttribs.minAttrib[].denomination.abrege` | texte | 3793 | Transports · Intérieur |
| `question.minAttribs.minAttrib[].denomination.developpe` | texte | 3793 | Ministère auprès du ministre de l’aménagement du territoire et de la décentralisation, ... · Ministère de l'intérieur |
| `question.renouvellements.renouvellement.infoJO.typeJO` | texte | 230 | JO_QUESTION |
| `question.renouvellements.renouvellement.infoJO.dateJO` | texte | 230 | 2026-02-17 · 2026-02-10 |
| `question.renouvellements.renouvellement.infoJO.pageJO` | vide | 230 |  |
| `question.renouvellements.renouvellement.infoJO.numJO` | texte | 230 | 20260007 · 20260006 |
| `question.renouvellements.renouvellement.infoJO.urlLegifrance` | vide | 230 |  |
| `question.renouvellements.renouvellement.infoJO.referenceNOR` | vide | 230 |  |
| `question.textesReponse` | vide | 1112 |  |
| `question.cloture` | vide | 1023 |  |
| `question.renouvellements.renouvellement[]` | liste | 97 | de 2 a 7 entrees |
| `question.renouvellements.renouvellement[].infoJO.typeJO` | texte | 269 | JO_QUESTION |
| `question.renouvellements.renouvellement[].infoJO.dateJO` | texte | 269 | 2026-01-13 · 2026-05-05 |
| `question.renouvellements.renouvellement[].infoJO.pageJO` | vide | 269 |  |
| `question.renouvellements.renouvellement[].infoJO.numJO` | texte | 269 | 20260002 · 20260018 |
| `question.renouvellements.renouvellement[].infoJO.urlLegifrance` | vide | 269 |  |
| `question.renouvellements.renouvellement[].infoJO.referenceNOR` | vide | 269 |  |
| `question.signalement.dateDepotSignal` | texte | 155 | 2026-03-23 · 2025-05-19 |
| `question.signalement.infoJO.typeJO` | texte | 155 | JO_QUESTION |
| `question.signalement.infoJO.dateJO` | texte | 155 | 2026-03-24 · 2025-05-20 |
| `question.signalement.infoJO.pageJO` | vide | 155 |  |
| `question.signalement.infoJO.numJO` | texte | 155 | 20260012 · 20250020 |
| `question.signalement.infoJO.urlLegifrance` | vide | 155 |  |
| `question.signalement.infoJO.referenceNOR` | vide | 155 |  |
| `question.cloture.infoJO` | vide | 89 |  |
| `question.textesQuestion.texteQuestion[]` | liste | 1 | 2 entree(s) |
| `question.textesQuestion.texteQuestion[].infoJO.typeJO` | texte | 2 | JO_QUESTION |
| `question.textesQuestion.texteQuestion[].infoJO.dateJO` | texte | 2 | 2026-04-14 · 2026-04-21 |
| `question.textesQuestion.texteQuestion[].infoJO.pageJO` | texte | 2 | 3061 · 3536 |
| `question.textesQuestion.texteQuestion[].infoJO.numJO` | texte | 2 | 20260015 · 20260016 |
| `question.textesQuestion.texteQuestion[].infoJO.urlLegifrance` | vide | 2 |  |
| `question.textesQuestion.texteQuestion[].infoJO.referenceNOR` | vide | 2 |  |
| `question.textesQuestion.texteQuestion[].texte` | texte | 2 | M. Sylvain Carrière alerte Mme la ministre de la santé, des familles, de l'autonomie et... |
| `question.textesQuestion.texteQuestion[].erratum` | texte | 1 | Au lieu de « 1,1g/L, pouvant atteindre 25 g/L localement. Dans dix villages proches de ... |

## Cles vues UNE SEULE FOIS

Ce sont les cas particuliers : elles n'existent que dans certains fichiers.
C'est exactement ce que l'ancien tirage — les soixante premiers par ordre
alphabetique — ratait par construction. Une ingestion doit les traiter
comme facultatives.

- `question.textesQuestion.texteQuestion[]`
- `question.textesQuestion.texteQuestion[].erratum`

## Un fichier entier, listes tronquees a trois entrees

```json
{
  "question": {
    "@xmlns": "http://schemas.assemblee-nationale.fr/referentiel",
    "@xmlns:xsi": "http://www.w3.org/2001/XMLSchema-instance",
    "@xsi:type": "QuestionEcrite_Type",
    "uid": "QANR5L17QE3059",
    "identifiant": {
      "numero": "3059",
      "regime": "5eme Republique",
      "legislature": "17"
    },
    "type": "QE",
    "indexationAN": {
      "rubrique": "agriculture",
      "teteAnalyse": null,
      "analyses": {
        "analyse": "Application de la responsabilité élargie du producteur aux emballages horticoles"
      }
    },
    "auteur": {
      "identite": {
        "acteurRef": "PA793094",
        "mandatRef": "PM842327"
      },
      "groupe": {
        "organeRef": "PO845425",
        "abrege": "DR",
        "developpe": "Droite Républicaine"
      }
    },
    "minInt": {
      "organeRef": "PO855094",
      "abrege": "Transition écologique, biodiversité, forêt, mer et pêche",
      "developpe": "Ministère de la transition écologique, de la biodiversité, de la forêt, de la mer et de la pêche"
    },
    "minAttribs": {
      "minAttrib": [
        {
          "infoJO": {
            "typeJO": "JO_QUESTION",
            "dateJO": "2025-01-14",
            "pageJO": null,
            "numJO": null,
            "urlLegifrance": null,
            "referenceNOR": null
          },
          "denomination": {
            "organeRef": "PO855094",
            "abrege": "Transition écologique, biodiversité, forêt, mer et pêche",
            "developpe": "Ministère de la transition écologique, de la biodiversité, de la forêt, de la mer et de la pêche"
          }
        },
        {
          "infoJO": {
            "typeJO": "JO_LOI_DECRET",
            "dateJO": "2025-10-05",
            "pageJO": null,
            "numJO": null,
            "urlLegifrance": null,
            "referenceNOR": null
          },
          "denomination": {
            "organeRef": "PO873450",
            "abrege": "Transition écologique, biodiversité, forêt, mer et pêche",
            "developpe": "Ministère de la transition écologique, de la biodiversité, de la forêt, de la mer et de la pêche"
          }
        },
        {
          "infoJO": {
            "typeJO": "JO_LOI_DECRET",
            "dateJO": "2025-10-13",
            "pageJO": null,
            "numJO": null,
            "urlLegifrance": null,
            "referenceNOR": null
          },
          "denomination": {
            "organeRef": "PO873679",
            "abrege": "Transition écologique, biodiversité et négociations internationales",
            "developpe": "Ministère de la transition écologique, de la biodiversité et des négociations internationales sur le climat et la nature"
          }
        }
      ]
    },
    "textesQuestion": {
      "texteQuestion": {
        "infoJO": {
          "typeJO": "JO_QUESTION",
          "dateJO": "2025-01-14",
          "pageJO": "107",
          "numJO": "20250002",
          "urlLegifrance": null,
          "referenceNOR": null
        },
        "texte": "M. Nicolas Ray alerte Mme la ministre de la transition écologique, de la biodiversité, de la forêt, de la mer et de la pêche sur les difficultés que pose l'application de la responsabilité élargie du producteur (REP) aux emballages horticoles. La filière horticole et pépinière a en effet recours de longue date à des pots et conteneurs pour la production, le transport et la commercialisation des plantes. Ces contenants sont des supports de culture indispensables qui font partie intégrante du processus de production. Sans cette protection rigide qui garantit une bonne circulation de l'eau, une filtration des UV et la protection des racines contre la lumière, les plantes ne pourraient vivre au-delà de quelques jours. Ces pots et conteneurs sont par ailleurs parfaitement adaptés à la mécanisation de certains travaux horticoles, réduisent les coûts de transport et peuvent servir de support pour le <em>marketing</em> et l'affichage réglementaire. Ils sont ainsi indispensables à l'ensemble de la filière et ne devraient donc pas être considérés comme un emballage entrant dans le champ de la filière de responsabilité élargie du producteur (REP) soumis aux obligations de la loi « AGEC » et de ses extensions. L'impact environnemental de ces pots fait d'ailleurs l'objet d'une attention toute particulière d'un secteur qui, par nature, est sensible aux enjeux écologiques. Ainsi, depuis près de 20 ans, la Fédération nationale des producteurs de l'horticulture et des pépinières (FNPHP), par le biais de l'Association des artisans du végétal, récupère ces pots grâce à la mise en place d'une consigne dans le but de les réemployer. Actuellement, 40 % de leurs pots reviennent dans leurs serres et pépinières et les contenants qui arrivent en fin de vie sont recyclés <em>via</em> un partenaire industriel pour les transformer en tuteurs ou mobiliers de jardin. Or, dans le cadre de l'application de la REP, la prise en compte de cette consigne n'est pas assurée par les différents organismes agréés par l'État et une éco-contribution est appliquée sur chaque pot ou conteneur vendu aux clients particuliers. Pourtant, le règlement européen relatif aux emballages et aux déchets d'emballage avait bien prévu de ne pas taxer les emballages réutilisables lors de leur première utilisation mais uniquement lorsque ceux-ci deviennent des déchets. C'est pourquoi il est urgent d'améliorer le fonctionnement de la REP pour les emballages horticoles afin de permettre au système de consigne et à la filière de recyclage des pots usagés d'être considérés comme aussi étant vertueux que la filière traditionnelle de transformation et de valorisation des déchets. Par ailleurs, dans un souci de simplification, l'obligation de déclaration auprès d'un organisme agréé mérite également d'être réformée. En effet, actuellement, un producteur détaillant est tenu de faire deux déclarations différentes pour une même plante selon son circuit de commercialisation. Pour la mise sur le marché des pots de culture lorsqu'ils sont directement vendus au détail, la déclaration doit se faire auprès des organismes Citéo, Adeplhe, ou Leko, agréés par l'État, tandis que pour la vente aux professionnels, la déclaration doit être faite auprès d'ADIVALOR. Cette lourdeur administrative est pénalisante et une harmonisation serait bénéfique. Afin de soutenir la filière horticole et pépinière française, qui génère près de 170 000 emplois et d'importantes retombées économiques, et afin de limiter l'impact environnemental des pots et conteneurs horticoles, il lui demande si une simplification du dispositif de la responsabilité élargie du producteur (REP) sur les emballages horticoles est envisagée pour permettre de valoriser les systèmes de consigne et les filières de recyclage internes à la filière et ainsi éviter aux producteurs détaillants y ayant recours de facturer une éco-contribution à leurs clients."
      }
    },
    "textesReponse": {
      "texteReponse": {
        "infoJO": {
          "typeJO": "JO_QUESTION",
          "dateJO": "2026-05-26",
          "pageJO": "4679",
          "numJO": "20260021",
          "urlLegifrance": null,
          "referenceNOR": null
        },
        "texte": "L'obligation de mise en place d'une filière à responsabilité élargie des producteurs pour les emballages, que ceux-ci soient destinés aux ménages ou aux professionnels, est une obligation européenne. À ce titre, la définition d'un emballage relève du droit européen, et notamment la directive européenne 94/62/CE qui sera remplacée prochainement par le règlement européen (UE) 2025/40 relatif aux emballages et aux déchets d'emballages. Selon le règlement emballages et déchets d'emballages, entré en vigueur le 22 janvier 2025 et applicable à partir du 12 août 2026, seul le pot destiné à accompagner la plante uniquement lors de la phase \"vente et transport\" est considéré comme un emballage. Cette définition est en phase avec le périmètre de la directive antérieure.  Pour répondre à leur obligation de responsabilité élargie des producteurs, les metteurs sur le marché de pots horticoles à destination des ménages doivent donc, soit adhérer à un éco-organisme agréé, soit mettre en place un système individuel qui devra également être agréé par l'Etat. Dans le premier cas, afin de simplifier les démarches pour les metteurs sur le marché de petite taille, des déclarations simplifiées de mise sur le marché, avec un barème simplifié, ont été mises en place par les éco-organismes. Dans le second cas, les producteurs qui décideraient de mettre en place un système individuel peuvent, s'ils le souhaitent, déployer un système de consigne afin de s'assurer de la reprise de leurs déchets d'emballages.  Par ailleurs, la filière des emballages ménagers ne disposant pas d'obligation d'affichage de la contribution à la filière REP, contrairement à la filière REP des équipements électriques et électroniques par exemple, les metteurs sur le marché de pots horticoles n'ont pas d'obligation de refacturer la contribution à la filière REP à leur client, mais peuvent intégrer cette dépense à leur charges internes."
      }
    },
    "cloture": {
      "codeCloture": "REP_PUB",
      "libelleCloture": "Réponse publiée",
      "dateCloture": "2026-05-26",
      "infoJO": {
        "typeJO": "JO_QUESTION",
        "dateJO": "2026-05-26",
        "pageJO": "4679",
        "numJO": "20260021",
        "urlLegifrance": null,
        "referenceNOR": null
      }
    },
    "signalement": {
      "dateDepotSignal": "2026-01-26",
      "infoJO": {
        "typeJO": "JO_QUESTION",
        "dateJO": "2026-01-27",
        "pageJO": null,
        "numJO": "20260004",
        "urlLegifrance": null,
        "referenceNOR": null
      }
    },
    "renouvellements": {
      "renouvellement": [
        {
          "infoJO": {
            "typeJO": "JO_QUESTION",
            "dateJO": "2025-04-22",
            "pageJO": null,
            "numJO": "20250016",
            "urlLegifrance": null,
            "referenceNOR": null
          }
        },
        {
          "infoJO": {
            "typeJO": "JO_QUESTION",
            "dateJO": "2025-12-16",
            "pageJO": null,
            "numJO": "20250050",
            "urlLegifrance": null,
            "referenceNOR": null
          }
        }
      ]
    }
  }
}
```
