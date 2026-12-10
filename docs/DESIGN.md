# Repère — le système de design (v3, 10 décembre 2026)

Ce document décrit le système **tel qu'il existe dans le code** au commit `56f4596` (10/12/2026). Il n'invente rien.
Les valeurs font foi dans le code : `mono/apps/mobile/src/lib/palette.ts` (couleurs), `mono/apps/mobile/src/lib/theme.ts`
(typographie, espacements, rayons, mouvement), `mono/packages/data-utils/src/invariants.js` (échelons).
Si ce document et le code divergent, le code a raison et ce document est à corriger.
L'ancien document de design (« Dark Luxury », 09/11/2026) est archivé dans `docs/historique/DESIGN.md` : il ne fait plus foi.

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
| `trait` (filets) | `#E4E4E7` | `#3F3F46` | `#E4E4E7` |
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
| Jauge du budget | clair `#8B9DC3` / `#A3C9A8` / `#D3D3D3` ; sombre `#D4AF37` / `#D4D4D8` / `#6B6B6B` | salaires / investissements / fonctionnement | jamais de rouge automatique pour une hausse (ADR 0015) |
| Quiz | juste `#4A7C59`, faux `#AA4A4A` | une bonne réponse publiée | au quiz seul, toujours avec la coche et le mot écrits |

### 3.2 Les couleurs d'interface

| Usage | Valeurs | Justification |
|---|---|---|
| **Accent ambre** (ADR 0018) | sombre `#E89B4A` (7,8:1 sur `#18181B`) ; clair `#9A5B13` défini, mais l'ordinateur clair utilise le noir `#000000` (`ACCENT_BUREAU_CLAIR`) | réservé aux liens, flèches, icônes d'action, entrée active de la barre latérale, filet de survol, sur ordinateur et tablette en paysage seulement. Il ne code **jamais** une donnée. Teinte 31°, choisie loin de l'or des salaires (46°) et du vert des votes. Gardé par décision du porteur du 10/12/2026. |
| Badge « déclaration de candidature » | clair fond `#FFEDD5` / texte `#9A3412` ; sombre `#3B2210` / `#FDBA74` | dit qu'un nom vient d'une annonce relevée, pas de la liste officielle. Une seule teinte pour tous les candidats : ni parti, ni opinion, ni rang. |
| Hub Outils (ADR 0014) | une teinte pastel par catégorie de service public (`TEINTES_OUTILS`), variante daltonienne | aide à repérer une catégorie ; le nom de la catégorie est toujours écrit ; aucun logo, pour éviter toute apparence d'affiliation. |

**Risque connu, non résolu (relevé le 10/12/2026).** L'ambre (31°), le badge « déclaration » (31°), l'orange du
groupe Démocrate `DEM #F28C28` (30°) et le cuivre du département `#b45309` (26°) sont de la même famille de teinte.
Mesuré : la distance RVB entre l'ambre et `DEM` n'est que de 38. Un lien ambre à côté d'un badge DEM peut se lire
comme une couleur de parti. L'ADR 0018 a comparé l'ambre à l'or et au vert, pas aux couleurs de groupe.
Décision du porteur requise si le risque doit être traité ; ce document ne le tranche pas.

**Justification écartée.** La phrase « l'ambre est la couleur de solennité du Sénat, de Légifrance et de la Cour des
comptes » n'a pas été vérifiée et n'est pas reprise ici. La justification retenue est celle de l'ADR 0018.

## 4. Typographie (`theme.ts`)

- **Une seule famille : Inter** (Step Up, porteur, 25/11/2026 ; SIL OFL, embarquée, jamais chargée d'un hôte tiers).
  Elle remplace Manrope, DM Sans et IBM Plex Mono.
- Graisses : 400 (texte, données), 500 (texte moyen), 600 (sections, titres), 700 (affiche, gras).
- **Six tailles** (`ECHELLE_TYPO`) : 12, 14, 16, 20, 28, 40. Toute autre taille en dur est refusée par `tests/echelle.test.mjs`.

| Style | Taille / interligne | Usage |
|---|---|---|
| `affiche`, `chiffre` | 40 / 44 | le chiffre héros, un seul par écran |
| `stat`, `question` | 28 / 36 | grands chiffres secondaires, question d'écran |
| `section` | 20 / 28 | titres de section |
| `corps`, `reponse` | 16 / 24 | texte courant |
| `note`, `micro`, `donnee` | 14 / 20 | métadonnées, sources, petites données |
| `etiquette` | 12 / 16, capitales, interlettrage 0,6 | étiquettes |

- Les chiffres qui se comparent sont en **chasse fixe** (`tabular-nums`).
- Toutes les tailles suivent le réglage de lecture du lecteur (taille de base 16, multipliée).

## 5. Espacements, rayons, ombres

- Grille de **4** (`PAS = 4`) ; 1 et 2 permis pour les filets.
- Rayons : carte **16**, bloc et champ **12**, pastille **999**.
- Ombres : très légères en clair (opacité 0,04), aucune en sombre (une ombre noire ne se voit pas sur `#09090B`).
- Cibles tactiles : **44 px** au minimum.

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

## 8. Accessibilité

- Cible **WCAG 2.2 AA** : 4,5:1 pour le texte, 3:1 pour les composants et les contours.
- Aucune information portée par la couleur seule : le mot est toujours écrit.
- Variante daltonienne pour les votes et le Hub.

## 9. Ce qui est interdit

Scores, classements, rouge automatique pour une hausse, emojis, couleur de parti sur un candidat, couleur nouvelle
hors de `palette.ts`, bleu dans les surfaces, barre de défilement interne dans une carte sur ordinateur (porteur, 10/12/2026).
