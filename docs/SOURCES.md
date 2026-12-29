<!-- Fichier GÉNÉRÉ par scripts/sync-sources.mjs depuis docs/DATA-CATALOG.md (les mêmes lignes que les fiches de
     docs/obsidian/09-Sources) et docs/SOURCES-DECISIONS.md. Ne pas le modifier à la main : modifier ces deux fichiers,
     puis lancer node scripts/sync-sources.mjs. -->
# Les sources de données de Repère

50 sources : 44 intégrées, 3 à intégrer, 0 indisponibles, 3 refusées.
La date de la dernière collecte de chaque source est dans sa fiche du coffre (`docs/obsidian/09-Sources/`), pas ici.

| Source | Producteur | Licence | Fréquence | Statut | Adresse |
|---|---|---|---|---|---|
| Acteurs, mandats et organes | Assemblée nationale | Licence ouverte | quotidienne | Intégrée | https://data.assemblee-nationale.fr/static/openData/repository/17/amo/tous_acteurs_mandats_organes_xi_legislature/AMO30_tous_acteurs_tous_mandats_tous_organes_historique.json.zip |
| Dossiers législatifs | Assemblée nationale | Licence ouverte | quotidienne | Intégrée | https://data.assemblee-nationale.fr/static/openData/repository/17/loi/dossiers_legislatifs/Dossiers_Legislatifs.json.zip |
| Plan de l'hémicycle | Assemblée nationale | à vérifier | à chaque recomposition | Intégrée | https://www.assemblee-nationale.fr/dyn/vos-deputes/hemicycle |
| Questions au Gouvernement | Assemblée nationale | Licence ouverte | quotidienne | Intégrée | https://data.assemblee-nationale.fr/static/openData/repository/17/questions/questions_gouvernement/Questions_gouvernement.json.zip |
| Questions écrites | Assemblée nationale | Licence ouverte | quotidienne | Intégrée | https://data.assemblee-nationale.fr/static/openData/repository/17/questions/questions_ecrites/Questions_ecrites.json.zip |
| Réunions et agenda | Assemblée nationale | Licence ouverte | quotidienne | Intégrée | https://data.assemblee-nationale.fr/static/openData/repository/17/vp/reunions/Agenda.json.zip |
| Scrutins publics | Assemblée nationale | Licence ouverte | quotidienne | Intégrée | https://data.assemblee-nationale.fr/static/openData/repository/17/loi/scrutins/Scrutins.json.zip |
| Délibérations de la CC du Val d'Essonne (2021) | Communauté de communes du Val d'Essonne (data.gouv.fr) | Creative Commons Attribution | jeu figé au 3 novembre 2021 | Intégrée | https://www.data.gouv.fr/datasets/liste-des-deliberations-du-conseil-communautaire-de-la-ccve-2021 |
| Délibérations de Cesson | Commune de Cesson (Opendatasoft) | Licence Ouverte | à chaque conseil | Intégrée | https://cesson-grandparissud.opendatasoft.com |
| Annuaire de l'administration | DILA (Service-Public) | Licence ouverte | quotidienne | Intégrée | https://api-lannuaire.service-public.gouv.fr/api/explore/v2.1/catalog/datasets/api-lannuaire-administration |
| Consultations publiques nationales (vie-publique.fr) | Direction de l'information légale et administrative (DILA) | Licence ouverte | quotidienne | Intégrée | https://www.data.gouv.fr/datasets/repertoire-des-debats-et-consultations-publics-vie-publique-fr |
| Démarches de l'État (« Vos démarches essentielles ») | Direction interministérielle du numérique (DINUM) | Licence ouverte 2.0 | trimestrielle | Intégrée | https://www.data.gouv.fr/datasets/observatoire-de-la-qualite-des-demarches-en-ligne |
| Découpage administratif | Etalab, DGCL, Insee | Licence ouverte | annuelle | Intégrée | https://www.npmjs.com/package/@etalab/decoupage-administratif |
| Délibérations de Grand Paris Seine Ouest (conseil de territoire) | Grand Paris Seine Ouest (data.gouv.fr) | Licence Ouverte | à chaque conseil (jeu mis à jour le 15 décembre 2026) | Intégrée | https://www.data.gouv.fr/datasets/deliberations-du-conseil-de-territoire |
| Page d'un parlementaire à la HATVP (adresse seule) | HATVP | Licence Ouverte | continue | Intégrée | https://www.data.gouv.fr/datasets/liste-des-responsables-publics-ayant-effectue-des-declarations-de-situation-patrimoniale-et-dinterets |
| Taux de chômage au sens du recensement | Insee (via data.gouv.fr) | ODbL (relecture juridique en cours) | annuelle (2012, 2017, 2023) | Intégrée | https://www.data.gouv.fr/datasets/taux-de-chomage-au-sens-du-recensement |
| Base officielle des codes postaux | La Poste | Licence ouverte (à vérifier) | à chaque mise à jour | Intégrée | https://www.data.gouv.fr/datasets/base-officielle-des-codes-postaux |
| Délibérations de Grigny | Mairie de Grigny (Opendatasoft) | Domaine public | à chaque conseil | Intégrée | https://grigny91-grandparissud.opendatasoft.com |
| Communes et cantons par circonscription | Ministère de l'Intérieur | Licence ouverte | figée (découpage de 2010) | Intégrée | https://www.data.gouv.fr/api/1/datasets/r/4d0b70e1-7757-43cc-882b-5c3b04fe38b4 |
| Répertoire national des élus | Ministère de l'Intérieur | Licence ouverte | mensuelle (à vérifier) | Intégrée | https://www.data.gouv.fr/datasets/repertoire-national-des-elus-1/ |
| Bureaux de vote et circonscriptions | Ministère de l'Intérieur (via data.gouv.fr) | Licence ouverte | à chaque scrutin législatif | Intégrée | https://www.data.gouv.fr/api/1/datasets/r/ed6c2f24-2b83-4a26-a1a2-14c928b58b0b |
| Compétences des intercommunalités (BANATIC) | Ministère de l'Intérieur, DGCL | Licence Ouverte 2.0 | relevé à la main, 26 décembre 2026 (outils/banatic_idf.py) | Intégrée | https://www.data.gouv.fr/datasets/base-nationale-sur-les-intercommunalites |
| Comptes des communes | OFGL | Licence ouverte | annuelle | Intégrée | https://data.ofgl.fr/explore/dataset/ofgl-base-communes/ |
| Comptes des départements | OFGL | Licence ouverte 2.0 | annuelle | Intégrée | https://www.data.gouv.fr/datasets/comptes-des-departements-2012-2025/ |
| Comptes des régions | OFGL | Licence ouverte 2.0 | annuelle | Intégrée | https://www.data.gouv.fr/datasets/comptes-des-regions-2012-2025/ |
| Aides de la Région (sept aides aux particuliers) | Région Île-de-France | Licence ouverte 2.0 | quotidienne | Intégrée | https://data.iledefrance.fr/explore/dataset/aides-appels-a-projets/ |
| Agenda du Sénat | Sénat | à vérifier | quotidienne | Intégrée | https://www.senat.fr/aglae/Global/ical.ics |
| Sénateurs (base ODSEN) | Sénat | Licence ouverte (Etalab), version à vérifier | quotidienne | Intégrée | https://data.senat.fr/data/senateurs/ODSEN_GENERAL.csv |
| Sites de l'État (sélection) | Service d'information du Gouvernement (SIG) | Licence ouverte 2.0 | mensuelle | Intégrée | https://www.data.gouv.fr/datasets/observatoire-de-lecosysteme-numerique-de-letat-sites-internet |
| Rapports publics (métadonnées, vie-publique.fr) | Vie-publique.fr/DILA | Licence ouverte 2.0 | ponctuelle | Intégrée | https://www.data.gouv.fr/datasets/metadonnees-des-rapports-publics-vie-publique-fr |
| Délibérations d'Évry-Courcouronnes | Ville d'Évry-Courcouronnes (Opendatasoft) | Licence Ouverte 2.0 | à chaque conseil | Intégrée | https://evrycourcouronnes-grandparissud.opendatasoft.com |
| Délibérations d'Issy-les-Moulineaux | Ville d'Issy-les-Moulineaux (Opendatasoft) | Licence Ouverte 2.0 | à chaque conseil | Intégrée | https://data.issy.com |
| Délibérations de Bondoufle | Ville de Bondoufle (Opendatasoft) | ODbL | à chaque conseil | Intégrée | https://bondoufle-grandparissud.opendatasoft.com |
| Délibérations de Cachan | Ville de Cachan (Opendatasoft) | selon le jeu ; aucune pour 2023 à 2026, non repris | à chaque conseil | Intégrée | https://cachan.opendatasoft.com |
| Délibérations de Longjumeau (2018) | Ville de Longjumeau (data.gouv.fr) | Licence Ouverte | jeu figé au 4 janvier 2019 | Intégrée | https://www.data.gouv.fr/datasets/deliberations-2018-du-conseil-municipal-de-longjumeau |
| Délibérations de Moissy-Cramayel (2018-2021) | Ville de Moissy-Cramayel (Opendatasoft) | ODbL | jeux annuels, le dernier de 2021 | Intégrée | https://moissycramayel-grandparissud.opendatasoft.com |
| Budgets votés des arrondissements de Paris | Ville de Paris (Open Data Paris) | ODbL (ADR 0036, à faire relire par un juriste) | irrégulière (dernier exercice : 2023) | Intégrée | https://opendata.paris.fr/explore/dataset/budgets-votes-etats-speciaux-darrondissements-m57-ville/ |
| Délibérations de Pontault-Combault | Ville de Pontault-Combault (data.gouv.fr) | Licence Ouverte 2.0 | à chaque conseil | Intégrée | https://www.data.gouv.fr/datasets/deliberations-du-conseil-municipal-de-pontault-combault |
| Délibérations de Rambouillet (2025, 2026) | Ville de Rambouillet (data.gouv.fr) | Licence Ouverte 2.0 | à chaque conseil (jeu mis à jour le 4 novembre 2026) | Intégrée | https://www.data.gouv.fr/datasets/deliberations-du-conseil-municipal-de-rambouillet-2026 |
| Délibérations de Roissy-en-Brie (deux séances de 2019) | Ville de Roissy-en-Brie (data.gouv.fr) | Open Data Commons Attribution | jeux figés au 13 décembre 2019 | Intégrée | https://www.data.gouv.fr/datasets/deliberations-du-conseil-municipal-du-30-septembre-2019 |
| Délibérations de Villejuif | Ville de Villejuif (data.gouv.fr) | Licence Ouverte 2.0 | à chaque conseil | Intégrée | https://www.data.gouv.fr/datasets/deliberations-23 |
| Délibérations des Lilas (2016-2018) | Ville des Lilas (data.gouv.fr) | Licence Ouverte | jeux figés au 1er juillet 2022 | Intégrée | https://www.data.gouv.fr/datasets/deliberations-2018 |
| Délibérations du Pré-Saint-Gervais (2003-2021) | Ville du Pré-Saint-Gervais (data.gouv.fr) | Licence Ouverte | à chaque conseil | Intégrée | https://www.data.gouv.fr/datasets/deliberations-de-la-ville-du-pre-saint-gervais-sur-la-periode-2003-2021 |
| Photos d'élus et de candidats | Wikimedia Commons | variable, crédit affiché (ADR 0004) | à la demande | Intégrée | https://commons.wikimedia.org |
| Population des communes | Insee (via l'API Découpage administratif) | Licence ouverte | annuelle | À intégrer | https://geo.api.gouv.fr/communes |
| Marchés publics (données essentielles) | Ministère de l'Économie (via data.gouv.fr) | à vérifier | quotidienne | À intégrer | https://www.data.gouv.fr/api/1/datasets/r/2551ad40-584a-42fd-b3cc-e8906183287e |
| Résultats électoraux | Ministère de l'Intérieur (via data.gouv.fr) | Licence ouverte (à vérifier) | à chaque scrutin | À intégrer | https://www.data.gouv.fr/datasets/donnees-des-elections-agregees |
| Délibérations de Nandy | Commune de Nandy (Opendatasoft) | aucune déclarée (26/12/2026) | à chaque conseil | Refusée | https://nandy-grandparissud.opendatasoft.com |
| Déclarations de patrimoine et d'intérêts | HATVP | Licence ouverte | continue | Refusée | https://www.hatvp.fr/open-data/ |
| Délibérations de Lisses | Ville de Lisses (Opendatasoft) | aucune déclarée (26/12/2026) | à chaque conseil | Refusée | https://lisses-grandparissud.opendatasoft.com |

## Décisions de collecte

- **HATVP** : seule l'adresse de la page officielle d'un député ou d'un sénateur est collectée (ADR 0047). Le contenu des déclarations reste refusé (invariant 8 : jamais le patrimoine d'un élu). (Porteur, 28/12/2026.)
- **Subventions des communes aux associations** : données hétérogènes, non collectées. À évaluer en V2. Pour la V1, les projets aidés suffisent. (Porteur, 15/12/2026.)
- **Marchés publics** : reporté. Il faut un pipeline d'agrégation : les données brutes sont trop volumineuses. (Porteur, 15/12/2026.)
- **Taux de chômage au sens du recensement (Insee, ODbL)** : collecté et affiché, **pas suspendu** (porteur, 15/12/2026). La licence est en **cours de relecture juridique**.

## Sources admises pour une définition ou un nom

Le dictionnaire et les textes de Repère ne renvoient qu'à des sources officielles. (Porteur, 27 et 28/12/2026.)

- **Admises** : Assemblée nationale, Sénat, Journal officiel et Légifrance, Conseil constitutionnel, sites publics de l'État, autorités administratives indépendantes, Union européenne et organisations internationales. La liste exacte des domaines est dans `mono/tests/references-mots.test.mjs`, qui refuse les autres.
- **CNCCFP** (Commission nationale des comptes de campagne et des financements politiques) : admise le 28/12/2026. Autorité administrative indépendante. Sa publication des comptes, exercice 2024, donne le nom des partis cités dans le dictionnaire.
- **Refusées** : Wikipédia, sites de partis.
- **Partis et groupes, même règle pour tous** : une date de création n'est écrite que si une source officielle la donne. Aucune n'a pu être établie pour chacun des treize sigles : aucune n'est affichée.

## La licence ODbL (taux de chômage, Insee)

Le fichier du taux de chômage au sens du recensement est publié sur data.gouv.fr sous **Open Database License (ODbL) 1.0**
(texte : https://opendatacommons.org/licenses/odbl/1-0/). Les autres sources de Repère sont sous Licence Ouverte.

Ce que la licence demande, en résumé (le texte de la licence fait foi) :

- **Attribution** : dire d'où vient la donnée et sous quelle licence, là où elle est affichée. Repère l'écrit sous la ligne
  qui donne le chômage : « Source : Insee, données sous licence ODbL », avec un lien vers la licence.
- **Partage à l'identique** : une base de données dérivée et rendue publique (ici `insee-idf.json`, extrait des communes
  d'Île-de-France) reste sous ODbL.
- **Ouverture** : pas de mesure technique qui empêcherait de réutiliser cette base dérivée.

**Statut : en cours de relecture juridique.** Ce résumé n'est pas un avis juridique ; il sera remplacé par la conclusion de
la relecture.
