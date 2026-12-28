---

kanban-plugin: basic

---

## Idées

- [ ] Janvier 2027 : une photo par élu, au lieu d'un fichier par département (environ 257 Ko chargés pour rien, chiffre du porteur). Touche le format publié (`photos-elus/{dep}.json`), la collecte et la lecture hors ligne : écarté avant le gel du 30/12/2026.
- [ ] Janvier 2027 : les 571 élus régionaux et départementaux écrits au masculin ou en « (e) » (chiffre du porteur). La source ne donne pas l'accord et Repère ne le devine pas : demande écrite aux régions et départements.
- [ ] Janvier 2027 : pilules d'année du graphique du budget. Vérifié le 28/12/2026 : rien n'est cassé, chaque colonne écrit déjà son année et son montant, sans rien à toucher.
- [ ] Janvier 2027 : fiches de député et de sénateur au-dessus de 1,2 écran au téléphone (2,1 et 2,2 le 28/12/2026). Y arriver demande de replier les votes ou les travaux, le contenu même de la fiche.
- [ ] [#159 — CI : la file « epreuve » annule les épreuves en attente](https://github.com/Repere0/Repere-Citoyen/issues/159)
- [ ] [#160 — Projets aidés : limite ou pagination au-delà d'environ 300 projets par commune](https://github.com/Repere0/Repere-Citoyen/issues/160) (mesuré le 22/12/2026 : 121 au plus, rien à faire)
- [ ] Assistant documentaire avec IA (RAG strict) : refusé pour l'instant (invariants 1 et 2, coût), recherche par mots-clés à la place. (docs/V1.3-ROADMAP.md)
- [ ] Fiche commune : bouton « Télécharger les données de cette commune » (JSON). Plus tard, sans rouvrir #76 (porteur, 24/12/2026).
- [ ] Changer de cadre web (Expo et React Native Web : environ deux tiers des 440 Ko de JavaScript du premier chargement). Long terme, pas maintenant (porteur, 23/12/2026).
- [ ] Carte interactive de l'Île-de-France (aujourd'hui : blocs par département)

## Spec en cours

- [ ] Lot 1 V2 : décision publique, briefing de la semaine, Insee, recherche documentaire
- [ ] Délibérations des collectivités d'Île-de-France (portails ouverts, schéma SCDL) — voir docs/DATA-CATALOG.md

## En dev

- [ ] Cockpit Obsidian : testeurs, sources, roadmap (branche feat/obsidian-cockpit)

## En review

- [ ] Suite de [#164 — votes de l'Assemblée](https://github.com/Repere0/Repere-Citoyen/pull/164) : fixture de 577 sièges pour l'en-tête Assemblée.
- [ ] Questions écrites des députés — PR #99
- [ ] Bloc Île-de-France premium sur PC — PR #100
- [ ] Partage du lien sur X et LinkedIn — PR #101

## Fusionné

- [x] Filtres Sénat mobile : 180 px avant la première carte ([PR #168](https://github.com/Repere0/Repere-Citoyen/pull/168))
- [x] Méga-patch v3 : calendrier mobile, tableau de bord PC — PR #97
- [x] Colonne « Qui décide » élargie sur PC — PR #98

%% kanban:settings
```
{"kanban-plugin":"basic"}
```
%%
