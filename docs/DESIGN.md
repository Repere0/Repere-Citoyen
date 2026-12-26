# Repère — le système de design (v3, 10 décembre 2026)

Ce document décrit le système **tel qu'il existe dans le code** au commit `56f4596` (10/12/2026). Il n'invente rien.
Les valeurs font foi dans le code : `mono/apps/mobile/src/lib/palette.ts` (couleurs), `mono/apps/mobile/src/lib/theme.ts`
(typographie, espacements, rayons, mouvement), `mono/packages/data-utils/src/invariants.js` (échelons).
Si ce document et le code divergent, le code a raison et ce document est à corriger.
L'ancien document de design (« Dark Luxury », 09/11/2026) est archivé dans `docs/historique/DESIGN.md` : il ne fait plus foi.

## 0. Le Manifeste, cadre de décision

Les huit principes de [`MANIFESTE.md`](MANIFESTE.md) tranchent avant le goût. Deux questions pour chaque écran, reprises dans le modèle de PR :

- **Neutralité** : un directeur de campagne pourrait-il se servir de cette page pour soutenir un candidat ? Si oui, on reformule.
- **Pédagogie** : un adolescent de 15 ans et une personne de 75 ans comprennent-ils cette page ? Si non, on simplifie.

## 1. Principe

L'interface est **monochrome** (famille Zinc : noir, blanc, gris). La couleur est réservée au **sens** : votes,
groupes politiques, échelons, jauge du budget, catégories du Hub, quiz. Une couleur qui ne code rien n'a pas sa place,
à une exception près, l'accent ambre de la version ordinateur (§ 3.2).
La marque Repère s'exprime par sa structure (les anneaux), sa typographie et la rigueur des sources, pas par une couleur.

## 2. Surfaces neutres (`palette.ts`)

| Jeton | Téléphone clair | Téléphone sombre | Ordinateur clair (≥ 1 024 dp) |
|---|---|---|---|
| `sol` (fond) | `#FAFAFA` | `#09090B` (Zinc-950) | `#FFFFFF` |
| `carte` | `#FFFFFF` | `#18181B` (Zinc-900) | `#F4F4F5` |
| `encre` (texte) | `#18181B` | `#FAFAFA` | `#000000` |
| `sourd` (texte secondaire) | `#52525B` | `#A1A1AA` | `#52525B` |
| `trait` (filet qui sépare ou décore) | `#E4E4E7` | `#3F3F46` | `#E4E4E7` |
| `TRAIT_FORT` (filet qui porte un sens : bord d'un champ, axe, en-tête de tableau) | `#71717A` | `#71717A` | `#71717A` |
| bouton d'action (fond / texte) | `#18181B` / `#FFFFFF` | `#FAFAFA` / `#09090B` | idem téléphone clair |

- **Zéro bleu dans l'interface** (porteur, 28/11/2026) : un fond bleu foncé peut se lire comme politique.
- **Plus de beige ni de marron sur ordinateur** (porteur, 08/12/2026).
- Les cartes de partage (images 1 080 × 1 920) gardent deux fonds fixes, dont un ivoire (`NEUTRES_CARTE`) : c'est une image exportée, pas l'interface.

## 3. Couleurs de sens — chacune avec sa justification neutre

### 3.1 Les couleurs de données (invariant 7)

| Usage | Valeurs | Ce qu'elles codent | Pourquoi c'est neutre |
|---|---|---|---|
| Votes | pour `#00A896`, contre `#BE123C`, abstention `#94A3B8` ; daltonien `#0072B2` / `#B35900` / `#6E7781` | un fait (le sens d'un vote) | la position est toujours écrite en toutes lettres ; émeraude jamais en texte |
| Groupes politiques | `COULEURS_GROUPES` (groupes de l'Assemblée), Sénat par famille | l'identité d'un élu (badge) | jamais un vote, une opinion, un score ; jamais sur un candidat à la présidentielle |
| Échelons (ADR 0020, teintes « bijou ») | commune `#626a8a`, interco `#0e7490`, département `#b45309`, région `#a8409e`, Parlement `#1d1d1f` (encre du thème en sombre) | un niveau de décision | une teinte par niveau, aucune hiérarchie de valeur |
| Jauge du budget | clair `#8F7450` (bronze foncé, 4:1 sur la carte, ADR 0021) / `#A3C9A8` / `#D3D3D3` ; sombre `#A68A64` (bronze, ADR 0021) / `#D4D4D8` / `#6B6B6B` | salaires / investissements / fonctionnement | jamais de rouge automatique pour une hausse (ADR 0015) |
| Quiz | juste `#4A7C59`, faux `#AA4A4A` | une bonne réponse publiée | au quiz seul, toujours avec la coche et le mot écrits |

### 3.2 Les couleurs d'interface

| Usage | Valeurs | Justification |
|---|---|---|
| **Accent ambre** (ADR 0018, restreint le 10/12/2026) | sombre `#E89B4A` (7,8:1 sur `#18181B`) ; clair `#9A5B13` défini, mais l'ordinateur clair utilise le noir `#000000` (`ACCENT_BUREAU_CLAIR`) | **jamais sur un texte cliquable.** Permis seulement pour les icônes non politiques (flèche, partage, information) et les accents structurels (filet de survol, bordure de carte active, cercle intérieur d'un état vide), sur ordinateur et tablette en paysage. Il ne code **jamais** une donnée. Teinte 31°, loin de l'or des salaires (46°) et du vert des votes. |
| **Liens textuels** (porteur, 10/12/2026) | `couleurs.lien` : `#FAFAFA` en sombre, `#18181B` (téléphone) ou `#000000` (ordinateur) en clair ; texte gras, soulignement discret en gris secondaire (`TYPO.lien`) | un lien se reconnaît à son soulignement, pas à une couleur. Raison : l'ambre est à ΔE 16 de l'orange du groupe Démocrate (mesure ci-dessous) ; un lien ambre près d'un badge DEM pouvait se lire comme une couleur de parti. |
| Badge « déclaration de candidature » (gris depuis le 10/12/2026, ADR 0021) | clair fond `#F4F4F5` / texte `#3F3F46` ; sombre `#27272A` / `#D4D4D8` ; filet Zinc-500 `#71717A` ; icône porte-voix | dit qu'un nom vient d'une annonce relevée, pas de la liste officielle. Une seule teinte pour tous les candidats : ni parti, ni opinion, ni rang. |
| Hub Outils (ADR 0014) | une teinte pastel par catégorie de service public (`TEINTES_OUTILS`), variante daltonienne | aide à repérer une catégorie ; le nom de la catégorie est toujours écrit ; aucun logo, pour éviter toute apparence d'affiliation. |

### 3.3 Proximité avec les couleurs de groupes (mesuré le 10/12/2026)

Écart perceptuel ΔE (CIE76, Lab) entre chaque couleur non monochrome et la couleur de groupe la plus proche de
`COULEURS_GROUPES`. Repère : sous 10, deux couleurs se confondent ; de 10 à 20, elles se ressemblent ; au-delà de 24,
elles se distinguent.

| Couleur | Valeur | Groupe le plus proche | ΔE | Lecture |
|---|---|---|---|---|
| **Filet du badge « déclaration » (clair)** | `#FB923C` | DEM `#F28C28` | **5,7** | **se confond** |
| **Or des salaires, jauge du budget (sombre)** | `#D4AF37` | EPR `#FFC83D` | **15,1** | **se ressemblent** |
| **Accent ambre (sombre)** | `#E89B4A` | DEM `#F28C28` | **16,3** | **se ressemblent** (d'où la règle des liens) |
| Échelon département | `#b45309` | DEM | 24,0 | limite |
| Filet du badge « déclaration » (sombre) | `#C2410C` | LFI `#E63946` | 26,2 | distinct |
| Échelon intercommunalité | `#0e7490` | HOR `#12B5CB` | 26,2 | distinct |
| Texte du badge « déclaration » (sombre) | `#FDBA74` | DEM | 28,5 | distinct |
| Jauge, salaires (clair) | `#8B9DC3` | LR `#3FA2F6` | 28,7 | distinct |
| Texte du badge « déclaration » (clair) | `#9A3412` | LFI | 30,0 | distinct |
| Ambre (clair, non utilisé sur l'ordinateur clair) | `#9A5B13` | DEM | 30,9 | distinct |
| Hub Outils, « Santé » (sombre) | `#4A2238` | GDR `#8F1D3F` | 32,7 | distinct |
| Échelon région | `#a8409e` | SOC `#FF6FAE` | 33,2 | distinct |
| Autres pastels du Hub, jauge « investissements », échelon commune | — | — | 35 et plus | distincts |

**Tranché le 10/12/2026 (ADR 0021)** : le badge « déclaration » devient gris (Zinc-500), l'or des salaires devient un
bronze désaturé `#A68A64` (ΔE 50 et plus de tout groupe). Garde : `tests/decisions-ux.test.mjs`, seuil ΔE 20 (les gris
des non-inscrits et « Inconnu » exceptés : ils ne disent aucun bord). Le tableau ci-dessus garde les mesures d'avant.
Le Hub Outils (ADR 0014) n'a aucune teinte proche d'un groupe.

**Justification écartée.** La phrase « l'ambre est la couleur de solennité du Sénat, de Légifrance et de la Cour des
comptes » n'a pas été vérifiée et n'est pas reprise ici. La justification retenue est celle de l'ADR 0018.

## 4. Typographie (`theme.ts`)

- **Une seule famille : Inter** (Step Up, porteur, 25/11/2026 ; SIL OFL, embarquée, jamais chargée d'un hôte tiers).
  Elle remplace Manrope, DM Sans et IBM Plex Mono.
- Graisses : 400 (texte, données), 500 (texte moyen), 600 (sections, titres), 700 (affiche, gras).
- **Six tailles** (`ECHELLE_TYPO`) : 12, 14, 16, 20, 28, 40. Confirmées par l'ADR 0032 (24/12/2026) : 16 px pour les réponses et les boutons, 14 pour les notes. Une septième, 17 px, pour le texte courant et les liens (porteur, 26/12/2026). Toute autre taille en dur est refusée par `tests/echelle.test.mjs`.

| Style | Taille / interligne | Usage |
|---|---|---|
| `affiche`, `chiffre` | 40 / 44 | le chiffre héros, un seul par écran |
| `stat`, `question` | 28 / 36 | grands chiffres secondaires, question d'écran |
| `section` | 20 / 28 | titres de section |
| `corps`, `lien` | 17 / 25 | texte courant |
| `reponse` | 16 / 24 | réponse d'une carte, bouton |
| `note`, `micro`, `donnee` | 14 / 20 | métadonnées, sources, petites données |
| `etiquette` | 12 / 16, capitales, interlettrage 0,6 | étiquettes |

- Les chiffres qui se comparent sont en **chasse fixe** (`tabular-nums`).
- Toutes les tailles suivent le réglage de lecture du lecteur (taille de base 16, multipliée).

## 5. Espacements, rayons, ombres

- Grille de **4** (`PAS = 4`) ; 1 et 2 permis pour les filets.
- Rayons : carte **16**, bloc et champ **12**, pastille **999**.
- Ombres : très légères en clair (opacité 0,04), aucune en sombre (une ombre noire ne se voit pas sur `#09090B`).
- Cibles tactiles : **44 px** au minimum.

### États (ADR 0032)

| État | Jeton | Effet |
|---|---|---|
| survol (souris seulement) | `VOILE_SURVOL` | voile gris à 10 %, 150 ms |
| enfoncé | `ETAT.enfonce`, `ETAT.echelleEnfonce` | opacité 0,85, échelle 0,97 ; `enfonce()` |
| éteint | `ETAT.eteint` | opacité 0,5, avec `aria-disabled` ; `etatBouton()` |
| focus | `lib/accessibilite-web.ts` | anneau de 2 px, décalé de 2 px |
| atténué (texte au second plan) | `ETAT.attenue` | 0,85, jamais sous 4,5:1 |
| en retrait (dessin seulement) | `ETAT.retrait` | 0,2, jamais un texte |

## 6. Mouvement

- Durées : apparition **240 ms**, remplissage **300 ms** ; 300 ms au plus pour toute transition (`DUREE`).
- « Réduire les animations » (réglage du lecteur ou du système) supprime tout mouvement (`ui/mouvement.ts`).
- Le mouvement sert à lire et à naviguer, jamais à récompenser (invariant 6).

## 7. Les anneaux (règles du porteur, 10/12/2026)

1. **Aucun arc partiel.** Un anneau est toujours un cercle fermé. Un arc incomplet se lirait comme une jauge, donc
   comme un score (invariant 3). Pour une proportion, on utilise une barre.
2. **Le motif décoratif est monochrome**, couleur du texte, opacité inférieure à 5 %, et ne porte aucune donnée.
3. **Les anneaux colorés** (teintes d'échelon) sont **réservés à « Qui décide »** : un anneau = un niveau de décision,
   du plus proche au plus lointain, tous de la même épaisseur. Aucun niveau ne commande aux autres.
4. **Le logo ne se redessine pas.** Il est en `currentColor` (une seule couleur, celle du texte).
5. Aucun anneau ne suggère que l'application localise le lecteur : la commune est **choisie**, jamais détectée.

L'anneau partiel de la carte « Ma commune » de l'accueil a été remplacé par la barre `BarreBudget` le 10/12/2026.

## 8. Accessibilité

- Cible **WCAG 2.2 AA** : 4,5:1 pour le texte, 3:1 pour les composants et les contours.
- Aucune information portée par la couleur seule : le mot est toujours écrit.
- Variante daltonienne pour les votes et le Hub.
- **Focus** (24/12/2026) : anneau plein de 2 px, décalé de 2 px, couleur de l'encre ; autour de la barre entière quand un champ a
  sa loupe. Jamais caché par la barre d'onglets. Une seule feuille : `lib/accessibilite-web.ts`.
- **Hémicycles** : trois formes alternées (rond, carré, losange) en plus de la couleur, et un tableau équivalent. La forme ne dit
  rien du groupe : elle suit l'ordre affiché.
- **Barres de vote** : 3 px au moins par position non nulle ; une couleur sous 3:1 sur la carte est cernée de gris.
- **Trait plein** pour une valeur (la médiane), **pointillé** pour une absence. Sur le papier, la médiane passe en pointillé.
- **État vide** : le fait, son explication, une action. Sans geste propre : « Voir quand les données ont été relevées ».
- **Impression** : fond blanc, sans navigation, date d'extraction en tête, sources à la fin (`lib/impression-web.ts`).
- « Plus de contraste » et « moins de mouvement » demandés au système valent le réglage du même nom.
- Recette à la main : `docs/RECETTE-ACCESSIBILITE.md`.

## 9. Règles d'usage

**Feuille ou page.** Une feuille pour une consultation courte dont il faut garder le contexte : une source, un rendez-vous, des filtres.
Une page pour ce qui est long, se partage ou se retrouve : la fiche d'un élu, un budget, un vote. Une fiche écrite à la construction
est toujours une page.

**Chargement.** Un squelette tient la place tout de suite et ne se voit qu'après 400 ms (`ui/squelette.tsx`). Jamais sur une page
écrite à la construction.

**Graphiques.** Une valeur a un trait plein et son nombre écrit ; une absence a un pointillé et sa raison. Une comparaison nomme son
périmètre : « Médiane des communes de sa taille », jamais « nationale » quand le calcul porte sur l'Île-de-France. Un dessin a une
phrase lue et, dès qu'il compte plus de trois séries, un tableau.

**Voix.** Vouvoiement, présent, phrases courtes. Un bouton commence par un verbe. Un fait, sa date, sa source ; jamais un avis.

**Icônes.** Un seul jeu, Ionicons. Tailles de référence : 20 dans une ligne, 24 seule. Les autres tailles en place restent à résorber,
écran par écran.

## 10. Ce qui est interdit

Scores, classements, rouge automatique pour une hausse, emojis, couleur de parti sur un candidat, couleur nouvelle
hors de `palette.ts`, bleu dans les surfaces, ambre sur un texte cliquable (garde : `tests/decisions-ux.test.mjs`), barre de défilement interne dans une carte sur ordinateur (porteur, 10/12/2026).
