# Outils publics par métier — liste finale à valider (16/12/2026)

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

## Liste finale (23 outils, toutes adresses citées par une page officielle)

Décisions du porteur (16/12/2026, 3 h 00) appliquées : outils professionnels dans une section « Professionnels / par
métier » distincte du parcours citoyen ; chambres consulaires gardées comme hubs officiels, décrites par leurs seuls
services publics et formalités (jamais leurs formations payantes) ; aucune adresse non confirmée.

### Parcours citoyen (s'ajoutent aux 10 outils actuels)

| Outil | Adresse | Publics | Ce qu'on y fait (texte Repère) | Page officielle qui cite l'adresse |
|---|---|---|---|---|
| Code du travail numérique | https://code.travail.gouv.fr | salariés, employeurs | Trouver une réponse en droit du travail, avec simulateurs et modèles de lettres. | DREETS, vie-publique.fr |
| France Rénov' | https://france-renov.gouv.fr | particuliers | Estimer ses aides à la rénovation et vérifier qu'une entreprise est RGE. | economie.gouv.fr, ADEME |
| Annuaire Santé | https://annuaire.sante.fr | particuliers, santé | Vérifier qu'un professionnel de santé est bien inscrit (RPPS). | esante.gouv.fr |
| 1 jeune 1 solution | https://www.1jeune1solution.gouv.fr | jeunes | Trouver un emploi, une alternance, un stage ou une aide quand on est jeune. | info.gouv.fr, ministère du Travail |
| Parcoursup | https://www.parcoursup.gouv.fr | jeunes | S'inscrire en première année d'études supérieures. | enseignementsup-recherche.gouv.fr, service-public.gouv.fr |
| Mes services étudiant | https://www.messervices.etudiant.gouv.fr | jeunes | Suivre son dossier social étudiant (bourse, logement). | info.gouv.fr, etudiant.gouv.fr |
| Le Compte Asso | https://lecompteasso.associations.gouv.fr | associations | Gérer son association : informations, demandes de subvention, comptes rendus. | préfectures, data.gouv.fr |

### Professionnels / par métier (section distincte)

| Outil | Adresse | Métiers | Ce qu'on y fait (texte Repère) | Page officielle qui cite l'adresse |
|---|---|---|---|---|
| Guichet unique des formalités d'entreprises | https://formalites.entreprises.gouv.fr | tous | Créer, modifier ou fermer une entreprise ; déposer ses comptes annuels. | entreprises.gouv.fr, INPI |
| Entreprendre.Service-Public | https://entreprendre.service-public.gouv.fr | tous | S'informer sur les règles et démarches des professionnels. | le site lui-même (DILA), economie.gouv.fr |
| Portailpro | https://www.portailpro.gouv.fr | tous | Déclarer et payer impôts professionnels, cotisations et droits de douane depuis un seul compte. | economie.gouv.fr, douane.gouv.fr |
| Urssaf | https://www.urssaf.fr | indépendants, employeurs | Déclarer et payer ses cotisations sociales. | economie.gouv.fr (Portailpro) |
| Autoentrepreneur Urssaf | https://www.autoentrepreneur.urssaf.fr | micro-entrepreneurs | Déclarer son chiffre d'affaires et payer ses cotisations. | net-entreprises.fr |
| net-entreprises | https://www.net-entreprises.fr | employeurs | Faire les déclarations sociales des salariés (DSN). | entreprendre.service-public.gouv.fr |
| Douane | https://www.douane.gouv.fr | import, export, transport | Démarches douanières des entreprises. | economie.gouv.fr (Portailpro) |
| Bpifrance | https://www.bpifrance.fr | entreprises | Chercher un financement ou une garantie publique. | Banque de France |
| PLACE, marchés de l'État | https://www.marches-publics.gouv.fr | entreprises, artisans, bâtiment | Consulter les marchés publics de l'État et y répondre. | economie.gouv.fr |
| BOAMP | https://www.boamp.fr | entreprises, bâtiment, collectivités | Lire les avis officiels de marchés publics. | DILA, entreprendre.service-public.gouv.fr |
| Telepac | https://www.telepac.agriculture.gouv.fr | agriculteurs | Déclarer ses parcelles et demander les aides de la PAC (déclaration en ligne obligatoire). | agriculture.gouv.fr |
| MSA | https://www.msa.fr | agriculteurs, salariés agricoles | Gérer sa protection sociale agricole : cotisations, santé, famille, retraite. | entreprendre.service-public.gouv.fr |
| Chambres d'agriculture | https://chambres-agriculture.fr | agriculteurs | Trouver sa chambre d'agriculture et ses missions de service public (installation, formalités). | vie-publique.fr |
| Chambres de métiers et de l'artisanat | https://www.artisanat.fr | artisans | Trouver sa chambre de métiers et ses services d'accompagnement. | entreprises.gouv.fr |
| Annuaire Santé (aussi citoyen) | https://annuaire.sante.fr | santé | Consulter et vérifier les inscriptions au répertoire RPPS. | esante.gouv.fr |
| Collectivités locales | https://www.collectivites-locales.gouv.fr | élus et agents locaux | Le portail de l'État pour les collectivités : finances, droit, dotations. | DGCL, DGFiP |

### Retirés faute de page officielle qui les cite

CCI France, Pass Culture, Ameli pro, Agence nationale de la cohésion des territoires. Ils pourront revenir après
vérification.

## Ce qui reste à décider

Rien pour la liste. Prochaine étape : la recherche par métier et le parcours « Je suis… / Je veux… ».
