# Schema reel du fichier des scrutins de l'Assemblee nationale

Produit par `outils/echantillon_scrutins.py` a partir du fichier telecharge
par la collecte quotidienne. **Ce document est engendre : ne le modifie pas a la main.**

- Fichiers dans l'archive : **20920**
- Fichiers ouverts pour le tirage : **3000** (pas de 6)
- Fichiers decrits : **3000** — tous ceux qui ont ete ouverts
- Cles distinctes trouvees : **95**
- Fichier montre en entier plus bas : `QANR5L17QE4049.json` (le plus riche de l'echantillon)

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
| `question.minAttribs.minAttrib.infoJO.typeJO` | texte | 1718 | JO_QUESTION |
| `question.minAttribs.minAttrib.infoJO.dateJO` | texte | 1718 | 2024-10-01 · 2024-10-15 |
| `question.minAttribs.minAttrib.infoJO.pageJO` | vide | 1718 |  |
| `question.minAttribs.minAttrib.infoJO.numJO` | vide | 1718 |  |
| `question.minAttribs.minAttrib.infoJO.urlLegifrance` | vide | 1718 |  |
| `question.minAttribs.minAttrib.infoJO.referenceNOR` | vide | 1718 |  |
| `question.minAttribs.minAttrib.denomination.organeRef` | texte | 1718 | PO847641 · PO847661 |
| `question.minAttribs.minAttrib.denomination.abrege` | texte | 1718 | Justice · Agriculture, souveraineté alimentaire et forêt |
| `question.minAttribs.minAttrib.denomination.developpe` | texte | 1718 | Ministère de la justice · Ministère de l’agriculture, de la souveraineté alimentaire et de la forêt |
| `question.textesQuestion.texteQuestion.infoJO.typeJO` | texte | 2999 | JO_QUESTION |
| `question.textesQuestion.texteQuestion.infoJO.dateJO` | texte | 2999 | 2024-10-01 · 2025-09-30 |
| `question.textesQuestion.texteQuestion.infoJO.pageJO` | texte/vide | 2999 | 5016 · 8338 |
| `question.textesQuestion.texteQuestion.infoJO.numJO` | texte/vide | 2999 | 20240025 · 20250039 |
| `question.textesQuestion.texteQuestion.infoJO.urlLegifrance` | vide | 2999 |  |
| `question.textesQuestion.texteQuestion.infoJO.referenceNOR` | vide | 2999 |  |
| `question.textesQuestion.texteQuestion.texte` | texte | 2999 | M. Antoine Villedieu attire l'attention de M. le garde des sceaux, ministre de la justi... · M. Julien Rancoule attire l'attention de M. le ministre auprès du ministre de l'aménage... |
| `question.textesReponse.texteReponse.infoJO.typeJO` | texte | 1872 | JO_QUESTION |
| `question.textesReponse.texteReponse.infoJO.dateJO` | texte | 1872 | 2024-12-10 · 2026-06-23 |
| `question.textesReponse.texteReponse.infoJO.pageJO` | texte | 1872 | 6668 · 5733 |
| `question.textesReponse.texteReponse.infoJO.numJO` | texte | 1872 | 20240035 · 20260025 |
| `question.textesReponse.texteReponse.infoJO.urlLegifrance` | vide | 1872 |  |
| `question.textesReponse.texteReponse.infoJO.referenceNOR` | vide | 1872 |  |
| `question.textesReponse.texteReponse.texte` | texte | 1872 | Le décret n° 2020-128 du 18 février 2020, pris en application de la loi n° 2019-222 du ... · L'évaluation de l'abaissement de la vitesse maximale autorisée (VMA) à 80 km/h sur le r... |
| `question.cloture.codeCloture` | texte | 1968 | REP_PUB · FM |
| `question.cloture.libelleCloture` | texte | 1968 | Réponse publiée · Fin de mandat |
| `question.cloture.dateCloture` | texte | 1968 | 2024-12-10 · 2026-06-23 |
| `question.cloture.infoJO.typeJO` | texte | 1883 | JO_QUESTION |
| `question.cloture.infoJO.dateJO` | texte | 1883 | 2024-12-10 · 2026-06-23 |
| `question.cloture.infoJO.pageJO` | texte/vide | 1883 | 6668 · 5733 |
| `question.cloture.infoJO.numJO` | texte/vide | 1883 | 20240035 · 20260025 |
| `question.cloture.infoJO.urlLegifrance` | vide | 1883 |  |
| `question.cloture.infoJO.referenceNOR` | vide | 1883 |  |
| `question.signalement` | vide | 2842 |  |
| `question.renouvellements` | vide | 2684 |  |
| `question.minAttribs.minAttrib[]` | liste | 1282 | de 2 a 8 entrees |
| `question.minAttribs.minAttrib[].infoJO.typeJO` | texte | 3622 | JO_QUESTION · JO_LOI_DECRET |
| `question.minAttribs.minAttrib[].infoJO.dateJO` | texte | 3622 | 2025-09-30 · 2025-10-07 |
| `question.minAttribs.minAttrib[].infoJO.pageJO` | vide | 3622 |  |
| `question.minAttribs.minAttrib[].infoJO.numJO` | vide | 3622 |  |
| `question.minAttribs.minAttrib[].infoJO.urlLegifrance` | vide | 3622 |  |
| `question.minAttribs.minAttrib[].infoJO.referenceNOR` | vide | 3622 |  |
| `question.minAttribs.minAttrib[].denomination.organeRef` | texte | 3622 | PO855123 · PO855077 |
| `question.minAttribs.minAttrib[].denomination.abrege` | texte | 3622 | Transports · Intérieur |
| `question.minAttribs.minAttrib[].denomination.developpe` | texte | 3622 | Ministère auprès du ministre de l’aménagement du territoire et de la décentralisation, ... · Ministère de l'intérieur |
| `question.renouvellements.renouvellement.infoJO.typeJO` | texte | 222 | JO_QUESTION |
| `question.renouvellements.renouvellement.infoJO.dateJO` | texte | 222 | 2026-02-17 · 2026-02-10 |
| `question.renouvellements.renouvellement.infoJO.pageJO` | vide | 222 |  |
| `question.renouvellements.renouvellement.infoJO.numJO` | texte/vide | 222 | 20260007 · 20260006 |
| `question.renouvellements.renouvellement.infoJO.urlLegifrance` | vide | 222 |  |
| `question.renouvellements.renouvellement.infoJO.referenceNOR` | vide | 222 |  |
| `question.textesReponse` | vide | 1128 |  |
| `question.cloture` | vide | 1032 |  |
| `question.renouvellements.renouvellement[]` | liste | 94 | de 2 a 7 entrees |
| `question.renouvellements.renouvellement[].infoJO.typeJO` | texte | 252 | JO_QUESTION |
| `question.renouvellements.renouvellement[].infoJO.dateJO` | texte | 252 | 2026-01-13 · 2026-05-05 |
| `question.renouvellements.renouvellement[].infoJO.pageJO` | vide | 252 |  |
| `question.renouvellements.renouvellement[].infoJO.numJO` | texte/vide | 252 | 20260002 · 20260018 |
| `question.renouvellements.renouvellement[].infoJO.urlLegifrance` | vide | 252 |  |
| `question.renouvellements.renouvellement[].infoJO.referenceNOR` | vide | 252 |  |
| `question.signalement.dateDepotSignal` | texte | 158 | 2026-03-23 · 2025-05-19 |
| `question.signalement.infoJO.typeJO` | texte | 158 | JO_QUESTION |
| `question.signalement.infoJO.dateJO` | texte | 158 | 2026-03-24 · 2025-05-20 |
| `question.signalement.infoJO.pageJO` | vide | 158 |  |
| `question.signalement.infoJO.numJO` | texte | 158 | 20260012 · 20250020 |
| `question.signalement.infoJO.urlLegifrance` | vide | 158 |  |
| `question.signalement.infoJO.referenceNOR` | vide | 158 |  |
| `question.cloture.infoJO` | vide | 85 |  |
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
    "uid": "QANR5L17QE4049",
    "identifiant": {
      "numero": "4049",
      "regime": "5eme Republique",
      "legislature": "17"
    },
    "type": "QE",
    "indexationAN": {
      "rubrique": "sang et organes humains",
      "teteAnalyse": null,
      "analyses": {
        "analyse": "Situation des listes d'attente pour une greffe en France"
      }
    },
    "auteur": {
      "identite": {
        "acteurRef": "PA721486",
        "mandatRef": "PM843614"
      },
      "groupe": {
        "organeRef": "PO845485",
        "abrege": "LIOT",
        "developpe": "Libertés, Indépendants, Outre-mer et Territoires"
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
            "dateJO": "2025-02-11",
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
          "dateJO": "2025-02-11",
          "pageJO": "707",
          "numJO": "20250006",
          "urlLegifrance": null,
          "referenceNOR": null
        },
        "texte": "M. Christophe Naegelen appelle l'attention de M. le ministre auprès de la ministre du travail, de la santé, de la solidarité et des familles, chargé de la santé et de l'accès aux soins, sur la situation des listes d'attente pour une greffe en France. De nombreux Français s'inquiètent de l'éligibilité de patients étrangers non-résidents sur le sol français aux listes de greffes françaises. La France, au travers de l'agence de la biomédecine, a mis en place des critères précis pour garantir l'équité entre les patients. Même si cette équité est respectée, nombre de soignants et de Français s'interrogent sur la manière dont les étrangers malades non-résidents sur le territoire français trouvent leur place sur ces listes. En effet, les places étant très limitées et l'attente pour une greffe prenant parfois plusieurs années, près de 2,5 ans pour un rein à titre d'exemple, la vocation universelle de greffe étendue aux étrangers qui ne résident pas sur le territoire français, est ressentie et perçue comme profondément injuste. La question sous tendue par ce sujet sensible est le risque pour les patients français de perdre leur chance à la greffe, surtout lorsqu'en moyenne 400 personnes inscrites sur la liste nationale d'attente meurent, faute de greffon. En 2023, il manquait ainsi 8 675 greffes pour répondre à la demande globale. Le fait que des patients étrangers non-résidents sur notre sol, arrivant parfois de manière illégale pour bénéficier d'une greffe, peuvent, au regard des critères fixés par l'agence de la biomédecine, être prioritaires par rapport à des patients français compte tenu de leur état de santé et de leur âge, n'est pas perçue comme juste. C'est d'ailleurs le cas pour des greffes de rein et des jeunes patients étrangers souffrant d'insuffisance rénale avancée. En 2024, l'Observatoire de l'immigration et de la démographie (OID) consacrait d'ailleurs une partie de sa note à ce sujet. Dans cette note, l'OID indiquait que 503 demandes de séjour pour une insuffisance rénale nécessitant une dialyse, voire une greffe, avaient été enregistrées en 2022. Ce dispositif de séjour pour soins est unique au monde. Le processus d'attribution des greffons est rigoureux, là n'est pas la question. La question réside dans le manque de clarté et de transparence, notamment sur le nombre de patients étrangers non résidents sur le sol français, qui bénéficient d'une greffe et d'un séjour pour soins et son évolution au cours des années. Il demande donc au Gouvernement de lui transmettre ces chiffres, de revoir les critères d'attribution pour prioriser les patients français en attente d'une greffe et d'apporter une réponse claire et juste à l'égard de ce sujet."
      }
    },
    "textesReponse": {
      "texteReponse": {
        "infoJO": {
          "typeJO": "JO_QUESTION",
          "dateJO": "2026-03-03",
          "pageJO": "1939",
          "numJO": "20260009",
          "urlLegifrance": null,
          "referenceNOR": null
        },
        "texte": "En France et comme le prévoit l'article L. 1251-1 du code de la santé publique, « peuvent seules bénéficier d'une greffe d'organes (&#8230;) les personnes, quel que soit leur lieu de résidence, qui sont inscrites sur une liste nationale ». Cette inscription est faite par l'équipe de soins sur des critères médicaux, validée administrativement par l'établissement de santé concerné et confirmée par l'Agence de la biomédecine (ABM), chargée par le législateur de gérer ladite liste.  L'arrêté du 24 novembre 1994 relatif à la gestion de cette liste prévoit que, pour bénéficier d'une greffe en France, les patients étrangers non-résidents doivent détenir un document du ministère de la santé de leur pays d'origine attestant de manière motivée que la greffe ne peut y être effectuée. Ces patients doivent également fournir à l'établissement de santé greffeur une attestation sur l'honneur qu'ils ne sont pas inscrits sur une autre liste d'attente nationale. Afin de valider administrativement leur inscription sur la liste d'attente française, l'établissement de santé français concerné s'assure que la prise en charge financière de l'intervention est assurée par leur pays d'origine. Notre cadre législatif est très clair : une fois l'inscription sur la liste nationale d'attente confirmée, les considérations relatives à la qualité de non-résident ou à la nationalité sont inopérantes. C'est ce qui fonde la vocation universelle de notre système de santé. De la même façon, la nationalité ou le lieu de résidence d'une personne décédée dans un hôpital en France ne fait pas obstacle par principe au prélèvement de ses organes en vue de don. Des patients français peuvent ainsi bénéficier de greffons prélevés sur des donneurs étrangers non-résidents. Une fois l'inscription sur la liste d'attente confirmée, ce sont l'office français de l'immigration et de l'intégration et le préfet qui sont compétents pour la délivrance des titres de séjour ad hoc. Une procédure spéciale faisant intervenir des experts indépendants est prévue en cas de super-urgence. Entre 2015 et 2022, de manière cumulée, les patients résidant hors de l'Union européenne ont représenté 0,6 % du total des personnes nouvellement inscrites sur la liste nationale d'attente, et les résidents dans l'Union européenne (hors France) 0,67 % de ce même total. Entre 2015 et 2022 toujours, les patients résidant hors de l'Union européenne ont représenté 0,8 % du total des personnes greffées, et les résidents dans l'Union européenne (hors France) 0,8 % également. Ces taux sont stables et ont été rendus publics par l'ABM. Il convient par ailleurs de préciser que l'ensemble des acteurs de la chaîne du prélèvement et de la greffe d'organes sont mobilisés, dans le cadre du plan ministériel ad hoc adopté pour la période 2022-2026, pour augmenter le nombre de donneurs et donc de greffons disponibles au bénéfice des patients receveurs. Ainsi, en 2024, l'activité de greffe a augmenté plus vite (+7,1 %) que le nombre d'inscrits actifs sur la liste nationale d'attente (+5,5 %). Le nombre de décès de personnes inscrites en liste d'attente a par ailleurs baissé de 9,8 %. En parallèle, un levier pour augmenter le nombre de greffes est la diminution du taux d'opposition au don d'organes. Si 80% de la population française se disent favorables au don d'organes post mortem, moins de 50% en font part à leurs proches qui, lorsqu'il leur est demandé de relayer la position du défunt vis-à-vis du don et dans le doute, préfèrent bien souvent relayer une position d'opposition. Il est ainsi essentiel d'aborder ce sujet avec ses proches afin de leur partager sa position."
      }
    },
    "cloture": {
      "codeCloture": "REP_PUB",
      "libelleCloture": "Réponse publiée",
      "dateCloture": "2026-03-03",
      "infoJO": {
        "typeJO": "JO_QUESTION",
        "dateJO": "2026-03-03",
        "pageJO": "1939",
        "numJO": "20260009",
        "urlLegifrance": null,
        "referenceNOR": null
      }
    },
    "signalement": {
      "dateDepotSignal": "2025-12-15",
      "infoJO": {
        "typeJO": "JO_QUESTION",
        "dateJO": "2025-12-16",
        "pageJO": null,
        "numJO": "20250050",
        "urlLegifrance": null,
        "referenceNOR": null
      }
    },
    "renouvellements": {
      "renouvellement": [
        {
          "infoJO": {
            "typeJO": "JO_QUESTION",
            "dateJO": "2025-05-20",
            "pageJO": null,
            "numJO": "20250020",
            "urlLegifrance": null,
            "referenceNOR": null
          }
        },
        {
          "infoJO": {
            "typeJO": "JO_QUESTION",
            "dateJO": "2025-08-26",
            "pageJO": null,
            "numJO": "20250034",
            "urlLegifrance": null,
            "referenceNOR": null
          }
        },
        {
          "infoJO": {
            "typeJO": "JO_QUESTION",
            "dateJO": "2025-12-02",
            "pageJO": null,
            "numJO": "20250048",
            "urlLegifrance": null,
            "referenceNOR": null
          }
        }
      ]
    }
  }
}
```
