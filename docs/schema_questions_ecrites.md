# Schema reel du fichier des scrutins de l'Assemblee nationale

Produit par `outils/echantillon_scrutins.py` a partir du fichier telecharge
par la collecte quotidienne. **Ce document est engendre : ne le modifie pas a la main.**

- Fichiers dans l'archive : **20845**
- Fichiers ouverts pour le tirage : **3000** (pas de 6)
- Fichiers decrits : **3000** — tous ceux qui ont ete ouverts
- Cles distinctes trouvees : **104**
- Fichier montre en entier plus bas : `QANR5L17QE1009.json` (le plus riche de l'echantillon)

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
| `question.minAttribs.minAttrib.infoJO.typeJO` | texte | 1706 | JO_QUESTION |
| `question.minAttribs.minAttrib.infoJO.dateJO` | texte | 1706 | 2024-10-01 · 2024-10-15 |
| `question.minAttribs.minAttrib.infoJO.pageJO` | vide | 1706 |  |
| `question.minAttribs.minAttrib.infoJO.numJO` | vide | 1706 |  |
| `question.minAttribs.minAttrib.infoJO.urlLegifrance` | vide | 1706 |  |
| `question.minAttribs.minAttrib.infoJO.referenceNOR` | vide | 1706 |  |
| `question.minAttribs.minAttrib.denomination.organeRef` | texte | 1706 | PO847641 · PO847661 |
| `question.minAttribs.minAttrib.denomination.abrege` | texte | 1706 | Justice · Agriculture, souveraineté alimentaire et forêt |
| `question.minAttribs.minAttrib.denomination.developpe` | texte | 1706 | Ministère de la justice · Ministère de l’agriculture, de la souveraineté alimentaire et de la forêt |
| `question.textesQuestion.texteQuestion.infoJO.typeJO` | texte | 2999 | JO_QUESTION |
| `question.textesQuestion.texteQuestion.infoJO.dateJO` | texte | 2999 | 2024-10-01 · 2025-09-30 |
| `question.textesQuestion.texteQuestion.infoJO.pageJO` | texte/vide | 2999 | 5016 · 8338 |
| `question.textesQuestion.texteQuestion.infoJO.numJO` | texte/vide | 2999 | 20240025 · 20250039 |
| `question.textesQuestion.texteQuestion.infoJO.urlLegifrance` | vide | 2999 |  |
| `question.textesQuestion.texteQuestion.infoJO.referenceNOR` | vide | 2999 |  |
| `question.textesQuestion.texteQuestion.texte` | texte | 2999 | M. Antoine Villedieu attire l'attention de M. le garde des sceaux, ministre de la justi... · M. Julien Rancoule attire l'attention de M. le ministre auprès du ministre de l'aménage... |
| `question.textesReponse.texteReponse.infoJO.typeJO` | texte | 1852 | JO_QUESTION |
| `question.textesReponse.texteReponse.infoJO.dateJO` | texte | 1852 | 2024-12-10 · 2026-06-23 |
| `question.textesReponse.texteReponse.infoJO.pageJO` | texte | 1852 | 6668 · 5733 |
| `question.textesReponse.texteReponse.infoJO.numJO` | texte | 1852 | 20240035 · 20260025 |
| `question.textesReponse.texteReponse.infoJO.urlLegifrance` | vide | 1852 |  |
| `question.textesReponse.texteReponse.infoJO.referenceNOR` | vide | 1852 |  |
| `question.textesReponse.texteReponse.texte` | texte | 1852 | Le décret n° 2020-128 du 18 février 2020, pris en application de la loi n° 2019-222 du ... · L'évaluation de l'abaissement de la vitesse maximale autorisée (VMA) à 80 km/h sur le r... |
| `question.cloture.codeCloture` | texte | 1954 | REP_PUB · FM |
| `question.cloture.libelleCloture` | texte | 1954 | Réponse publiée · Fin de mandat |
| `question.cloture.dateCloture` | texte | 1954 | 2024-12-10 · 2026-06-23 |
| `question.cloture.infoJO.typeJO` | texte | 1870 | JO_QUESTION |
| `question.cloture.infoJO.dateJO` | texte | 1870 | 2024-12-10 · 2026-06-23 |
| `question.cloture.infoJO.pageJO` | texte/vide | 1870 | 6668 · 5733 |
| `question.cloture.infoJO.numJO` | texte/vide | 1870 | 20240035 · 20260025 |
| `question.cloture.infoJO.urlLegifrance` | vide | 1870 |  |
| `question.cloture.infoJO.referenceNOR` | vide | 1870 |  |
| `question.signalement` | vide | 2844 |  |
| `question.renouvellements` | vide | 2689 |  |
| `question.minAttribs.minAttrib[]` | liste | 1294 | de 2 a 8 entrees |
| `question.minAttribs.minAttrib[].infoJO.typeJO` | texte | 3691 | JO_QUESTION · JO_LOI_DECRET |
| `question.minAttribs.minAttrib[].infoJO.dateJO` | texte | 3691 | 2025-09-30 · 2025-10-07 |
| `question.minAttribs.minAttrib[].infoJO.pageJO` | vide | 3691 |  |
| `question.minAttribs.minAttrib[].infoJO.numJO` | vide | 3691 |  |
| `question.minAttribs.minAttrib[].infoJO.urlLegifrance` | vide | 3691 |  |
| `question.minAttribs.minAttrib[].infoJO.referenceNOR` | vide | 3691 |  |
| `question.minAttribs.minAttrib[].denomination.organeRef` | texte | 3691 | PO855123 · PO855077 |
| `question.minAttribs.minAttrib[].denomination.abrege` | texte | 3691 | Transports · Intérieur |
| `question.minAttribs.minAttrib[].denomination.developpe` | texte | 3691 | Ministère auprès du ministre de l’aménagement du territoire et de la décentralisation, ... · Ministère de l'intérieur |
| `question.renouvellements.renouvellement.infoJO.typeJO` | texte | 228 | JO_QUESTION |
| `question.renouvellements.renouvellement.infoJO.dateJO` | texte | 228 | 2026-02-17 · 2026-02-10 |
| `question.renouvellements.renouvellement.infoJO.pageJO` | vide | 228 |  |
| `question.renouvellements.renouvellement.infoJO.numJO` | texte/vide | 228 | 20260007 · 20260006 |
| `question.renouvellements.renouvellement.infoJO.urlLegifrance` | vide | 228 |  |
| `question.renouvellements.renouvellement.infoJO.referenceNOR` | vide | 228 |  |
| `question.textesReponse` | vide | 1147 |  |
| `question.cloture` | vide | 1046 |  |
| `question.renouvellements.renouvellement[]` | liste | 83 | de 2 a 7 entrees |
| `question.renouvellements.renouvellement[].infoJO.typeJO` | texte | 231 | JO_QUESTION |
| `question.renouvellements.renouvellement[].infoJO.dateJO` | texte | 231 | 2026-01-13 · 2026-05-05 |
| `question.renouvellements.renouvellement[].infoJO.pageJO` | vide | 231 |  |
| `question.renouvellements.renouvellement[].infoJO.numJO` | texte/vide | 231 | 20260002 · 20260018 |
| `question.renouvellements.renouvellement[].infoJO.urlLegifrance` | vide | 231 |  |
| `question.renouvellements.renouvellement[].infoJO.referenceNOR` | vide | 231 |  |
| `question.signalement.dateDepotSignal` | texte | 156 | 2026-03-23 · 2025-05-19 |
| `question.signalement.infoJO.typeJO` | texte | 156 | JO_QUESTION |
| `question.signalement.infoJO.dateJO` | texte | 156 | 2026-03-24 · 2025-05-20 |
| `question.signalement.infoJO.pageJO` | vide | 156 |  |
| `question.signalement.infoJO.numJO` | texte | 156 | 20260012 · 20250020 |
| `question.signalement.infoJO.urlLegifrance` | vide | 156 |  |
| `question.signalement.infoJO.referenceNOR` | vide | 156 |  |
| `question.cloture.infoJO` | vide | 84 |  |
| `question.textesQuestion.texteQuestion[]` | liste | 1 | 2 entree(s) |
| `question.textesQuestion.texteQuestion[].infoJO.typeJO` | texte | 2 | JO_QUESTION |
| `question.textesQuestion.texteQuestion[].infoJO.dateJO` | texte | 2 | 2026-04-14 · 2026-04-21 |
| `question.textesQuestion.texteQuestion[].infoJO.pageJO` | texte | 2 | 3061 · 3536 |
| `question.textesQuestion.texteQuestion[].infoJO.numJO` | texte | 2 | 20260015 · 20260016 |
| `question.textesQuestion.texteQuestion[].infoJO.urlLegifrance` | vide | 2 |  |
| `question.textesQuestion.texteQuestion[].infoJO.referenceNOR` | vide | 2 |  |
| `question.textesQuestion.texteQuestion[].texte` | texte | 2 | M. Sylvain Carrière alerte Mme la ministre de la santé, des familles, de l'autonomie et... |
| `question.textesQuestion.texteQuestion[].erratum` | texte | 1 | Au lieu de « 1,1g/L, pouvant atteindre 25 g/L localement. Dans dix villages proches de ... |
| `question.textesReponse.texteReponse[]` | liste | 1 | 2 entree(s) |
| `question.textesReponse.texteReponse[].infoJO.typeJO` | texte | 2 | JO_QUESTION |
| `question.textesReponse.texteReponse[].infoJO.dateJO` | texte | 2 | 2026-01-13 · 2026-01-20 |
| `question.textesReponse.texteReponse[].infoJO.pageJO` | texte | 2 | 136 · 482 |
| `question.textesReponse.texteReponse[].infoJO.numJO` | texte | 2 | 20260002 · 20260003 |
| `question.textesReponse.texteReponse[].infoJO.urlLegifrance` | vide | 2 |  |
| `question.textesReponse.texteReponse[].infoJO.referenceNOR` | vide | 2 |  |
| `question.textesReponse.texteReponse[].texte` | texte | 2 | Le 2° de l'article L. 1123-1 du code général de la propriété des personnes publiques (C... · <p>Le 2° de l’article L. 1123-1 du code général de la propriété des personnes publiques... |
| `question.textesReponse.texteReponse[].erratum` | texte | 1 | Le 2° de l’article L. 1123-1 du code général de la propriété des personnes publiques (C... |

## Cles vues UNE SEULE FOIS

Ce sont les cas particuliers : elles n'existent que dans certains fichiers.
C'est exactement ce que l'ancien tirage — les soixante premiers par ordre
alphabetique — ratait par construction. Une ingestion doit les traiter
comme facultatives.

- `question.textesQuestion.texteQuestion[]`
- `question.textesQuestion.texteQuestion[].erratum`
- `question.textesReponse.texteReponse[]`
- `question.textesReponse.texteReponse[].erratum`

## Un fichier entier, listes tronquees a trois entrees

```json
{
  "question": {
    "@xmlns": "http://schemas.assemblee-nationale.fr/referentiel",
    "@xmlns:xsi": "http://www.w3.org/2001/XMLSchema-instance",
    "@xsi:type": "QuestionEcrite_Type",
    "uid": "QANR5L17QE1009",
    "identifiant": {
      "numero": "1009",
      "regime": "5eme Republique",
      "legislature": "17"
    },
    "type": "QE",
    "indexationAN": {
      "rubrique": "retraites : généralités",
      "teteAnalyse": null,
      "analyses": {
        "analyse": "Versement des pensions de réversion pour les défunts du secteur privé"
      }
    },
    "auteur": {
      "identite": {
        "acteurRef": "PA794798",
        "mandatRef": "PM843188"
      },
      "groupe": {
        "organeRef": "PO845407",
        "abrege": "EPR",
        "developpe": "Ensemble pour la République"
      }
    },
    "minInt": {
      "organeRef": "PO847666",
      "abrege": "Travail et emploi",
      "developpe": "Ministère du travail et de l’emploi"
    },
    "minAttribs": {
      "minAttrib": [
        {
          "infoJO": {
            "typeJO": "JO_QUESTION",
            "dateJO": "2024-10-15",
            "pageJO": null,
            "numJO": null,
            "urlLegifrance": null,
            "referenceNOR": null
          },
          "denomination": {
            "organeRef": "PO847666",
            "abrege": "Travail et emploi",
            "developpe": "Ministère du travail et de l’emploi"
          }
        },
        {
          "infoJO": {
            "typeJO": "JO_LOI_DECRET",
            "dateJO": "2024-12-24",
            "pageJO": null,
            "numJO": null,
            "urlLegifrance": null,
            "referenceNOR": null
          },
          "denomination": {
            "organeRef": "PO855059",
            "abrege": "Travail et emploi",
            "developpe": "Ministère auprès de la ministre du travail, de la santé, de la solidarité et des familles, chargé du travail et de l’emploi"
          }
        }
      ]
    },
    "textesQuestion": {
      "texteQuestion": {
        "infoJO": {
          "typeJO": "JO_QUESTION",
          "dateJO": "2024-10-15",
          "pageJO": "5487",
          "numJO": "20240027",
          "urlLegifrance": null,
          "referenceNOR": null
        },
        "texte": "Mme Françoise Buffet attire l'attention de Mme la ministre du travail et de l'emploi sur le sentiment d'injustice éprouvé par certains retraités au sujet des modalités de versement de la pension de réversion d'un défunt qui a travaillé dans le privé. À la différence des pensions de réversion des défunts du secteur public, la pension est en effet soumise à des conditions de ressources lorsque le défunt travaillait dans le privé. Si les veuves et veufs sont essentiellement des femmes et que les inégalités salariales ont longtemps escamoté ce sujet, le nombre de personnes qui ne pourront pas toucher la pension de réversion d'un conjoint défunt va aller en s'accroissant. Les veufs et veuves de la classe moyenne seront en particulier les plus pénalisés, avec une chute de niveau de vie qui peut être brutale. Dans ces conditions, Mme la députée souhaiterait savoir si l'harmonisation du versement des pensions de réversion des secteurs public et privé est envisagée à plus ou moins long terme. Par ailleurs, une modification de l'article D. 353-1-1 du code de la sécurité sociale afin de lisser l'effet de seuil pourrait être opportun, aussi Mme la députée souhaiterait connaître la position de Mme la ministre sur l'opportunité d'introduire une telle mesure lors de l'examen de la prochaine loi de financement de la sécurité sociale. Enfin, afin de limiter l'impact de ces dispositions pour les veufs et veuves des classes moyennes, elle lui demande si une augmentation du plafond est envisageable."
      }
    },
    "textesReponse": {
      "texteReponse": {
        "infoJO": {
          "typeJO": "JO_QUESTION",
          "dateJO": "2025-06-03",
          "pageJO": "4604",
          "numJO": "20250022",
          "urlLegifrance": null,
          "referenceNOR": null
        },
        "texte": "La pension de réversion est un avantage conjugal représentant une partie de la retraite dont bénéficiait ou aurait pu bénéficier l'assuré décédé, reversée, sous certaines conditions, à son conjoint survivant ou ses ex-conjoints survivants. Elle repose sur une logique de solidarité nationale. Comme d'autres prestations de solidarité, elle contribue au maintien du niveau de vie des retraités confrontés au décès de leur conjoint, sous conditions de ressources. Le Gouvernement s'est engagé, dans le cadre des débats sur le projet de loi rectificatif de financement de la sécurité sociale pour 2023, à ce que l'Etat mène une réflexion pour étudier les effets des mesures adoptées sur les droits familiaux et conjugaux. Il a ainsi saisi le Conseil d'orientation des retraites (COR) afin d'obtenir une analyse à la fois sur l'impact des mesures en matière de droits familiaux et conjugaux adoptées dans le cadre de la réforme de 2023 et sur les pistes envisageables d'harmonisations des régimes de retraite. Le COR a consacré des réunions de travail sur ce sujet, la dernière en date ayant eu lieu le 20 mars 2025. Le rapport devrait être remis en 2025. La question d'une révision éventuelle des règles de la réversion fait partie du périmètre de travail des partenaires sociaux dans le cadre de la délégation paritaire permanente, convoquée par le Premier ministre. Les partenaires sociaux ont d'ailleurs organisé le 3 avril 2025 une séance de travail sur le thème des droits familiaux et conjugaux."
      }
    },
    "cloture": {
      "codeCloture": "REP_PUB",
      "libelleCloture": "Réponse publiée",
      "dateCloture": "2025-06-03",
      "infoJO": {
        "typeJO": "JO_QUESTION",
        "dateJO": "2025-06-03",
        "pageJO": "4604",
        "numJO": "20250022",
        "urlLegifrance": null,
        "referenceNOR": null
      }
    },
    "signalement": {
      "dateDepotSignal": "2025-05-19",
      "infoJO": {
        "typeJO": "JO_QUESTION",
        "dateJO": "2025-05-20",
        "pageJO": null,
        "numJO": "20250020",
        "urlLegifrance": null,
        "referenceNOR": null
      }
    },
    "renouvellements": {
      "renouvellement": {
        "infoJO": {
          "typeJO": "JO_QUESTION",
          "dateJO": "2025-03-11",
          "pageJO": null,
          "numJO": "20250010",
          "urlLegifrance": null,
          "referenceNOR": null
        }
      }
    }
  }
}
```
