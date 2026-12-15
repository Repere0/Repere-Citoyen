# Vérification du test central : « école Melun »

*Lecture seule, 15/12/2026 vers 17 h (heure de Paris). Production `repere-enq.pages.dev`, données publiées le 15/12/2026.
`main` en `2ebacee3`. Aucun code modifié.*

## La question

Un habitant de Melun cherche « école ». Repère doit lui rendre trois choses :

1. les délibérations de son conseil municipal qui parlent d'école ;
2. les questions écrites de son député sur l'école ;
3. les amendements sur l'école.

## Réponse courte : non, le test échoue aujourd'hui

| Attendu | En production le 15/12 | Pourquoi |
|---|---|---|
| Délibérations de Melun sur l'école | **0**. Aucune délibération de Melun n'est publiée. | Melun n'est pas couverte : aucun jeu ouvert trouvé (voir § 2). |
| Questions écrites du député sur l'école | **0** au sens strict. La recherche de l'app n'interroge pas les questions écrites. | Le député a 36 questions, aucune sur l'école (voir § 3). La recherche dans les questions écrites arrive avec #127, qui n'est pas en production. |
| Amendements sur l'école | **0**. Repère ne publie aucun amendement. | La collecte est dans #132, qui n'est pas en production. |
| Recherche « école Melun » dans l'app | « Aucun résultat pour « école Melun ». » | La recherche cherche tous les mots dans un même élément ; aucun élément ne contient les deux. |
| Recherche « école » (Melun choisie) | 8 communes au nom en « École », 13 scrutins nationaux | Rien de local à Melun. |
| Projets aidés par l'État sur l'école à Melun | **5 projets publiés** (2024-2025, 500 518 € de subventions) | **Présents dans Repère, absents de la recherche** (voir § 4 bis). |

## 1. La recherche, telle qu'un citoyen la vit

Mesuré dans l'app en production, commune choisie : Melun (77288).

- « école » rend deux blocs :
  - **Communes (8)** : La Boissière-École, Moigny-sur-École, Noisy-sur-École, Oncy-sur-École, Saint-Cyr-l'École, Saint-Germain-sur-École, Saint-Sauveur-sur-École, Soisy-sur-École. Ce sont des correspondances de nom, sans rapport avec la question.
  - **Scrutins (13)** : surtout la proposition de loi sur les regroupements pédagogiques intercommunaux (9 avril 2026) et une sur l'éducation à l'alimentation (16 février 2026). Ces votes sont nationaux ; aucun n'est relié à Melun.
- « école Melun » : aucun résultat.

**Lecture** : la recherche actuelle répond « où trouver le mot », pas « qu'est-ce qui s'est passé chez moi sur ce sujet ». Le test central demande la seconde chose.

## 2. Délibérations de Melun

- Le fichier publié pour la Seine-et-Marne (`/data/deliberations/77.json`, relevé du 15/12) contient 398 décisions, toutes de trois communes : Cesson (140), Nandy (33) et Pontault-Combault (225). **Aucune de Melun.**
- Une recherche web le 15/12 n'a trouvé **aucun jeu SCDL ouvert de la ville de Melun**. Ce n'est pas une preuve d'absence : #137 interroge en plus le catalogue fédéré d'Opendatasoft et les jeux data.gouv.fr sans zone, et dira si Melun en publie un.
- Melun dépend de la communauté d'agglomération Melun Val de Seine. Ses délibérations ne sont pas collectées non plus (#106 ne couvre que Grand Paris Sud, et son export est fermé).
- Le fichier `/data/deliberations/meta.json` répond 404 en production : on ne peut pas lire en ligne la liste des communes couvertes. C'est une limite pour vérifier, pas un défaut de l'écran.

**Conséquence** : pour Melun, Repère ne peut pas répondre à « qu'a décidé ma commune pour les écoles ? », quel que soit l'écran.

## 3. Questions écrites du député de Melun

- Melun est dans la **1re circonscription de Seine-et-Marne**, selon la fiche de la commune publiée par Repère. Le député, selon `deputes.json`, est **Arnaud Saint-Martin**.
- L'index publié (`questions-ecrites-index.json`, relevé du 15/12) compte 20 564 questions. **36** sont de lui, identifiées par le nom de l'auteur. L'index ne porte pas encore l'identifiant de l'Assemblée ; #131 l'ajoute.
- **Sur l'école au sens strict** (« école », « scolaire » dans l'analyse ou la rubrique) : **0**.
- Avec un filtre large (ministère de l'Éducation nationale ou mot « enseignant ») : 2 questions, qui ne portent pas sur les écoles de Melun.
  - n° 46 du 1er octobre 2024 : le Service national universel ;
  - n° 3485 du 28 janvier 2025 : les libertés académiques en Turquie.
- Deux questions citent Melun dans leur analyse, aucune sur l'école :
  - n° 14687 du 28 avril 2026, d'Arnaud Saint-Martin : les ambulanciers du SMUR ;
  - n° 14086 du 7 avril 2026, d'Élise Leboucher : l'hôpital psychiatrique.
- Dans tout l'index, 398 questions mentionnent l'école ou le scolaire (analyse ou rubrique). Aucune n'est liée à Melun.

**Conséquence** : la réponse vraie est « votre député n'a posé aucune question écrite sur l'école ». C'est une réponse utile si elle est dite, avec sa date de relevé (doctrine du vide). Aujourd'hui, la recherche ne la donne pas ; la fiche du député la donnera après #131.

## 4. Amendements

- Rien en production. #132 collecte l'archive de la 17e législature : 373 Mo, 159 838 fichiers, adresse vérifiée par un job réel le 15/12. Elle publie, par département, les 20 amendements les plus récents de chaque député.
- **Limite de conception à noter** : #132 range les amendements **par député**, pas **par sujet**. « Amendements sur l'école » demandera une recherche dans leur objet. Elle n'existe pas dans #132, et la publication ne garde que les 20 plus récents par député.

## 4 bis. Ce que Repère a déjà et que la recherche ne montre pas : les projets aidés par l'État

Les projets d'investissement de Melun financés par l'État (`/data/projets/77.json`) portent cinq lignes sur l'école. Source : DGCL sur data.gouv.fr, Licence Ouverte 2.0, mise à jour du 24/07/2026, relevée le 15/12/2026.

| Année | Dispositif | Intitulé (tel que publié) | Subvention | Coût |
|---|---|---|---|---|
| 2025 | DPV | Travaux et acquisition sur les écoles et crèches situés dans les QPV | 182 184 € | 227 730 € |
| 2025 | DPV | Équipement numérique des écoles QPV | 117 450 € | 146 813 € |
| 2024 | DPV | Transfert des modulaires du groupe scolaire Decourbe vers le groupe scolaire Beauregard | 100 517 € | 125 646 € |
| 2024 | DPV | Mise en accessibilité de l'école maternelle Capucin | 73 336 € | 91 670 € |
| 2024 | DPV | Accompagnement des familles et des jeunes (…) et mise en place du coaching scolaire | 27 031 € | 27 031 € |

**La recherche ne les trouve pas** : elle ne cherche pas dans les projets aidés. C'est le résultat le plus important de cette vérification. Pour Melun, la réponse à « qu'est-ce qui a été décidé pour les écoles ? » **existe déjà dans Repère**, mais n'est pas accessible par la question.

Ces projets sont publiés pour être affichés côté « Où va mon argent » ; leur affichage à l'écran pour Melun **n'a pas été vérifié** le 15/12. Ce qui est mesuré : la recherche ne mène pas à eux.

## 5. Ce que ça dit du test central

- **Les données n'existent pas pour Melun (délibérations).** Aucun écran ne compensera. La couverture de 10 communes sur 1 266 est le premier verrou.
- **Quand les données existent, elles ne sont pas reliées.** Questions écrites, scrutins et amendements sont nationaux. Rien ne dit « ceci concerne votre commune », sauf le lien député ↔ circonscription.
- **La recherche cherche des mots, pas des sujets.** « école » trouve des communes qui s'appellent « …-sur-École ».
- **Le gain le plus rapide ne demande aucune donnée nouvelle** : faire chercher la recherche dans les projets aidés de la commune choisie. Pour Melun, « école » rendrait alors 5 décisions datées et chiffrées, avec leur source.
- Les trois PR qui rapprochent le test du vert, sans le faire passer pour Melun : #127 (recherche dans les délibérations et les questions écrites), #131 (questions sur la fiche du député), #137 (couverture des délibérations).

## 6. Ce qui n'a pas été vérifié

- Le contenu réel de #137 (nombre de communes, Melun ou non) : son essai en réseau réel n'est pas encore lu.
- L'existence d'un jeu de délibérations de Melun ou de son agglomération hors des portails ouverts : non cherché sur le site de la mairie (ADR 0005, aucune page de mairie lue).
- La recherche après #127 : mesurée sur la branche, pas en production.
