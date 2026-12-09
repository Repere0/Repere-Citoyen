# Schema reel du fichier des scrutins de l'Assemblee nationale

Produit par `outils/echantillon_scrutins.py` a partir du fichier telecharge
par la collecte quotidienne. **Ce document est engendre : ne le modifie pas a la main.**

- Fichiers dans l'archive : **11517**
- Fichiers ouverts pour le tirage : **3000** (pas de 3)
- Fichiers decrits : **3000** — tous ceux qui ont ete ouverts
- Cles distinctes trouvees : **542**
- Fichier montre en entier plus bas : `json/dossierParlementaire/DLR5L17N50198.json` (le plus riche de l'echantillon)

## Arborescence des cles

`vu` = nombre d'OCCURRENCES de la cle, tous fichiers confondus — pas un
nombre de fichiers : une cle situee dans une liste est comptee une fois par
element. Une cle vue beaucoup moins souvent que les autres est un cas
particulier, et l'ingestion doit la traiter comme facultative. Les cles vues
une seule fois sont reprises a part, plus bas.

| chemin | type | vu | exemples |
|---|---|---|---|
| `document.@xmlns` | texte | 2663 | http://schemas.assemblee-nationale.fr/referentiel |
| `document.@xmlns:xsi` | texte | 2663 | http://www.w3.org/2001/XMLSchema-instance |
| `document.@xsi:type` | texte | 2663 | accordInternational_Type · texteLoi_Type |
| `document.uid` | texte | 2663 | ACINANR5L16B2159 · ACINANR5L16B2628 |
| `document.legislature` | texte/vide | 2663 | 16 · 17 |
| `document.cycleDeVie.chrono.dateCreation` | texte/vide | 2663 | 2024-02-07T00:00:00.000+01:00 · 2024-05-16T00:00:00.000+02:00 |
| `document.cycleDeVie.chrono.dateDepot` | texte/vide | 2663 | 2024-02-07T00:00:00.000+01:00 · 2024-05-16T00:00:00.000+02:00 |
| `document.cycleDeVie.chrono.datePublication` | texte/vide | 2663 | 2024-04-10T00:00:00.000+02:00 · 2024-05-29T00:00:00.000+02:00 |
| `document.cycleDeVie.chrono.datePublicationWeb` | texte/vide | 2663 | 2024-02-09T14:56:00.000+01:00 · 2024-05-22T11:40:00.000+02:00 |
| `document.denominationStructurelle` | texte | 2663 | Projet de loi · Allocution |
| `document.provenance` | texte | 2649 | Texte Déposé · Commission |
| `document.titres.titrePrincipal` | texte | 2663 | Accord international sur le projet de loi autorisant l’approbation de l’accord entre le... · Accord international sur le projet de loi autorisant la ratification de l’accord se rap... |
| `document.titres.titrePrincipalCourt` | texte | 2663 | accord Papouasie Nouvelle Guinée défense · Convention des Nations unies sur le droit de la mer et conservation et utilisation dura... |
| `document.divisions` | vide | 2547 |  |
| `document.dossierRef` | texte | 2663 | DLR5L16N49392 · DLR5L16N49957 |
| `document.redacteur` | vide | 2663 |  |
| `document.classification.famille.depot.code` | texte | 2663 | INITDEP · INITNAV |
| `document.classification.famille.depot.libelle` | texte | 2663 | Initiative en 1er Dépôt · Initiative en Navette |
| `document.classification.famille.classe.code` | texte | 2663 | PRJLOI · ALLOCUTION |
| `document.classification.famille.classe.libelle` | texte | 2663 | Projet de loi · Allocution |
| `document.classification.famille.espece.code` | texte | 542 | AUTRATCONV · PRESIDASS |
| `document.classification.famille.espece.libelle` | texte | 542 | autorisant la ratification d'une convention · du Président de l'Assemblée |
| `document.classification.type.code` | texte | 2663 | ACIN · ALCN |
| `document.classification.type.libelle` | texte | 2663 | Accord international · Allocution |
| `document.classification.sousType.code` | texte | 542 | AUTRATCONV · PRESIDASS |
| `document.classification.sousType.libelle` | texte | 534 | autorisant la ratification d'une convention · du Président de l'Assemblée |
| `document.classification.sousType.libelleEdition` | texte | 274 | autorisant la ratification d'une convention · du Président de l'Assemblée |
| `document.classification.statutAdoption` | texte/vide | 2663 | ADOPTCOM · ADOPTSEANCE |
| `document.auteurs.auteur.acteur.acteurRef` | texte | 1008 | PA722190 · PA368 |
| `document.auteurs.auteur.acteur.qualite` | texte | 1008 | auteur · rapporteur |
| `document.correction` | vide | 2642 |  |
| `document.notice.numNotice` | texte | 2651 | 2159 · 2628 |
| `document.notice.formule` | texte | 2648 | autorisant l’approbation de l’accord entre le Gouvernement de la République française e... · autorisant la ratification de l’accord se rapportant à la convention des Nations unies ... |
| `document.notice.adoptionConforme` | texte | 2663 | false |
| `document.indexation` | vide | 2652 |  |
| `document.imprimerie.ISSN` | vide | 2663 |  |
| `document.imprimerie.ISBN` | vide | 2663 |  |
| `document.imprimerie.DIAN` | texte/vide | 2663 | 40/2025 · 119/2025 |
| `document.imprimerie.nbPage` | texte/vide | 2663 | 0 · 3 |
| `document.imprimerie.prix` | texte/vide | 2663 | 2.6500000953674316 · 0.699999988079071 |
| `document.auteurs.auteur.organe.organeRef` | texte | 748 | PO838901 · PO230434 |
| `document.classification.sousType` | vide | 2121 |  |
| `document.organesReferents` | vide | 314 |  |
| `document.coSignataires` | vide | 1565 |  |
| `document.depotAmendements` | vide | 124 |  |
| `document.divisions.division[]` | liste | 21 | de 2 a 10 entrees |
| `document.divisions.division[].@xsi:type` | texte | 92 | texteLoi_Type · rapportParlementaire_Type |
| `document.divisions.division[].uid` | texte | 92 | AVISANR5L17B0462-tI · AVISANR5L17B0462-tII |
| `document.divisions.division[].legislature` | texte | 92 | 17 |
| `document.divisions.division[].cycleDeVie.chrono.dateCreation` | texte | 92 | 2024-10-16T00:00:00.000+02:00 · 2024-10-30T00:00:00.000+01:00 |
| `document.divisions.division[].cycleDeVie.chrono.dateDepot` | texte | 92 | 2024-10-16T00:00:00.000+02:00 · 2024-10-30T00:00:00.000+01:00 |
| `document.divisions.division[].cycleDeVie.chrono.datePublication` | texte/vide | 92 | 2024-11-07T00:00:00.000+01:00 · 2024-11-14T00:00:00.000+01:00 |
| `document.divisions.division[].cycleDeVie.chrono.datePublicationWeb` | texte/vide | 92 | 2024-11-05T10:40:00.000+01:00 · 2024-11-12T13:15:00.000+01:00 |
| `document.divisions.division[].denominationStructurelle` | texte | 92 | Tome I · Tome II |
| `document.divisions.division[].titres.titrePrincipal` | texte | 92 | Économie : Tourisme · Agriculture, alimentation, forêt et affaires rurales : Agriculture et alimentation |
| `document.divisions.division[].titres.titrePrincipalCourt` | texte | 92 | Économie : Tourisme · Agriculture, alimentation, forêt et affaires rurales : Agriculture et alimentation |
| `document.divisions.division[].divisions` | vide | 88 |  |
| `document.divisions.division[].dossierRef` | texte | 92 | DLR5L17N50198 · DLR5L17N52428 |
| `document.divisions.division[].redacteur` | vide | 92 |  |
| `document.divisions.division[].classification.famille` | vide | 92 |  |
| `document.divisions.division[].classification.type.code` | texte | 92 | AVIS · RAPP |
| `document.divisions.division[].classification.type.libelle` | texte | 92 | Avis · Rapport |
| `document.divisions.division[].classification.sousType` | vide | 73 |  |
| `document.divisions.division[].classification.statutAdoption` | texte/vide | 92 | ADOPTCOM |
| `document.divisions.division[].auteurs.auteur[]` | liste | 91 | de 2 a 4 entrees |
| `document.divisions.division[].auteurs.auteur[].acteur.acteurRef` | texte | 99 | PA642988 · PA722366 |
| `document.divisions.division[].auteurs.auteur[].acteur.qualite` | texte | 99 | rapporteur pour avis · rapporteur général |
| `document.divisions.division[].auteurs.auteur[].organe.organeRef` | texte | 91 | PO419610 · PO59046 |
| `document.divisions.division[].organesReferents.organeRef` | texte | 63 | PO59048 |
| `document.divisions.division[].correction` | vide | 86 |  |
| `document.divisions.division[].notice.numNotice` | texte | 92 | 462 · 527 |
| `document.divisions.division[].notice.formule` | texte | 92 | sur le projet de loi de finances pour 2025 (n°324). · sur le projet de loi de finances pour 2026 (n°1906). |
| `document.divisions.division[].notice.adoptionConforme` | texte | 92 | false |
| `document.divisions.division[].indexation` | vide | 92 |  |
| `document.divisions.division[].imprimerie.ISSN` | vide | 92 |  |
| `document.divisions.division[].imprimerie.ISBN` | vide | 92 |  |
| `document.divisions.division[].imprimerie.DIAN` | texte/vide | 92 | 58/2026 |
| `document.divisions.division[].imprimerie.nbPage` | texte/vide | 92 | 0 · 113 |
| `document.divisions.division[].imprimerie.prix` | texte/vide | 92 | 3.0 · 4.0 |
| `document.divisions.division[].coSignataires` | vide | 63 |  |
| `document.divisions.division[].depotAmendements` | vide | 63 |  |
| `document.auteurs.auteur[]` | liste | 907 | de 2 a 192 entrees |
| `document.auteurs.auteur[].acteur.acteurRef` | texte | 3020 | PA642988 · PA643157 |
| `document.auteurs.auteur[].acteur.qualite` | texte | 3020 | rapporteur pour avis · auteur |
| `document.auteurs.auteur[].organe.organeRef` | texte | 807 | PO419610 · PO59048 |
| `document.organesReferents.organeRef` | texte | 1885 | PO59048 · PO420120 |
| `document.divisions.division[].auteurs.auteur.organe.organeRef` | texte | 1 | PO838901 |
| `document.depotAmendements.amendementsSeance.amendable` | texte | 2100 | false · true |
| `document.depotAmendements.amendementsSeance.dateLimiteDepot` | vide | 2100 |  |
| `document.depotAmendements.amendementsCommission.commission.organeRef` | texte | 1218 | PO59051 · PO59046 |
| `document.depotAmendements.amendementsCommission.commission.amendable` | texte | 1218 | true |
| `document.depotAmendements.amendementsCommission.commission.dateLimiteDepot` | vide | 1218 |  |
| `document.indexation.themes.@niveau` | texte | 11 | 1 |
| `document.indexation.themes.theme.libelleTheme` | texte | 11 | AUDIOVISUEL · IMPOTS ET TAXES |
| `document.coSignataires.coSignataire[]` | liste | 608 | de 2 a 336 entrees |
| `document.coSignataires.coSignataire[].acteur.acteurRef` | texte | 20779 | PA333335 · PA810 |
| `document.coSignataires.coSignataire[].dateCosignature` | texte | 20783 | 2014-12-09+01:00 · 2014-12-11+01:00 |
| `document.coSignataires.coSignataire[].dateRetraitCosignature` | texte/vide | 20783 | 2025-02-17+01:00 · 2025-03-13+01:00 |
| `document.coSignataires.coSignataire[].edite` | texte | 20783 | true · false |
| `document.coSignataires.coSignataire[].organe.organeRef` | texte | 4 | PO656002 · PO309463 |
| `document.coSignataires.coSignataire[].organe.etApparentes` | texte | 4 | true · false |
| `document.coSignataires.coSignataire.acteur.acteurRef` | texte | 48 | PA330008 · PA795330 |
| `document.coSignataires.coSignataire.dateCosignature` | texte | 51 | 2024-11-19+01:00 · 2024-10-29+01:00 |
| `document.coSignataires.coSignataire.dateRetraitCosignature` | vide | 51 |  |
| `document.coSignataires.coSignataire.edite` | texte | 51 | false · true |
| `document.correction.typeCorrection` | texte | 21 | Rectifié |
| `document.correction.niveauCorrection` | texte | 21 | 1 · 2 |
| `document.depotAmendements.amendementsCommission.commission[]` | liste | 24 | de 2 a 8 entrees |
| `document.depotAmendements.amendementsCommission.commission[].organeRef` | texte | 78 | PO419865 · PO419610 |
| `document.depotAmendements.amendementsCommission.commission[].amendable` | texte | 78 | true |
| `document.depotAmendements.amendementsCommission.commission[].dateLimiteDepot` | vide | 78 |  |
| `document.coSignataires.coSignataire.organe.organeRef` | texte | 3 | PO77710 · PO77707 |
| `document.coSignataires.coSignataire.organe.etApparentes` | texte | 3 | false |
| `document.rapportPublie` | texte | 410 | false · true |
| `document.divisions.division.@xsi:type` | texte | 95 | rapportParlementaire_Type |
| `document.divisions.division.uid` | texte | 95 | RAPPANR5L15B3881-COMPA · RAPPANR5L15B4994-COMPA |
| `document.divisions.division.legislature` | texte | 95 | 15 · 16 |
| `document.divisions.division.cycleDeVie.chrono.dateCreation` | texte | 95 | 2021-02-11T00:00:00.000+01:00 · 2022-02-03T00:00:00.000+01:00 |
| `document.divisions.division.cycleDeVie.chrono.dateDepot` | texte | 95 | 2021-02-11T00:00:00.000+01:00 · 2022-02-03T00:00:00.000+01:00 |
| `document.divisions.division.cycleDeVie.chrono.datePublication` | texte/vide | 95 | 2024-12-04T00:00:00.000+01:00 · 2024-11-29T00:00:00.000+01:00 |
| `document.divisions.division.cycleDeVie.chrono.datePublicationWeb` | texte | 95 | 2021-02-11T14:16:00.000+01:00 · 2022-02-03T20:50:00.000+01:00 |
| `document.divisions.division.denominationStructurelle` | texte | 95 | Annexe Texte comparatif COMPA · Annexe Texte comparatif 2612 |
| `document.divisions.division.titres.titrePrincipal` | texte | 95 | Texte comparatif |
| `document.divisions.division.titres.titrePrincipalCourt` | texte | 95 | Texte comparatif · Mieux indemniser les dégâts sur les biens immobiliers causés par le retrait-gonflement ... |
| `document.divisions.division.divisions` | vide | 95 |  |
| `document.divisions.division.dossierRef` | texte | 95 | DLR5L15N41215 · DLR5L15N41449 |
| `document.divisions.division.redacteur` | vide | 95 |  |
| `document.divisions.division.classification.famille` | vide | 95 |  |
| `document.divisions.division.classification.type.code` | texte | 95 | RAPP |
| `document.divisions.division.classification.type.libelle` | texte | 95 | Rapport |
| `document.divisions.division.classification.sousType.code` | texte | 95 | COMPA |
| `document.divisions.division.classification.sousType.libelle` | texte | 95 | Texte comparatif |
| `document.divisions.division.classification.statutAdoption` | texte | 95 | ADOPTCOM |
| `document.divisions.division.auteurs.auteur[]` | liste | 95 | de 2 a 4 entrees |
| `document.divisions.division.auteurs.auteur[].acteur.acteurRef` | texte | 107 | PA720170 · PA720480 |
| `document.divisions.division.auteurs.auteur[].acteur.qualite` | texte | 107 | rapporteur |
| `document.divisions.division.auteurs.auteur[].organe.organeRef` | texte | 95 | PO420120 · PO419604 |
| `document.divisions.division.correction` | vide | 94 |  |
| `document.divisions.division.notice.numNotice` | texte | 95 | 3881 · 4994 |
| `document.divisions.division.notice.formule` | texte | 95 | sur la proposition de loi, après engagement de la procédure accélérée, de Mmes Charlott... · , en nouvelle lecture, sur la proposition de loi, modifiée par le Sénat, visant à démoc... |
| `document.divisions.division.notice.adoptionConforme` | texte | 95 | false |
| `document.divisions.division.indexation` | vide | 95 |  |
| `document.divisions.division.imprimerie.ISSN` | vide | 95 |  |
| `document.divisions.division.imprimerie.ISBN` | vide | 95 |  |
| `document.divisions.division.imprimerie.DIAN` | vide | 95 |  |
| `document.divisions.division.imprimerie.nbPage` | texte | 95 | 0 · 6 |
| `document.divisions.division.imprimerie.prix` | texte/vide | 95 | 0.75 |
| `document.divisions.division.rapportPublie` | texte | 95 | false |
| `document.divisions.division[].rapportPublie` | texte | 29 | false · true |
| `document.divisions.division[].divisions.division[]` | liste | 4 | de 2 a 47 entrees |
| `document.divisions.division[].divisions.division[].@xsi:type` | texte | 97 | rapportParlementaire_Type |
| `document.divisions.division[].divisions.division[].uid` | texte | 97 | RAPPANR5L17B0468-tII-v1 · RAPPANR5L17B0468-tII-v2 |
| `document.divisions.division[].divisions.division[].legislature` | texte | 97 | 17 |
| `document.divisions.division[].divisions.division[].cycleDeVie.chrono.dateCreation` | texte | 97 | 2024-10-19T00:00:00.000+02:00 · 2026-10-09T00:00:00.000+02:00 |
| `document.divisions.division[].divisions.division[].cycleDeVie.chrono.dateDepot` | texte | 97 | 2024-10-19T00:00:00.000+02:00 · 2026-10-10T00:00:00.000+02:00 |
| `document.divisions.division[].divisions.division[].cycleDeVie.chrono.datePublication` | texte/vide | 97 | 2024-11-04T00:00:00.000+01:00 · 2024-11-12T00:00:00.000+01:00 |
| `document.divisions.division[].divisions.division[].cycleDeVie.chrono.datePublicationWeb` | texte/vide | 97 | 2024-10-20T23:45:00.000+02:00 · 2024-10-30T19:00:00.000+01:00 |
| `document.divisions.division[].divisions.division[].denominationStructurelle` | texte | 97 | Volume 1 · Volume 2 |
| `document.divisions.division[].divisions.division[].titres.titrePrincipal` | texte | 97 | Commentaires d'articles · Examen en commission |
| `document.divisions.division[].divisions.division[].titres.titrePrincipalCourt` | texte | 97 | Commentaires d'articles · Examen en commission |
| `document.divisions.division[].divisions.division[].divisions` | vide | 97 |  |
| `document.divisions.division[].divisions.division[].dossierRef` | texte | 97 | DLR5L17N50198 · DLR5L17N54629 |
| `document.divisions.division[].divisions.division[].redacteur` | vide | 97 |  |
| `document.divisions.division[].divisions.division[].classification.famille` | vide | 97 |  |
| `document.divisions.division[].divisions.division[].classification.type.code` | texte | 97 | RAPP |
| `document.divisions.division[].divisions.division[].classification.type.libelle` | texte | 97 | Rapport |
| `document.divisions.division[].divisions.division[].classification.sousType` | vide | 97 |  |
| `document.divisions.division[].divisions.division[].classification.statutAdoption` | vide | 97 |  |
| `document.divisions.division[].divisions.division[].auteurs.auteur[]` | liste | 97 | de 2 a 3 entrees |
| `document.divisions.division[].divisions.division[].auteurs.auteur[].acteur.acteurRef` | texte | 111 | PA942 · PA795454 |
| `document.divisions.division[].divisions.division[].auteurs.auteur[].acteur.qualite` | texte | 111 | rapporteur général · rapporteur spécial |
| `document.divisions.division[].divisions.division[].auteurs.auteur[].organe.organeRef` | texte | 97 | PO59048 |
| `document.divisions.division[].divisions.division[].correction` | vide | 49 |  |
| `document.divisions.division[].divisions.division[].notice.numNotice` | texte | 97 | 468 · 3291 |
| `document.divisions.division[].divisions.division[].notice.formule` | texte | 97 | sur le projet de loi de finances pour 2025 (n°324). · sur le projet de loi de finances pour 2027 (n°3210). |
| `document.divisions.division[].divisions.division[].notice.adoptionConforme` | texte | 97 | false |
| `document.divisions.division[].divisions.division[].indexation` | vide | 97 |  |
| `document.divisions.division[].divisions.division[].imprimerie.ISSN` | vide | 97 |  |
| `document.divisions.division[].divisions.division[].imprimerie.ISBN` | vide | 97 |  |
| `document.divisions.division[].divisions.division[].imprimerie.DIAN` | vide | 97 |  |
| `document.divisions.division[].divisions.division[].imprimerie.nbPage` | texte/vide | 97 | 0 · 197 |
| `document.divisions.division[].divisions.division[].imprimerie.prix` | texte/vide | 97 | 8.5 · 1.5 |
| `document.divisions.division[].divisions.division[].rapportPublie` | texte | 97 | false |
| `document.divisions.division[].classification.sousType.code` | texte | 19 | COMPA · ENQU |
| `document.divisions.division[].classification.sousType.libelle` | texte | 19 | Texte comparatif · d'enquête |
| `document.divisions.division[].correction.typeCorrection` | texte | 6 | Rectifié |
| `document.divisions.division[].correction.niveauCorrection` | texte | 6 | 1 |
| `document.divisions.division[].classification.sousType.libelleEdition` | texte | 18 | d'enquête · des offices parlementaires |
| `document.divisions.division.correction.typeCorrection` | texte | 1 | Rectifié |
| `document.divisions.division.correction.niveauCorrection` | texte | 1 | 2 |
| `document.divisions.division[].divisions.division[].correction.typeCorrection` | texte | 48 | Rectifié |
| `document.divisions.division[].divisions.division[].correction.niveauCorrection` | texte | 48 | 1 |
| `document.organesReferents.organeRef[]` | liste/texte | 75 | 2 entree(s) · PO420120 · PO846796 |
| `dossierParlementaire.@xmlns` | texte | 337 | http://schemas.assemblee-nationale.fr/referentiel |
| `dossierParlementaire.@xmlns:xsi` | texte | 337 | http://www.w3.org/2001/XMLSchema-instance |
| `dossierParlementaire.@xsi:type` | texte | 337 | DossierLegislatif_Type · DossierResolutionAN |
| `dossierParlementaire.uid` | texte | 337 | DLR5L11N19503 · DLR5L11N19541 |
| `dossierParlementaire.legislature` | texte | 337 | 11 · 12 |
| `dossierParlementaire.titreDossier.titre` | texte | 337 | Droit de vote et éligibilité des étrangers aux élections · Contrôle sur la transposition des directives communautaires |
| `dossierParlementaire.titreDossier.titreChemin` | texte/vide | 337 | 992063 · 0101830001 |
| `dossierParlementaire.titreDossier.senatChemin` | texte/vide | 337 | http://www.senat.fr/dossier-legislatif/ppl99-329.html · http://www.senat.fr/dossier-legislatif/ppl00-183.html |
| `dossierParlementaire.procedureParlementaire.code` | texte | 337 | 7 · 2 |
| `dossierParlementaire.procedureParlementaire.libelle` | texte | 337 | Projet ou proposition de loi constitutionnelle · Proposition de loi ordinaire |
| `dossierParlementaire.initiateur.acteurs.acteur.acteurRef` | texte | 274 | PA294 · PA1597 |
| `dossierParlementaire.initiateur.acteurs.acteur.mandatRef` | texte | 274 | PM58570 · PM88798 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[]` | liste | 96 | de 2 a 8 entrees |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].@xsi:type` | texte | 363 | Etape_Type |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].uid` | texte | 363 | L11-AN1-19503 · L11-SN1-19503 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].codeActe` | texte | 363 | AN1 · SN1 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].libelleActe.nomCanonique` | texte | 363 | 1ère lecture (1ère assemblée saisie) · 1ère lecture (2ème assemblée saisie) |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].libelleActe.libelleCourt` | texte | 362 | 1ère lecture · 2ème lecture |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].organeRef` | texte | 363 | PO44313 · PO78718 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].dateActe` | vide | 363 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[]` | liste | 334 | de 2 a 8 entrees |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].@xsi:type` | texte | 906 | DepotInitiative_Type · Etape_Type |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].uid` | texte | 906 | L11-VD115850DI · L11-AN1-COM-19503 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].codeActe` | texte | 906 | AN1-DEPOT · AN1-COM |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].libelleActe.nomCanonique` | texte | 906 | 1er dépôt d'une initiative. · Travaux des commissions |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].libelleActe.libelleCourt` | texte | 906 | 1er dépôt d'une initiative. · Travaux des commissions |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].organeRef` | texte | 906 | PO44313 · PO78718 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].dateActe` | texte/vide | 906 | 1999-12-23T00:00:00.000+01:00 · 2000-05-04T00:00:00.000+02:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs` | vide | 413 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].texteAssocie` | texte | 339 | PIONANR5L11B2063 · PIONSNR5S169B0329 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.@xsi:type` | texte | 356 | Etape_Type · Decision_Type |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.uid` | texte | 356 | L11-VD115851CF · L11-VD115859CF |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.codeActe` | texte | 356 | AN1-COM-FOND · SN1-COM-FOND |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.libelleActe.nomCanonique` | texte | 356 | Travaux de la commission saisie au fond · Décision |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.libelleActe.libelleCourt` | texte | 356 | Travaux de la commission saisie au fond · Décision |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.organeRef` | texte | 356 | PO59051 · PO211495 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.dateActe` | texte/vide | 356 | 2001-06-14T00:00:00.000+02:00 · 2019-01-31T00:00:00.000+01:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[]` | liste | 145 | de 2 a 8 entrees |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].@xsi:type` | texte | 546 | SaisieComFond_Type · NominRapporteurs_Type |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].uid` | texte | 546 | L11-VD115851CFS · L11-VD115854 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].codeActe` | texte | 546 | AN1-COM-FOND-SAISIE · AN1-COM-FOND-NOMIN |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].libelleActe.nomCanonique` | texte | 546 | Renvoi en commission au fond · Nomination de rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].libelleActe.libelleCourt` | texte | 546 | Renvoi en commission au fond · Nomination de rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].organeRef` | texte | 546 | PO59051 · PO211495 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].dateActe` | texte/vide | 546 | 1999-12-23T00:00:00.000+01:00 · 2000-03-29T00:00:00.000+02:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs` | vide | 546 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur.acteurRef` | texte | 124 | PA2045 · PA429891 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur.typeRapporteur` | texte | 124 | rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].reunion` | vide | 136 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].reunionRef` | texte | 125 | RUANR5L11S2000IDC215039 · RUANR5L11S2000IDC215149 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].odjRef` | texte | 125 | RUANR5L11S2000IDC215039PT9180 · RUANR5L11S2000IDC215149PT9181 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].texteAssocie` | texte | 140 | RAPPANR5L11B2340 · RAPPSNR5S198B0142 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].texteAdopte` | texte/vide | 140 | PIONSNR5S198BTC0143 · PIONANR5L17BTC2428 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[]` | liste | 137 | de 2 a 24 entrees |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].@xsi:type` | texte | 372 | DiscussionSeancePublique_Type · MotionProcedure_Type |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].uid` | texte | 372 | L11-VD115857S15211 · L11-VD130173S17332 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].codeActe` | texte | 372 | AN1-DEBATS-SEANCE · AN1-DEBATS-MOTION |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].libelleActe.nomCanonique` | texte | 372 | Discussion en séance publique · Motion de procédure |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].libelleActe.libelleCourt` | texte | 372 | Discussion en séance publique · Motion de procédure |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].organeRef` | texte | 372 | PO44313 · PO78718 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].dateActe` | texte/vide | 372 | 2000-05-02T00:00:00.000+02:00 · 2000-05-03T00:00:00.000+02:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs` | vide | 351 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].reunionRef` | texte/vide | 314 | RUANR5L11S2000IDS9667 · RUANR5L11S2000IDS9670 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].odjRef` | texte | 196 | RUANR5L11S2000IDS9667PT15211 · RUANR5L11S2000IDS9670PT17332 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].typeMotion.fam_code` | texte | 2 | TMP03 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].typeMotion.libelle` | texte | 2 | Motions de renvoi en commission |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].dateRetrait` | vide | 2 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].voteRefs` | vide | 79 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].statutConclusion.fam_code` | texte | 118 | TSORTF01 · TSORTF05 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].statutConclusion.libelle` | texte | 118 | adoptée · modifiée |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].textesAssocies.texteAssocie.typeTexte` | texte | 73 | BTA |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].textesAssocies.texteAssocie.refTexteAssocie` | texte | 73 | PIONANR5L11BTA0505 · PIONSNR5S198BTA0021 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].provenance` | texte | 226 | PO44313 · PO78718 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].depotInitialLectureDefinitiveRef` | vide | 226 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.@xsi:type` | texte | 161 | SaisieComFond_Type · DecisionMotionCensure_Type |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.uid` | texte | 161 | L13-VD155435CFS · L14-VD158604CFS |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.codeActe` | texte | 161 | AN2-COM-FOND-SAISIE · AN1-COM-FOND-SAISIE |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.libelleActe.nomCanonique` | texte | 161 | Renvoi en commission au fond · Décision sur une motion de censure |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.libelleActe.libelleCourt` | texte | 161 | Renvoi en commission au fond · Décision sur une motion de censure |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.organeRef` | texte | 161 | PO59051 · PO59048 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.dateActe` | texte | 161 | 2011-12-09T00:00:00.000+01:00 · 2012-07-02T00:00:00.000+02:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs` | vide | 161 |  |
| `dossierParlementaire.fusionDossier` | vide | 336 |  |
| `dossierParlementaire.initiateur.organes.organe.organeRef.uid` | texte | 96 | PO78718 · PO846868 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs` | vide | 50 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.statutConclusion.fam_code` | texte | 45 | TSORTF03 · TSORTF01 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.statutConclusion.libelle` | texte | 45 | adoptée sans modification · adoptée |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.reunionRef` | texte/vide | 50 | RUANR5L15S2019IDS21473 · RUSNR5L17S2025IDS28725 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.voteRefs` | vide | 44 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.textesAssocies.texteAssocie.typeTexte` | texte | 44 | BTA |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.textesAssocies.texteAssocie.refTexteAssocie` | texte | 44 | PIONSNR5S170BTA0104 · PIONSNR5S339BTA0048 |
| `dossierParlementaire.indexation.themes.@niveau` | texte | 2 | 1 |
| `dossierParlementaire.indexation.themes.theme.libelleTheme` | texte | 2 | AUDIOVISUEL · SANTE PUBLIQUE |
| `dossierParlementaire.initiateur.acteurs.acteur[]` | liste | 45 | de 2 a 95 entrees |
| `dossierParlementaire.initiateur.acteurs.acteur[].acteurRef` | texte | 432 | PA227024 · PA304082 |
| `dossierParlementaire.initiateur.acteurs.acteur[].mandatRef` | texte | 432 | PM430029 · PM430056 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].auteurMotion` | texte | 1 | PA1886 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.odjRef` | texte | 5 | RUANR5L15S2019IDS21473PT36804 · RUSNR5L17S2025IDS28725PT48311 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[]` | liste | 21 | de 3 a 20 entrees |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].@xsi:type` | texte | 132 | SaisieComFond_Type · NominRapporteurs_Type |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].uid` | texte | 132 | L15-VD185744CFS · L15-VD185745 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].codeActe` | texte | 132 | SN1-COM-FOND-SAISIE · SN1-COM-FOND-NOMIN |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].libelleActe.nomCanonique` | texte | 132 | Renvoi en commission au fond · Nomination de rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].libelleActe.libelleCourt` | texte | 132 | Renvoi en commission au fond · Nomination de rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].organeRef` | texte | 132 | PO211494 · PO211493 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].dateActe` | texte/vide | 132 | 2018-03-07T00:00:00.000+01:00 · 2018-05-30T00:00:00.000+02:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs` | vide | 132 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur.acteurRef` | texte | 16 | PA736211 · PA267081 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur.typeRapporteur` | texte | 16 | rapporteur · rapporteur pour avis |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].reunion` | vide | 28 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].texteAssocie` | texte | 15 | RAPPSNR5S299B0515 · AVISSNR5S299B0514 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].texteAdopte` | texte/vide | 15 | PIONSNR5S299BTC0516 · PRJLANR5L16BTC2600 |
| `dossierParlementaire.fusionDossier.cause` | texte | 1 | Examen commun |
| `dossierParlementaire.fusionDossier.dossierAbsorbantRef` | texte | 1 | DLR5L15N37121 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[]` | liste | 12 | de 2 a 49 entrees |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[].acteurRef` | texte | 71 | PA721976 · PA605745 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[].typeRapporteur` | texte | 71 | rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].voteRefs.voteRef` | texte | 41 | VTANR5L16V3332 · VTANR5L17V600 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].textesAssocies.texteAssocie[]` | liste | 44 | 2 entree(s) |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].textesAssocies.texteAssocie[].typeTexte` | texte | 88 | BTA · TAP |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].textesAssocies.texteAssocie[].refTexteAssocie` | texte | 88 | PIONANR5L16BTA0236 · PIONANR5L16TAP0236 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.@xsi:type` | texte | 29 | Promulgation_Type |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.uid` | texte | 29 | L17-VD223476PL · L17-VD222337PL |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.codeActe` | texte | 29 | PROM-PUB |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.libelleActe.nomCanonique` | texte | 29 | Promulgation d'une loi |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.libelleActe.libelleCourt` | texte | 29 | Promulgation d'une loi |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.organeRef` | texte | 29 | PO717136 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.dateActe` | texte | 29 | 2025-01-29T00:00:00.000+01:00 · 2024-11-19T00:00:00.000+01:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs` | vide | 29 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.texteLoiRef` | texte | 19 | PIONANR5L17BTA0027 · PIONANR5L17BTA0007 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.infoJO.typeJO` | texte | 29 | JO_LOI_DECRET |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.infoJO.dateJO` | texte | 29 | 2025-01-30+01:00 · 2024-11-20+01:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.infoJO.pageJO` | vide | 29 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.infoJO.numJO` | texte | 29 | 25 · 274 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.infoJO.urlLegifrance` | texte | 29 | http://www.legifrance.gouv.fr/WAspad/UnTexteDeJorf?numjo=TSSS2303466L · http://www.legifrance.gouv.fr/WAspad/UnTexteDeJorf?numjo=TECX2330139L |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.infoJO.referenceNOR` | texte | 29 | TSSS2303466L · TECX2330139L |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.urlEcheancierLoi` | vide | 29 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.codeLoi` | texte | 29 | 2025-74 · 2024-1039 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.titreLoi` | texte | 29 | relative à l’instauration d’un nombre minimum de soignants par patient hospitalisé · visant à renforcer les outils de régulation des meublés de tourisme à l'échelle locale |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].initiateur.acteurs.acteur.acteurRef` | texte | 15 | PA368 · PA410 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].initiateur.acteurs.acteur.mandatRef` | texte | 15 | PM847741 · PM855580 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[]` | liste | 12 | de 2 a 4 entrees |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[].acteurRef` | texte | 30 | PA758716 · PA429875 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[].typeRapporteur` | texte | 30 | rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].reunion` | vide | 12 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].texteAssocie` | texte | 23 | RAPPSNR5S459B0085 · RAPPANR5L17B1443 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].texteAdopte` | texte/vide | 23 | PIONSNR5S459BTC0086 · PIONANR5L17BTC1443 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].statutConclusion.fam_code` | texte | 22 | TCCMP01 · TCD02 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].statutConclusion.libelle` | texte | 22 | Accord · Partiellement conforme |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].reunionRef` | vide | 14 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].voteRefs` | vide | 14 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.textesAssocies.texteAssocie[]` | liste | 1 | 2 entree(s) |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.textesAssocies.texteAssocie[].typeTexte` | texte | 2 | BTA · TAP |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.textesAssocies.texteAssocie[].refTexteAssocie` | texte | 2 | PIONANR5L17BTA0007 · PIONANR5L17TAP0007 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.voteRefs.voteRef` | texte | 1 | VTSNR5L17V2215 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].casSaisine.fam_code` | texte | 9 | TSCCONT05 · TSCCONT07 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].casSaisine.libelle` | texte | 9 | Soixante députés au moins · De droit (article 61 alinéa 1 de la Constitution) |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].initiateurs` | vide | 9 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].motif` | texte | 9 | En application de l'article 61§2 de la Constitution |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].urlConclusion` | texte | 8 | http://www.conseil-constitutionnel.fr/decision/2025/2025878DC.htm · http://www.conseil-constitutionnel.fr/decision/2025/2025876DC.htm |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].numDecision` | texte | 8 | 878 · 876 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].anneeDecision` | texte | 8 | 2025 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].contributionInternaute.dateOuverture` | texte | 6 | 2024-02-10+01:00 · 2024-04-04+02:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].contributionInternaute.dateFermeture` | texte | 6 | 2024-04-10+02:00 · 2024-05-14+02:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[]` | liste | 12 | de 2 a 53 entrees |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[].acteurRef` | texte | 115 | PA719664 · PA720222 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[].typeRapporteur` | texte | 115 | rapporteur · rapporteur pour avis |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].reunionRef` | texte | 68 | RUANR5L16S2024IDC451806 · RUANR5L16S2024IDC452723 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].odjRef` | texte | 68 | RUANR5L16S2024IDC451806PT34007 · RUANR5L16S2024IDC452723PT34059 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.@xsi:type` | texte | 241 | Etape_Type |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.uid` | texte | 241 | L17-SN1-50135 · L17-SN1-50158 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.codeActe` | texte | 241 | SN1 · ANLUNI |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.libelleActe.nomCanonique` | texte | 241 | 1ère lecture (1ère assemblée saisie) · Lecture unique |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.libelleActe.libelleCourt` | texte | 191 | 1ère lecture · Débat |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.organeRef` | texte | 241 | PO78718 · PO838901 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.dateActe` | vide | 241 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[]` | liste | 212 | de 2 a 4 entrees |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].@xsi:type` | texte | 444 | DepotInitiative_Type · Etape_Type |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].uid` | texte | 444 | L17-VD220153DI · L17-SN1-COM-50135 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].codeActe` | texte | 444 | SN1-DEPOT · SN1-COM |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].libelleActe.nomCanonique` | texte | 444 | 1er dépôt d'une initiative. · Travaux des commissions |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].libelleActe.libelleCourt` | texte | 444 | 1er dépôt d'une initiative. · Travaux des commissions |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].organeRef` | texte | 444 | PO78718 · PO838901 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].dateActe` | texte/vide | 444 | 2024-06-13T00:00:00.000+02:00 · 2024-06-27T00:00:00.000+02:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs` | vide | 219 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].texteAssocie` | texte | 222 | PIONSNR5S419B0691 · PIONSNR5S419B0711 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.@xsi:type` | texte | 214 | Etape_Type · DecisionMotionCensure_Type |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.uid` | texte | 214 | L17-VD220154CF · L17-VD220217CF |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.codeActe` | texte | 214 | SN1-COM-FOND · ANLUNI-COM-FOND |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.libelleActe.nomCanonique` | texte | 214 | Travaux de la commission saisie au fond · Renvoi préalable à la CAE |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.libelleActe.libelleCourt` | texte | 214 | Travaux de la commission saisie au fond · Renvoi préalable à la CAE |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.organeRef` | texte | 214 | PO211495 · PO211493 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.dateActe` | texte/vide | 214 | 2024-10-08T00:00:00.000+02:00 · 2025-02-20T00:00:00.000+01:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[]` | liste | 20 | de 2 a 7 entrees |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].@xsi:type` | texte | 98 | SaisieComFond_Type · NominRapporteurs_Type |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].uid` | texte | 98 | L17-VD220154CFS · L17-VD225604 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].codeActe` | texte | 98 | SN1-COM-FOND-SAISIE · SN1-COM-FOND-NOMIN |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].libelleActe.nomCanonique` | texte | 98 | Renvoi en commission au fond · Nomination de rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].libelleActe.libelleCourt` | texte | 98 | Renvoi en commission au fond · Nomination de rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].organeRef` | texte | 98 | PO211495 · PO419604 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].dateActe` | texte/vide | 98 | 2024-06-13T00:00:00.000+02:00 · 2025-05-07T00:00:00.000+02:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs` | vide | 98 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur.acteurRef` | texte | 18 | PA775170 · PA719558 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur.typeRapporteur` | texte | 18 | rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].reunion` | vide | 19 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].texteAssocie` | texte | 19 | RAPPSNR5S459B0597 · RAPPANR5L17B0308 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].texteAdopte` | texte/vide | 19 | PIONSNR5S459BTC0598 · PNREANR5L17BTC0308 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.@xsi:type` | texte | 185 | SaisieComFond_Type · RenvoiPrealable_Type |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.uid` | texte | 185 | L17-VD220217CFS · L17-VD220227CFS |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.codeActe` | texte | 185 | SN1-COM-FOND-SAISIE · ANLUNI-COM-CAE-SAISIE |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.libelleActe.nomCanonique` | texte | 185 | Renvoi en commission au fond · Renvoi préalable |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.libelleActe.libelleCourt` | texte | 185 | Renvoi en commission au fond · Renvoi préalable |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.organeRef` | texte | 185 | PO211493 · PO211495 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.dateActe` | texte | 185 | 2024-06-27T00:00:00.000+02:00 · 2024-07-10T00:00:00.000+02:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs` | vide | 185 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.@xsi:type` | texte | 29 | DepotInitiative_Type · Etape_Type |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.uid` | texte | 29 | L17-VD220273DI · L17-AN20-MISINF-50203 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.codeActe` | texte | 29 | ANLUNI-DEPOT · AN20-MISINF |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.libelleActe.nomCanonique` | texte | 29 | 1er dépôt d'une initiative. · Mission d'information |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.libelleActe.libelleCourt` | texte | 29 | 1er dépôt d'une initiative. · Mission d'information |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.organeRef` | texte | 29 | PO838901 · PO846868 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.dateActe` | texte/vide | 29 | 2024-07-22T00:00:00.000+02:00 · 2024-07-30T00:00:00.000+02:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs` | vide | 25 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.texteAssocie` | texte | 25 | PNREANR5L17B0006 · PNREANR5L17B0163 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[].etudePLFRef` | texte | 57 | ETDR5L17PLF2025N6299 · ETDR5L17PLF2025N6301 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur.etudePLFRef` | texte | 3 | ETDR5L17PLF2025N6312 · ETDR5L17PLF2025N6324 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.voteRefs.voteRef` | texte | 1 | VTANR5L17V693 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.decision.fam_code` | texte | 1 | TSORTMOT02 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.decision.libelle` | texte | 1 | Motion rejetée |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.odSeancejRef` | vide | 1 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.texteAssocie` | texte | 1 | MIONANR5L17B0873-N5 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.dateRetrait` | vide | 1 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].typeDeclaration.fam_code` | texte | 1 | Art.49.3 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].typeDeclaration.libelle` | texte | 1 | Déclaration engageant la responsabilité du Gouvernement devant l'Assemblée nationale su... |
| `dossierParlementaire.PLF.EtudePLF[]` | liste | 1 | 60 entree(s) |
| `dossierParlementaire.PLF.EtudePLF[].uid` | texte | 50 | ETDR5L17PLF2025N6299 · ETDR5L17PLF2025N6301 |
| `dossierParlementaire.PLF.EtudePLF[].organeRef` | texte | 50 | PO420120 · PO419604 |
| `dossierParlementaire.PLF.EtudePLF[].texteAssocie` | texte | 50 | AVISANR5L17B0524-tI · AVISANR5L17B0524-tII |
| `dossierParlementaire.PLF.EtudePLF[].rapporteur.acteurRef` | texte | 49 | PA842279 · PA719756 |
| `dossierParlementaire.PLF.EtudePLF[].rapporteur.typeRapporteur` | texte | 49 | rapporteur pour avis |
| `dossierParlementaire.PLF.EtudePLF[].missionMinefi.typeMission` | texte | 50 | mission principale |
| `dossierParlementaire.PLF.EtudePLF[].missionMinefi.codeMission` | texte | 49 | SA · SE |
| `dossierParlementaire.PLF.EtudePLF[].missionMinefi.libelleLong` | texte | 50 | Santé · Solidarité, insertion et égalité des chances |
| `dossierParlementaire.PLF.EtudePLF[].missionMinefi.libelleCourt` | texte | 50 | Santé · Solidarité, insertion et égalité des chances |
| `dossierParlementaire.PLF.EtudePLF[].missionMinefi.typeBudget` | texte | 50 | Budget général |
| `dossierParlementaire.PLF.EtudePLF[].ordreDIQS` | texte | 50 | 42 · 45 |
| `dossierParlementaire.PLF.EtudePLF[].ordreCommission` | texte | 50 | 1 · 2 |
| `dossierParlementaire.PLF.EtudePLF[].missionMinefi.missions.mission.typeMission` | texte | 36 | mission secondaire · partie de mission |
| `dossierParlementaire.PLF.EtudePLF[].missionMinefi.missions.mission.codeMission` | texte | 36 | YD · CB |
| `dossierParlementaire.PLF.EtudePLF[].missionMinefi.missions.mission.libelleLong` | texte | 36 | Pensions · Création, transmission des savoirs et démocratisation de la culture |
| `dossierParlementaire.PLF.EtudePLF[].missionMinefi.missions.mission.libelleCourt` | texte | 36 | Pensions · Création, transmission des savoirs et démocratisation de la culture |
| `dossierParlementaire.PLF.EtudePLF[].missionMinefi.missions.mission.typeBudget` | texte | 36 | Compte spécial · Budget général |
| `dossierParlementaire.PLF.EtudePLF[].rapporteur[]` | liste | 1 | 2 entree(s) |
| `dossierParlementaire.PLF.EtudePLF[].rapporteur[].acteurRef` | texte | 2 | PA608826 · PA719272 |
| `dossierParlementaire.PLF.EtudePLF[].rapporteur[].typeRapporteur` | texte | 2 | rapporteur pour avis |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.@xsi:type` | texte | 1 | CreationOrganeTemporaire_Type |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.uid` | texte | 1 | L17-VD220618 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.codeActe` | texte | 1 | AN20-MISINF-CREA |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.libelleActe.nomCanonique` | texte | 1 | Création d'une mission d'information |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.libelleActe.libelleCourt` | texte | 1 | Création d'une mission d'information |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.organeRef` | texte | 1 | PO846868 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.dateActe` | texte | 1 | 2024-07-25T00:00:00.000+02:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs` | vide | 1 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.initiateurs.organeRef` | texte | 1 | PO846868 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].reunionRef` | texte | 40 | RUANR5L17S2025IDC453409 · RUANR5L17S2024IDC453350 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].odjRef` | texte | 40 | RUANR5L17S2025IDC453409PT34335 · RUANR5L17S2024IDC453350PT34336 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[]` | liste | 11 | de 2 a 3 entrees |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].@xsi:type` | texte | 27 | DiscussionSeancePublique_Type · Decision_Type |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].uid` | texte | 27 | L17-VD221097S48100 · L17-VD221206DEC |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].codeActe` | texte | 27 | ANLUNI-DEBATS-SEANCE · ANLUNI-DEBATS-DEC |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].libelleActe.nomCanonique` | texte | 27 | Discussion en séance publique · Décision |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].libelleActe.libelleCourt` | texte | 27 | Discussion en séance publique · Décision |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].organeRef` | texte | 27 | PO838901 · PO415287 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].dateActe` | texte/vide | 27 | 2024-10-09T00:00:00.000+02:00 · 2024-10-31T00:00:00.000+01:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs` | vide | 21 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].reunionRef` | texte/vide | 21 | RUANR5L17S2025IDS28579 · RUANR5L17S2025IDS28617 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].odjRef` | texte | 16 | RUANR5L17S2025IDS28579PT48100 · RUANR5L17S2025IDS28617PT48135 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].statutConclusion.fam_code` | texte | 5 | TSORTF01 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].statutConclusion.libelle` | texte | 5 | adoptée |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].voteRefs.voteRef` | texte | 3 | VTANR5L17V2 · VTANR5L17V1192 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].textesAssocies.texteAssocie.typeTexte` | texte | 4 | BTA |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].textesAssocies.texteAssocie.refTexteAssocie` | texte | 4 | RIONANR5L17BTA0001 · RIONANR5L17BTA0081 |
| `dossierParlementaire.initiateur` | vide | 14 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.texteAdopte` | vide | 11 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[]` | liste | 3 | de 2 a 3 entrees |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].@xsi:type` | texte | 8 | CreationOrganeTemporaire_Type · NominRapporteurs_Type |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].uid` | texte | 8 | L17-VD220995 · L17-VD233837 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].codeActe` | texte | 8 | AN20-MISINF-CREA · AN20-MISINF-NOMIN |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].libelleActe.nomCanonique` | texte | 8 | Création d'une mission d'information · Nomination de rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].libelleActe.libelleCourt` | texte | 8 | Création d'une mission d'information · Nomination de rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].organeRef` | texte | 8 | PO847238 · PO848279 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].dateActe` | texte | 8 | 2024-09-19T00:00:00.000+02:00 · 2026-09-29T00:00:00.000+02:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs` | vide | 8 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].initiateurs.organeRef` | texte | 2 | PO847238 · PO848279 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[]` | liste | 2 | de 2 a 3 entrees |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[].acteurRef` | texte | 5 | PA642847 · PA1567 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[].typeRapporteur` | texte | 5 | rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].reunion` | vide | 3 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].texteAssocie` | texte | 2 | RINFANR5L17B3199 · RAPPANR5L17B1200 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].texteAdopte` | vide | 2 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[]` | liste | 6 | de 3 a 7 entrees |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].@xsi:type` | texte | 27 | RenvoiPrealable_Type · NominRapporteurs_Type |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].uid` | texte | 27 | L17-VD221016RPS · L17-VD221629 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].codeActe` | texte | 27 | ANLUNI-COM-CAE-SAISIE · ANLUNI-COM-CAE-NOMIN |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].libelleActe.nomCanonique` | texte | 27 | Renvoi préalable · Nomination de rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].libelleActe.libelleCourt` | texte | 27 | Renvoi préalable · Nomination de rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].organeRef` | texte | 27 | PO415287 · PO419610 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].dateActe` | texte | 27 | 2024-09-24T00:00:00.000+02:00 · 2024-10-16T00:00:00.000+02:00 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs` | vide | 27 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur.acteurRef` | texte | 4 | PA607553 · PA793816 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur.typeRapporteur` | texte | 4 | rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].reunion` | vide | 6 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].reunionRef` | texte | 9 | RUANR5L17S2025IDC453525 · RUANR5L17S2025IDC453603 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].odjRef` | texte | 9 | RUANR5L17S2025IDC453525PT34386 · RUANR5L17S2025IDC453525PT34517 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].texteAssocie` | texte | 6 | RAPPANR5L17B0533 · RAPPANR5L17B0627 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].texteAdopte` | texte | 6 | PNREANR5L17BTC0533 · PNREANR5L17BTC0627 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].voteRefs` | vide | 2 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].textesAssocies.texteAssocie[]` | liste | 1 | 2 entree(s) |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].textesAssocies.texteAssocie[].typeTexte` | texte | 2 | BTA · TAP |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].textesAssocies.texteAssocie[].refTexteAssocie` | texte | 2 | RIONANR5L17BTA0039 · RIONANR5L17TAP0039 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs` | vide | 9 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.voteRefs.voteRef` | texte | 2 | VTANR5L17V1 · VTANR5L17V526 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.decision.fam_code` | texte | 2 | TSORTMOT02 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.decision.libelle` | texte | 2 | Motion rejetée |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.odSeancejRef` | vide | 2 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].dateRetrait` | vide | 2 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.reunionRef` | texte/vide | 7 | RUANR5L17S2025IDS28596 · RUANR5L17S2025IDS29066 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.odjRef` | texte | 6 | RUANR5L17S2025IDS28596PT48139 · RUANR5L17S2025IDS29066PT48959 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur.acteurRef` | texte | 1 | PA774960 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur.typeRapporteur` | texte | 1 | rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[]` | liste | 2 | 2 entree(s) |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[].acteurRef` | texte | 4 | PA720552 · PA335054 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[].typeRapporteur` | texte | 4 | rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.statutConclusion.fam_code` | texte | 1 | TSORTF19 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.statutConclusion.libelle` | texte | 1 | considérée comme définitive en application de l'article 151-7 du Règlement |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.voteRefs` | vide | 1 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.textesAssocies.texteAssocie.typeTexte` | texte | 1 | BTA |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.textesAssocies.texteAssocie.refTexteAssocie` | texte | 1 | RIONANR5L17BTA0019 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[]` | liste | 1 | 2 entree(s) |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[].acteurRef` | texte | 2 | PA794854 · PA795730 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[].typeRapporteur` | texte | 2 | rapporteur |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.voteRefs.voteRef` | texte | 2 | VTANR5L17V739 · VTANR5L17V791 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.decision.fam_code` | texte | 2 | TSORTMOT02 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.decision.libelle` | texte | 2 | Motion rejetée |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.odSeancejRef` | vide | 2 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.texteAssocie` | texte | 2 | MIONANR5L17B0622-N7 · MIONANR5L17B0622-N8 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.dateRetrait` | vide | 2 |  |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].typeDeclaration.fam_code` | texte | 2 | Art.49.3 |
| `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].typeDeclaration.libelle` | texte | 2 | Déclaration engageant la responsabilité du Gouvernement devant l'Assemblée nationale su... |

## Cles vues UNE SEULE FOIS

Ce sont les cas particuliers : elles n'existent que dans certains fichiers.
C'est exactement ce que l'ancien tirage — les soixante premiers par ordre
alphabetique — ratait par construction. Une ingestion doit les traiter
comme facultatives.

- `document.divisions.division[].auteurs.auteur.organe.organeRef`
- `document.divisions.division.correction.typeCorrection`
- `document.divisions.division.correction.niveauCorrection`
- `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].auteurMotion`
- `dossierParlementaire.fusionDossier.cause`
- `dossierParlementaire.fusionDossier.dossierAbsorbantRef`
- `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.textesAssocies.texteAssocie[]`
- `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.voteRefs.voteRef`
- `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.voteRefs.voteRef`
- `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.decision.fam_code`
- `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.decision.libelle`
- `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.odSeancejRef`
- `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.texteAssocie`
- `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.dateRetrait`
- `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].typeDeclaration.fam_code`
- `dossierParlementaire.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].typeDeclaration.libelle`
- `dossierParlementaire.PLF.EtudePLF[]`
- `dossierParlementaire.PLF.EtudePLF[].rapporteur[]`
- `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.@xsi:type`
- `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.uid`
- `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.codeActe`
- `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.libelleActe.nomCanonique`
- `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.libelleActe.libelleCourt`
- `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.organeRef`
- `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.dateActe`
- `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs`
- `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.initiateurs.organeRef`
- `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif[].textesAssocies.texteAssocie[]`
- `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur.acteurRef`
- `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur.typeRapporteur`
- `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.statutConclusion.fam_code`
- `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.statutConclusion.libelle`
- `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.voteRefs`
- `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.textesAssocies.texteAssocie.typeTexte`
- `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.textesAssocies.texteAssocie.refTexteAssocie`
- `dossierParlementaire.actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].actesLegislatifs.acteLegislatif.actesLegislatifs.acteLegislatif[].rapporteurs.rapporteur[]`

## Un fichier entier, listes tronquees a trois entrees

```json
{
  "dossierParlementaire": {
    "@xmlns": "http://schemas.assemblee-nationale.fr/referentiel",
    "@xmlns:xsi": "http://www.w3.org/2001/XMLSchema-instance",
    "@xsi:type": "DossierLegislatif_Type",
    "uid": "DLR5L17N50198",
    "legislature": "17",
    "titreDossier": {
      "titre": "Projet de loi de finances pour 2025",
      "titreChemin": "PLF2025",
      "senatChemin": "http://www.senat.fr/dossier-legislatif/pjlf2025.html"
    },
    "procedureParlementaire": {
      "code": "3",
      "libelle": "Projet de loi de finances de l'année"
    },
    "initiateur": {
      "acteurs": {
        "acteur": [
          {
            "acteurRef": "PA368",
            "mandatRef": "PM847741"
          },
          {
            "acteurRef": "PA795144",
            "mandatRef": "PM847769"
          },
          {
            "acteurRef": "PA720878",
            "mandatRef": "PM847701"
          }
        ]
      }
    },
    "actesLegislatifs": {
      "acteLegislatif": [
        {
          "@xsi:type": "Etape_Type",
          "uid": "L17-AN1-50198",
          "codeActe": "AN1",
          "libelleActe": {
            "nomCanonique": "1ère lecture (1ère assemblée saisie)",
            "libelleCourt": "1ère lecture"
          },
          "organeRef": "PO838901",
          "dateActe": null,
          "actesLegislatifs": {
            "acteLegislatif": [
              {
                "@xsi:type": "DepotInitiative_Type",
                "uid": "L17-VD221231DI",
                "codeActe": "AN1-DEPOT",
                "libelleActe": {
                  "nomCanonique": "1er dépôt d'une initiative.",
                  "libelleCourt": "1er dépôt d'une initiative."
                },
                "organeRef": "PO838901",
                "dateActe": "2024-10-10T00:00:00.000+02:00",
                "actesLegislatifs": null,
                "texteAssocie": "PRJLANR5L17B0324"
              },
              {
                "@xsi:type": "Etape_Type",
                "uid": "L17-AN1-COM-50198",
                "codeActe": "AN1-COM",
                "libelleActe": {
                  "nomCanonique": "Travaux des commissions",
                  "libelleCourt": "Travaux des commissions"
                },
                "organeRef": "PO838901",
                "dateActe": null,
                "actesLegislatifs": {
                  "acteLegislatif": [
                    {
                      "@xsi:type": "Etape_Type",
                      "uid": "L17-VD221232CF",
                      "codeActe": "AN1-COM-FOND",
                      "libelleActe": {
                        "nomCanonique": "Travaux de la commission saisie au fond",
                        "libelleCourt": "Travaux de la commission saisie au fond"
                      },
                      "organeRef": "PO59048",
                      "dateActe": null,
                      "actesLegislatifs": {
                        "acteLegislatif": [
                          {
                            "@xsi:type": "SaisieComFond_Type",
                            "uid": "L17-VD221232CFS",
                            "codeActe": "AN1-COM-FOND-SAISIE",
                            "libelleActe": {
                              "nomCanonique": "Renvoi en commission au fond",
                              "libelleCourt": "Renvoi en commission au fond"
                            },
                            "organeRef": "PO59048",
                            "dateActe": "2024-10-10T00:00:00.000+02:00",
                            "actesLegislatifs": null
                          },
                          {
                            "@xsi:type": "NominRapporteurs_Type",
                            "uid": "L17-VD220278",
                            "codeActe": "AN1-COM-FOND-NOMIN",
                            "libelleActe": {
                              "nomCanonique": "Nomination de rapporteur",
                              "libelleCourt": "Nomination de rapporteur"
                            },
                            "organeRef": "PO59048",
                            "dateActe": "2024-07-20T00:00:00.000+02:00",
                            "actesLegislatifs": null,
                            "rapporteurs": {
                              "rapporteur": {
                                "acteurRef": "PA942",
                                "typeRapporteur": "rapporteur général"
                              }
                            },
                            "reunion": null
                          },
                          {
                            "@xsi:type": "NominRapporteurs_Type",
                            "uid": "L17-VD221261",
                            "codeActe": "AN1-COM-FOND-NOMIN",
                            "libelleActe": {
                              "nomCanonique": "Nomination de rapporteur budgétaire",
                              "libelleCourt": "Nomination de rapporteur budgétaire"
                            },
                            "organeRef": "PO59048",
                            "dateActe": "2024-07-29T00:00:00.000+02:00",
                            "actesLegislatifs": null,
                            "rapporteurs": {
                              "rapporteur": [
                                {
                                  "acteurRef": "PA795454",
                                  "typeRapporteur": "rapporteur spécial"
                                },
                                {
                                  "acteurRef": "PA267763",
                                  "typeRapporteur": "rapporteur spécial"
                                },
                                {
                                  "acteurRef": "PA840685",
                                  "typeRapporteur": "rapporteur spécial"
                                },
                                "... (53 entrees au total, tronque)"
                              ]
                            },
                            "reunion": null
                          },
                          "... (16 entrees au total, tronque)"
                        ]
                      }
                    },
                    {
                      "@xsi:type": "Etape_Type",
                      "uid": "L17-VD220279CA",
                      "codeActe": "AN1-COM-AVIS",
                      "libelleActe": {
                        "nomCanonique": "Travaux d'une commission saisie pour avis",
                        "libelleCourt": "Travaux d'une commission saisie pour avis"
                      },
                      "organeRef": "PO420120",
                      "dateActe": null,
                      "actesLegislatifs": {
                        "acteLegislatif": [
                          {
                            "@xsi:type": "SaisieComAvis_Type",
                            "uid": "L17-VD220279CAS",
                            "codeActe": "AN1-COM-AVIS-SAISIE",
                            "libelleActe": {
                              "nomCanonique": "Saisine pour avis d'une commission",
                              "libelleCourt": "Saisine pour avis d'une commission"
                            },
                            "organeRef": "PO420120",
                            "dateActe": "2024-07-23T00:00:00.000+02:00",
                            "actesLegislatifs": null
                          },
                          {
                            "@xsi:type": "NominRapporteurs_Type",
                            "uid": "L17-VD221750",
                            "codeActe": "AN1-COM-AVIS-NOMIN",
                            "libelleActe": {
                              "nomCanonique": "Nomination de rapporteur budgétaire",
                              "libelleCourt": "Nomination de rapporteur budgétaire"
                            },
                            "organeRef": "PO420120",
                            "dateActe": "2024-07-24T00:00:00.000+02:00",
                            "actesLegislatifs": null,
                            "rapporteurs": {
                              "rapporteur": [
                                {
                                  "acteurRef": "PA842279",
                                  "typeRapporteur": "rapporteur pour avis",
                                  "etudePLFRef": "ETDR5L17PLF2025N6299"
                                },
                                {
                                  "acteurRef": "PA719756",
                                  "typeRapporteur": "rapporteur pour avis",
                                  "etudePLFRef": "ETDR5L17PLF2025N6301"
                                },
                                {
                                  "acteurRef": "PA719404",
                                  "typeRapporteur": "rapporteur pour avis",
                                  "etudePLFRef": "ETDR5L17PLF2025N6300"
                                },
                                "... (4 entrees au total, tronque)"
                              ]
                            },
                            "reunion": null
                          },
                          {
                            "@xsi:type": "DiscussionCommission_Type",
                            "uid": "L17-VD220627R34405",
                            "codeActe": "AN1-COM-AVIS-REUNION",
                            "libelleActe": {
                              "nomCanonique": "Réunion de commission",
                              "libelleCourt": "Réunion de commission"
                            },
                            "organeRef": "PO420120",
                            "dateActe": "2024-07-24T09:30:00.000+02:00",
                            "actesLegislatifs": null,
                            "reunionRef": "RUANR5L17S2024IDC453234",
                            "odjRef": "RUANR5L17S2024IDC453234PT34405"
                          },
                          "... (7 entrees au total, tronque)"
                        ]
                      }
                    },
                    {
                      "@xsi:type": "Etape_Type",
                      "uid": "L17-VD220280CA",
                      "codeActe": "AN1-COM-AVIS",
                      "libelleActe": {
                        "nomCanonique": "Travaux d'une commission saisie pour avis",
                        "libelleCourt": "Travaux d'une commission saisie pour avis"
                      },
                      "organeRef": "PO419604",
                      "dateActe": null,
                      "actesLegislatifs": {
                        "acteLegislatif": [
                          {
                            "@xsi:type": "SaisieComAvis_Type",
                            "uid": "L17-VD220280CAS",
                            "codeActe": "AN1-COM-AVIS-SAISIE",
                            "libelleActe": {
                              "nomCanonique": "Saisine pour avis d'une commission",
                              "libelleCourt": "Saisine pour avis d'une commission"
                            },
                            "organeRef": "PO419604",
                            "dateActe": "2024-07-23T00:00:00.000+02:00",
                            "actesLegislatifs": null
                          },
                          {
                            "@xsi:type": "NominRapporteurs_Type",
                            "uid": "L17-VD220986",
                            "codeActe": "AN1-COM-AVIS-NOMIN",
                            "libelleActe": {
                              "nomCanonique": "Nomination de rapporteur budgétaire",
                              "libelleCourt": "Nomination de rapporteur budgétaire"
                            },
                            "organeRef": "PO419604",
                            "dateActe": "2024-09-18T00:00:00.000+02:00",
                            "actesLegislatifs": null,
                            "rapporteurs": {
                              "rapporteur": [
                                {
                                  "acteurRef": "PA841813",
                                  "typeRapporteur": "rapporteur pour avis",
                                  "etudePLFRef": "ETDR5L17PLF2025N6305"
                                },
                                {
                                  "acteurRef": "PA793398",
                                  "typeRapporteur": "rapporteur pour avis",
                                  "etudePLFRef": "ETDR5L17PLF2025N6303"
                                },
                                {
                                  "acteurRef": "PA720190",
                                  "typeRapporteur": "rapporteur pour avis",
                                  "etudePLFRef": "ETDR5L17PLF2025N6304"
                                },
                                "... (8 entrees au total, tronque)"
                              ]
                            },
                            "reunion": null
                          },
                          {
                            "@xsi:type": "NominRapporteurs_Type",
                            "uid": "L17-VD221040",
                            "codeActe": "AN1-COM-AVIS-NOMIN",
                            "libelleActe": {
                              "nomCanonique": "Nomination de rapporteur budgétaire",
                              "libelleCourt": "Nomination de rapporteur budgétaire"
                            },
                            "organeRef": "PO419604",
                            "dateActe": "2024-09-25T00:00:00.000+02:00",
                            "actesLegislatifs": null,
                            "rapporteurs": {
                              "rapporteur": [
                                {
                                  "acteurRef": "PA719272",
                                  "typeRapporteur": "rapporteur pour avis",
                                  "etudePLFRef": "ETDR5L17PLF2025N6307"
                                },
                                {
                                  "acteurRef": "PA608826",
                                  "typeRapporteur": "rapporteur pour avis",
                                  "etudePLFRef": "ETDR5L17PLF2025N6307"
                                }
                              ]
                            },
                            "reunion": null
                          },
                          "... (11 entrees au total, tronque)"
                        ]
                      }
                    },
                    "... (8 entrees au total, tronque)"
                  ]
                }
              },
              {
                "@xsi:type": "Etape_Type",
                "uid": "L17-AN1-DEBATS-50198",
                "codeActe": "AN1-DEBATS",
                "libelleActe": {
                  "nomCanonique": "Discussion en séance publique",
                  "libelleCourt": "Discussion en séance publique"
                },
                "organeRef": "PO838901",
                "dateActe": null,
                "actesLegislatifs": {
                  "acteLegislatif": [
                    {
                      "@xsi:type": "DiscussionSeancePublique_Type",
                      "uid": "L17-VD221326S48108",
                      "codeActe": "AN1-DEBATS-SEANCE",
                      "libelleActe": {
                        "nomCanonique": "Discussion en séance publique",
                        "libelleCourt": "Discussion en séance publique"
                      },
                      "organeRef": "PO838901",
                      "dateActe": "2024-10-21T00:00:00.000+02:00",
                      "actesLegislatifs": null,
                      "reunionRef": "RUANR5L17S2025IDS28585",
                      "odjRef": "RUANR5L17S2025IDS28585PT48108"
                    },
                    {
                      "@xsi:type": "DiscussionSeancePublique_Type",
                      "uid": "L17-VD221326S48110",
                      "codeActe": "AN1-DEBATS-SEANCE",
                      "libelleActe": {
                        "nomCanonique": "Discussion en séance publique",
                        "libelleCourt": "Discussion en séance publique"
                      },
                      "organeRef": "PO838901",
                      "dateActe": "2024-10-22T00:00:00.000+02:00",
                      "actesLegislatifs": null,
                      "reunionRef": "RUANR5L17S2025IDS28586",
                      "odjRef": "RUANR5L17S2025IDS28586PT48110"
                    },
                    {
                      "@xsi:type": "DiscussionSeancePublique_Type",
                      "uid": "L17-VD221326S48111",
                      "codeActe": "AN1-DEBATS-SEANCE",
                      "libelleActe": {
                        "nomCanonique": "Discussion en séance publique",
                        "libelleCourt": "Discussion en séance publique"
                      },
                      "organeRef": "PO838901",
                      "dateActe": "2024-10-22T00:00:00.000+02:00",
                      "actesLegislatifs": null,
                      "reunionRef": "RUANR5L17S2025IDS28587",
                      "odjRef": "RUANR5L17S2025IDS28587PT48111"
                    },
                    "... (24 entrees au total, tronque)"
                  ]
                }
              }
            ]
          }
        },
        {
          "@xsi:type": "Etape_Type",
          "uid": "L17-SN1-50198",
          "codeActe": "SN1",
          "libelleActe": {
            "nomCanonique": "1ère lecture (2ème assemblée saisie)",
            "libelleCourt": "1ère lecture"
          },
          "organeRef": "PO78718",
          "dateActe": null,
          "actesLegislatifs": {
            "acteLegislatif": [
              {
                "@xsi:type": "DepotInitiativeNavette_Type",
                "uid": "L17-VD222358DIN",
                "codeActe": "SN1-DEPOT",
                "libelleActe": {
                  "nomCanonique": "Dépôt d'une initiative en navette",
                  "libelleCourt": "Dépôt d'une initiative en navette"
                },
                "organeRef": "PO78718",
                "dateActe": "2024-11-21T00:00:00.000+01:00",
                "actesLegislatifs": null,
                "texteAssocie": "PRJLSNR5S459B0143",
                "provenance": "PO838901",
                "depotInitialLectureDefinitiveRef": null
              },
              {
                "@xsi:type": "Etape_Type",
                "uid": "L17-SN1-COM-50198",
                "codeActe": "SN1-COM",
                "libelleActe": {
                  "nomCanonique": "Travaux des commissions",
                  "libelleCourt": "Travaux des commissions"
                },
                "organeRef": "PO78718",
                "dateActe": null,
                "actesLegislatifs": {
                  "acteLegislatif": {
                    "@xsi:type": "Etape_Type",
                    "uid": "L17-VD222359CF",
                    "codeActe": "SN1-COM-FOND",
                    "libelleActe": {
                      "nomCanonique": "Travaux de la commission saisie au fond",
                      "libelleCourt": "Travaux de la commission saisie au fond"
                    },
                    "organeRef": "PO211494",
                    "dateActe": null,
                    "actesLegislatifs": {
                      "acteLegislatif": [
                        {
                          "@xsi:type": "SaisieComFond_Type",
                          "uid": "L17-VD222359CFS",
                          "codeActe": "SN1-COM-FOND-SAISIE",
                          "libelleActe": {
                            "nomCanonique": "Renvoi en commission au fond",
                            "libelleCourt": "Renvoi en commission au fond"
                          },
                          "organeRef": "PO211494",
                          "dateActe": "2024-11-21T00:00:00.000+01:00",
                          "actesLegislatifs": null
                        },
                        {
                          "@xsi:type": "NominRapporteurs_Type",
                          "uid": "L17-VD222371",
                          "codeActe": "SN1-COM-FOND-NOMIN",
                          "libelleActe": {
                            "nomCanonique": "Nomination de rapporteur",
                            "libelleCourt": "Nomination de rapporteur"
                          },
                          "organeRef": "PO211494",
                          "dateActe": null,
                          "actesLegislatifs": null,
                          "rapporteurs": {
                            "rapporteur": [
                              {
                                "acteurRef": "PA429875",
                                "typeRapporteur": "rapporteur"
                              },
                              {
                                "acteurRef": "PA736204",
                                "typeRapporteur": "rapporteur"
                              },
                              {
                                "acteurRef": "PA382672",
                                "typeRapporteur": "rapporteur"
                              },
                              "... (49 entrees au total, tronque)"
                            ]
                          },
                          "reunion": null
                        },
                        {
                          "@xsi:type": "DepotRapport_Type",
                          "uid": "L17-VD222420",
                          "codeActe": "SN1-COM-FOND-RAPPORT",
                          "libelleActe": {
                            "nomCanonique": "Dépôt de rapport",
                            "libelleCourt": "Dépôt de rapport"
                          },
                          "organeRef": "PO211494",
                          "dateActe": "2024-11-21T00:00:00.000+01:00",
                          "actesLegislatifs": null,
                          "texteAssocie": "RAPPSNR5S459B0144",
                          "texteAdopte": null
                        }
                      ]
                    }
                  }
                }
              },
              {
                "@xsi:type": "Etape_Type",
                "uid": "L17-SN1-DEBATS-50198",
                "codeActe": "SN1-DEBATS",
                "libelleActe": {
                  "nomCanonique": "Discussion en séance publique",
                  "libelleCourt": "Discussion en séance publique"
                },
                "organeRef": "PO78718",
                "dateActe": null,
                "actesLegislatifs": {
                  "acteLegislatif": [
                    {
                      "@xsi:type": "DiscussionSeancePublique_Type",
                      "uid": "L17-VD223349S48913",
                      "codeActe": "SN1-DEBATS-SEANCE",
                      "libelleActe": {
                        "nomCanonique": "Discussion en séance publique",
                        "libelleCourt": "Discussion en séance publique"
                      },
                      "organeRef": "PO78718",
                      "dateActe": "2025-01-23T00:00:00.000+01:00",
                      "actesLegislatifs": null,
                      "reunionRef": "RUSNR5L17S2025IDS29037",
                      "odjRef": "RUSNR5L17S2025IDS29037PT48913"
                    },
                    {
                      "@xsi:type": "Decision_Type",
                      "uid": "L17-VD223350DEC",
                      "codeActe": "SN1-DEBATS-DEC",
                      "libelleActe": {
                        "nomCanonique": "Décision",
                        "libelleCourt": "Décision"
                      },
                      "organeRef": "PO78718",
                      "dateActe": "2025-01-23T00:00:00.000+01:00",
                      "actesLegislatifs": null,
                      "statutConclusion": {
                        "fam_code": "TSORTF05",
                        "libelle": "modifié"
                      },
                      "reunionRef": "RUSNR5L17S2025IDS29037",
                      "voteRefs": null,
                      "textesAssocies": {
                        "texteAssocie": {
                          "typeTexte": "BTA",
                          "refTexteAssocie": "PRJLSNR5S459BTA0039"
                        }
                      }
                    }
                  ]
                }
              }
            ]
          }
        },
        {
          "@xsi:type": "Etape_Type",
          "uid": "L17-CMP-50198",
          "codeActe": "CMP",
          "libelleActe": {
            "nomCanonique": "Commission Mixte Paritaire",
            "libelleCourt": "Commission Mixte Paritaire"
          },
          "organeRef": "PO858713",
          "dateActe": null,
          "actesLegislatifs": {
            "acteLegislatif": [
              {
                "@xsi:type": "DepotInitiativeNavette_Type",
                "uid": "L17-VD223360DIN",
                "codeActe": "CMP-DEPOT",
                "libelleActe": {
                  "nomCanonique": "Dépôt d'un projet de loi",
                  "libelleCourt": "Dépôt d'un projet de loi"
                },
                "organeRef": "PO858713",
                "dateActe": "2025-01-24T00:00:00.000+01:00",
                "actesLegislatifs": null,
                "texteAssocie": "PRJLANR5L17B0851",
                "provenance": "PO78718",
                "depotInitialLectureDefinitiveRef": null
              },
              {
                "@xsi:type": "RenvoiCMP_Type",
                "uid": "L17-VD223362CMPS",
                "codeActe": "CMP-SAISIE",
                "libelleActe": {
                  "nomCanonique": "Convocation d'une CMP",
                  "libelleCourt": "Convocation d'une CMP"
                },
                "organeRef": "PO858713",
                "dateActe": "2025-01-23T00:00:00.000+01:00",
                "actesLegislatifs": null,
                "initiateur": {
                  "acteurs": {
                    "acteur": {
                      "acteurRef": "PA410",
                      "mandatRef": "PM855580"
                    }
                  }
                }
              },
              {
                "@xsi:type": "Etape_Type",
                "uid": "L17-VD223362COM",
                "codeActe": "CMP-COM",
                "libelleActe": {
                  "nomCanonique": "Commission Mixte Paritaire",
                  "libelleCourt": "Commission Mixte Paritaire"
                },
                "organeRef": "PO858713",
                "dateActe": null,
                "actesLegislatifs": {
                  "acteLegislatif": [
                    {
                      "@xsi:type": "NominRapporteurs_Type",
                      "uid": "L17-VD223485",
                      "codeActe": "CMP-COM-NOMIN",
                      "libelleActe": {
                        "nomCanonique": "Nomination de rapporteur",
                        "libelleCourt": "Nomination de rapporteur"
                      },
                      "organeRef": "PO858713",
                      "dateActe": "2025-01-30T00:00:00.000+01:00",
                      "actesLegislatifs": null,
                      "rapporteurs": {
                        "rapporteur": [
                          {
                            "acteurRef": "PA795950",
                            "typeRapporteur": "rapporteur"
                          },
                          {
                            "acteurRef": "PA429875",
                            "typeRapporteur": "rapporteur"
                          }
                        ]
                      },
                      "reunion": null
                    },
                    {
                      "@xsi:type": "DepotRapport_Type",
                      "uid": "L17-VD223507",
                      "codeActe": "CMP-COM-RAPPORT-AN",
                      "libelleActe": {
                        "nomCanonique": "Dépôt du rapport d'une CMP",
                        "libelleCourt": "Dépôt du rapport d'une CMP"
                      },
                      "organeRef": "PO838901",
                      "dateActe": "2025-01-31T00:00:00.000+01:00",
                      "actesLegislatifs": null,
                      "texteAssocie": "RAPPANR5L17B0873",
                      "texteAdopte": "PRJLANR5L17BTC0873"
                    },
                    {
                      "@xsi:type": "DepotRapport_Type",
                      "uid": "L17-VD223996",
                      "codeActe": "CMP-COM-RAPPORT-SN",
                      "libelleActe": {
                        "nomCanonique": "Dépôt du rapport d'une CMP",
                        "libelleCourt": "Dépôt du rapport d'une CMP"
                      },
                      "organeRef": "PO78718",
                      "dateActe": "2025-01-31T00:00:00.000+01:00",
                      "actesLegislatifs": null,
                      "texteAssocie": "RAPPSNR5S459B0296",
                      "texteAdopte": null
                    }
                  ]
                }
              },
              "... (8 entrees au total, tronque)"
            ]
          }
        },
        "... (5 entrees au total, tronque)"
      ]
    },
    "fusionDossier": null,
    "PLF": {
      "EtudePLF": [
        {
          "uid": "ETDR5L17PLF2025N6299",
          "organeRef": "PO420120",
          "texteAssocie": "AVISANR5L17B0524-tI",
          "rapporteur": {
            "acteurRef": "PA842279",
            "typeRapporteur": "rapporteur pour avis"
          },
          "missionMinefi": {
            "typeMission": "mission principale",
            "codeMission": "SA",
            "libelleLong": "Santé",
            "libelleCourt": "Santé",
            "typeBudget": "Budget général"
          },
          "ordreDIQS": "42",
          "ordreCommission": "1"
        },
        {
          "uid": "ETDR5L17PLF2025N6301",
          "organeRef": "PO420120",
          "texteAssocie": "AVISANR5L17B0524-tII",
          "rapporteur": {
            "acteurRef": "PA719756",
            "typeRapporteur": "rapporteur pour avis"
          },
          "missionMinefi": {
            "typeMission": "mission principale",
            "codeMission": "SE",
            "libelleLong": "Solidarité, insertion et égalité des chances",
            "libelleCourt": "Solidarité, insertion et égalité des chances",
            "typeBudget": "Budget général"
          },
          "ordreDIQS": "45",
          "ordreCommission": "2"
        },
        {
          "uid": "ETDR5L17PLF2025N6300",
          "organeRef": "PO420120",
          "texteAssocie": "AVISANR5L17B0524-tIII",
          "rapporteur": {
            "acteurRef": "PA719404",
            "typeRapporteur": "rapporteur pour avis"
          },
          "missionMinefi": {
            "typeMission": "mission principale",
            "codeMission": "TB",
            "libelleLong": "Travail, emploi et administration des ministères sociaux",
            "libelleCourt": "Travail, emploi et administration des ministères sociaux",
            "typeBudget": "Budget général"
          },
          "ordreDIQS": "49",
          "ordreCommission": "3"
        },
        "... (60 entrees au total, tronque)"
      ]
    }
  }
}
```
