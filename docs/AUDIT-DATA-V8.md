# Audit données V8 — phase 0 (lecture seule)

Rédigé le 15/12/2026 vers 13 h, par Claude, sur `main` = `efb87ff`. **Aucun code modifié.**

**Source des chiffres** : le journal de la collecte du **15/12/2026** (run `49517582982`, lancé à 10 h 21 UTC). On
peut le relire avec `gh run view 49517582982 --log`.

Les relevés de ce run sont ceux du jour. **Ils n'ont pas été publiés** (voir le point 0).

**Niveaux de preuve** :
- **V** = lu dans un journal, un fichier ou le code ;
- **I** = inconnu.

---

## 0. À traiter avant tout : la collecte du 15/12 n'a rien publié (V)

- **Ce qui s'est passé** : la chaîne s'est arrêtée sur le contrôle `produit — les votes s'affichent, dates et positions`
  de `runtime.test.mjs`. La fiche de Peio Dufau affichait des votes « de décembre », et l'ancienne règle ne lisait pas
  le « é ». Le journal dit : « La publication n'a PAS ÉTÉ TENTÉE ».
- **La correction est sur `main` depuis 12 h 16** (#128, arrivée avec #130). La prochaine collecte programmée devrait
  passer.
- **Recommandation** : relancer la collecte à la main dès maintenant (onglet Actions, workflow « Collecte
  quotidienne », bouton « Run workflow »). Sinon, la production garde les données du 14/12 jusqu'au prochain passage
  programmé. Je ne l'ai pas relancée : c'est une publication en production.

---

## 1. Inventaire réel

**Chaîne de collecte** :
- `collecte.yml` lance `outils/pipeline.sh`, qui appelle `outils/collecte.py` et `outils/*.py`, puis
  `mono/scripts/*.mjs`, construit et éprouve ;
- il publie sur Netlify, recopié par Cloudflare.

**Veille** :
- `veille-collecte.yml` : deux passages par jour, seuil de 40 h ;
- `outils/veille_collecte.mjs` et `outils/alerte_collecte.mjs`.

### Sources collectées aujourd'hui

| Famille | Producteur | Couverture (relevé du 15/12) | Fraîcheur de la source | Licence (catalogue `09-Sources`) |
|---|---|---|---|---|
| Communes, découpage | Etalab / DGCL / Insee | 1 265 communes IDF publiées (+ Villecresnes nommée manquante) ; 34 969 noms (paquet 6.1.0) | paquet du 09/03/2026 | Licence Ouverte |
| Maires et adjoints | RNE (Intérieur) | 34 845 maires ; 230 différents du bloc figé, 255 retrouvés | table du 20/11/2026 | Licence Ouverte |
| Intercommunalités, départements, régions (élus) | RNE | 30 581 communes ; 61 gardées à la version figée | 20/11/2026 | Licence Ouverte |
| Députés, circonscriptions | AN, Intérieur | 574 circonscriptions ; 34 459 communes reliées à un député, 315 sans | quotidienne | Licence Ouverte |
| Groupes | AN | 574 députés sur 574 | quotidienne | Licence Ouverte |
| Scrutins publics | AN | 10 427, dont 113 solennels ou de censure ; **fiche du député : 12 scrutins retenus, 6 solennels** (du 07 au 14/12) | quotidienne | Licence Ouverte |
| Questions écrites | AN | 20 564, dont 13 102 avec réponse | quotidienne | Licence Ouverte |
| Questions au Gouvernement | AN | 1 960 | quotidienne | Licence Ouverte |
| Agenda de l'AN | AN | 7 361 réunions ; 30 séances retenues (jusqu'au 25/02/2027) | quotidienne | Licence Ouverte |
| Agenda du Sénat | Sénat | 64 événements | **relevé de la veille réutilisé** (14/12) | **à vérifier** |
| Sénateurs | Sénat (ODSEN) | 348, 10 groupes ; 53 en IDF | quotidienne | Licence Ouverte, version à vérifier |
| Plan de l'hémicycle (AN) | AN | — | — | **à vérifier** |
| Comptes des communes et territoires | OFGL | 34 977 collectivités, 101 départements, 17 régions | **source du 29/07/2026** | Licence Ouverte |
| Projets aidés (dotations DSIL, DETR…) | DGCL | 1 620 projets sur 780 communes IDF | 24/07/2026 (audit V4) | **aucune fiche au catalogue** |
| Chômage au sens du recensement | Insee via data.gouv | 1 265 communes ; recensement 2023 | — | **ODbL** ; le catalogue la dit « à intégrer » alors qu'elle est publiée |
| Codes postaux | La Poste | 1 265/1 265 communes | — | Licence Ouverte (à vérifier) |
| Délibérations | 10 portails communaux | **10 communes** | variable ; Le Pré-Saint-Gervais s'arrête en 2021 | **« celle du jeu, à vérifier » ×10** |
| Sites de mairie (lien externe) | DILA Service-Public | 1 103 sites pour 1 265 communes | — | Licence Ouverte |
| Flux RSS de mairie (ADR 0007) | communes | I (non relevé dans ce journal) | — | **aucune fiche au catalogue** |
| Présidentielle 2027 | Conseil constitutionnel, Arcom | 25 candidats (vérifié le 11/11) ; 7 fiches écrites | 11/11/2026 | ADR 0008 |
| Photos | Wikimedia Commons | 573 photos ; députés 533/574 ; maires 57 ; candidats 21/25 ; 35 refusées | quotidienne | variable, crédit affiché |
| Fil éditorial | porteur | **8 faits validés, du 20/07 au 14/08** | — | — |
| Résumés « En clair » (Mistral) | IA, validés par le porteur | **0 publié, 0 brouillon** | — | — |

### Sources absentes ou refusées

| Source demandée par le plan V8 | État réel | Remarque |
|---|---|---|
| **Amendements AN** | absents : aucun script, aucune fiche au catalogue | Le paquet existe chez l'AN, mais son volume n'est pas mesuré ici (I). Il doit être mesuré avant toute collecte (règle du 18/08 : jamais des centaines de Mo au navigateur). |
| **Questions écrites sur la fiche du député** | collectées, pas reliées à la fiche | La donnée porte `auteur.nom`. Le lien passe par l'identifiant d'acteur (PA…), pas par le nom : c'est à vérifier dans `questions-an.mjs`. |
| **Résultats électoraux** | absents ; fiche « à intégrer », licence « à vérifier » | Il faut d'abord un ADR qui amende l'invariant 7 (décision du 09/12). |
| **Subventions publiques** | **déjà en partie là** : les projets aidés de la DGCL (DSIL, DETR, DPV…), 1 620 projets | Le plan V8 le présente comme manquant. Ce qui manque, ce sont les subventions **versées par les communes aux associations** (format SCDL), sur des portails communaux rares. Source ADEME non examinée. |
| **Marchés publics (DECP, BOAMP)** | absents ; fiche « à intégrer », licence « à vérifier » | Mesuré le 18/08 : 40 fichiers de 500 à 970 Mo. Décision du 13/09 : « seulement après avoir conçu une agrégation adaptée ». |
| **HATVP** | **refusée** (fiche `HATVP-…`, statut « Refusée ») | **Invariant 8** : « Jamais le patrimoine d'un élu ». Le jeu HATVP mêle patrimoine et intérêts. Une collecte des seuls intérêts demande une décision explicite et sans doute un ADR. **À ne pas lancer.** |
| **Délibérations à 30 communes** | 10 aujourd'hui | Le portail ouvert reste la seule voie (ADR 0005). Pistes ouvertes : #106 (intercommunalité, Grand Paris Sud), #122 (dates de Cachan, 251 → 1 054 décisions). |
| **Sénat (amendements, textes, dump PostgreSQL)** | absents (seuls les sénateurs et l'agenda) | Licence et volume du dump à vérifier. L'agenda du Sénat échoue déjà certains jours (relevé de la veille réutilisé le 15/12). |

---

## 2. Monitoring : ce qui existe déjà

| Demande du plan V8 (2.1) | Existant |
|---|---|
| Alerte quand la collecte est en retard | `veille-collecte.yml` : deux fois par jour, seuil de 40 h sur la date de la production |
| Alerte quand la collecte échoue | `alerte_collecte.mjs` (spec « Heartbeat » du 27/11) : alerte après 2 jours d'échec |
| Fraîcheur à l'écran | bandeau aux 3 états (invariant 9), « Publication Repère du… », pastilles de source |
| `data/etat_collectes.json` par source | **absent**. La fraîcheur est **par publication**, pas **par source**. Le journal la dit source par source (OFGL du 29/07, RNE du 20/11, Sénat de la veille…), mais rien ne la publie ni ne l'alerte source par source. |

**Le vrai manque** : une source peut prendre de l'âge sans alerte, tant que la publication du jour réussit.
- L'agenda du Sénat a été repris de la veille le 15/12 sans qu'on soit prévenu.
- L'OFGL est à la source du 29/07.

Un état **par source** (date de la source, date du relevé, fréquence attendue) serait la seule vraie nouveauté du 2.1.

---

## 3. Licences : 14 fiches à clarifier, et des trous dans le catalogue

- **« À vérifier »** :
  - plan de l'hémicycle ;
  - agenda du Sénat ;
  - La Poste ;
  - sénateurs (version) ;
  - marchés publics ;
  - résultats électoraux ;
  - les **10** fiches de délibérations (« celle du jeu »).
- **ODbL, chômage Insee** : le jeu est **déjà publié** par Repère (`insee-idf.json`). L'ODbL impose :
  - l'attribution ;
  - le partage aux mêmes conditions de la base dérivée ;
  - la mise à disposition de celle-ci.

  **Décision juridique** : à faire relire.
- **Absentes du catalogue** :
  - projets aidés de la DGCL ;
  - flux RSS de mairie ;
  - comptes des territoires (départements, régions) ;
  - codes de circonscription, s'ils diffèrent de la fiche « communes et cantons ».

  Le plan demande `docs/SOURCES.md`. Le catalogue vit aujourd'hui dans `docs/obsidian/09-Sources`, généré par
  `scripts/sync-sources.mjs`. **Proposition** : `docs/SOURCES.md` engendré depuis les mêmes fiches (une seule source
  de vérité), plutôt qu'un deuxième catalogue écrit à la main.

---

## 4. Obsidian : la phase 3 du plan existe déjà en grande partie

| Demande du plan V8 | Existant (vérifié) | Écart |
|---|---|---|
| 3.1 Veille citoyenne (`scripts/veille-citoyenne.mjs`, `07-Veille/`, quotidienne) | **existe** : 107 notes ; `sync-obsidian.yml` chaque jour à 17 h ; flux « Publications parlementaires » de l'AN | Légifrance et le Sénat absents : **aucun flux officiel vérifié** (commentaire du script, 08/12). **Anomalie** : une note est datée du **16/12** alors qu'on est le 15/12 (`2026-12-16-texte-adopte-n-399…`). Date du flux ou fuseau horaire : à vérifier (I). |
| 3.2 Journal des décisions (`scripts/sync-decision-log.mjs`, une note par PR fusionnée) | **existe** : 37 notes dans `06-Decisions/`, dont #128 et #130 du jour | Le plan dit `01-ADR/`, mais le script écrit dans `06-Decisions/`. Garder `06-Decisions` : les ADR sont des décisions écrites à la main. |
| 3.3 Wiki public (Vitepress, notes `public: true`) | **existe** : `deploy-wiki.yml`, `scripts/wiki/preparer-wiki.mjs`, Vitepress sur Cloudflare Pages (`repere-wiki`) ; dernier déploiement le 15/12, succès | Contenu publié non relu ici (I). |

**Rien à recréer.** Le travail utile est :
- la date de la veille ;
- les flux Sénat et Légifrance, s'il en existe d'officiels ;
- l'usage réel, que le porteur peut seul dire.

---

## 5. Ce que le plan V8 propose, et ce que je recommande

| # | Chantier | Recommandation | Pourquoi |
|---|---|---|---|
| 0 | Relancer la collecte du 15/12 | **maintenant** | Pas de publication aujourd'hui. |
| 1.1 | Amendements | oui, **après mesure du volume** et d'un format agrégé (un lot par texte ?) | Jamais des centaines de Mo au navigateur (18/08). |
| 1.2 | Questions écrites sur la fiche du député | **oui, en premier** | La donnée est déjà là : c'est un lien à faire, faible risque, utile au citoyen. |
| 1.3 | Résultats électoraux | ADR 0022 d'abord, **validation du porteur** | Invariant 7. |
| 1.4 | Subventions | **reformuler** : les projets DGCL existent ; viser les subventions aux associations (SCDL) là où elles sont publiées | Ne pas recréer. |
| 1.5 | Marchés publics | **reporter** jusqu'à une agrégation conçue (décision du 13/09) | Volume. |
| 1.6 | HATVP | **ne pas faire sans décision explicite** | Invariant 8, fiche « Refusée ». |
| 1.7 | Délibérations à 30 communes | oui, par portails ouverts ; fusionner d'abord #122 et #106 | ADR 0005. |
| 1.8 | Sénat | après 1.1 ; vérifier la licence du dump | Volume et licence. |
| 2.1 | État des collectes | oui, **par source** : la seule partie neuve | Voir le point 2. |
| 2.2 | Licences | oui ; `SOURCES.md` engendré depuis `09-Sources` ; l'ODbL va au juriste | Décision juridique. |
| 3.x | Obsidian | ne rien recréer ; corriger la date de la veille | Déjà automatisé. |

## Questions au porteur avant la phase 1

1. Relances-tu la collecte du 15/12, ou dois-je le faire ?
2. HATVP : confirmes-tu le refus (invariant 8), ou veux-tu une collecte limitée aux intérêts, avec un ADR ?
3. Subventions : les projets de la DGCL suffisent-ils, ou vises-tu les subventions des communes aux associations ?
4. Marchés publics : reporter jusqu'à une agrégation conçue (décision du 13/09) ?
5. ODbL (chômage Insee) : on garde la publication en attendant la relecture juridique, ou on la suspend ?

## Non vérifié

- Le volume des amendements de l'AN.
- Le dump du Sénat.
- Les API de l'ADEME.
- Le contenu publié du wiki.
- Les flux RSS de mairie.
- La date future de la veille.
- Le millésime de population du paquet Etalab.
