---

kanban-plugin: basic

---

## À suivre — 16 décembre 2026

- [ ] [#159 — CI : la file « epreuve » annule les épreuves en attente](https://github.com/Repere0/Repere-Citoyen/issues/159)
- [ ] [#160 — Projets aidés : limite ou pagination au-delà d'environ 300 projets par commune](https://github.com/Repere0/Repere-Citoyen/issues/160)
- [ ] Suite de [#164 — votes de l'Assemblée](https://github.com/Repere0/Repere-Citoyen/pull/164) : fixture de 577 sièges pour l'en-tête Assemblée.
- [ ] Filtres Sénat mobile : [PR #168 en revue](https://github.com/Repere0/Repere-Citoyen/pull/168), environ 520 px avant la première carte dans le constat initial.
- [ ] Vérifier le signalement des trois tests web (`poids-web.mjs`, `pwa-web.mjs`, `webkit-iphone-web.mjs`). Un run CI récent sur `feat/anti-troncature` les a exécutés sans échec ; un run de référence sur `main` est en cours. Aucun skip ni seuil n'a été changé.

## Idées

- [ ] Assistant documentaire avec IA (RAG strict) : refusé pour l'instant (invariants 1 et 2, coût), recherche par mots-clés à la place. (docs/V1.3-ROADMAP.md)
- [ ] Carte interactive de l'Île-de-France (aujourd'hui : blocs par département)

## Spec en cours

- [ ] Lot 1 V2 : décision publique, briefing de la semaine, Insee, recherche documentaire
- [ ] Délibérations des collectivités d'Île-de-France (portails ouverts, schéma SCDL) — voir docs/DATA-CATALOG.md

## En dev

- [ ] Cockpit Obsidian : testeurs, sources, roadmap (branche feat/obsidian-cockpit)

## En review

- [ ] Questions écrites des députés — PR #99
- [ ] Bloc Île-de-France premium sur PC — PR #100
- [ ] Partage du lien sur X et LinkedIn — PR #101

## Fusionné

- [x] Méga-patch v3 : calendrier mobile, tableau de bord PC — PR #97
- [x] Colonne « Qui décide » élargie sur PC — PR #98

%% kanban:settings
```
{"kanban-plugin":"basic"}
```
%%
