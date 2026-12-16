---
type: adr
numero: "0026"
source: docs/adr/0026-accueil-mobile-compact.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0026-accueil-mobile-compact.md` : toute modification passe par une PR sur ce fichier.

# ADR 0026 — Accueil mobile compact : institutions en accès direct, actions en rangées

- Date : 16 décembre 2026
- Statut : **accepté** (décisions du porteur, 16/12/2026, 1 h 51 et 2 h 08).
- N'amende aucun invariant. Remplace, sur téléphone et tablette, la grille des « quatre cartes » du 02/12/2026
  (Présidentielle, Le Parlement, Trouver mes élus, Outils) et la carte pleine largeur du quiz. L'ordinateur ne change pas.

## Le constat (390 × 844, données du dépôt)

| Accueil | Avant | Après |
|---|---|---|
| Melun retenue | 1 629 px (1,9 écran) | **1 245 px (1,5 écran)** (1 151 px avant le budget, option A) |
| Sans commune | 956 px | 898 px |

Ce qui allongeait l'accueil avec une commune :

- l'en-tête : la date sur deux lignes, un sous-titre de deux lignes ;
- la carte de la commune : une étiquette, le nom en 28 px, le bouton ;
- le carrousel « 100 € de votre commune / dernier vote de votre député », qui **redisait l'onglet « Aujourd'hui »**
  (même chiffre, même vote) : 372 px ;
- la carte du quiz, à part des quatre tuiles.

## La décision

1. **En-tête** : la date devient un micro-badge d'une ligne, « Éd. 15 déc. 2026 ». Le lecteur d'écran entend toujours
   « Publication Repère du 15 décembre 2026 » (formule unique, UX-37). **Jamais « mis à jour »** : refusé par le
   porteur le 28/11/2026.
2. **Slogan** : « La vie civique française, décodée. », une ligne fine sous « Bonjour ».
3. **Institutions en accès direct, avec ou sans commune** : Présidentielle (badge « 2027 »), Assemblée nationale, Sénat.
   Trois cartes côte à côte, sans filet, ombre douce du mode (aucune en sombre). L'Assemblée et le Sénat ouvrent
   « Le Parlement » sur leur chambre (`/scrutins?chambre=…`).
4. **Actions en rangées basses**, sans sous-titre : Trouver mes élus, Outils, Quiz civique.
5. **Thèmes** : la rangée qui glisse reste, en pilules plus légères (sans filet, sur le voile, texte de 14 px ; cible
   de 44 px gardée).
6. **Carrousel** retiré de l'accueil du **téléphone** (il reste sur tablette) : son contenu est dans « Aujourd'hui ».
   **Sauf le budget de la commune** (décision du 10/12/2026, « rien ne disparaît de l'accueil », gardée par
   `accueil-mobile-hauteur-web.mjs`) : option A du porteur (16/12/2026), dans la carte de la commune (+93 px). À
   3 h 04, le porteur écarte la part des salaires (« pas pertinente ») au profit d'un **budget informatif** : la dépense
   par habitant publiée par l'OFGL, puis l'écart à la médiane des communes de sa taille (calcul Repère, annoncé ;
   la ligne et la mention « médiane : calcul Repère » se taisent sans médiane de strate). Les actualités de la mairie (flux RSS,
   ADR 0007), retirées par erreur avec le carrousel, sont remises.
7. **Mouvement** : les deux étages apparaissent en fondu court (`useApparition`, 300 ms au plus) ; rien quand
   « Réduire les animations » est actif.

Les noms accessibles ne changent pas (« Présidentielle 2027 : … », « Trouver mes élus : … », « Outils : … »,
« Testez votre culture civique : … ») : les parcours existants restent valides.

## La garde

`apps/mobile/tests/accueil-compact-web.mjs` : accueil avec commune en 1 280 px au plus ; Assemblée nationale et Sénat
en liens directs dans le premier écran, avec et sans commune ; le Sénat s'ouvre en un geste ; aucun texte coupé, aucun
mot coupé en deux lignes ; cibles de 44 px ; pas de carrousel sur téléphone.

Preuve : 7 échecs sur le rendu de `main` ; la garde « mot coupé » est tombée sur un rendu intermédiaire réel
(« Présidentiell / e », cartes à parts égales) ; zéro après. Tests mis à jour pour la nouvelle décision :
`accueil-refonte-web.mjs` (grille 2 × 2 → deux étages), `onboarding-web.mjs` (« Le Parlement » → Assemblée, Sénat).

## Ce qui reste ouvert

- Une page d'une seule hauteur d'écran demanderait de retirer aussi « Dernières publications » et le rappel de
  l'élection : non fait, à décider.
- Sans commune, l'illustration de l'étape 2 (02/12/2026) occupe environ 140 px : gardée.
