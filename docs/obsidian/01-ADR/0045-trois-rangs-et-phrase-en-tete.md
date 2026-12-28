---
type: adr
numero: "0045"
source: docs/adr/0045-trois-rangs-et-phrase-en-tete.md
genere: true
tags: [adr]
---

> [!info] Copie générée par scripts/sync-obsidian.sh
> La référence est `docs/adr/0045-trois-rangs-et-phrase-en-tete.md` : toute modification passe par une PR sur ce fichier.

# ADR 0045 : trois rangs de surface, une phrase en tête, la commune dite une fois

- Statut : acceptée (porteur, 26/12/2026, mandat de finition du 26 au 30 décembre)
- Remplace : « juste les représentants et pas le budget » à l'accueil (16/12/2026, 20 h 38)

## Décision

1. **Trois rangs** (`surface(1|2|3)`, `lib/theme.ts`). 1 : la réponse de l'écran, filet marqué, une ou deux par écran. 2 : l'explication et les listes, filet discret. 3 : la source et la méthode, fond transparent. Le fond ne change pas ; les filets sont dans `palette.ts`.
2. **Une phrase vraie en tête** : accueil, Ma commune, présidentielle, délibérations, projets aidés, calendrier. Calculée à l'affichage ; une date passée n'est jamais « prochaine ».
3. **Accueil au téléphone** : l'en-tête nomme la commune et sert à en changer ; la carte répond sans redire le nom. Le champ s'ouvre en touchant le nom.

4. **Une ligne qui se touche se voit** : au téléphone, une action secondaire est une ligne pleine largeur avec un chevron ; les suites se rangent dans une seule surface (`GroupeLiens`).
5. **Fiche d'un élu** : photo de 64 px, crédit juste dessous, trois faits récents (cinq le 25/12), les suivants à un geste. La même règle pour tous.
6. **Cartes à partager** : la marque et l'adresse au pied à gauche, la source et sa date à droite. Le faux bouton du 25/11 est retiré : une image ne s'ouvre pas.

## Confirmé par le porteur (26/12/2026, 20 h 31)

- Décision du 16/12 assouplie : le budget apparaît dans la phrase d'ouverture de l'accueil, pas en bloc séparé. Accueil de Melun à 1 158 px en production (plafond 1 280).
- Trois faits au lieu de cinq sur la fiche d'un élu.
- Les refus ci-dessous sont définitifs.

## Ce qui a été demandé et n'est pas repris

- « avec une dette maîtrisée » : un jugement (invariant 3).
- « médiane Île-de-France » : la valeur est celle des communes de la même taille ; l'écran le dit.
- Fonds `#0A0A0A` et `#151515` : la palette en place (`#09090B`, `#18181B`) est à quelques unités et ses contrastes sont mesurés.

- Zone basse des cartes à 280 px : elle reste à 340 px, la zone que la réponse d'Instagram recouvre.
- « Adoptés », « En séance » pour les travaux du Sénat : ces catégories n'existent pas dans ses données.

## Conséquence

L'accueil passe de 1 325 à 1 018 px à 390 px de large ; au pire cas (360 px, alertes à choisir), 1 279 px pour un plafond de 1 280. Garde : `tests/lisibilite-web.mjs`.

## Complément du 27/12/2026 (porteur)

- **« Réduire le scrolling au max pour toutes les tâches »** : toute page modifiée doit être plus courte qu'avant au téléphone, ou dire pourquoi. Ce qui se replie garde son titre visible.
- **Manifeste, Nos refus, Neutralité 2027** (`ui/engagements.tsx`) : une phrase en 34 px (hors échelle, pour ces trois pages seulement), puis des cartes numérotées qui se déplient. Aucun principe ni refus retiré ; la page sans JavaScript écrit tout. À 390 px : 2 298 → 1 107, 1 423 → 1 412 (avec trois refus de plus) et 1 947 → 1 737 px.
- **Cercles du logo** : les rayons se calculent d'après la hauteur des libellés ; garde `tests/hub-cercles-web.mjs`.
- **Titres** (refus 13) : jamais coupés sans « Lire tout ». Un lien vers la fiche ne suffit plus. Gardes : `troncature-partout-web.mjs` (390, 1 024 et 1 440 px) et `titres-entiers.test.mjs`.
- **Refus 11 et 12** : pas de couleur de parti sur un vote, un résultat ou une carte ; rien n'est vendu aux collectivités documentées (`docs/charte-de-refus.md`).
- **Volets** (`ui/volet.tsx`, 27/12) : au téléphone, les sections d'une page longue se replient, la première ouverte ; sur ordinateur rien ne change. Hauteurs à 390 px : Hub 3 049 → 1 450, participation depuis 1965 7 053 → 1 389, vote 3 657 → 1 459, sources 3 178 → 1 173, confidentialité 2 749 → 844, journal 2 895 → 1 519. Plafonds dans `hauteurs-web.mjs`.
