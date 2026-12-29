---
type: adr
numero: "0048"
source: docs/adr/0048-temporalite-de-la-verite.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0048-temporalite-de-la-verite.md` : toute modification passe par une PR sur ce fichier.

# ADR 0048 : la temporalité de la vérité (proposée, à trancher par le porteur en janvier)

- **Date** : 29/12/2026. **Statut** : proposée. Rien ici n'est appliqué tant que le porteur ne l'a pas acceptée ; les seuils sont des propositions.
- **Origine** : deux relectures extérieures, faites sans se concerter, ont soulevé le même point. Une donnée ancienne peut passer
  pour actuelle. Et Repère ne peut pas prouver ce qu'il affichait un jour donné : si quelqu'un écrit en mars « Repère indiquait X
  le 3 mars », la page aura changé et rien ne permet de le vérifier.
- **Prolonge l'invariant 9** (fraîcheur, 30/09/2026 : actuelle, publication précédente, impossible à vérifier) et **l'invariant 4**
  (chaque chiffre porte sa source et sa date). N'amende aucun invariant.

## Ce qui existe déjà (relevé le 29/12/2026)

- **Date de publication de Repère** en tête de chaque page (`DatePublication`), sauf sur 16 écrans marqués `sansDate` qui affichent leur propre date.
- **Bandeau de fraîcheur** (`BandeauFraicheur`) : il s'affiche quand la publication gardée sur l'appareil est la précédente ou impossible à vérifier.
- **Date de chaque source** sur `/sources` (« Données publiées le … ») et sur `/donnees-etat` (dernière collecte réussie).
- **Empreintes** : depuis le 08/12/2026, chaque collecte écrit dans Git `data/empreintes-publication.json`, avec l'empreinte SHA-256
  de chaque fichier publié. Git prouve donc **quelle version** d'un fichier a été publiée tel jour. Il ne garde pas **son contenu** :
  le site remplace les fichiers à chaque collecte.
- **Audit du 29/12** : deux sources affichées sans leur date (« Depuis 1965 », « Qui décide »), corrigées par la #350.

## Les quatre dates

| Date | Ce qu'elle dit | Exemple |
|---|---|---|
| **Exercice** | la période que le chiffre décrit | comptes 2025 |
| **Publication** | le jour où le producteur l'a publié | OFGL, 29 juillet 2026 |
| **Collecte** | le jour où Repère l'a relevé et publié | collecte du 29/12/2026 |
| **Vérification** | le jour où une personne a relu un texte ou une règle à la main | tableau de la DGCL relu le 4 novembre 2026 |

## Proposition : quelles dates montrer, et pour quoi

| Famille | À l'écran, au minimum | Ailleurs (`/sources`) |
|---|---|---|
| Budget d'une commune | exercice ; producteur | publication, collecte |
| Élu | date de la liste de la source ; début du mandat quand la source le donne | collecte |
| Vote, scrutin | date du scrutin ; date du relevé | collecte |
| Délibération | date de l'acte ; date du relevé | licence, collecte |
| Texte de règle (compétences, dictionnaire, élections) | date du texte ou de son actualisation ; date de la relecture | — |

Règle de présentation : une seule ligne discrète, dans le gris secondaire déjà utilisé (`TYPO.note` ou `TYPO.micro`, contraste AA
vérifié). Pas de nouvelle couleur. Le mot « mis à jour » est réservé à la date de publication du producteur. La date de collecte
s'écrit « relevé par Repère le … ».

## Proposition : seuils de fraîcheur par famille (à trancher)

Au-delà du seuil, l'écran dit « publication précédente » ou « impossible à vérifier », selon l'invariant 9.

| Famille | Seuil proposé | Pourquoi |
|---|---|---|
| Délibérations | 7 jours | publiées au fil des conseils |
| Votes de l'Assemblée et du Sénat | 7 jours en session | un vote par semaine au moins |
| Budget | 30 jours après la publication annuelle de l'OFGL | une publication par an |
| Élus | 180 jours, ou tout de suite après une élection | changements rares, mais datés |
| Textes de règle | 365 jours depuis la dernière relecture | relecture annuelle |

Les seuils ne s'affichent pas comme des chiffres au lecteur : ils déclenchent seulement l'état de fraîcheur.

## Proposition : archive et citation

- **Archive publique mensuelle** : le 1er de chaque mois, la collecte copie la publication entière (fichiers JSON et
  `empreintes.json`) dans `archives/AAAA-MM-JJ/`. Elle est servie en lecture seule et ne sert jamais à l'application.
  Poids à mesurer avant d'accepter : le site entier pèse environ 1 539 fichiers (relevé du 29/12), dont certains jeux lourds
  (discours, rapports) qu'il faudra peut-être exclure.
- **Citation** : adresse de la page, jour de consultation, producteur du chiffre (déjà dit dans « Citer Repère », #351).
  Avec l'archive, on ajoute l'identifiant de la publication (sa date de collecte), qui permet de retrouver le fichier exact.
- **Correction** : une donnée corrigée reste dans l'archive du mois où elle a été publiée, et le journal des corrections
  (`/incidents`) renvoie vers elle, marquée « corrigée le … ». On ne réécrit jamais une archive.

## Ce que cette ADR ne fait pas

- Pas d'adresse qui porte une commune hors de « # » : invariant 2. Une citation identifie la commune par son nom et par la partie de l'adresse après « # ».
- Pas de suivi de qui consulte quoi : Repère ne mesure pas les visites (décision du 28/12/2026).
- Pas d'horodatage par un tiers payant : aucune dépense (CLAUDE.md).

## À trancher par le porteur

1. Les seuils ci-dessus.
2. L'archive mensuelle : oui ou non, et son périmètre (tout, ou sans les jeux lourds).
3. Où la servir : sur le même site (`/archives/…`) ou dans le dépôt seulement.
