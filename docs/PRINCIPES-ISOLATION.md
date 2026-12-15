# Principes d'isolation des plateformes (porteur, 15/12/2026)

Repère a une seule base de code, `mono/apps/mobile`, pour trois rendus :
- le **téléphone** (moins de 700 dp) ;
- la **tablette** (700 à 1 023 dp, interface du téléphone élargie) ;
- l'**ordinateur** (1 024 dp et plus : `useBureau()`, `lib/bureau.ts`).

Un même écran (`src/app/index.tsx`) et les mêmes composants (`ui/chips-themes.tsx`,
`ui/dernieres-publications.tsx`…) servent aux trois rendus. Une modification « pour le PC » peut donc changer le
téléphone, et inversement.

## Règles

1. **Une correction PC se teste sur le téléphone** avant fusion, à 390 × 844.
2. **Une correction téléphone se teste sur le PC** avant fusion, à 1440 × 900.
3. **Une modification de code partagé se teste sur les deux.** Est partagé : `packages/core`, `packages/data-utils`,
   `lib/theme.ts`, `lib/palette.ts`, `lib/composants.tsx`, tout composant de `ui/` utilisé hors de `ui/bureau/`.
4. **Pour isoler**, on passe par `useBureau()` (`bureau`, `tablette`). Jamais par une largeur écrite à la main.
5. **Chaque PR d'interface** joint des captures avant et après **sur les deux plateformes**.

## Gardes automatiques (workflow « Mobile », sur toute PR qui touche `mono/apps/mobile/**` ou le socle)

| Plateforme | Garde | Ce qu'elle refuse |
|---|---|---|
| Téléphone | `tests/accueil-mobile-hauteur-web.mjs` | un accueil de plus de 1 688 px (deux écrans de 844), une cible sous 44 px, un bloc d'accueil disparu |
| PC | `tests/desktop-ux-final-web.mjs`, `bureau-web.mjs`, `navigation-bureau-web.mjs`, `pastilles-bureau-web.mjs` | les régressions des corrections PC du 10/12 |

Une PR qui fait grossir l'accueil du téléphone échoue. Pour relever le plafond, il faut une décision écrite du
porteur, citée dans le test.

Limite connue : ce workflow ne tourne que sur les PR, pas sur `main`. Une PR fusionnée sans attendre son vert
échappe aux gardes.

## L'accueil de l'ordinateur et la semaine parlementaire (porteur, 15/12/2026)

L'accueil PC vise zéro scroll en semaine normale. Il tolère jusqu'à 200px de débordement en semaine exceptionnellement
chargée. Au-delà de 200px, la garde bloque — la cause est à investiguer.

- `tests/bureau-accueil-agenda-web.mjs` sert lui-même ses deux semaines, à 1440 × 900 :
  - **semaine normale** (deux séances par jour ouvré, aucun vote solennel) : 0 px ;
  - **semaine chargée** (quatre séances chaque jour, trois votes solennels annoncés) : 200 px au plus.
- `tests/bureau-web.mjs` lit l'agenda réel du jour : sur « / », il tolère 200 px ; les autres écrans restent à 0.
- La hauteur de « Cette semaine au Parlement » suit la donnée du jour. Sur l'accueil de l'ordinateur, la carte est
  compacte (`SemaineParlement compact`) : le détail des votes solennels reste au calendrier, à un clic.
- **Marge faible en semaine normale (~20 px, porteur, 15/12/2026)** : une phrase d'agenda sur deux lignes ou une note
  de fraîcheur peut la consommer. À surveiller si l'agenda s'allonge ; pas d'optimisation sans donnée.
