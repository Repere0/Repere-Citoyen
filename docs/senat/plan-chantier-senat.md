# Chantier Sénat — sources, licences, taxonomie, rattachement (16/12/2026)

Demande du porteur (16/12/2026, 15 h 48) : intégrer le travail parlementaire du Sénat, classé par catégories, avec les
retranscriptions publiques et le rattachement aux sénateurs. Les données d'abord, validées ; l'interface ensuite, dans
des PR dédiées.

Ce document est fondé sur **deux passages de la sonde sur le runner GitHub** (`essai-senat.yml`, lecture seule,
16/12/2026), et non sur des suppositions. Les tailles et les dates sont celles servies ce jour-là.

## 1. Ce que le Sénat publie, et sous quelle licence

| Source (mesurée) | Contenu | Format | Licence |
|---|---|---|---|
| `data.senat.fr/data/dosleg/dossiers-legislatifs.csv` (3,6 Mo) | dossiers législatifs : titre, type, date, état, décision du Conseil constitutionnel, promulgation, thèmes, URL | CSV `;`, latin-1 | Licence Ouverte 2.0 (page licence de data.senat.fr, base « Dosleg ») |
| `…/dosleg/ppl.csv` (3,8 Mo) | propositions de loi : session, numéro, date de dépôt, **auteurs (noms)**, titre, état, thèmes, URL | idem | idem |
| `…/dosleg/rapports.csv` (5,0 Mo) | rapports : session, numéro, **type** (dont commission d'enquête, information, législatif), **auteurs (noms)**, **organismes**, titres, **résumé publié**, date, URL, thèmes | idem | idem |
| `…/dosleg/orgdos2sen.csv` | table de passage des codes d'organismes Dosleg ↔ base Sénateurs | idem | idem |
| `…/questions/questions-depuis-un-an.csv` (1,8 Mo) | questions écrites et orales de l'année : nature, sort, titre, **nom, prénom, circonscription, groupe** de l'auteur, ministères, dates JO, thèmes, URL | idem | Licence Ouverte 2.0 (base « Questions ») |
| `…/questions/qg.csv` (2,2 Mo) | questions d'actualité au Gouvernement depuis 1982 | idem | idem |
| `…/senateurs/ODSEN_CUR_COMS.csv`, `ODSEN_CUR_OFFDEL.csv`, `ODSEN_OEP.csv` | appartenances en cours aux commissions, délégations et organismes (dont commissions d'enquête), par **matricule** | CSV précédé de lignes de requête `%` | Licence Ouverte 2.0 (base « Sénateurs ») |
| `www.senat.fr/rss/textes.rss`, `rapports.rss` | derniers textes et rapports (titre, description, date, lien) | RSS, ISO-8859-15 | travaux parlementaires : « ne sont couverts par aucun droit d'auteur » (mentions légales de senat.fr) |
| `www.senat.fr/aglae/Global/ical.ics` | agenda : 61 événements le 16/12, dont 24 « Commission » (auditions comprises : « Audition de M. … »), 30 « Séance publique » | iCalendar | non précisée pour ce flux (déjà écrit ainsi dans `calendrier-senat.mjs`) ; contenu = travaux parlementaires |
| `data.senat.fr/data/debats/debats.zip` (33 Mo → `debats.sql` 321 Mo) et `cri.zip` (544 Mo) | comptes rendus intégraux de la **séance publique** depuis 2003 | dump PostgreSQL | Licence Ouverte 2.0 (base « Comptes rendus ») |

**Ce qui n'existe PAS en données ouvertes** (mesuré) : les comptes rendus des **commissions** et des **auditions**. Ils ne
sont que des pages HTML de senat.fr (`/compte-rendu-commissions/…`). Les mentions légales de senat.fr disent que les
travaux parlementaires ne sont couverts par aucun droit d'auteur, mais elles soumettent la copie et la réutilisation des
autres contenus à l'accord du Sénat. **Règle proposée** : pour les auditions et les travaux en commission, Repère affiche
le **titre et la date publiés par l'agenda** et un **lien vers la page officielle**, sans recopier ni résumer le compte
rendu. Un résumé rédigé par Repère serait un texte écrit à la main pour chaque audition (D1 : ni IA non validée, ni
reconstruction) ; ce n'est pas faisable à cette échelle sans relecture du porteur.

**Photos** : les portraits de senat.fr sont couverts par le droit d'auteur, et aucune licence ouverte n'est publiée pour
eux. D27 s'applique : Wikimedia Commons sous licence libre, avec le crédit, ou pas de photo.

## 2. Taxonomie proposée (8 catégories, ordre fixe, jamais un rang)

| Catégorie | Source | Rattachement à un sénateur | Contenu affiché |
|---|---|---|---|
| Séances publiques | agenda ICS « Séance publique » ; plus tard, comptes rendus intégraux (dump) | — | date, ordre du jour publié, lien officiel |
| Textes et propositions de loi | `ppl.csv`, `dossiers-legislatifs.csv`, `textes.rss` | auteurs (noms) | titre, type, date de dépôt, état, thèmes, lien |
| Rapports | `rapports.csv`, `rapports.rss` | auteurs (noms) ; organisme | type, titre, **résumé publié par le Sénat** (licence ouverte), date, lien |
| Auditions | agenda ICS « Commission » dont le titre commence par « Audition » | — (l'agenda ne nomme pas les sénateurs) | titre, date, commission si publiée, lien |
| Commissions d'enquête | `rapports.csv` (type « commission d'enquête »), `ODSEN_OEP` / `ODSEN_CUR_OFFDEL` (composition) | membres (matricule) | intitulé, composition, rapports, dates |
| Questions | `questions-depuis-un-an.csv`, `qg.csv` | auteur : nom, prénom **et** circonscription | nature (écrite, orale, actualité), titre, ministère, dates, état de la réponse, lien |
| Ordre du jour | agenda ICS | — | jour par jour, catégorie écrite |
| Travaux en commission | agenda ICS « Commission » hors auditions ; appartenances `ODSEN_CUR_COMS` | membres (matricule) | titre, date, commission, lien |

Filtres : thème (champ « Thèmes » publié), commission (organisme), année (date publiée), sénateur. Recherche sur le
titre. Aucun tri par nombre de textes, de questions ou de rapports.

## 3. Rattachement aux sénateurs : sûr ou absent

- Appartenances (commissions, délégations, commissions d'enquête) : par **matricule**, clé exacte.
- Questions : par **nom + prénom + circonscription**, tous trois égaux à ceux d'un sénateur en fonction. Sinon, la
  question est publiée sans rattachement.
- Textes et rapports : la source donne les auteurs par **noms** seulement (« Olivier HENNO »). Rattachement seulement si
  le nom complet correspond à **un seul** sénateur en fonction ; un homonyme, ou un nom absent, et l'auteur reste écrit
  tel que publié, sans lien.
- **Aucun compteur par sénateur** (« X questions », « X rapports ») et aucune donnée de présence (invariants 3 et 8). La
  fiche montre des **listes datées et sourcées**, triées par date, avec un « Voir plus » qui ne dit pas de total.

## 4. Volumes et fréquence (à mesurer avant publication)

Les fichiers retenus pour la première tranche (CSV et flux) pèsent environ 17 Mo bruts par jour, à filtrer sur la
législature en cours. Le dump des comptes rendus (321 Mo décompressés) est **hors de la première tranche**.

## 5. Ordre des PR

1. **Collecte** (`collecte-senat-travaux.mjs`) : textes, rapports, questions, appartenances, agenda. Essai sur le runner
   qui montre les compteurs par catégorie, les taux de rattachement et les rejets **avant toute publication** (même
   méthode que les exercices 2018-2025).
2. **Photos des sénateurs** : extension de `collecte-photos-elus.mjs` (Wikidata, identifiant du Sénat, licence lue sur
   Commons). Essai sur le runner d'abord, pour confirmer la propriété Wikidata.
3. **Fiche sénateur** cliquable : fiche interne et lien vers senat.fr, avec les travaux rattachés.
4. **Écran « Travaux du Sénat »** : les huit catégories, filtres, cartes scannables, titres dépliables, détail.
5. **Plus tard** : comptes rendus intégraux de la séance publique (dump PostgreSQL), en extraits structurés.

## 6. Décisions du porteur (16/12/2026, 16 h 10)

1. Auditions et travaux en commission : **titre, date, lien** ; aucun résumé, aucune recopie.
2. Textes et rapports : rattachement **seulement si le nom est porté par un seul sénateur en fonction**.
3. Profondeur : **le mandat en cours** (date lue dans ODSEN_ELUSEN).

## 7. Premier essai de collecte sur le runner (16/12/2026, `collecte-senat-travaux.mjs`)

- 348 sénateurs en fonction ; fenêtre depuis le **2 octobre 2023** (le plus ancien début de mandat en cours).
- Entrées : 778 textes, 385 rapports, 33 rapports de commission d'enquête, 5 248 questions, et, dans l'agenda (environ
  deux semaines), 30 séances publiques, 4 auditions, 20 travaux en commission, 7 autres rendez-vous.
- Rattachement : 4 915 questions sur 5 248 (nom, prénom, circonscription) ; auteurs de textes 17 185 sur 21 301
  (cosignataires compris) ; auteurs de rapports 636 sur 803 ; auteurs de rapports d'enquête 56 sur 66. Les autres
  restent écrits tels que publiés, sans lien.
- Taille : **4,3 Mo** pour un fichier national unique, trop lourd pour un téléphone. Il faudra découper par catégorie
  (chargement à l'ouverture) et par sénateur.

Constats :
- Les **retranscriptions des commissions d'enquête** existent bien en données ouvertes : le Sénat publie leurs
  « Comptes rendus » comme un tome du rapport (Dosleg, Licence Ouverte 2.0), avec le **résumé publié** du rapport.
  Elles se listent dans « Commissions d'enquête », avec le lien vers le tome.
- La **composition** des commissions d'enquête n'apparaît pas dans les appartenances EN COURS (types relevés :
  commissions permanentes, délégations, commissions spéciales, offices, commissions mixtes paritaires…). Une commission
  d'enquête close n'a plus de membres « en cours ». La composition historique reste à chercher dans `ODSEN_OFFDEL`
  (sans le filtre « en cours ») ; elle n'est pas encore branchée.
- L'agenda ne couvre que quelques semaines : l'historique des séances publiques viendra des comptes rendus intégraux
  (dump PostgreSQL de 321 Mo), dans une tranche ultérieure.

## 8. Interface et branchement (16/12/2026, `feat/senat-travaux`)

- **Écrans.** `/senat-travaux` montre les huit catégories, avec une recherche et des filtres : thème, organisme, période
  et sénateur. `/senateur?m=<matricule>` est la fiche d'un sénateur. Les cartes de la liste du Parlement ouvrent
  cette fiche. Le bouton à droite de chaque carte garde le lien vers senat.fr.
- **Photos.** Un fichier par sénateur (`senat/photos/<matricule>.json`), avec un index des matricules. La fiche ne
  demande que la sienne ; la liste des 348 garde les initiales.
- **Collecte quotidienne.** `outils/pipeline.sh` lance `collecte-senat-travaux.mjs` juste après `collecte-senat.mjs`.
  L'étape n'est pas bloquante : un échec avertit, et l'écran dit que les travaux ne sont pas disponibles.
- **Compromis d'interface à valider** : voir l'ADR 0028.
