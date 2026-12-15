# Audit V11 — refonte parlementaire et interconnexion (Phase 0)

15/12/2026, 23 h 50. Dépôt `Repere0/repere-citoyen`, `main` à `bb95fe1` (« Coffre Obsidian : synchro du 15/12/2026 »).
Audit **sur le code et la documentation du dépôt**. Aucune ligne de code modifiée.

## Ce que cet audit n'a pas pu vérifier (à lire d'abord)

- **Les données publiées** : le conteneur ne joint pas `repereapp.netlify.app` (proxy, HTTP 403), ni les sources
  françaises. Les volumes, champs réels et taux de remplissage ci-dessous viennent des commentaires des scripts
  (mesures écrites par les sessions précédentes sur le runner), **pas d'une mesure de ce soir**.
- **Les écrans réels** : pas d'aperçu lancé (pas de copie locale des données). L'audit UX lit les composants et les
  liens de navigation ; il ne remplace pas des captures. Les captures avant/après se feront en Phase 2 (Claude in Chrome
  sur `repere-enq.pages.dev`).
- **Le modèle** : je ne peux pas changer de modèle en cours de session (Sonnet/Haiku). Je l'indique tâche par tâche
  comme demandé, mais tout est exécuté par le même modèle, sauf délégation explicite à un sous-agent.
- **Les skills** : `modifier-repere` et `prouver-une-garde` existent dans `.claude/skills/`. Les skills
  « analyse-institutionnelle » et « refactoring » demandées n'existent pas dans cette session ; `dataviz`,
  `design:accessibility-review`, `ux-ui-audit`, `engineering:testing-strategy` existent et serviront aux phases 2 à 4.

## État du dépôt

| Élément | État |
|---|---|
| Branche | `main`, `bb95fe1`, propre |
| PR ouvertes récentes (V10.1, du jour) | #145 comparaison par strate, #146 cascade du budget, #147 « X députés ont voté » (ADR 0024 **non appliquée**), #148 Qui décide en accordéon |
| PR ouvertes anciennes (#76 à #124) | 10 PR, hors périmètre du sprint (consigne) ; #84 Dependabot |
| Issue ouverte | #3, état de la collecte quotidienne |
| Dernière fusion | #144 (15/12) |

**Conflit à trancher avant tout code V11** : quatre PR V10.1 sont ouvertes sur les mêmes écrans que V11 (votes, Qui
décide, finances). Les fusionner ou les geler d'abord, sinon chaque PR V11 partira en conflit.

## 1. Diagnostic général

Repère a déjà une bonne partie de la chaîne **Assemblée nationale** : députés, circonscriptions, tous les scrutins
publics de la 17e législature (index + positions nominatives par lots), questions écrites et QAG avec texte de la
réponse, agenda des séances. La **provenance** est soignée et les invariants sont gardés par le code.

Le manque n'est pas la donnée AN, c'est **l'interconnexion** et **le Sénat** :

1. Les objets existent mais **ne se renvoient pas les uns aux autres** : un scrutin ne mène pas à la fiche d'un député,
   la fiche député ne montre que les scrutins solennels alors que les positions sur tous les scrutins publics sont
   collectées, la recherche envoie les élus vers une autre fiche (`annuaire-fiche`) que celle de Qui décide (`elu`).
2. **Le Sénat n'existe qu'à moitié** : une liste de sénateurs (nom, groupe, commission, lien officiel) et l'agenda iCal.
   Ni fiche, ni votes, ni questions, ni rattachement à la commune.
3. **Rapports, réunions/auditions, amendements** : absents de l'application. Les amendements AN ont un script de lecture
   (`collecte-amendements.mjs`), mesuré par un workflow, **jamais branché sur la collecte quotidienne ni sur l'écran**.
4. **Aucune taxonomie thématique** sur la donnée parlementaire : `core/themes.js` range par mots-clés du titre, et le
   dit. La rubrique officielle des questions (`indexationAN.rubrique`) est collectée mais pas exploitée.

En une phrase : **la V11 est d'abord un chantier de liens et de Sénat, pas de nouvelles pages.**

## 2. Cartographie fonctionnelle

| Section | Existe ? | Données | Problèmes UX | Interconnexions | Priorité |
|---|---|---|---|---|---|
| Députés | Oui (`elu.tsx`, `annuaire-fiche.tsx`, `elus.tsx`) | AMO30 (acteurs, mandats, organes), quotidien | **Deux fiches** pour un même député selon l'entrée (Qui décide → `elu`, recherche → `annuaire-fiche`) ; votes limités aux solennels | Commune → circo → député : **oui** (`choix-circonscription.tsx` gère les communes partagées). Député → questions écrites : oui (15/12, accordéon). Député → amendements, QAG : non | **P0** |
| Sénateurs | Partiel (`ui/senat.tsx`, écran Parlement) | `api-senat/senateurs.json` : nom, groupe, siège, commission, lien | Pas de fiche ; « pas encore dans l'annuaire » écrit dans `elus.tsx` ; initiales sans photo | Commune → sénateurs du département : **non**. Aucun lien vers votes, questions | **P0** |
| Votes (scrutins) | Oui (`scrutins.tsx` 743 l., `vote.tsx`) | Scrutins publics AN, tous, positions nominatives par lots de 64 | Écran le plus lourd du code ; amendement : « la collecte ne reprend pas le texte » | Vote → fiche : **oui depuis `vote.tsx`**, **non depuis `scrutins.tsx`**. Scrutin → dossier législatif : partiel (`dr`) | **P0** |
| Questions | Oui (écrites + QAG, dans `scrutins.tsx` et fiche député) | AN : numéro, date, auteur (PA…), ministère, rubrique, analyse, texte | Pas de page « question » propre : la question vit dans l'écran des scrutins | Question → auteur : oui par identifiant. Question → autres questions même rubrique : non | **P1** |
| Réponses | Oui, à l'intérieur de la question | `reponse`, `reponsePublieeLe` | Question et réponse non séparées visuellement comme deux actes (demande / réponse du ministère) | Réponse → ministère : texte seulement | **P1** |
| Rapports | **Non** | Aucune collecte | — | — | P2 (source à qualifier) |
| Réunions / auditions | Partiel | AN : séances plénières seulement (5 585 réunions de commission **écartées volontairement**, mesuré le 23/09) ; Sénat : iCal (commissions incluses), licence « à vérifier » | Une réunion est une ligne de calendrier, sans participants ni documents | Aucune | **P1** (Sénat d'abord) |
| Calendrier | Oui (`a-venir.tsx`) | Agenda AN + iCal Sénat + événements validés | — | Vers scrutins, procédure, dictionnaire | P2 |
| Recherche | Oui (`recherche.tsx`) | Pages, communes, élus, scrutins, projets, délibérations, questions écrites, QAG | Groupée par type avec compteur : **déjà la bonne forme**. Manquent sénateurs, amendements, thèmes, filtres pro | Élu → mauvaise fiche (`annuaire-fiche`) | **P1** |
| Territoires | Oui (Chez vous, Qui décide, Paris arrondissements) | Découpage IDF, RNE, OFGL, Insee | — | Commune → député : oui ; commune → sénateurs : non | P1 |
| Amendements | **Non à l'écran** | Script prêt (`collecte-amendements.mjs` : par département, total + récents, sort écrit) ; **pas dans la collecte quotidienne** | — | Prévu : député → ses amendements | **P1** |

## 3. Qualité des données

Classes : 1 fiable · 2 incomplet · 3 difficile · 4 absent · 5 fiabilité non établie.

| Famille | Source | Identifiant | Exploité | Manquant | Fréquence | Licence | Classe |
|---|---|---|---|---|---|---|---|
| Députés | AN AMO30 | `PA…` (acteurRef) | nom, groupe, circo, mandats | — | quotidienne | Licence ouverte | **1** |
| Circonscriptions | Min. Intérieur (communes/cantons 2010, bureaux de vote) | code circo | commune → circo(s) | — | figée | Licence ouverte | **1** |
| Scrutins AN | AN Scrutins | n° de scrutin, `dr` | catalogue + positions nominatives | texte de l'amendement voté | quotidienne | Licence ouverte | **1** (fiche : 2, seuls les solennels y sont montrés) |
| Questions écrites AN | AN | n° + `PA…` | analyse, rubrique, ministère, texte, réponse | — | quotidienne | Licence ouverte | **5** : adresse de la 17e « déduite du modèle », première collecte le 10/12 ; à confirmer dans `data/journal_collecte.json` |
| QAG | AN | n° + `PA…` | idem | — | quotidienne | Licence ouverte | **1** |
| Amendements AN | AN Amendements | uid, texte | script prêt, non publié | publication | — | Licence ouverte | **2** |
| Dossiers législatifs | AN | `dr` | exposé des motifs (PDF) pour les résumés | lien systématique scrutin ↔ dossier | quotidienne | Licence ouverte | **5** (`textes-officiels.mjs` : « non vérifié sur l'archive réelle ») |
| Agenda AN | AN | uid réunion | séances plénières | commissions, auditions (écartées) | quotidienne | Licence ouverte | **2** |
| Sénateurs | **Deux sources différentes** : `collecte.py` télécharge `ODSEN_GENERAL.csv`, `collecte-senat.mjs` lit `api-senat/senateurs.json` | matricule | nom, groupe, siège, commission | département d'élection exploité ? photo libre | quotidienne | « version à vérifier » | **5** — incohérence documentaire à lever (`DATA-CATALOG.md` ne cite que l'ODSEN) |
| Agenda Sénat | senat.fr iCal | UID iCal | titre, date, catégorie | participants, documents | quotidienne | **à vérifier** | **5** |
| Votes Sénat, questions Sénat, rapports, comptes rendus | — | — | — | tout | — | — | **4** |
| Thèmes | `core/themes.js` (mots-clés de titre) | — | rangement approximatif, annoncé | taxonomie, rubriques officielles | — | — | **3** |

Doublons constatés : deux chemins de sénateurs (ci-dessus) ; deux fiches élus (UX). Aucun doublon de donnée AN relevé
dans le code.

## 4. Audit UX (code, pas captures)

- **Fiche député** : bonne hiérarchie (identité → votes → questions → mandat → provenance). Mais la **barre
  pour/contre/abstention des derniers votes** et la ligne « N pour, N contre, N abstentions » sont un agrégat par
  personne. Ce n'est pas un score, c'est annoncé comme calcul, mais c'est exactement la pente « tableau de
  performance » que le brief V11 exclut. **À trancher par le porteur** (D3 ci-dessous).
- **Parcours 2 (vote → fiche)** cassé depuis `scrutins.tsx` : on voit la position d'un député sans pouvoir ouvrir sa
  fiche.
- **Fiches doubles** : un citoyen qui cherche « Dupont » n'arrive pas sur la même fiche que celui qui passe par sa
  commune. Source de confusion et de divergence de contenu.
- **Questions** : lues à l'intérieur de l'écran des scrutins ; pas d'adresse propre, donc pas de lien à citer pour un
  journaliste (indicateur 8, « référence en moins d'une minute »).
- **Sénat** : le lecteur voit des sénateurs mais ne peut pas savoir lesquels sont les siens.
- **Web professionnel** : le PC est « validé et gelé » (porteur, 10/12). Toute vue deux-panneaux V11 (compréhension +
  document original) touche ce gel : **décision nécessaire** (D5).

## 5. Problèmes classés

**P0 — confiance et parcours de base**
1. Fiche élu unique (fusionner `annuaire-fiche` et `elu` pour les parlementaires, ou faire pointer la recherche sur `elu`).
2. Scrutin → position individuelle → fiche député depuis `scrutins.tsx`.
3. Sénateurs : rattachement commune → département → sénateurs, fiche minimale (identité, groupe, commission, lien).
4. Lever l'incohérence des deux sources Sénat et la licence de l'iCal Sénat.
5. Décider du sort des PR V10.1 ouvertes (#145 à #148) avant de toucher les mêmes écrans.

**P1 — compréhension**
6. Page propre pour une question (question / réponse en deux blocs datés, adresse citable).
7. Fiche député : tous les votes publics, pas seulement les solennels (avec la distinction solennel / ordinaire écrite).
8. Amendements : brancher la collecte quotidienne puis la fiche (dépôt ≠ adoption, sort écrit par amendement).
9. Thèmes : utiliser la **rubrique officielle** des questions comme premier niveau (niveau de relation « official »),
   les mots-clés restant « thematic ».
10. Recherche : ajouter sénateurs et amendements ; résultats élus vers la fiche unique.

**P2 — profondeur**
11. Questions écrites et votes du Sénat (source à qualifier : data.senat.fr, licence à vérifier).
12. Réunions de commission AN (5 585 écartées en septembre : à rouvrir avec un filtre par commission).
13. Rapports parlementaires (source et format à qualifier ; le cas « rapport volumineux » de la Phase 3 en dépend).

## 6. Ce qui existe vs ce qui manque

| Existe et sert tel quel | Existe, à relier | Manque |
|---|---|---|
| Commune → circo → député ; provenance (`source.js`, `PourquoiJeVois`) ; recherche groupée ; positions nominatives AN ; questions + réponses AN | Questions ↔ rubrique ; scrutins ↔ fiches ; amendements (script) ; agenda Sénat ; deux fiches élus | Sénat (fiche, votes, questions) ; rapports ; réunions/auditions détaillées ; taxonomie ; adresse propre par document |

## 7. Limites techniques

- Pas de serveur (invariant 1) : la recherche transverse reste un index statique par lots ; « tout retrouver » est
  impossible et devra être écrit à l'écran.
- Invariant 2 : un index par personne interdit dans l'adresse ; tout nouvel index (amendements, questions Sénat) se
  découpe par département ou se charge entier.
- Le conteneur ne joint ni les sources ni la donnée publiée : chaque nouvelle source se mesure sur le runner
  (workflow de mesure, comme `mesure-amendements.yml`).
- `.github/workflows/` est protégé en écriture contre les outils distants : un nouveau workflow demande une copie à la
  main.

## 8. Points du brief V11 qui heurtent une règle existante (à trancher avant la Phase 1)

| # | Point du brief | Règle existante | Proposition |
|---|---|---|---|
| D1 | « Zéro IA génératrice de contenu affiché » | Résumés « En clair » Mistral, validés un par un par le porteur (26/11) | Garder Mistral **uniquement** pour les résumés déjà validés, ou tout retirer. Les titres simplifiés et niveaux 1 des documents V11 : extractifs (`resume-extractif.js`) ou manuels, jamais générés. |
| D2 | Niveau de relation « verified (vérifiée humainement) » | Un seul développeur, aucune relecture humaine prévue | V11 n'utilise que **official** et **thematic** ; « verified » reste au modèle, vide, tant qu'il n'y a pas de relecteur. |
| D3 | « Fiches élus ≠ tableau de performance » | Barre pour/contre/abstention des derniers votes sur la fiche (12/11) | Retirer la barre et le décompte ; garder la liste des votes, chacun écrit. |
| D4 | Fusionner seul les PR à CI verte | « Aucune fusion sur `main` sans captures avant/après validées par lui » (10/12) ; CLAUDE.md : jamais sans accord | Le brief V11 vaut accord **pour ce sprint**, captures jointes à chaque PR, sauf PR qui touche un invariant ou un choix éditorial. À confirmer. |
| D5 | Web : deux espaces, navigation transverse | Version PC « validée et gelée » (10/12) | Dégeler le PC pour les seules pages documentaires V11 (question, scrutin, fiche). |
| D6 | « Une semaine en autonomie continue » | Une session ne tourne que pendant un échange | Je travaille à chaque message ; une tâche planifiée peut relancer la suite. Le découpage en jours devient un découpage en lots. |

## Skills invoqués

- `modifier-repere` : non invoqué — Phase 0 ne modifie ni code ni données (seul ce document est ajouté).
- `prouver-une-garde` : sans objet (aucune garde écrite).
- Lecture faite par le modèle de la session ; pas de délégation.

## Décisions du porteur (15/12/2026, 23 h 46)

| # | Décision |
|---|---|
| D1 | Résumés « En clair » déjà validés : gardés. Nouveaux documents V11 : titres simplifiés par règle, résumés écrits à la main ou extraits structurés. Aucun contenu IA affiché sans validation humaine. |
| D2 | Deux niveaux de relation : `official` et `thematic` ; `verified` abandonné. Toute relation `thematic` porte une justification (ex. « correspondance de mots-clés », « source secondaire »). |
| D3 | Barre et décompte pour/contre/abstention retirés de la fiche élu ; la liste des votes, position écrite par vote, reste. |
| D4 | Fusion permise pour ce sprint si CI verte + captures web et mobile dans la PR. Validation explicite du porteur si la PR touche un invariant, un choix éditorial ou un ADR. Silence de 24 h + CI verte + captures = acceptation tacite. |
| D5 | Version PC dégelée pour les seules pages documentaires V11 : question, scrutin, fiche élu, rapport, réunion. |
| D6 | Phase par phase, validation entre chaque. Cible : semaine 1 Phase 1, semaine 2 Phases 2-3, semaine 3 Phases 4-5. Tâches planifiées : doc et audit seulement. |

Ajouts à la Phase 2 (P0) : fiche élu unique (`elu` / `annuaire-fiche`), lien scrutin → député, tous les votes publics sur la fiche député.
