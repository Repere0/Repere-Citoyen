# Schema reel du fichier des scrutins de l'Assemblee nationale

Produit par `outils/echantillon_scrutins.py` a partir du fichier telecharge
par la collecte quotidienne. **Ce document est engendre : ne le modifie pas a la main.**

- Fichiers dans l'archive : **20564**
- Fichiers ouverts pour le tirage : **3000** (pas de 6)
- Fichiers decrits : **3000** — tous ceux qui ont ete ouverts
- Cles distinctes trouvees : **104**
- Fichier montre en entier plus bas : `QANR5L17QE6465.json` (le plus riche de l'echantillon)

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
| `question.minAttribs.minAttrib.infoJO.typeJO` | texte | 1689 | JO_QUESTION |
| `question.minAttribs.minAttrib.infoJO.dateJO` | texte | 1689 | 2024-10-01 · 2024-10-15 |
| `question.minAttribs.minAttrib.infoJO.pageJO` | vide | 1689 |  |
| `question.minAttribs.minAttrib.infoJO.numJO` | vide | 1689 |  |
| `question.minAttribs.minAttrib.infoJO.urlLegifrance` | vide | 1689 |  |
| `question.minAttribs.minAttrib.infoJO.referenceNOR` | vide | 1689 |  |
| `question.minAttribs.minAttrib.denomination.organeRef` | texte | 1689 | PO847641 · PO847661 |
| `question.minAttribs.minAttrib.denomination.abrege` | texte | 1689 | Justice · Agriculture, souveraineté alimentaire et forêt |
| `question.minAttribs.minAttrib.denomination.developpe` | texte | 1689 | Ministère de la justice · Ministère de l’agriculture, de la souveraineté alimentaire et de la forêt |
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
| `question.cloture.codeCloture` | texte | 1985 | REP_PUB · FM |
| `question.cloture.libelleCloture` | texte | 1985 | Réponse publiée · Fin de mandat |
| `question.cloture.dateCloture` | texte | 1985 | 2024-12-10 · 2026-06-23 |
| `question.cloture.infoJO.typeJO` | texte | 1897 | JO_QUESTION |
| `question.cloture.infoJO.dateJO` | texte | 1897 | 2024-12-10 · 2026-06-23 |
| `question.cloture.infoJO.pageJO` | texte/vide | 1897 | 6668 · 5733 |
| `question.cloture.infoJO.numJO` | texte/vide | 1897 | 20240035 · 20260025 |
| `question.cloture.infoJO.urlLegifrance` | vide | 1897 |  |
| `question.cloture.infoJO.referenceNOR` | vide | 1897 |  |
| `question.signalement` | vide | 2842 |  |
| `question.renouvellements` | vide | 2664 |  |
| `question.minAttribs.minAttrib[]` | liste | 1311 | de 2 a 9 entrees |
| `question.minAttribs.minAttrib[].infoJO.typeJO` | texte | 3744 | JO_QUESTION · JO_LOI_DECRET |
| `question.minAttribs.minAttrib[].infoJO.dateJO` | texte | 3744 | 2025-09-30 · 2025-10-07 |
| `question.minAttribs.minAttrib[].infoJO.pageJO` | vide | 3744 |  |
| `question.minAttribs.minAttrib[].infoJO.numJO` | vide | 3744 |  |
| `question.minAttribs.minAttrib[].infoJO.urlLegifrance` | vide | 3744 |  |
| `question.minAttribs.minAttrib[].infoJO.referenceNOR` | vide | 3744 |  |
| `question.minAttribs.minAttrib[].denomination.organeRef` | texte | 3744 | PO855123 · PO855077 |
| `question.minAttribs.minAttrib[].denomination.abrege` | texte | 3744 | Transports · Intérieur |
| `question.minAttribs.minAttrib[].denomination.developpe` | texte | 3744 | Ministère auprès du ministre de l’aménagement du territoire et de la décentralisation, ... · Ministère de l'intérieur |
| `question.renouvellements.renouvellement.infoJO.typeJO` | texte | 238 | JO_QUESTION |
| `question.renouvellements.renouvellement.infoJO.dateJO` | texte | 238 | 2026-02-17 · 2026-02-10 |
| `question.renouvellements.renouvellement.infoJO.pageJO` | vide | 238 |  |
| `question.renouvellements.renouvellement.infoJO.numJO` | texte/vide | 238 | 20260007 · 20260006 |
| `question.renouvellements.renouvellement.infoJO.urlLegifrance` | vide | 238 |  |
| `question.renouvellements.renouvellement.infoJO.referenceNOR` | vide | 238 |  |
| `question.textesReponse` | vide | 1147 |  |
| `question.cloture` | vide | 1015 |  |
| `question.renouvellements.renouvellement[]` | liste | 98 | de 2 a 8 entrees |
| `question.renouvellements.renouvellement[].infoJO.typeJO` | texte | 275 | JO_QUESTION |
| `question.renouvellements.renouvellement[].infoJO.dateJO` | texte | 275 | 2026-01-13 · 2026-05-05 |
| `question.renouvellements.renouvellement[].infoJO.pageJO` | vide | 275 |  |
| `question.renouvellements.renouvellement[].infoJO.numJO` | texte/vide | 275 | 20260002 · 20260018 |
| `question.renouvellements.renouvellement[].infoJO.urlLegifrance` | vide | 275 |  |
| `question.renouvellements.renouvellement[].infoJO.referenceNOR` | vide | 275 |  |
| `question.signalement.dateDepotSignal` | texte | 158 | 2026-03-23 · 2025-05-19 |
| `question.signalement.infoJO.typeJO` | texte | 158 | JO_QUESTION |
| `question.signalement.infoJO.dateJO` | texte | 158 | 2026-03-24 · 2025-05-20 |
| `question.signalement.infoJO.pageJO` | vide | 158 |  |
| `question.signalement.infoJO.numJO` | texte/vide | 158 | 20260012 · 20250020 |
| `question.signalement.infoJO.urlLegifrance` | vide | 158 |  |
| `question.signalement.infoJO.referenceNOR` | vide | 158 |  |
| `question.cloture.infoJO` | vide | 88 |  |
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
| `question.textesReponse.texteReponse[].infoJO.dateJO` | texte | 2 | 2025-05-06 · 2025-06-03 |
| `question.textesReponse.texteReponse[].infoJO.pageJO` | texte | 2 | 3299 · 4618 |
| `question.textesReponse.texteReponse[].infoJO.numJO` | texte | 2 | 20250018 · 20250022 |
| `question.textesReponse.texteReponse[].infoJO.urlLegifrance` | vide | 2 |  |
| `question.textesReponse.texteReponse[].infoJO.referenceNOR` | vide | 2 |  |
| `question.textesReponse.texteReponse[].texte` | texte | 2 | Des règles spécifiques concernant la durée du travail régissent le secteur de l'animati... · <p>Des règles spécifiques concernant la durée du travail régissent le secteur de l’anim... |
| `question.textesReponse.texteReponse[].erratum` | texte | 1 | Les agents de contrôle de l’inspection du travail en charge du suivi des différents éta... |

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
    "uid": "QANR5L17QE6465",
    "identifiant": {
      "numero": "6465",
      "regime": "5eme Republique",
      "legislature": "17"
    },
    "type": "QE",
    "indexationAN": {
      "rubrique": "mort et décès",
      "teteAnalyse": null,
      "analyses": {
        "analyse": "Formation des thanatopracteurs"
      }
    },
    "auteur": {
      "identite": {
        "acteurRef": "PA719404",
        "mandatRef": "PM842648"
      },
      "groupe": {
        "organeRef": "PO845407",
        "abrege": "EPR",
        "developpe": "Ensemble pour la République"
      }
    },
    "minInt": {
      "organeRef": "PO855064",
      "abrege": "Santé et accès aux soins",
      "developpe": "Ministère auprès de la ministre du travail, de la santé, de la solidarité et des familles, chargé de la santé et de l’accès aux soins"
    },
    "minAttribs": {
      "minAttrib": [
        {
          "infoJO": {
            "typeJO": "JO_QUESTION",
            "dateJO": "2025-05-06",
            "pageJO": null,
            "numJO": null,
            "urlLegifrance": null,
            "referenceNOR": null
          },
          "denomination": {
            "organeRef": "PO855064",
            "abrege": "Santé et accès aux soins",
            "developpe": "Ministère auprès de la ministre du travail, de la santé, de la solidarité et des familles, chargé de la santé et de l’accès aux soins"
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
            "organeRef": "PO873446",
            "abrege": "Travail, santé, solidarités, familles, autonomie et personnes handicapées",
            "developpe": "Ministère du travail, de la santé, des solidarités, des familles, de l’autonomie et des personnes handicapées"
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
            "organeRef": "PO873673",
            "abrege": "Santé, familles, autonomie et personnes handicapées",
            "developpe": "Ministère de la santé, des familles, de l’autonomie et des personnes handicapées"
          }
        }
      ]
    },
    "textesQuestion": {
      "texteQuestion": {
        "infoJO": {
          "typeJO": "JO_QUESTION",
          "dateJO": "2025-05-06",
          "pageJO": "3219",
          "numJO": "20250018",
          "urlLegifrance": null,
          "referenceNOR": null
        },
        "texte": "M. Didier Le Gac attire l'attention de M. le ministre auprès de la ministre du travail, de la santé, de la solidarité et des familles, chargé de la santé et de l'accès aux soins, sur la formation des thanatopracteurs. En effet, depuis la loi « bioéthique » du 2 août 2021 et son décret d'application du 27 avril 2022 relative aux dons du corps à la science, l'accès aux laboratoires d'anatomie pour l'apprentissage des thanatopracteurs a été supprimé, que ce soit dans le cadre de la formation initiale mais également pour les formations complémentaires telles, par exemple, que les formations en matière de reconstruction après traumatisme. Pour les thanatopracteurs français qui souhaiteraient enrichir leurs compétences, la seule possibilité semble être désormais de se former à l'étranger, notamment en Belgique où est dispensée une formation relative aux corps donnés à la science. Plus généralement, il semblerait que la qualité des services proposés en thanatopraxie régresserait en raison du manque flagrant de formation. C'est pourquoi, interpellé à ce sujet par un thanatopracteur du Finistère, il lui demande ce que le Gouvernement entend faire pour revenir sur le décret du 27 avril 2022 précité et permettre aux facultés de médecine de proposer la délivrance d'un diplôme universitaire de réhabilitation post-traumatique sur défunts."
      }
    },
    "textesReponse": {
      "texteReponse": {
        "infoJO": {
          "typeJO": "JO_QUESTION",
          "dateJO": "2026-07-14",
          "pageJO": "6665",
          "numJO": "20260028",
          "urlLegifrance": null,
          "referenceNOR": null
        },
        "texte": "Fin 2019 ont été révélés d'importants dysfonctionnements au sein du centre de don des corps de l'université Paris-Descartes, et notamment un manque de respect des corps ayant fait l'objet d'un don à la science dans leur utilisation, respect qui, aux termes du code civil, ne cesse pourtant pas avec la mort. En réponse à cette affaire, le législateur a consacré, dans la loi de bioéthique de 2021, des principes éthiques afférents au don du corps et créé un régime d'autorisation des structures bénéficiaires des dons (établissement de santé, de formation ou de recherche). L'objectif était d'entourer le dispositif de toutes les garanties juridiques et éthiques. Un groupe de travail pluridisciplinaire présidé par la conseillère d'État Emmanuelle Prada-Bordenave et réunissant notamment des professeurs d'anatomie et de médecine légale a été constitué à la demande des ministres chargés de la santé et de l'enseignement supérieur et de la recherche, pour préfigurer le décret d'application de la loi. Ce groupe de travail a conclu à la nécessité de restreindre l'accès aux corps ayant fait l'objet d'un don à la science et de réserver leur utilisation à la formation des professions médicales. Cette restriction a été retranscrite dans le décret du 27 avril 2022 relatif au don de corps à des fins d'enseignement médical et de recherche, qui prévoit : « Les programmes de formation faisant appel à une utilisation de corps donnés à des fins d'enseignement médical et de recherche concernent exclusivement la formation des membres des professions médicales, des personnels qui interviennent dans les blocs opératoires sous la supervision des premiers, et des personnes qui se destinent à l'exercice de ces professions ». Le Gouvernement est conscient que certaines professions paramédicales ainsi que la profession des thanatopracteurs avaient auparavant l'habitude de se former sur des corps ayant fait l'objet d'un don à la science, et de l'importance de cette modalité pratique de formation. Ainsi, les thanatopracteurs ont en effet toujours accès à une formation pratique à la réalisation de soins de conservation sur les corps de défunts dans le cadre de l'organisation des funérailles (incinération/inhumation) lors de stages auprès d'opérateurs funéraires. Cette formation pratique, qui donne lieu à évaluation, est obligatoire pour valider le diplôme national de thanatopracteur. L'encadrement de l'accès aux corps ayant fait l'objet d'un don à la science pourra être réinterrogé, le cas échéant dans le cadre des travaux préparatoires de la prochaine révision des lois de bioéthique, en lien avec le comité consultatif national d'éthique et pour répondre aux besoins de la profession."
      }
    },
    "cloture": {
      "codeCloture": "REP_PUB",
      "libelleCloture": "Réponse publiée",
      "dateCloture": "2026-07-14",
      "infoJO": {
        "typeJO": "JO_QUESTION",
        "dateJO": "2026-07-14",
        "pageJO": "6665",
        "numJO": "20260028",
        "urlLegifrance": null,
        "referenceNOR": null
      }
    },
    "signalement": {
      "dateDepotSignal": "2026-06-08",
      "infoJO": {
        "typeJO": "JO_QUESTION",
        "dateJO": "2026-06-09",
        "pageJO": null,
        "numJO": "20260023",
        "urlLegifrance": null,
        "referenceNOR": null
      }
    },
    "renouvellements": {
      "renouvellement": [
        {
          "infoJO": {
            "typeJO": "JO_QUESTION",
            "dateJO": "2025-12-02",
            "pageJO": null,
            "numJO": "20250048",
            "urlLegifrance": null,
            "referenceNOR": null
          }
        },
        {
          "infoJO": {
            "typeJO": "JO_QUESTION",
            "dateJO": "2026-05-12",
            "pageJO": null,
            "numJO": "20260019",
            "urlLegifrance": null,
            "referenceNOR": null
          }
        }
      ]
    }
  }
}
```
