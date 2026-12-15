# V10 — Audit de lisibilité (phase 0)

*15/12/2026, soir. Mesuré sur le code du lot #138 (V6 + V8 phase 1, CI en cours), construit en local, et sur la production
`repere-enq.pages.dev`. Commune d'essai : Melun (77288). Téléphone 390 × 844, ordinateur 1440 × 900. Ce qui n'a pas été
vérifié est écrit comme tel.*

---

## 1. État réel du dépôt et des PR

| Objet | État mesuré |
|---|---|
| `main` | `2ebacee3`, contient #135 (accueil PC, fusionnée à 16 h 25) |
| **#138** (lot V6 + V8 : #125, #126, #127, #129, #131, #132, #133, #134, #136, #137) | Ouverte, mergeable. Au commit `aa79d15d` : CodeQL, secrets, revue des dépendances, mesure des amendements **verts** ; mobile, épreuve, essai des délibérations **en cours** |
| Les 10 PR du lot | Ouvertes ; elles passeront « fusionnées » avec #138 (à vérifier après la fusion) |
| #106 (délibérations des intercommunalités), #122 (dates de Cachan) | Ouvertes, hors lot |
| #76 à #124 (13 PR anciennes) | Ouvertes, **non touchées** (consigne) |
| Protection de `main` | Suppression et force-push interdits ; PR obligatoire ; un seul contrôle exigé techniquement : `gitleaks`. La règle de Repère (tous les contrôles verts) est appliquée par discipline, pas par GitHub. |
| Groupe de concurrence de l'épreuve | **Unique** : une poussée sur une PR annule l'épreuve d'une autre. 10 PR en parallèle ne peuvent pas toutes la passer ; d'où le lot. |

**Défauts trouvés en stabilisant #138**, tous corrigés sur le lot :

- alerte CodeQL élevée (échappement des cellules de `SOURCES.md`) ;
- listage récursif de 159 838 fichiers qui dépassait la pile ;
- deux sources de délibérations fausses : SIRET erroné, et lignes de test de « Ville de Paris » dans le jeu du GIP RECIA ;
- débordement de l'accueil PC hors du fuseau de Paris.

## 2. Inventaire des visualisations existantes

Aucune bibliothèque de graphiques n'est installée : tout est dessiné avec les vues de React Native (`ui/visuels.tsx`,
`ui/cercles-pouvoirs.tsx`, `ui/hemicycle.tsx`). **Recommandation : ne pas en ajouter** ; les besoins identifiés (§ 5) se
dessinent avec ces mêmes briques.

| Composant | Ce qu'il montre | Où | Jugement |
|---|---|---|---|
| `BarreSegments`, `BarreBudget`, `RepartitionCent` | Sur 100 € dépensés : salaires, investissements, autres | Accueil, Ma commune, Finances | Bon : une question, une barre, chiffres écrits à côté (pas la couleur seule) |
| `Repartition` | Pour / contre / abstention d'un scrutin | Vote | Bon ; voir § 4.3 (arrondi) |
| `Frise` | Étapes d'un texte (dépôt → vote) | Vote, procédure | Utile, peu présente sur PC |
| `CerclesPouvoirs` | Échelons (commune → Parlement) | Qui décide, accueil PC | Le plus identifiant de Repère ; aucune donnée chiffrée, c'est un schéma |
| `Hemicycle` | Sièges par groupe (plan réel, ADR 0009) | Parlement | Conforme aux invariants (position, pas un rang) |
| `SemaineParlement` | Sept jours, séances par jour | Accueil | Bon ; rendu compact sur PC depuis #135 |

Aucun SVG n'est rendu sur les 10 pages mesurées (`svg` = 0) : les visuels sont des vues, donc **lus comme du texte** par les
lecteurs d'écran quand ils portent leurs chiffres écrits. C'est un atout pour l'accessibilité, à préserver.

## 3. Mesures par page (dépôt local, Melun)

| Page | Téléphone : hauteur | Ordinateur : hauteur | Mots | Remarque |
|---|---|---|---|---|
| Accueil `/` | 1 628 px (1,9 écran) | 900 (tient) | 254 / 268 | Conforme aux règles des 2 écrans et de l'écran unique |
| Ma commune `/chez-vous` | 1 839 px (2,2 écrans) | 906 | 224 / 354 | **Au-dessus de 2 écrans au téléphone** (#125 ne visait que l'accueil) |
| Finances `/argent` | 1 571 px | 906 | 229 / 356 | 17 montants sur le premier écran du téléphone |
| Vote `/vote` | **3 982 px (4,7 écrans)** | 1 818 | 463 / 488 | La plus longue des pages de lecture |
| Élus `/elus` | **5 646 px (6,7 écrans)** | 5 752 | 466 / 557 | Une liste ; normal pour un annuaire, pas pour une page de compréhension |
| Explorer, Délibérations, Semaine, Scrutins | ≤ 1 383 px | ≤ 900 | ≤ 151 | — |

Aucune erreur JavaScript sur les 20 ouvertures.

## 4. Problèmes de compréhension identifiés

### 4.0 Votes : le résultat n'est jamais écrit (P0, trompeur en production)

Lu en production le 15/12/2026 vers 19 h 30, scrutin n° 10424 (motion de censure du 14/12/2026) :

- la **liste** des scrutins donne date, numéro et titre, **jamais le résultat** ;
- la **fiche** montre « En bref : 166 pour · 0 contre · 0 abstention », et nulle part que la motion **n'est pas
  adoptée**. Un lecteur conclut qu'elle est passée ;
- pour une motion de censure, seuls les votes « pour » sont recensés, et l'adoption exige la majorité absolue des membres
  de l'Assemblée (Constitution, art. 49). « 0 contre » n'est donc pas un fait, c'est l'absence de décompte : la
  confusion « donnée absente / valeur nulle » interdite par V10 § 3.4 ;
- **la donnée existe** : l'index publié porte `"s": "L'Assemblée nationale n'a pas adopté"` et `"ty": "motion de
  censure"`. Le correctif n'ajoute aucune donnée. Le seuil de majorité n'est pas écrit en dur : les sièges vacants le
  font varier (573 ou 574 députés selon le décompte affiché) ;
- sur la même page, les groupes n'ont pas les mêmes sigles : « DR » et « LR », « EcoS » et « LÉ ». Deux effectifs
  coexistent (« EPR 89, 574 députés » en haut ; « EPR 88, 573 » plus bas). Un groupe absent du vote s'affiche
  « 0 pour, 0 contre, 0 abst. ».

### 4.1 Le test central échoue pour la majorité des communes (P0)

Mesuré sur Melun (`docs/VERIF-TEST-CENTRAL.md`) :

- Repère publie 5 projets scolaires financés par l'État (500 518 €), mais **la recherche ne les trouve pas**.
- Délibérations : 14 communes couvertes sur 1 266 après exploration de toutes les sources ouvertes. Depuis #138, une
  commune non couverte le dit au lieu de se taire.

### 4.2 Comparaison à la médiane régionale : périmètres peu comparables (P0, invariant 3 et ADR 0002)

- Finances affiche « Médiane Île-de-France : 1 407 € · Melun est au-dessus de la commune médiane ».
- La médiane porte sur toutes les communes de la région, en majorité des villages ; Melun compte 43 919 habitants.
- La phrase est factuelle et annoncée comme un calcul, conforme à l'ADR 0002. Mais **la comparaison la plus juste serait
  la strate de population** : les communes de taille proche ont des charges proches (V10 § 7.3).
- Proposition, à valider par le porteur (décision éditoriale) : comparer à la médiane de la strate, en nommant la strate.
  On garde ou non la médiane régionale à côté.

### 4.3 Arrondi des pourcentages de vote (P1)

- La répartition affiche « Pour 100 % » pour 420 pour, 0 contre et 1 abstention (scrutin 8434, données locales). 420/421
  donne 99,8 % : l'arrondi efface l'abstention dans le pourcentage, le nombre « 1 » reste écrit.
- Pas faux, mais peu précis. Règle proposée : ne jamais afficher « 100 % » ou « 0 % » quand l'autre part n'est pas nulle,
  et écrire « 99,8 % » ou « < 1 % ».
- Non vérifié en production sur le même scrutin : la page de production ouvrait un autre vote.

### 4.4 Pages trop longues au téléphone (P1)

- Vote : 4,7 écrans, Ma commune : 2,2 écrans. Le niveau « comprendre » tient dans le premier écran ; c'est la suite qui
  s'étire.
- Pour Vote, une structure « l'essentiel, puis Voir plus » existe déjà en partie. À mesurer section par section avant
  toute réduction.

### 4.4 bis Finances (ordinateur) : deux « investissement », un stock parmi des flux (P0)

- La même carte affiche « Investissements 31 € » (sur 100 € dépensés) et « Investissement 777 € » (par habitant). Rien
  ne dit que ce sont deux grandeurs différentes.
- « Recettes 2 431 € » (une année) et « Dette (encours) 2 336 € » (un stock) sont deux lignes identiques du même tableau
  « Par habitant, en 2025 ». Le lecteur les compare comme des grandeurs de même nature.

### 4.4 ter Projets aidés : la décision la plus concrète est enfouie (P1)

- Sur le téléphone, une seule ligne en bas de Finances : « 22 projets aidés par l'État → ». Aucun intitulé n'est visible
  avant le clic.
- Sur l'ordinateur, il faut ouvrir « Le budget en détail ».
- C'est pourtant la seule donnée datée, chiffrée et locale qui couvre toute l'Île-de-France, et la meilleure réponse au
  test central.

### 4.5 Jargon non expliqué au point d'apparition (P1)

- Sur Ma commune (ordinateur), « Dette (encours) » et « Recettes » n'ont pas de bulle d'aide ; « Investissement » en a
  une (ⓘ).
- Le dictionnaire du quiz contient les définitions : les relier au point d'apparition ne crée aucune donnée.

### 4.6 Finances : trois années seulement, et c'est montré (point fort)

- OFGL : exercices 2021, 2024 et 2025. L'onglet « Évolution » et l'Explorateur proposent exactement ces années.
- Aucune interpolation de 2022 ou 2023 n'a été trouvée.
- À garder tel quel. Toute future courbe doit marquer le trou 2021 → 2024 (V10 § 7.2).

## 5. Inventaire des données exploitables et de leurs limites

| Famille | Source, licence | Période, granularité | Ce qu'on peut montrer | Ce qu'on ne peut PAS montrer |
|---|---|---|---|---|
| Finances communales | OFGL, Licence Ouverte | 2021, 2024, 2025 ; commune | Répartition, recettes, dette, évolution sur 3 points, comparaison à une médiane calculée | Exécution par projet ; années manquantes |
| Projets financés par l'État | DGCL (data.gouv.fr), Licence Ouverte 2.0 | 2024, 2025 ; projet | Liste datée et chiffrée par commune, montant de l'État et coût | Le versement effectif ; la réalisation |
| Scrutins | Assemblée nationale, Licence Ouverte | 17e législature ; scrutin et député | Pour, contre, abstention, votants ; position du député | Une « tendance » entre scrutins non comparables (V10 § 8.2) |
| Élus | RNE, Licence Ouverte | Mensuel ; maire et nombre d'adjoints | Qui décide | **Âge, sexe** : absents des fichiers publiés, aucune pyramide ni parité sans nouvelle collecte (interdite par V10) |
| Délibérations | Portails ouverts SCDL | Variable ; 14 communes | Liste, recherche, thèmes à règle fixe | Une « activité » communale : la couverture est partielle (V10 § 10) |
| Questions écrites | Assemblée nationale, Licence Ouverte | 17e ; question | Par député (#131), par recherche (#127) | Un sujet local : rien ne relie une question à une commune |
| Amendements | Assemblée nationale, Licence Ouverte | 17e ; 159 838 | Les 20 derniers par député (#132) | Une recherche par sujet ; pas encore à l'écran |
| Chômage | Insee, **ODbL** (relecture juridique en cours) | Recensement 2023 ; commune | Une ligne de contexte, avec sa mention de licence (#136) | Le taux du BIT |

## 6. Risques techniques

1. **Composants partagés téléphone et ordinateur** : `semaine.tsx`, `contexte-commune.tsx` et `deliberations.tsx` sont
   rendus sur les deux plateformes. Chaque changement doit être essayé à 390 et à 1440 px. Leçon de #135 : aussi hors du
   fuseau de Paris.
2. **Mesures locales ≠ CI** : un autre Chromium et le fuseau UTC sur la CI ont produit 20 px d'écart ; les gardes de
   hauteur doivent fixer le fuseau et garder une marge.
3. **Épreuve à concurrence unique** : plusieurs PR simultanées s'annulent. Une PR à la fois, ou un lot.
4. **Délibérations découvertes automatiquement** : la qualité des sources est inégale (SIRET faux, lignes de test). Trois
   règles en place : SIREN, nom et au moins 20 décisions par commune ; une revue manuelle reste souhaitable.

## 7. Priorisation

| Rang | Chantier | Pourquoi maintenant | Coût | Décision nécessaire |
|---|---|---|---|---|
| **P0-1** | Fusionner #138 | Tout le reste en dépend | CI en cours | Non (accord du porteur) |
| **P0-1 bis** | **Votes : écrire le résultat** (liste, fiche) ; motion de censure : « seuls les votes pour sont comptés » au lieu de « 0 contre » ; sigles et effectif uniques | Affichage trompeur en production (§ 4.0) | 1 PR | Non (correction factuelle, donnée déjà publiée) |
| **P0-2** | La recherche trouve les projets aidés (« école Melun ») | Test central ; aucune donnée nouvelle | 1 PR | Non |
| **P0-2 bis** | Finances : distinguer stock et flux, et les deux « investissement » | Confusion de notions (§ 4.4 bis) | Petite PR | Non |
| **P0-3** | Comparaison financière par strate de population | Neutralité et justesse (§ 4.2) | 1 PR + maquette | **Oui** : choix éditorial de la référence |
| P1-1 | Pourcentages de vote sans arrondi trompeur | Précision (§ 4.3) | Petite PR | Non |
| P1-1 bis | Projets aidés visibles (intitulés) sur Finances et Ma commune | Information enfouie (§ 4.4 ter) | 1 PR | Non |
| P1-2 | Bulles de jargon au point d'apparition (dette, recettes…) | Compréhension sans prérequis | 1 PR | Non : définitions du dictionnaire existant |
| P1-3 | Ma commune au téléphone sous 2 écrans | Règle déjà fixée par le porteur | 1 PR | Non |
| P1-4 | Vote au téléphone : niveau « comprendre » puis « Voir plus » | 4,7 écrans | 1 PR | Non |
| P2 | Journal communal, matrice groupes × scrutins, synthèse de documents longs, llms.txt | Après les P0/P1 | — | Matrice : oui (risque de lecture « discipline ») |

**Abandonné ou reporté**, et pourquoi :
- **pyramide des âges ou parité des élus** : données absentes ; inférer le sexe du prénom est interdit ;
- **heatmap d'activité des délibérations** : couverture de 1 % (14 sur 1 266), elle mesurerait la publication, pas
  l'activité ;
- **cascade (waterfall) des finances** : les données sont des compositions, pas des variations cumulées ;
- **tendance continue des votes** : les scrutins ne sont pas des points d'une même série.

## 8. Ce qui n'a pas été vérifié

- La CI complète du lot #138 (en cours au moment de l'écriture).
- Le groupe politique du député sur la page Vote : « non publié » en local, probablement un fichier absent de mes
  données ; non confirmé en production.
- VoiceOver réel sur iPhone. Les tests automatiques d'accessibilité ne suffisent pas (V10 § 15), et aucun appareil
  n'était disponible.
- Les pages de documents longs : Repère n'en publie pas encore ; la synthèse structurée (V10 § 11) est une création,
  pas une refonte.
