---

kanban-plugin: basic

---

## Idées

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
