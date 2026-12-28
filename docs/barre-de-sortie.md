# Barre de sortie : cinq portes

26 décembre 2026 · **Une seule porte rouge : pas de sortie publique.** Seul le porteur coche et signe. Un agent peut remplir « Où on en est », jamais cocher.

Calendrier : janvier, les tests ; février, bêta publique sur le web si les cinq portes sont vertes. Ni App Store ni Play Store.

## 1. Les élus sont exacts

- [ ] **Chaque fiche est contrôlée, aucun faux message.**

Preuve : `node scripts/audit-matching.mjs` sans « fail » et chaque « ambiguous » vérifié à la main, le jour de la décision ; puis vingt fiches ouvertes à l'écran, dont dix hors de la commune choisie.

Où on en est : le 26/12/2026, sur les données en ligne, 922 fiches sur 922 « ok » (574 députés, 348 sénateurs). **Le script lit les données, pas l'écran** : les vingt fiches restent à ouvrir. Les maires et les autres élus locaux ne sont pas dans ce contrôle.

Signé : ____________ le ____________

## 2. Repère se lit sur de vrais appareils

- [ ] **Safari iPhone, VoiceOver, TalkBack : dix pages, zéro bloquant.**

Preuve : [`device-test-checklist.md`](device-test-checklist.md), entièrement remplie.

Où on en est : rien n'est fait. Seuls des contrôles automatiques existent, dans Chromium.

Signé : ____________ le ____________

## 3. Le cadre légal est en place

- [ ] **Mentions légales, confidentialité, éditeur identifié.**

Preuve : les deux pages relues par un juriste, et l'éditeur nommé.

Où on en est : les deux pages sont en ligne. **L'éditeur n'est pas nommé** : les mentions légales décrivent une personne physique non professionnelle, qui a donné son identité à l'hébergeur. L'association est en cours de création. Restent aussi à relire par un juriste : le onzième refus de la charte, les ADR 0036 et 0038, le modèle de convention.

Signé : ____________ le ____________

## 4. Une erreur se corrige

- [ ] **Responsable nommé, procédure de 48 heures publiée, journal tenu.**

Preuve : un signalement d'essai, envoyé par une personne extérieure, traité de bout en bout en moins de 48 heures et inscrit au journal.

Où on en est : la procédure (`/correction`) et le journal (`/incidents`, huit entrées, dont la fiche des députés et le quiz) sont en ligne. Le responsable est l'éditeur. Manquent l'adresse dédiée ([`gouvernance/responsable-corrections.md`](gouvernance/responsable-corrections.md)) et l'essai réel.

Signé : ____________ le ____________

## 5. Les gens comprennent

- [ ] **Cinq personnes, cinq tâches : au moins quatre réussissent tout, en moins de 60 secondes, sans aide.**

Preuve : [`test-protocol.md`](test-protocol.md) et ses cinq feuilles.

Où on en est : aucun test mené.

Signé : ____________ le ____________

## Règles

- Une porte signée **se rouvre** si ce qu'elle garde change : une fusion qui touche les élus rouvre la 1, une nouvelle navigation rouvre la 2 et la 5.
- Une porte n'est jamais « presque verte ». Ce qui manque est écrit au-dessus.
- Abaisser un seuil est une décision du porteur, écrite et datée ici, avant le test et jamais après.
