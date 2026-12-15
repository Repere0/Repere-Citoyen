# V6 — Phase 1 : diagnostic de l'accueil du téléphone

Mesures du 15/12/2026, dans le conteneur, à 390 × 844, commune Melun (77288).
Toutes les versions sont mesurées **avec les mêmes données** : le bloc `app_repere_v18_20.html` de `main` du 14/12.

## Le constat

Sur `main` (`3f2407d`), l'accueil du téléphone fait **2 477 px, soit 2,93 écrans**, en clair comme en sombre.
Méthode : `apps/mobile/tests/accueil-mobile-hauteur-web.mjs` (plus grand conteneur qui défile).

## La cause : ce ne sont pas les corrections PC

| Version | Hauteur |
|---|---|
| Juste avant la fusion du design system PC (#117), `e64374e` | **2 477 px** |
| `main` du 14/12, après #117, #118 et #119 | **2 477 px** |

Les corrections PC du 10/12 ont donc **0 px d'effet** sur l'accueil du téléphone (vérifié).

La longueur était déjà là avant. La PR #120 avait relevé :
- 2 489 px les 03/12 et 04/12 ;
- **+112 px le 08/12** (`32a5d77`, bench fictif : les puces de thèmes passées à la ligne).

Ces deux points viennent de #120 : je ne les ai pas remesurés.

La hauteur **dépend aussi des données du jour**. « Dernières publications » n'apparaît que si un vote a moins de
7 jours, et un long titre de vote ajoute des lignes. Le 10/12, la PR #120 mesurait 2 585 px ; le 15/12, avec un
autre jour de données, 2 477 px.

**Inconnu** : ce que le porteur a vu sur son iPhone. Il peut s'agir de la production, avec plus de données que
dans le conteneur, ou d'un aperçu de PR. Ce n'est pas vérifiable d'ici.

## Les blocs qui font la longueur (`main`)

Mesure de l'audit V4 (`docs/AUDIT-V4-COMPLET.md`) :
- budget : 484 px ;
- dernières publications : 325 px ;
- tuiles : 268 px ;
- élection : 202 px ;
- alertes : 190 px ;
- commune : 172 px ;
- thèmes : 168 px ;
- quiz : 128 px.

## Le correctif retenu

C'est celui de la PR #120 (`a0665c4`), repris tel quel sur `fix/mobile-regression-p0` et mis à jour avec `main`.
- Puces de thèmes sur une ligne qui glisse.
- Élection en une ligne.
- Deux dernières publications au lieu de trois.
- « Tout voir » et « Signaler une erreur » passent dans le détail.
- Pied réduit à une ligne.

Il ne touche que des composants de l'accueil. Ces composants servent aussi au calendrier et à la recherche, d'où
la vérification croisée ci-dessous.

## Preuve : la garde

`accueil-mobile-hauteur-web.mjs` vérifie, en clair et en sombre :
- un plafond de 1 688 px ;
- aucune cible de moins de 44 px ;
- la présence des thèmes, de l'élection, des dernières publications, du budget et de la confidentialité.

| Serveur | Résultat |
|---|---|
| `main` (défaut présent) | **ÉCHEC** : « l'accueil fait 2477 px (2.93 écrans), plafond 1688 », 2 échecs |
| Branche | **vert** : 1 628 px (1,93 écrans), zéro échec |

## Vérification croisée PC, tablette et téléphone (même données, `main` contre branche)

| Écran | `main` | Branche |
|---|---|---|
| 390 × 844, accueil | 2 477 px | **1 628 px** |
| 390 × 844, calendrier, recherche, commune | 881 / 780 / 1 839 px | identiques, captures identiques au pixel |
| 820 × 1180 (tablette, interface du téléphone), accueil | 2 172 px | **1 522 px** |
| 820 × 1180, calendrier, recherche, commune | — | identiques au pixel |
| 1440 × 900 (PC), accueil, calendrier, recherche, commune | 864 / 780 / 780 / 904 px | **identiques** (hauteurs et longueur du texte) ; deux zones de quelques pixels diffèrent (anneaux du logo, anticrénelage), identiques à l'œil |

Tests PC lancés sur les deux serveurs, avec des **résultats identiques** :

| Test | Résultat |
|---|---|
| `navigation-bureau-web` | 10 ok |
| `pastilles-bureau-web` | 7 ok |
| `bureau-web` | 41 ok |
| `desktop-ux-final-web` | 16 ok, 10 échecs |

Les 10 échecs de `desktop-ux-final-web` sont **déjà présents sur `main`**. Ils sont en partie dus aux données
absentes du conteneur (hémicycle) et en partie réels : la page Commune défile de 126 px à 1440 × 900. Ils ne
viennent pas de cette branche. La PR #116 (non fusionnée) traite le PC.

## Ce qui reste à décider par le porteur (repris de #120)

- Thèmes Environnement, Sécurité et Budget visibles seulement en faisant glisser la rangée.
- Deux dernières publications au lieu de trois.
- « 1 262 communes » et « Repère ne sait pas qui vous êtes » vont à la FAQ.

## Non testé

- iPhone réel, VoiceOver, Dynamic Type.
- Données de production : le conteneur ne joint pas la production.
- La page Commune du téléphone fait **1 839 px (2,18 écrans)**, au-delà de la règle des deux écrans du 02/12. Elle
  est hors du périmètre de cette PR et reste à traiter.

## Captures

`docs/v6-captures/p1/` :
- `mobile-390-avant-main.png`, `mobile-390-apres-branche.png` ;
- `tablette-820-*` ;
- `pc-1440-*`.
