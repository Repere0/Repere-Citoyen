# Audit de la donnée — 11 décembre 2026

Périmètre : toutes les sources collectées par `collecte.yml` pour la bêta Île-de-France.

Matériau, **mesuré et non supposé** :

- journaux des runs 48532319010 (10/12, succès) et 48726598381 (11/12, échec) ;
- `data/journal_collecte.json` ;
- l'essai réseau réel des délibérations, run 48778583956 ;
- le code de `mono/apps/mobile/src`.

Le conteneur de travail ne joint ni data.gouv.fr, ni data.ofgl.fr, ni les portails Opendatasoft, ni la production (`repere-enq.pages.dev`). Ce qui n'a pu être vérifié est écrit comme tel.

## 0. En une minute

| | État | Action |
|---|---|---|
| Collecte du 11/12 | **Échec** : rien n'a été publié, les données servies datent du 10/12 | PR #121 (test fragile) |
| Délibérations de Cachan | **811 sur 1 062 rejetées** (format de date non lu) | PR #122 : **251 → 1 054** mesurées à l'essai réel, 8 rejets restants |
| Villecresnes (94075) | **Aucune fiche** depuis septembre : absente du RNE (table des maires ET table des conseillers, mesuré) | #123 essayée puis fermée (0 retrouvée) ; piste : fiche sans maire (§ 6) |
| Affichage de la fraîcheur | Source et date sur chaque écran de données relevé ; bandeau « publication précédente » | Rien à corriger en P0 |
| Couverture des délibérations | 10 communes sur 1 266, dont 1 jeu arrêté en 2021 | « 10 nouvelles communes » **non promettable** cette semaine (voir § 5) |

## 1. Fraîcheur, source par source

Collecte : chaque jour à 5 h 47 UTC, secours à 12 h 47 UTC. Veille à 9 h 23 et 21 h 41 UTC.

« Relevé » = le jour où Repère a lu la source. « Source » = la date de mise à jour annoncée par le producteur.

| Source | Producteur | Relevé | Date de la source | Fréquence réelle de la source | Visible à l'écran |
|---|---|---|---|---|---|
| Députés, mandats, groupes (AMO30) | Assemblée nationale | quotidien, OK le 11/12 | quotidienne | quotidienne | oui (pastille source + date) |
| Scrutins | AN | quotidien | quotidienne ; dernier scrutin solennel le 09/12 | quotidienne | oui (« Relevé le … ») |
| Agenda (séances, commissions) | AN | quotidien | 7 329 réunions, jusqu'au 16/02/2027 | quotidienne | oui |
| Questions au Gouvernement | AN | quotidien | 1 960 fichiers, 31 lots | hebdomadaire (séances) | oui, écran Parlement |
| Questions écrites | AN | quotidien | 20 364 questions, dont 13 103 avec réponse | quotidienne | oui, écran Parlement (onglet « qe ») |
| Dossiers législatifs | AN | quotidien | quotidienne | quotidienne | indirect (titre des scrutins) |
| Sénateurs | Sénat | quotidien | 348 sénateurs, 10 groupes | à chaque changement | oui |
| Calendrier du Sénat | Sénat | quotidien, avec repli sur le relevé précédent | 42 événements jusqu'au 07/01/2027 | hebdomadaire | oui (licence non confirmée dite à l'écran) |
| Plan de l'hémicycle | AN | quotidien | 582 sièges, 573 rattachés | rare | oui |
| Maires et adjoints | RNE (ministère de l'Intérieur) | quotidien | **table modifiée le 20/11/2026** | trimestrielle environ | oui (« relevée par Repère le … ») |
| Conseillers communautaires, départementaux, régionaux | RNE | quotidien | 20/11/2026 | trimestrielle environ | oui |
| Comptes des communes | OFGL | quotidien | **source modifiée le 29/07/2026** ; exercices 2021 et 2024 lus | annuelle | oui (« Comptes OFGL du … · il y a N jours ») |
| Projets financés par l'État (DETR, DSIL, DPV, DSID) | DGCL | quotidien | dernière mise à jour le 24/07/2026 ; 1 620 projets sur 780 communes d'IDF | annuelle | oui |
| Chômage au sens du recensement | Insee | quotidien | recensement 2023 ; 1 265 communes d'IDF | annuelle (juin) | oui (« au sens du recensement ») |
| Population, découpage | Etalab, paquet `@etalab/decoupage-administratif` **6.0.0** | à la construction | publié le 09/03/2026 | annuelle | oui (écran Sources) |
| Noms officiels des communes | même paquet, version **6.1.0** | à la construction | — | annuelle | non (technique) |
| Circonscriptions | ministère de l'Intérieur (data.gouv.fr) | quotidien | fixe depuis 2010 | rare | oui |
| Codes postaux | La Poste | quotidien | 17/11/2026 ; 528 codes, 1 265 sur 1 265 communes | mensuelle | non (recherche seulement) |
| Sites des mairies | annuaire DILA | quotidien | 1 103 sites sur 1 265 communes | continue | oui (lien) |
| Délibérations | portails communaux, schéma SCDL | quotidien | **variable selon la commune** (voir § 2) | variable | oui (« relevées par Repère le … ») |
| Flux RSS des mairies | 766 sites testés, 316 avec entrées | quotidien | — | continue | **non : publication désactivée** (brouillon) |
| Photos d'élus | Wikimedia Commons | quotidien | 572 retenues, 35 refusées | — | oui (crédit) |
| Candidats à la présidentielle | saisie manuelle | — | **vérifiés le 11/11/2026** | manuelle | oui (« relevé le … ») |
| Résumés « En clair » | Mistral, validés par le porteur | — | 0 publié | — | n/a |

### Sources qui ne se mettent plus à jour, ou risquent de l'être sans qu'on le voie

1. **Collecte du 11/12 en échec.** C'est le seul arrêt réel constaté. L'invariant 9 a tenu : l'app dit « Publication Repère du 10/12 » et ne prétend rien de plus.
2. **OFGL, exercice 2025 absent.** `ofgl.py` demande 2021, 2024 et 2025. Le comparatif du 11/12 ne cite que 2021 et 2024, et la source date du 29/07/2026.
   - **Non vérifié** : je n'ai pas pu interroger data.ofgl.fr (refus du site).
   - Si l'OFGL publie 2025 dans un autre jeu ou à une autre date, Repère reste sur 2024 sans le dire autrement que par « il y a N jours ».
3. **Délibérations du Pré-Saint-Gervais : jeu arrêté en 2021.** Son titre le dit (« sur la période 2003-2021 »). Chaque décision porte sa date, mais aucune phrase ne dit que la commune ne publie plus.
4. **Candidats à la présidentielle : vérifiés il y a 30 jours.** Saisie manuelle, c'est voulu. La prochaine vérification doit être datée.
5. **Le cron de 5 h 47 part avec 9 à 14 h de retard depuis le 05/12** (constat du 10/12, secours ajouté par #115). Le 11/12, il est parti à 6 h 13 : à surveiller, pas à corriger.

## 2. Couverture

### Délibérations : 10 communes, et non 10 nouvelles

Couvertes au 11/12 : Cesson (77067), Nandy (77326), Pontault-Combault (77373), Bondoufle (91086), Évry-Courcouronnes (91228), Lisses (91340), Issy-les-Moulineaux (92040), Le Pré-Saint-Gervais (93061), Cachan (94016), Villejuif (94076).

Huit portails déclarés ne donnent **aucun** jeu au schéma SCDL :

| Portail | Ce que l'essai réel voit |
|---|---|
| data.grandparissud.fr | 428 jeux, aucun SCDL |
| corbeil-essonnes | 3 jeux, aucun SCDL |
| opendata.paris.fr | 490 jeux ; « deliberation-emploi » n'est pas une liste de délibérations |
| data.meudon.fr | 112 jeux, aucun SCDL |
| lieusaint | 11 jeux, dont **« deliberation-de-grand-paris-sud »**, hors schéma (colonnes `jour`, `annee`, `numero_de_registre`, `intitule_de_la_deliberation`, `fichier_pdf`) |
| etiolles | 27 jeux, aucun SCDL |
| saintry-sur-seine | 0 jeu |
| vert-saint-denis | 9 jeux, aucun SCDL |

**Peut-on en ajouter ?**

- Le collecteur cherche déjà sur data.gouv.fr tous les jeux au schéma `scdl/deliberations` situés en IDF. Ce qui existe en open data SCDL en Île-de-France est donc probablement déjà pris.
- Ajouter des communes demande de **nouvelles sources**, pas du code. Je n'en ai trouvé aucune vérifiable depuis le conteneur.
- **Piste la plus solide : Grand Paris Sud** (jeu de Lieusaint). Ce sont les délibérations de l'**agglomération** (23 communes). C'est exactement le manque de #106 (« délibérations des intercommunalités »).
  - **Piège de jointure à éviter.** Ce jeu n'a ni `coll_nom` ni `coll_siret`. Brancher tel quel, `rattacher()` le rattacherait à la commune déclarée du portail, Lieusaint : les décisions de l'agglomération s'afficheraient comme celles de la mairie de Lieusaint.
  - Il faut un rattachement explicite à l'EPCI. Le format de `jour` n'est pas vérifié.

### Questions écrites : bien collectées, à moitié branchées

- 20 364 questions, 319 lots, 13 103 avec réponse, relevées chaque jour. Le contrôle de lecture et le refus d'une archive vide sont en place.
- Affichées dans l'écran Parlement (filtre par député, ministère, mot-clé).
- **Manque** : la fiche d'un député ne renvoie pas vers *ses* questions. La V1.3 (P2) le note comme « collecte à brancher » ; la collecte, elle, est faite.

### Insee (chômage, population)

- **Chômage** : recensement 2023, 1 265 communes d'Île-de-France sur 1 266, France 11,4 %. Dernier millésime publié à ma connaissance (le RP sort en juin) ; **non revérifié en ligne**.
- **Population** : 1 266 communes sur 1 266 ont une population (paquet Etalab 6.0.0). Le millésime de population légale n'est pas écrit dans `decoupage-idf.json` : **à ajouter à la provenance**.
- **Le chiffre de référence est faux dans la doc** : `CLAUDE.md` dit 1 264 communes. La mesure dit **1 266** au référentiel, dont 1 265 servies et 1 manquante (Villecresnes).

### Autres manques constatés

- **RSS des mairies** : 316 flux vivants, publication désactivée. C'est une décision, pas un bug ; à rouvrir seulement si le porteur le veut.
- **Photos des maires** : 57 rapprochées sur 1 265. Wikimedia est pauvre pour les maires ; c'est la doctrine (licence libre seulement), pas un bug.
- **Liens des mairies** : plusieurs dizaines de sites répondent `URLError` ou `404` au robot (exemples : marly-la-ville.fr en 404, mairie-chateaufort78.fr/accueil.php en 404). Le robot les signale déjà ; aucun lien mort ne devrait être affiché (non revérifié à l'écran).

## 3. Qualité

| # | Défaut | Mesure | Gravité | État |
|---|---|---|---|---|
| Q1 | Dates JJMMAAAA (nombre) non lues | Cachan : 811 rejets sur 1 062 | P0 (donnée existante, invisible) | **PR #122**, 251 → 1 054 mesurées au runner (3 essais réels) |
| Q2 | Dates JJ_MM_AA non lues | Cachan : 464 rejets restants à l'essai | P0 | **PR #122**, confirmé : rejets 811 → 8 (JJ_MM_AA, JJ_MM_AAAA, séparateurs `_ - . /`) |
| Q3 | Maire absent de la table des maires | Villecresnes (11 647 hab.) sans fiche ; maire élu en mars 2026 selon le ministère | P0 (une commune entière manque) | #123 fermée : l'épreuve réelle a lu **0** maire de secours ; la cause est en amont (RNE du 20/11) |
| Q4 | Test d'interface fragile qui bloque la publication | Run du 11/12 : `[]` à 300 ms, même recherche réussie au contrôle suivant | P0 (rien publié) | **PR #121** |
| Q5 | Deux versions du même référentiel | découpage en 6.0.0, noms en 6.1.0 | P2 | à aligner (une seule version) |
| Q6 | Autres rejets de délibérations non expliqués | Lisses : 45 incomplètes, 35 doublons ; Pré-Saint-Gervais : 17 | P2 | à lire au prochain essai |
| Q7 | Comparaison OFGL bloc figé / source | 34 690 exercices diffèrent, presque tous sur les frais de personnel 2021 (connu, règle V-1) | info | rien à faire |
| Q8 | Maires changés depuis le bloc figé | 230 en France (part en IDF non mesurée) | info | le relevé passe déjà avant le bloc figé |

**Jointures vérifiées sans erreur** dans les journaux :

- 574 députés sur 574 rattachés à un groupe, 0 « Inconnu » ;
- 34 459 communes reliées à un député ; 118 à cheval sur deux circonscriptions, toutes dites telles ;
- aucun projet publié hors de son département (contrôle du banc) ;
- 9 198 libellés redressés, aucune commune sans correspondance ;
- codes postaux : 1 265 sur 1 265.

**Aucun maire rattaché à la mauvaise commune n'a été trouvé.** Le relevé est indexé par code Insee, jamais par nom. La seule jointure par nom est celle des délibérations (`cleNom`), qui écarte les homonymes.

**Dates fausses :** aucune trouvée dans les données servies. Les deux formats de délibérations rejetaient la donnée au lieu de la fausser : c'est la doctrine du vide qui a joué.

## 4. L'affichage de la fraîcheur

Mesuré dans le code de l'application (`mono/apps/mobile/src`) :

- `BandeauFraicheur`, posé dans `Page`, distingue les trois états de l'invariant 9 : actuelle, publication précédente, impossible à vérifier.
- `DatePublication` : « Publication Repère du … » en tête des écrans.
- `DateDonnee` : « Comptes OFGL du 29 juillet 2026 · il y a 135 jours », lien vers la source.
- `PastilleSource` : producteur, licence, date de relevé, sur les élus, scrutins, questions, groupes, contexte Insee, délibérations, présidentielle.

**Tous les écrans de données relevés portent une source et une date** (relevé par recherche dans le code, écran par écran). Les écrans sans date sont des réglages, des aides ou des enveloppes qui délèguent à un composant daté.

**Deux limites, aucune P0 :**

1. **« Sources vérifiées par Repère le [date] à [heure] »** (spec V1.1 traçabilité, validée le 28/11) n'est **pas codé**. Aucune occurrence dans l'application. C'est la vraie réponse au badge « Mis à jour le 10/12 ».
   - Votre décision du 28/11 interdit « données mises à jour » : le badge doit reprendre **ce** libellé.
2. **Un jeu de délibérations arrêté** (Pré-Saint-Gervais, 2021) n'est pas annoncé comme tel. Une ligne « Dernière délibération publiée par la commune : … » suffirait.

## 5. Nouvelles sources : ce qui est intégrable, et ce qui ne l'est pas cette semaine

| Source | Accessible ? | Valeur | Ce qu'il faut | Verdict |
|---|---|---|---|---|
| **Résultats électoraux** (décidé le 09/12 : 5 ans, graphique, ADR sur l'invariant 7) | data.gouv.fr publie des jeux communaux. **Le jeu national consolidé du ministère n'a pas été retrouvé** depuis le conteneur. | forte (« qui a été élu chez moi, avec combien ») | identifier le jeu officiel au runner ; ADR ; écran | **spec d'abord**. Le format n'est pas vérifiable d'ici, et l'invariant 7 exige votre ADR avant tout écran. |
| **Délibérations de Grand Paris Sud** (agglomération) | jeu présent sur le portail de Lieusaint, hors SCDL, format de date non vérifié | ferme #106 pour 23 communes | rattachement EPCI explicite ; essai réel | **intégrable en une PR** après un essai qui lit 5 lignes réelles |
| **Questions écrites sur la fiche du député** | déjà collectées | forte, coût faible | un lien filtré depuis `elu.tsx` | **à faire** : c'est « rendre utile ce qu'on a » (votre cap du 29/09) |
| Subventions aux associations (« data.subventions ») | non vérifié | moyenne | jeu national homogène non identifié | **reporté** : pas de source homogène vérifiée |

**Pourquoi aucun nouveau collecteur n'est codé dans ce lot.** Deux règles se rencontrent :

- vos décisions ici : « TDD strict, si la source est accessible » ;
- vos règles permanentes : une spec validée avant toute fonctionnalité (27/11) ; ingestion et affichage partent ensemble.

Aucune des trois sources n'est vérifiable depuis le conteneur. Coder un collecteur sur un format deviné, c'est précisément ce que la doctrine interdit. L'essai réel (`essai-deliberations.yml`) est le bon outil : il a mesuré Cachan en dix minutes.

## 6. Plan de PR de la semaine

| Ordre | PR | Contenu | État | Phrase de patch note possible, **si fusionnée et confirmée** |
|---|---|---|---|---|
| 1 | #121 | Test fragile, collecte débloquée | ouverte, Épreuve verte | « La publication quotidienne ne s'arrête plus sur un faux échec. » |
| 2 | #122 | Dates des délibérations (deux formats) | ouverte ; essai réel 251 → 1 054 | « Cachan : quatre fois plus de délibérations (1 054 au lieu de 251). » |
| 3 | à ouvrir | Une commune absente du RNE garde sa fiche (budget, député, intercommunalité) avec une phrase vraie pour le maire | décision du porteur : changement de ce que voit le lecteur | « Villecresnes a enfin sa fiche. » |
| 4 | à ouvrir | Badge « Sources vérifiées par Repère le … » (spec V1.1 validée) | spec validée le 28/11, code à écrire | « Chaque écran dit quand Repère a vérifié ses sources. » |
| 5 | à ouvrir | Questions écrites sur la fiche du député | — | « Les questions écrites de votre député, depuis sa fiche. » |
| 6 | à ouvrir | Délibérations de Grand Paris Sud (essai d'abord) | — | « Les décisions de votre agglomération » (23 communes), **si** l'essai le permet |
| 7 | à ouvrir | Provenance : millésime de population ; une seule version du référentiel Etalab ; 1 266 dans `CLAUDE.md` | — | aucune (interne) |

### Ce que le patch note ne peut **pas** dire, mesures à l'appui

- **« 10 nouvelles communes »** : non. Aucune nouvelle source communale vérifiée. Ce qui est réaliste : « quatre fois plus de délibérations pour Cachan », et peut-être « les délibérations de Grand Paris Sud ».
- **« Fini les données périmées »** : non. Les données de Repère ont l'âge de leurs sources : RNE du 20/11, OFGL du 29/07, recensement 2023. Repère ne peut pas les rendre plus fraîches. Ce qui est vrai et vérifiable : « chaque écran dit la date de sa source et le jour où Repère l'a vérifiée ».
  - L'invariant 9 et votre refus de « données mises à jour » (28/11) vont dans le même sens. Une promesse de fraîcheur générale serait contredite par l'écran Finances lui-même (« il y a 135 jours »).
