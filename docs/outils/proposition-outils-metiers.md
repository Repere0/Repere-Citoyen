# Outils publics par métier — proposition à valider (16/12/2026)

**Rien n'est publié.** Cette liste attend la validation du porteur avant d'entrer dans `outils-citoyens.json`.

## Règles suivies

- Sources : sites de l'État, opérateurs publics, organismes de sécurité sociale, établissements publics consulaires.
  Aucun site commercial, aucun comparateur, aucun annuaire privé.
- Descriptions écrites par Repère, en une phrase, sans reprendre le texte des sites.
- Aucun logo (décision du 27/11/2026, ADR 0014) ; nom écrit en toutes lettres.
- **Vérifiée** : l'adresse est citée par une page officielle (ministère, préfecture, l'organisme lui-même) consultée le
  16/12/2026 par recherche web. Le conteneur ne joint pas ces sites : aucune page n'a été ouverte directement.
- **À vérifier** : adresse connue mais pas encore confirmée par une page officielle dans cette session.
- Un outil peut servir plusieurs publics (`publics`) et plusieurs thèmes (`themes`).

## Ce qui existe aujourd'hui (audit)

10 services, 6 catégories (Identité et connexion, Démarches et droits, Impôts, Santé, Aides et famille, Emploi et
formation), tous destinés aux particuliers. Champs : `id`, `nom`, `categorie`, `description_simple`, `url_web`,
`app_store_url`, `play_store_url`. Une liste de 2 501 px sur téléphone, sans recherche ni filtre. Aucun outil pour les
professionnels, les associations, les collectivités ni les jeunes.

## Modèle proposé (ajouts au JSON, rétrocompatibles)

```
publics : ["particuliers" | "jeunes" | "salaries" | "independants" | "entreprises" | "artisans" | "agriculteurs"
           | "batiment" | "sante" | "associations" | "collectivites"]
themes  : ["identite", "impots", "cotisations", "creation", "aides", "emploi", "formation", "droit", "logement",
           "sante", "marches-publics", "donnees-publiques"]
besoin  : phrase courte « Je veux… » (sert au parcours « Je suis… / Je veux… »)
verifie_le, source_verification : date et page officielle qui cite l'adresse
```

## Liste proposée

| Outil | Adresse | Publics | Ce qu'on y fait (texte Repère) | État |
|---|---|---|---|---|
| Telepac | https://www.telepac.agriculture.gouv.fr | agriculteurs | Déclarer ses parcelles et demander les aides de la PAC ; la déclaration en ligne est obligatoire. | Vérifiée (agriculture.gouv.fr) |
| MSA | https://www.msa.fr | agriculteurs, salariés agricoles | Gérer sa protection sociale agricole : cotisations, santé, famille, retraite. | Vérifiée (msa.fr, entreprendre.service-public.fr) |
| Guichet unique des formalités d'entreprises | https://formalites.entreprises.gouv.fr | entreprises, indépendants, artisans, agriculteurs | Créer, modifier ou fermer une entreprise ; déposer ses comptes annuels. | Vérifiée (entreprises.gouv.fr, INPI) |
| Portailpro | https://www.portailpro.gouv.fr | entreprises, indépendants | Déclarer et payer impôts professionnels, cotisations Urssaf et droits de douane depuis un seul compte. | Vérifiée (economie.gouv.fr, douane.gouv.fr) |
| Entreprendre.Service-Public | https://entreprendre.service-public.gouv.fr | entreprises, indépendants, associations | S'informer sur les règles et démarches des professionnels. | Vérifiée (cité par economie.gouv.fr ; domaine en .gouv.fr à confirmer) |
| PLACE, marchés de l'État | https://www.marches-publics.gouv.fr | entreprises, artisans, bâtiment | Consulter les marchés publics de l'État et y répondre. | Vérifiée (economie.gouv.fr) |
| Chambres de métiers et de l'artisanat | https://www.artisanat.fr | artisans | Trouver sa chambre de métiers : accompagnement, formation, apprentissage. | Vérifiée (entreprises.gouv.fr, parcs naturels régionaux) |
| France Rénov' | https://france-renov.gouv.fr | particuliers, bâtiment | Estimer ses aides à la rénovation et vérifier qu'une entreprise est RGE. | Vérifiée (economie.gouv.fr, ADEME) |
| Annuaire Santé | https://annuaire.sante.fr | santé | Vérifier l'identité et l'inscription d'un professionnel de santé (RPPS). | Vérifiée (esante.gouv.fr) |
| Le Compte Asso | https://lecompteasso.associations.gouv.fr | associations | Gérer son association : informations, demandes de subvention, comptes rendus. | Vérifiée (préfectures, data.gouv.fr) |
| Code du travail numérique | https://code.travail.gouv.fr | salariés, entreprises | Trouver une réponse en droit du travail, avec simulateurs et modèles de lettres. | Vérifiée (DREETS, vie-publique.fr) |
| 1 jeune 1 solution | https://www.1jeune1solution.gouv.fr | jeunes | Trouver un emploi, une alternance, un stage ou une aide quand on a 16 à 30 ans. | Vérifiée (info.gouv.fr, ministère du Travail) |
| Collectivités locales | https://www.collectivites-locales.gouv.fr | collectivités | Le portail de l'État pour les élus et agents locaux : finances, droit, dotations. | Vérifiée (DGCL, DGFiP) |
| Urssaf | https://www.urssaf.fr | indépendants, entreprises | Déclarer et payer ses cotisations sociales. | À vérifier |
| Autoentrepreneur Urssaf | https://www.autoentrepreneur.urssaf.fr | indépendants | Déclarer son chiffre d'affaires de micro-entrepreneur. | À vérifier |
| net-entreprises | https://www.net-entreprises.fr | entreprises | Faire les déclarations sociales des salariés (DSN). | À vérifier (cité par portailpro, adresse à confirmer) |
| Bpifrance | https://www.bpifrance.fr | entreprises | Chercher un financement ou une garantie publique. | À vérifier |
| CCI France | https://www.cci.fr | entreprises | Trouver sa chambre de commerce et d'industrie. | À vérifier |
| Chambres d'agriculture | https://chambres-agriculture.fr | agriculteurs | Trouver sa chambre d'agriculture et ses conseillers. | À vérifier |
| Douane | https://www.douane.gouv.fr | entreprises, transport | Démarches douanières, import et export. | À vérifier |
| BOAMP | https://www.boamp.fr | entreprises, bâtiment, collectivités | Lire les avis officiels de marchés publics. | À vérifier |
| Parcoursup | https://www.parcoursup.gouv.fr | jeunes | S'inscrire dans l'enseignement supérieur. | À vérifier |
| Mes services étudiant | https://www.messervices.etudiant.gouv.fr | jeunes | Suivre son dossier social étudiant (bourse, logement). | À vérifier (cité par info.gouv.fr) |
| Pass Culture | https://pass.culture.fr | jeunes | Utiliser son crédit culture. | À vérifier |
| Ameli pro | https://www.ameli.fr/professionnels | santé | Espace des professionnels de santé de l'Assurance maladie. | À vérifier |
| Agence nationale de la cohésion des territoires | https://agence-cohesion-territoires.gouv.fr | collectivités | Programmes d'appui aux territoires. | À vérifier |

## Questions au porteur

1. **Périmètre** : Repère est une application citoyenne. Des outils purement professionnels (Portailpro, PLACE,
   net-entreprises) y ont-ils leur place, ou seulement ceux qui touchent aussi le citoyen (Code du travail, France Rénov',
   Annuaire Santé, 1 jeune 1 solution) ?
2. **Chambres consulaires** (CMA, CCI, chambres d'agriculture) : établissements publics, mais leurs sites contiennent
   des offres payantes (formations). Les garder ?
3. Les lignes « À vérifier » : je les confirme avant publication ; celles qui ne trouvent pas de page officielle qui les
   cite sont retirées, jamais publiées « à peu près ».
