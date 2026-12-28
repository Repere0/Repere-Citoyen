# Catalogue des sources de données de Repère

La référence, tenue à la main (porteur, 09/12/2026). `scripts/sync-sources.mjs` en tire une note par source dans le coffre
Obsidian (`docs/obsidian/09-Sources/`) et y ajoute, pour les sources de la collecte du matin (clé renseignée), la date
de la dernière collecte et « En erreur » quand elle a échoué (journal `data/journal_collecte.json`).

Délais admis par famille (24/12/2026) : `REGISTRE` de `mono/scripts/etat-donnees.mjs`. Relevé plus vieux que son délai : la
famille est « bloquée », le bilan de la collecte l'écrit, et l'écran « Sources » le dit. Une donnée servie hors du registre
fait échouer un test.

Règles de tenue :

- une ligne par source, dans le tableau ci-dessous, huit colonnes ;
- **Statut** vaut `Intégrée`, `À intégrer`, `Indisponible` (la source ne répond plus ; porteur, 09/12/2026) ou `Refusée`
  (et `En erreur` n'est jamais écrit à la main : il vient du journal) ;
- **Clé de collecte** : la clé de `outils/collecte.py` quand la source y est téléchargée chaque matin, sinon vide ;
- ce qui n'a pas été vérifié s'écrit « à vérifier », jamais deviné.

| Source | Producteur | Adresse | Format | Licence | Fréquence | Statut | Clé de collecte |
|---|---|---|---|---|---|---|---|
| Réunions et agenda | Assemblée nationale | https://data.assemblee-nationale.fr/static/openData/repository/17/vp/reunions/Agenda.json.zip | JSON (zip) | Licence ouverte | quotidienne | Intégrée | agenda_an |
| Acteurs, mandats et organes | Assemblée nationale | https://data.assemblee-nationale.fr/static/openData/repository/17/amo/tous_acteurs_mandats_organes_xi_legislature/AMO30_tous_acteurs_tous_mandats_tous_organes_historique.json.zip | JSON (zip) | Licence ouverte | quotidienne | Intégrée | organes_an |
| Questions au Gouvernement | Assemblée nationale | https://data.assemblee-nationale.fr/static/openData/repository/17/questions/questions_gouvernement/Questions_gouvernement.json.zip | JSON (zip) | Licence ouverte | quotidienne | Intégrée | questions_gouvernement |
| Questions écrites | Assemblée nationale | https://data.assemblee-nationale.fr/static/openData/repository/17/questions/questions_ecrites/Questions_ecrites.json.zip | JSON (zip) | Licence ouverte | quotidienne | Intégrée | questions_ecrites |
| Scrutins publics | Assemblée nationale | https://data.assemblee-nationale.fr/static/openData/repository/17/loi/scrutins/Scrutins.json.zip | JSON (zip) | Licence ouverte | quotidienne | Intégrée | scrutins_an |
| Dossiers législatifs | Assemblée nationale | https://data.assemblee-nationale.fr/static/openData/repository/17/loi/dossiers_legislatifs/Dossiers_Legislatifs.json.zip | JSON (zip) | Licence ouverte | quotidienne | Intégrée | dossiers_an |
| Compétences des intercommunalités (BANATIC) | Ministère de l'Intérieur, DGCL | https://www.data.gouv.fr/datasets/base-nationale-sur-les-intercommunalites | XLSX (80 Mo) | Licence Ouverte 2.0 | relevé à la main, 26 décembre 2026 (outils/banatic_idf.py) | Intégrée | |
| Plan de l'hémicycle | Assemblée nationale | https://www.assemblee-nationale.fr/dyn/vos-deputes/hemicycle | HTML officiel | à vérifier | à chaque recomposition | Intégrée | |
| Sénateurs (base ODSEN) | Sénat | https://data.senat.fr/data/senateurs/ODSEN_GENERAL.csv | CSV | Licence ouverte (Etalab), version à vérifier | quotidienne | Intégrée | senateurs |
| Agenda du Sénat | Sénat | https://www.senat.fr/aglae/Global/ical.ics | iCalendar | à vérifier | quotidienne | Intégrée | |
| Communes et cantons par circonscription | Ministère de l'Intérieur | https://www.data.gouv.fr/api/1/datasets/r/4d0b70e1-7757-43cc-882b-5c3b04fe38b4 | CSV | Licence ouverte | figée (découpage de 2010) | Intégrée | circos_min |
| Bureaux de vote et circonscriptions | Ministère de l'Intérieur (via data.gouv.fr) | https://www.data.gouv.fr/api/1/datasets/r/ed6c2f24-2b83-4a26-a1a2-14c928b58b0b | CSV | Licence ouverte | à chaque scrutin législatif | Intégrée | circos_bv |
| Répertoire national des élus | Ministère de l'Intérieur | https://www.data.gouv.fr/datasets/repertoire-national-des-elus-1/ | CSV | Licence ouverte | mensuelle (à vérifier) | Intégrée | |
| Budgets votés des arrondissements de Paris | Ville de Paris (Open Data Paris) | https://opendata.paris.fr/explore/dataset/budgets-votes-etats-speciaux-darrondissements-m57-ville/ | JSON (API Opendatasoft) | ODbL (ADR 0036, à faire relire par un juriste) | irrégulière (dernier exercice : 2023) | Intégrée | |
| Comptes des communes | OFGL | https://data.ofgl.fr/explore/dataset/ofgl-base-communes/ | JSON (API Opendatasoft) | Licence ouverte | annuelle | Intégrée | |
| Comptes des départements | OFGL | https://www.data.gouv.fr/datasets/comptes-des-departements-2012-2025/ | JSON (API Opendatasoft) | Licence ouverte 2.0 | annuelle | Intégrée | |
| Comptes des régions | OFGL | https://www.data.gouv.fr/datasets/comptes-des-regions-2012-2025/ | JSON (API Opendatasoft) | Licence ouverte 2.0 | annuelle | Intégrée | |
| Base officielle des codes postaux | La Poste | https://www.data.gouv.fr/datasets/base-officielle-des-codes-postaux | CSV | Licence ouverte (à vérifier) | à chaque mise à jour | Intégrée | |
| Découpage administratif | Etalab, DGCL, Insee | https://www.npmjs.com/package/@etalab/decoupage-administratif | JSON (paquet npm 6.0.0) | Licence ouverte | annuelle | Intégrée | |
| Annuaire de l'administration | DILA (Service-Public) | https://api-lannuaire.service-public.gouv.fr/api/explore/v2.1/catalog/datasets/api-lannuaire-administration | JSON (API Opendatasoft) | Licence ouverte | quotidienne | Intégrée | |
| Aides de la Région (sept aides aux particuliers) | Région Île-de-France | https://data.iledefrance.fr/explore/dataset/aides-appels-a-projets/ | JSON | Licence ouverte 2.0 | quotidienne | Intégrée | |
| Rapports publics (métadonnées, vie-publique.fr) | Vie-publique.fr/DILA | https://www.data.gouv.fr/datasets/metadonnees-des-rapports-publics-vie-publique-fr | JSON | Licence ouverte 2.0 | ponctuelle | Intégrée | |
| Consultations publiques nationales (vie-publique.fr) | Direction de l'information légale et administrative (DILA) | https://www.data.gouv.fr/datasets/repertoire-des-debats-et-consultations-publics-vie-publique-fr | XML | Licence ouverte | quotidienne | Intégrée | |
| Démarches de l'État (« Vos démarches essentielles ») | Direction interministérielle du numérique (DINUM) | https://www.data.gouv.fr/datasets/observatoire-de-la-qualite-des-demarches-en-ligne | ODS | Licence ouverte 2.0 | trimestrielle | Intégrée | |
| Sites de l'État (sélection) | Service d'information du Gouvernement (SIG) | https://www.data.gouv.fr/datasets/observatoire-de-lecosysteme-numerique-de-letat-sites-internet | CSV | Licence ouverte 2.0 | mensuelle | Intégrée | |
| Photos d'élus et de candidats | Wikimedia Commons | https://commons.wikimedia.org | Images sous licence libre | variable, crédit affiché (ADR 0004) | à la demande | Intégrée | |
| Taux de chômage au sens du recensement | Insee (via data.gouv.fr) | https://www.data.gouv.fr/datasets/taux-de-chomage-au-sens-du-recensement | CSV | ODbL (relecture juridique en cours) | annuelle (2012, 2017, 2023) | Intégrée | |
| Population des communes | Insee (via l'API Découpage administratif) | https://geo.api.gouv.fr/communes | JSON | Licence ouverte | annuelle | À intégrer | |
| Délibérations d'Évry-Courcouronnes | Ville d'Évry-Courcouronnes (Opendatasoft) | https://evrycourcouronnes-grandparissud.opendatasoft.com | CSV ou JSON (schéma SCDL) | Licence Ouverte 2.0 | à chaque conseil | Intégrée | |
| Délibérations de Lisses | Ville de Lisses (Opendatasoft) | https://lisses-grandparissud.opendatasoft.com | CSV ou JSON (schéma SCDL) | aucune déclarée (26/12/2026) | à chaque conseil | Refusée | |
| Délibérations de Bondoufle | Ville de Bondoufle (Opendatasoft) | https://bondoufle-grandparissud.opendatasoft.com | CSV ou JSON (schéma SCDL) | ODbL | à chaque conseil | Intégrée | |
| Délibérations de Cesson | Commune de Cesson (Opendatasoft) | https://cesson-grandparissud.opendatasoft.com | CSV ou JSON (schéma SCDL) | Licence Ouverte | à chaque conseil | Intégrée | |
| Délibérations de Nandy | Commune de Nandy (Opendatasoft) | https://nandy-grandparissud.opendatasoft.com | CSV ou JSON (schéma SCDL) | aucune déclarée (26/12/2026) | à chaque conseil | Refusée | |
| Délibérations de Cachan | Ville de Cachan (Opendatasoft) | https://cachan.opendatasoft.com | CSV ou JSON (schéma SCDL) | selon le jeu ; aucune pour 2023 à 2026, non repris | à chaque conseil | Intégrée | |
| Délibérations de Moissy-Cramayel (2018-2021) | Ville de Moissy-Cramayel (Opendatasoft) | https://moissycramayel-grandparissud.opendatasoft.com | CSV ou JSON (schéma SCDL) | ODbL | jeux annuels, le dernier de 2021 | Intégrée | |
| Délibérations de Grigny | Mairie de Grigny (Opendatasoft) | https://grigny91-grandparissud.opendatasoft.com | CSV ou JSON (schéma SCDL) | Domaine public | à chaque conseil | Intégrée | |
| Délibérations de la CC du Val d'Essonne (2021) | Communauté de communes du Val d'Essonne (data.gouv.fr) | https://www.data.gouv.fr/datasets/liste-des-deliberations-du-conseil-communautaire-de-la-ccve-2021 | CSV (schéma SCDL) | Creative Commons Attribution | jeu figé au 3 novembre 2021 | Intégrée | 21 communes de l'Essonne ; actes de 2021 seulement |
| Délibérations de Grand Paris Seine Ouest (conseil de territoire) | Grand Paris Seine Ouest (data.gouv.fr) | https://www.data.gouv.fr/datasets/deliberations-du-conseil-de-territoire | CSV (colonnes proches du SCDL) | Licence Ouverte | à chaque conseil (jeu mis à jour le 15 décembre 2026) | Intégrée | |
| Délibérations de Longjumeau (2018) | Ville de Longjumeau (data.gouv.fr) | https://www.data.gouv.fr/datasets/deliberations-2018-du-conseil-municipal-de-longjumeau | CSV (colonnes proches du SCDL) | Licence Ouverte | jeu figé au 4 janvier 2019 | Intégrée | |
| Délibérations des Lilas (2016-2018) | Ville des Lilas (data.gouv.fr) | https://www.data.gouv.fr/datasets/deliberations-2018 | XLSX | Licence Ouverte | jeux figés au 1er juillet 2022 | Intégrée |  |
| Délibérations de Rambouillet (2025, 2026) | Ville de Rambouillet (data.gouv.fr) | https://www.data.gouv.fr/datasets/deliberations-du-conseil-municipal-de-rambouillet-2026 | XLSX | Licence Ouverte 2.0 | à chaque conseil (jeu mis à jour le 4 novembre 2026) | Intégrée |  |
| Délibérations de Roissy-en-Brie (deux séances de 2019) | Ville de Roissy-en-Brie (data.gouv.fr) | https://www.data.gouv.fr/datasets/deliberations-du-conseil-municipal-du-30-septembre-2019 | CSV | Open Data Commons Attribution | jeux figés au 13 décembre 2019 | Intégrée |  |
| Délibérations d'Issy-les-Moulineaux | Ville d'Issy-les-Moulineaux (Opendatasoft) | https://data.issy.com | CSV ou JSON (schéma SCDL) | Licence Ouverte 2.0 | à chaque conseil | Intégrée | |
| Délibérations de Pontault-Combault | Ville de Pontault-Combault (data.gouv.fr) | https://www.data.gouv.fr/datasets/deliberations-du-conseil-municipal-de-pontault-combault | CSV ou JSON (schéma SCDL) | Licence Ouverte 2.0 | à chaque conseil | Intégrée | |
| Délibérations du Pré-Saint-Gervais (2003-2021) | Ville du Pré-Saint-Gervais (data.gouv.fr) | https://www.data.gouv.fr/datasets/deliberations-de-la-ville-du-pre-saint-gervais-sur-la-periode-2003-2021 | CSV ou JSON (schéma SCDL) | Licence Ouverte | à chaque conseil | Intégrée | |
| Délibérations de Villejuif | Ville de Villejuif (data.gouv.fr) | https://www.data.gouv.fr/datasets/deliberations-23 | CSV ou JSON (schéma SCDL) | Licence Ouverte 2.0 | à chaque conseil | Intégrée | |
| Marchés publics (données essentielles) | Ministère de l'Économie (via data.gouv.fr) | https://www.data.gouv.fr/api/1/datasets/r/2551ad40-584a-42fd-b3cc-e8906183287e | JSON | à vérifier | quotidienne | À intégrer | |
| Résultats électoraux | Ministère de l'Intérieur (via data.gouv.fr) | https://www.data.gouv.fr/datasets/donnees-des-elections-agregees | CSV | Licence ouverte (à vérifier) | à chaque scrutin | À intégrer | |
| Déclarations de patrimoine et d'intérêts | HATVP | https://www.hatvp.fr/open-data/ | XML | Licence ouverte | continue | Refusée | |

## Pourquoi « Refusée »

- **HATVP** : invariant 8 du produit, « jamais le patrimoine d'un élu ».
- Les sites HTML des mairies ne figurent pas ici : leur lecture est interdite (D28, ADR 0005). Seuls leurs flux RSS
  officiels sont lus (ADR 0007), un par mairie, recensés par `mono/scripts/collecte-rss-mairies.mjs`.

## Points à vérifier

- **Questions écrites (Assemblée nationale)** : le portail ne liste que l'archive de la 16e législature ; l'adresse de la
  17e est déduite du modèle des autres archives. Première collecte : le 10/12/2026 au matin (journal
  `data/journal_collecte.json`, clé `questions_ecrites`). Si elle échoue : statut `Indisponible` ici (décision du
  porteur, 09/12/2026).
- **Délibérations** : collectées chaque matin par `mono/scripts/collecte-deliberations.mjs` depuis le registre
  `mono/scripts/deliberations/sources-idf.json` (portails ouverts seulement, D28) et les jeux que data.gouv.fr trouve au
  schéma SCDL en Île-de-France. Essai en réseau réel du 09/12/2026 : 10 communes (Cesson, Nandy, Pontault-Combault,
  Bondoufle, Évry-Courcouronnes, Lisses, Issy-les-Moulineaux, Le Pré-Saint-Gervais, Cachan, Villejuif). Depuis le
  26/12/2026, la licence est lue dans la fiche de chaque jeu ; sans licence déclarée, le jeu n'est pas publié. Portails du registre sans jeu SCDL ce jour-là : Grand Paris
  Sud (agglomération), Corbeil-Essonnes, Paris, Meudon, Lieusaint, Étiolles, Saintry-sur-Seine, Vert-Saint-Denis.

