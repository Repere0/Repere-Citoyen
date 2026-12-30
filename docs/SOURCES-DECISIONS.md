<!-- Tenu à la main. Repris tel quel dans docs/SOURCES.md par scripts/sync-sources.mjs. Une décision du porteur par entrée, datée. -->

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
