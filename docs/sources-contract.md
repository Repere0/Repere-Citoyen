# Contrats des sources critiques

Document de référence (porteur, 28/12/2026), pas une ADR. Il dit, pour chaque source dont Repère dépend, ce qu'on attend
d'elle et ce qu'on fait quand elle manque. La liste complète des sources est dans `DATA-CATALOG.md`.

Ce qui est vérifié porte sa date. Ce qui ne l'a pas été s'écrit « à vérifier ». Aucun de ces producteurs n'a signé
d'engagement envers Repère : « contrat » veut dire « ce que notre code suppose ».

## Règles communes

**Quand une source ne répond pas**

1. Le script refuse d'écrire du vide. La chaîne continue, avec un avertissement.
2. Questions, scrutins et rapports : la version publiée la veille est reprise, contrôlée par son empreinte, **avec sa date**
   (`mono/scripts/reprendre-publication.mjs`). Élus, comptes, communes, projets : la dernière version gardée dans le dépôt reste.
   Autres familles : absentes ce jour-là, et l'écran le dit.
3. Passé le délai de la famille (colonne « délai » plus bas), elle devient « bloquée » : écran « Sources », bilan du run.
4. Une étape en échec deux jours de suite, ou une source du matin sans réussite depuis 48 heures, ouvre une issue GitHub.

Une version ancienne n'est **pas** retirée après N jours : elle reste, datée et dite ancienne (invariant 9). La retirer
priverait le lecteur sans le renseigner mieux.

**Quand une source change**

- **Volume** : chute de plus de 50 % ou hausse de plus de 200 % contre la moyenne des 7 jours précédents : « anomalie » dans le
  bilan et sur l'écran « Sources » (`mono/scripts/lignage.mjs`). La publication continue. Il faut trois relevés avant de comparer.
- **Schéma** : colonne ou champ attendu absent : le script s'arrête sans écrire, avec le nom du champ.
- **Licence** : DINUM, SIG, vie-publique.fr, Région, budgets de Paris, délibérations et Sénat : relue à chaque collecte, et le script refuse
  une licence inattendue. Projets aidés (DGCL) : relue, simple avertissement. OFGL, RNE, Assemblée : écrite dans le code, relue à la main.

## OFGL — comptes des communes, départements, régions

- **Adresse** : https://data.ofgl.fr (API) ; fiches data.gouv.fr `comptes-des-communes-2018-2025`,
  `comptes-des-departements-2012-2025`, `comptes-des-regions-2012-2025`.
- **Licence** : Licence Ouverte 2.0 (relue sur les trois fiches le 28/12/2026).
- **Format** : JSON, API Opendatasoft. **Script** : `outils/ofgl.py`.
- **Champs obligatoires** : code de la collectivité, exercice, agrégat, montant, population.
- **Rythme** : annuel. **Délai** : relevé de 7 jours, édition de 400 jours.
- **Volume publié** : 104 963 exercices de communes et de départements (28/12/2026).
- **Secours** : comptes de la dernière version gardée. Moins de 30 000 communes lues : rien n'est écrit. Témoin : population de Paris.
- **Limite connue** : si la collecte des départements ou des régions échoue seule, la date affichée peut être celle des communes.

## DGCL — projets aidés par l'État (DETR, DSIL, DPV, DSID)

- **Adresse** : https://www.data.gouv.fr/datasets/projets-finances-par-les-dotations-de-soutien-a-linvestissement-des-collectivites-territoriales
- **Licence** : Licence Ouverte 2.0 (28/12/2026).
- **Format** : un CSV par année, 5,6 Mo pour le plus gros. **Script** : `outils/projets_etat.py`.
- **Champs obligatoires** : commune, année, dispositif, intitulé, subvention, coût.
- **Rythme** : annuel (dernière mise à jour : 24/07/2026). **Délai** : 7 jours, édition de 400 jours.
- **Volume publié** : 7 489 projets, huit départements.
- **Secours** : dernière version gardée. Moins de 100 communes : rien n'est écrit.

## DGCL — BANATIC, compétences des intercommunalités

- **Adresse** : https://www.data.gouv.fr/datasets/base-nationale-sur-les-intercommunalites
- **Licence** : Licence Ouverte 2.0 (28/12/2026).
- **Format** : XLSX, environ 80 Mo. **Script** : `outils/banatic_idf.py`, **à la main**.
- **Champs obligatoires** : numéro SIREN, nom, communes membres, compétences.
- **Rythme** : trimestriel, selon la fiche. **Relevé de Repère** : 26/12/2026.
- **Volume** : 63 intercommunalités, 1 266 communes.
- **Secours** : la donnée est dans l'application ; une panne ne se voit pas.
- **Seuil** : autre chose que 1 266 communes rattachées : ne pas publier.
- **Limite connue** : aucune alerte ne dit qu'une nouvelle édition existe. À relire à la main chaque trimestre.

## Ministère de l'Intérieur — Répertoire national des élus

- **Adresse** : https://www.data.gouv.fr/datasets/repertoire-national-des-elus-1/
- **Licence** : Licence Ouverte 2.0 sur la fiche (28/12/2026) ; **Repère affiche « ODbL 1.0 », à corriger**.
- **Format** : CSV, un par mandat, 65 Mo pour le plus gros. **Scripts** : `outils/rne.py`, `outils/rne_elus.py`.
- **Champs obligatoires** : nom, prénom, code du territoire, fonction, dates de mandat.
- **Rythme** : trimestriel selon la fiche. **Délai** : 7 jours, édition de 120 jours.
- **Volume publié** : 34 637 maires ; 5 861 conseillers départementaux et régionaux.
- **Secours** : version précédente, territoire par territoire, avec le nom du territoire resté ancien. Moins de 30 000 communes : rien n'est écrit.

## Insee — chômage au sens du recensement, noms des communes

- **Adresse** : https://www.data.gouv.fr/datasets/taux-de-chomage-au-sens-du-recensement (republié par un tiers, le « Tableau
  de bord des mobilités durables », et non par l'Insee lui-même) ; noms : https://www.insee.fr/fr/information/2560452.
- **Licence** : ODbL pour le chômage (28/12/2026), relecture juridique en cours ; Licence Ouverte 2.0 pour les noms.
- **Format** : CSV, 7 Mo. **Scripts** : `mono/scripts/collecte-insee.mjs`, `outils/noms_communes.py`.
- **Champs obligatoires** : code de la commune, année, taux (ou chômeurs et actifs), ligne « France ».
- **Rythme** : annuel. **Délai** : 45 jours (chômage), 14 jours (noms).
- **Secours** : chômage absent, et la ligne disparaît ; noms : version gardée.
- **Seuil** : moins de 1 000 communes d'Île-de-France (chômage), moins de 30 000 communes (noms) : rien n'est écrit.

## DINUM — démarches de l'État

- **Adresse** : https://www.data.gouv.fr/datasets/observatoire-de-la-qualite-des-demarches-en-ligne
- **Licence** : Licence Ouverte 2.0, relue à chaque collecte.
- **Format** : ODS, 0,3 Mo. **Script** : `mono/scripts/collecte-demarches.mjs`.
- **Champs obligatoires** : nom de la démarche, administration, adresse en https.
- **Rythme** : trimestriel (dernière édition : 20/10/2026). **Délai** : 14 jours.
- **Secours** : liste absente, dite comme telle. Moins de 150 démarches : rien n'est écrit.

## data.senat.fr et senat.fr — sénateurs, travaux, agenda

- **Adresse** : https://data.senat.fr ; https://www.senat.fr pour la liste des sénateurs et l'agenda.
- **Licence** : lue sur https://data.senat.fr/licence/ à chaque collecte ; l'agenda ne porte **aucune licence écrite**.
- **Format** : CSV en latin-1, JSON, iCalendar. **Scripts** : `collecte-senat.mjs`, `collecte-senat-travaux.mjs`, `calendrier-senat.mjs`.
- **Champs obligatoires** : matricule, nom, prénom, groupe ; titre, date et adresse pour un travail.
- **Rythme** : quotidien. **Délai** : 7 jours ; 3 jours pour l'agenda.
- **Volume** : 348 sénateurs ; travaux : à vérifier.
- **Secours** : liste des sénateurs lue sur data.senat.fr si senat.fr se tait ; agenda précédent repris avec sa date ; travaux absents, dit à l'écran.
- **Seuil** : moins de 300 sénateurs, ou une catégorie de travaux vide : rien n'est écrit.

## Assemblée nationale — députés, votes, questions, agenda

- **Adresse** : https://data.assemblee-nationale.fr
- **Licence** : Licence Ouverte 2.0, selon notre relevé ; à relire sur le portail.
- **Format** : archives ZIP de JSON. Reçu le 27/12/2026 : questions écrites 54,9 Mo, scrutins 32,4 Mo, acteurs 13,8 Mo, dossiers 11,7 Mo,
  agenda 9,3 Mo, questions au Gouvernement 5,9 Mo. **Scripts** : `outils/collecte.py`, puis un par famille.
- **Champs obligatoires** : identifiant de l'acteur, du scrutin ou de la question, date, position de vote.
- **Rythme** : quotidien. **Délai** : 3 jours (votes, agenda), 7 jours (le reste).
- **Secours** : version de la veille. **Exception** : sans agenda du jour, la chaîne s'arrête et rien n'est publié.
- **Seuil** : un votant deux fois dans un scrutin, un acteur sans nom, un scrutin en double : la famille est refusée.

## vie-publique.fr (DILA) — rapports, consultations ; discours à l'étude

- **Adresse** : fiches data.gouv.fr `metadonnees-des-rapports-publics-vie-publique-fr`,
  `repertoire-des-debats-et-consultations-publics-vie-publique-fr`, `metadonnees-des-discours-publics-de-vie-publique-fr`.
- **Licence** : Licence Ouverte 2.0 (rapports, discours), Licence Ouverte (consultations) ; relues le 28/12/2026, et à chaque
  collecte pour les deux premières familles publiées.
- **Format** : JSON (67 Mo pour les rapports, 231 Mo pour les discours), XML pour les consultations.
  **Scripts** : `collecte-rapports-publics.mjs`, `collecte-aides-consultations.mjs`.
- **Champs obligatoires** : titre, date, adresse, auteur ou émetteur. Jamais le texte intégral.
- **Rythme** : « ponctuel » selon la fiche, mais souvent mis à jour. **Délai** : 7 jours.
- **Volume** : 19 777 rapports lus, 19 653 gardés (doublons du Sénat retirés) ; 154 195 discours, non publiés.
- **Secours** : rapports de la veille repris. Moins de 15 000 rapports, ou moins de 5 consultations : rien n'est écrit.

## data.gouv.fr — la plateforme

Dix familles environ passent par elle : c'est le point commun le plus fragile.

- **Adresse** : https://www.data.gouv.fr/api/1/ et https://static.data.gouv.fr
- **Licence** : celle de chaque jeu, jamais « celle de data.gouv.fr ».
- **Champs obligatoires** : `license`, `resources[].url`, `resources[].last_modified`.
- **Secours** : aucun miroir. Une panne d'un jour est absorbée famille par famille, selon les règles communes.
- **Seuil** : une fiche ou une ressource disparue fait échouer la famille concernée. Une **page** disparue n'alerte pas encore : c'est
  arrivé aux circonscriptions (voir `DATA-CATALOG.md`).

## CNCCFP — comptes des partis (dictionnaire)

- **Adresse** : https://cnccfp.fr (avis sur les comptes 2024, PDF).
- **Licence** : **à vérifier**. Repère ne republie pas le document : il cite le nom des partis et met un lien.
- **Format** : PDF, relu à la main. **Script** : aucun.
- **Champs utilisés** : nom du parti tel que publié. Aucun montant.
- **Rythme** : annuel. **Secours** : le texte est dans l'application.
- **Seuil** : sans objet ; relecture à chaque publication annuelle.

## HATVP — lien vers la fiche (non publié à ce jour)

- **Adresse** : https://www.hatvp.fr/livraison/opendata/liste.csv
- **Licence** : « Licence Ouverte », sans numéro de version sur la page.
- **Format** : CSV. **Champs utilisés** : identifiant du mandat et adresse de la page, rien d'autre.
- **Interdit** : patrimoine, intérêts, contenu d'une déclaration (invariant 8).
- **Volume mesuré** : 573 députés rapprochés sur 574 (liste du 23/12/2026) ; sénateurs non mesurés.
- **Rythme** : à vérifier. **Secours prévu** : sans la liste, aucune ligne chez personne ; jamais « non déclaré ».

## Wikimedia Commons et Wikidata — photos

- **Adresse** : https://commons.wikimedia.org, https://query.wikidata.org
- **Licence** : propre à chaque image ; libre, avec auteur et licence affichés, sinon l'image est refusée (ADR 0004 et 0039).
- **Format** : JSON (API), images réduites. **Script** : `mono/scripts/collecte-photos-elus.mjs`.
- **Champs obligatoires** : auteur, licence, adresse de la page.
- **Rythme** : relu chaque jour. **Délai** : 45 jours.
- **Secours** : initiales à la place de la photo. Aucune photo retenue : le script échoue.

## Volumes

Les volumes ci-dessus sont ceux d'**un jour**, pas des moyennes : l'historique commence avec `data/_lineage.json`, qui garde les
quatorze derniers relevés. Remplacer ces chiffres par des moyennes en janvier.
