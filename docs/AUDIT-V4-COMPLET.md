# Audit V4 — Phase 0 : audit de référence de Repère

Rédigé le 15/12/2026 par Claude, sur `main` = `3f2407d` (voir `docs/AUDIT-V4-ETAT-INITIAL.md`).
**Aucune ligne de code n'a été modifiée.** Ce document est un état des lieux, pas une autorisation de développer.

---

## Comment lire ce rapport

Chaque constat porte un **niveau de preuve** :

- **V — vérifié** : mesuré ou testé directement, avec la méthode et la preuve.
- **É — échantillonné** : vérifié sur un échantillon (sa taille est donnée).
- **I — inconnu** : non vérifié. Reste à investiguer.

Pour l'UX (addendum H), une recommandation est classée : **observé** (mesuré), **probable** (analyse, sans test
utilisateur) ou **hypothèse** (bénéfice à démontrer). **Aucun test avec de vrais utilisateurs n'a été fait.**
Les « parcours » de la section 0.5 sont des parcours **théoriques**, rejoués par un robot.

### La limite la plus importante de cet audit

Le conteneur cloud **ne joint pas la production** (`repere-enq.pages.dev` et `repereapp.netlify.app` : HTTP 000,
vérifié le 15/12). Il ne joint pas non plus les sources françaises.

Les mesures d'écran ont donc été faites sur une **construction locale** de `main`. Elle contient les données
figées dans `app_repere_v18_20.html` (mises à jour chaque matin par le robot). **Il lui manque** les fichiers que
seul le runner GitHub télécharge : agenda de l'Assemblée et du Sénat, délibérations, scrutins solennels et détail
des scrutins, codes postaux, élus locaux du RNE, Insee.

Conséquences :

- La **mise en page** et le **code** mesurés sont bien ceux de `main`.
- Les écrans qui dépendent des fichiers manquants (calendrier, délibérations, recherche de scrutins, code postal)
  paraissent **plus vides qu'en production**. Je ne conclus rien sur ces écrans à partir de la version locale.
- Pour la donnée publiée, j'ai lu le **journal de la collecte du 14/12** (run `49209152081`). C'est une source
  reproductible : `gh run view 49209152081 --log`.

**Pour lever cette limite** : soit ouvrir l'accès réseau du conteneur à `repere-enq.pages.dev`, soit refaire les
mesures 0.1 sur la production depuis le PC du porteur, avec les scripts décrits en annexe A.

### Environnement de mesure

| Élément | Valeur |
|---|---|
| Machine | conteneur Linux, 2 cœurs |
| Node | 22.23 ; pnpm 9 ; npm ci dans `mono/apps/mobile` |
| Navigateur | Chromium 1243 sans tête. Playwright 1.56 attend la version 1194 : liens symboliques dans `/tmp/pw`. **Aucun `playwright install`.** |
| Construction | `node scripts/extract-html.js ../app_repere_v18_20.html ./data`, `pnpm build`, `node apps/mobile/scripts/build-web.mjs` |
| Service | `node scripts/serveur-statique.mjs apps/mobile/dist 8811` |
| Commune de test | Melun (77288) ; Cachan (94016) pour les délibérations |
| Scripts de mesure | hors dépôt (`/tmp/audit/*.mjs`), décrits en annexe A |

---

## 0.11 — Synthèse pour le fondateur (à lire en premier)

### 1. Dans quel état réel est Repère ?

Repère est un **prototype avancé et sérieux**, pas encore un produit qui tient sa promesse centrale.

La partie **« qui décide »** (maire, intercommunalité, député, sénateurs, groupes) et la partie
**« combien »** (budget par habitant) reposent sur de vraies sources officielles. Elles sont relevées chaque
jour, avec leur date, et la chaîne de contrôle est solide.

La partie **« qu'a décidé ma commune »** est presque vide : **10 communes sur 1 266** ont des délibérations, soit
moins de 1 %. Et la recherche de l'application **ne cherche pas dans les décisions**. Le test central du
prompt (*« Qu'a décidé ma commune pour les écoles ? »*) **échoue aujourd'hui** : l'application ne peut pas
répondre, et elle le dit honnêtement au lieu d'inventer.

### 2. Cinq forces

1. **Chaîne de confiance des données parlementaires** : 3 scrutins sur 3 relus correspondent exactement au site
   de l'Assemblée (V, échantillon de 3).
2. **Honnêteté du vide** : quand une donnée manque, l'application le dit (« le relevé de l'Assemblée ne porte pas
   de position »), au lieu d'afficher un zéro. Vérifié dans le code et à l'écran.
3. **Vie privée réelle** : aucune requête vers un tiers, aucune police externe, une politique de sécurité du
   navigateur (CSP) qui interdit toute connexion hors du site (`connect-src 'self'`). Vérifié dans le code de
   construction et pendant la navigation.
4. **Collecte quotidienne robuste** : 28 passages sur 30 réussis du 28/11 au 14/12 (API `actions/workflows/collecte.yml/runs`). Les pannes de source sont dites,
   pas cachées (ex. : relevé du Sénat de la veille, publié avec sa date).
5. **Discipline de méthode** : invariants écrits, 521 tests, contrôles d'empreintes des fichiers publiés,
   CodeQL et recherche de secrets au vert.

### 3. Dix risques ou problèmes, du plus grave au moins grave

| # | Problème | Conséquence pour le citoyen | Preuve |
|---|---|---|---|
| R1 | Délibérations : 10 communes sur 1 266 | « Qu'a décidé ma commune ? » sans réponse pour 99 % des habitants | V, journal du 14/12 |
| R2 | La recherche ignore les décisions, les budgets et les questions écrites | Taper « école » donne 8 communes dont le nom contient « École » | V, capture `recherche-_cole-390.png` |
| R3 | Deux populations différentes sur le même écran de Melun | Le lecteur peut refaire la division et trouver un autre « par habitant » | V, données + calcul |
| R4 | Fil éditorial figé : 8 faits validés, tous entre le 20/07 et le 14/08 ; résumés « En clair » : 0 publié | La partie « comprendre » est absente de l'actualité récente | V, journal du 14/12 |
| R5 | Accueil du téléphone : 3,2 écrans (PR #120 non fusionnée) | La réponse utile est loin sous le pli | V, 2 683 px à 390 × 844 |
| R6 | Photos inégales entre candidats à la présidentielle (21 sur 25) | Effet visuel d'inégalité entre candidats | V, journal du 14/12 |
| R7 | Registre des sources en retard sur la réalité (licences « à vérifier », Insee marqué « à intégrer » alors qu'il est publié) ; jeu Insee sous **ODbL** | Exposition juridique possible, non tranchée | V, `docs/obsidian/09-Sources` |
| R8 | Un test d'interface instable peut bloquer la publication de toutes les données (11/12) ; le correctif #121 n'est pas fusionné | Un matin sans mise à jour, pour une raison sans lien avec les données | V, run `48726598381` |
| R9 | Onglets du bas : le nom lu par un lecteur d'écran contient deux caractères d'icône | Annonce parasite possible sur VoiceOver | V (nom calculé) ; effet réel sur VoiceOver : I |
| R10 | Le workflow « Mobile » ne tourne pas sur `main` ; Safari/WebKit n'est testé qu'en CI | Une régression peut arriver sur `main` sans que le banc mobile la voie | V, fichier `mobile.yml` |

### 4. Ce qui est réellement accessible et fiable aujourd'hui

| Information | Fiable ? | Couverture IDF |
|---|---|---|
| Maire de la commune | oui (RNE, table du 20/11) | 1 265 communes ; Villecresnes manque à la source |
| Député et son groupe | oui (AN) | 574 députés, tous rattachés à un groupe |
| Votes du député | oui, mais **sur 10 scrutins solennels** seulement dans la fiche | 12 scrutins retenus du 21/07 au 11/12 |
| Budget de la commune | oui (OFGL, source du 29/07/2026), exercices 2021, 2024, 2025 | 1 258 communes sur 1 262 ont 2025 (données locales) |
| Délibérations | oui là où elles existent | 10 communes |
| Calendrier parlementaire | oui (AN 33 séances, Sénat 67 événements) | national |
| Sénateurs d'IDF | oui | 53 |
| Questions écrites | collectées (20 364) | pas reliées à la fiche du député |

### 5. Questions citoyennes sans réponse aujourd'hui

- Qu'a décidé ma commune (hors 10 communes) ?
- Que fait concrètement mon maire (au-delà de son nom) ?
- Quelles décisions sont en préparation dans ma commune ?
- Combien ma commune dépense pour les écoles ? (L'OFGL donne des totaux, pas une ventilation par fonction.)
- Qu'a voté mon conseil départemental ou régional ?

### 6. Principaux obstacles à la compréhension

- Le vocabulaire administratif reste visible tôt : « EPCI », « conseil communautaire », « scrutin public solennel ».
- Deux chiffres de population sans explication (R3).
- Le citoyen doit savoir **où** chercher : la recherche ne relie pas une question (« école ») à une décision.

### 7. À corriger avant une bêta publique (au-delà des 10 testeurs fictifs)

1. R3 (deux populations) : une seule population par écran, ou une phrase qui explique la différence.
2. R7 (licences) : trancher l'ODbL et compléter les licences « à vérifier ».
3. R8 (#121) : qu'un test d'interface ne bloque plus la publication des données.
4. R5 (#120) : accueil du téléphone en deux écrans.
5. Vérifier R9 sur un vrai iPhone avec VoiceOver.

### 8. Améliorations UX de plus grande valeur

1. Une recherche qui répond à une **question** (« école », « piscine », « budget ») en renvoyant vers ce qui existe :
   délibérations, budget, compétence, ou une phrase vraie « pas de donnée publiée pour votre commune ».
2. Une fiche « **qui est compétent ?** » : pour l'école, la commune (maternelle et élémentaire), le département
   (collège), la région (lycée). C'est le chaînon « Relier » de la vision.
3. Raccourcir l'accueil (#120).

### 9. À reporter ou abandonner

- **Reporter** les nouveautés de forme (partage, mascotte, polissage desktop) tant que R1 et R2 ne bougent pas.
- **Reporter** le comparateur de programmes (déjà fait, V2).
- **Proposé à l'abandon** : l'objectif « un seul écran pour tout » sur le téléphone, au profit de « la réponse en
  premier ». Décision du porteur.

### 10. Les trois décisions stratégiques à prendre

1. **Délibérations** : rester sur les seuls portails ouverts (ADR 0005, couverture < 1 %), ou ouvrir un autre
   canal (demande aux communes, partenariat, saisie manuelle encadrée). Sans cela, « qu'a décidé ma commune » reste
   une promesse non tenue.
2. **Positionnement de la bêta** : présenter Repère comme « qui décide et combien » (ce qu'il sait faire) plutôt
   que « ce qui se passe chez vous » (ce qu'il ne sait pas encore faire partout).
3. **Licences** : faire relire les licences (ODbL Insee, délibérations « à vérifier ») avant toute diffusion large.

### Feuille de route conditionnelle (proposition, non exécutée)

| Étape | Contenu | Condition pour passer à la suivante |
|---|---|---|
| A — avant bêta publique | R3, R7, R8 (#121), R5 (#120), VoiceOver réel | décisions du porteur sur R7 ; tests verts |
| B — « Relier » | table des compétences visible (école, transport, voirie…), recherche par question | spec validée ; 5 testeurs réels réussissent le test « école » |
| C — « Trouver » | décision stratégique 1 sur les délibérations | couverture mesurée > seuil choisi par le porteur |
| D — « Comprendre » | relance du fil éditorial et des résumés validés | un processus de relecture tenable par une personne |

---

## 0.1 — Audit UX/UI mobile

**Plateforme mesurée : React Native Web** (export Expo de `mono/apps/mobile`), dans Chromium. Les corrections
d'accessibilité du web passent par les attributs `aria-*` ; sur iOS et Android, par `accessibilityLabel`.
**Aucune mesure n'a été faite sur un iPhone ou un Android réel.**

### Hauteur de l'accueil (390 × 844)

| Écran | Hauteur | Écrans | Niveau |
|---|---|---|---|
| Accueil `/` (tableau de bord) | **2 683 px** | **3,18** | V |
| Commune `/chez-vous` | 2 041 px | 2,42 | V |
| Qui décide | 2 913 px | 3,45 | V |
| Finances | 1 523 px | 1,80 | V |
| Outils | 2 501 px | 2,96 | V |
| Calendrier, Scrutins | 881 et 844 px | — | **non significatif** (données absentes en local) |

Méthode : hauteur de défilement du plus grand conteneur qui défile (`MAIN`), après le choix de Melun. Capture
pleine page : `docs/audit-captures/tel-390x844_.png`. La PR #120 annonce 2 585 → 1 629 px ; elle n'est pas
fusionnée. L'écart avec mes 2 683 px vient sans doute des données du jour (I).

**Blocs de l'accueil, par hauteur** (V, même mesure) :

| Bloc | Hauteur |
|---|---|
| « Votre commune » (budget, jauge, détail) | 484 px |
| Dernières publications | 325 px |
| Raccourcis (Présidentielle, Parlement, Élus, Outils) | 268 px |
| Élection présidentielle (compte à rebours, « Comment voter ») | 202 px |
| Proposition d'alertes | 190 px |
| Commune retenue | 172 px |
| Thèmes (6 puces) | 168 px |
| Quiz | 128 px |
| En-tête, bonjour, recherche, pied | ≈ 450 px |

Le bloc budget répète en partie ce que dit l'écran Finances ; la proposition d'alertes et le quiz passent avant
les dernières publications. **Problème probable** : la réponse « ce qui se passe chez moi » arrive après
1 300 px environ.

### Très grand texte

- **Réglage réel de l'application** (Confort de lecture, « Texte de 26 points », le maximum) : accueil 3 151 px,
  commune 3 196 px, **aucun débordement horizontal** (largeur de page 390 px) (V). Capture
  `grand-texte-26-chez-vous-390.png`.
- **Réglage du système** (Dynamic Type d'iOS, `fontScale`) : **non testé**. Playwright ne reproduit pas le
  comportement natif : il faut un téléphone réel (I).

### Barre d'onglets et lecteur d'écran

- Web : un `tablist` et cinq `tab`, l'onglet actif porte `aria-selected="true"` (V).
- **Le nom accessible de chaque onglet commence par deux caractères d'icône** (U+F473, U+F1C7, U+F626, U+F1D6,
  U+F122), et aucun élément n'est marqué `aria-hidden` (V, `/tmp/audit/a11y.mjs`). VoiceOver peut les ignorer ou
  les annoncer : **non testé sur VoiceOver réel** (I).
- Natif : `(onglets)/_layout.tsx` ne pose pas de `tabBarAccessibilityLabel`. React Navigation prend alors le
  libellé, ce qui est en général correct (probable, I sur appareil).

### Bouton « Passer en mode clair » sur tablette

| Taille | Bouton visible ? | Menu « Options » |
|---|---|---|
| 768 × 1024, 820 × 1180 (portrait) | oui, 1 bouton | non |
| 1024 × 768, 1180 × 820, 1366 × 1024 | non | oui, le thème y est |

V, captures `tablette-*.png`. Le bouton n'est pas « caché » : au-delà de 1 024 px, il passe dans le menu
Options, comme le porteur l'a décidé le 10/12. Constat **déjà résolu**.

### Calendrier

**Non mesuré** : en local, l'agenda est vide (fichiers téléchargés par le runner seulement). En production, il
y a 33 séances de l'AN et 67 événements du Sénat (journal du 14/12). À mesurer sur la production (I).

### Défilements internes sur PC (1440 × 900)

Sept pages relevées. **Aucune carte ne défile à l'intérieur** (V). Une seule zone défile : la colonne principale
de « Outils » (780 px visibles pour 947 px). C'est la page, pas une carte : conforme à la règle du 10/12.

### Résultats de recherche en très grand texte

Reproduit : à 26 points, la recherche « école » fait 1 470 px, sans débordement horizontal (V). Capture
`grand-texte-26-recherche-ecole-390.png`. Le problème n'est pas la taille : c'est le **contenu** (R2).

---

## 0.2 — Audit de la donnée (quatre niveaux)

Définitions :
**éligible** = communes ou objets qui devraient avoir la donnée ;
**présent** = publiés par Repère ;
**exploitable** = lisible par l'application sans erreur ;
**récent** = dernière mise à jour de la source.
Date de référence : **collecte du 14/12/2026** (run `49209152081`). Méthode : lecture du journal, sauf mention.

| Source | Éligible | Présent | Exploitable | Récent | Niveau |
|---|---|---|---|---|---|
| Communes IDF (référentiel) | 1 266 (découpage Etalab 6.0.0) | 1 265 + 1 nommée manquante (Villecresnes) | 1 265 | paquet du 09/03/2026 | V |
| Maires (RNE) | 1 266 | 1 265 | 1 262 en local, tous avec maire | table modifiée le 20/11/2026 | V |
| Élus intercommunaux (RNE) | 1 266 | « 30 581 communes du relevé » (national) | **I en IDF** (861/1 262 en local ; la production complète avec le RNE) | 20/11/2026 | É |
| Députés | 574 sièges pourvus | 574 | 574 avec groupe | collecte quotidienne | V |
| Votes des députés | 10 420 scrutins publics | 106 solennels ; **10** dans la fiche du député | 3 319 pour, 816 contre, 448 abstentions sur 12 scrutins | 11/12/2026 | V |
| Questions écrites | — | 20 364 (13 102 avec réponse) | affichées dans Parlement, pas dans la fiche du député | quotidienne | V |
| Questions au Gouvernement | — | 1 960 | oui | quotidienne | V |
| Amendements | — | **non collectés** | — | — | V (absent) |
| Délibérations | 1 266 communes | **10** | 9 fichiers ; Cachan 251 décisions (811 rejetées, #122 non fusionnée) | variable ; Le Pré-Saint-Gervais s'arrête en 2021 | V |
| Résultats électoraux | — | **non publiés** (catalogue : à intégrer) | — | — | V |
| Subventions DGCL (« projets ») | — | 1 620 projets sur 780 communes | oui | 24/07/2026 | V |
| Budgets OFGL | 1 266 | 34 977 collectivités | 1 258/1 262 avec 2025 en local | source modifiée le 29/07/2026 | V |
| Insee (population, chômage au sens du recensement) | 1 266 | 1 265 | oui | recensement 2023 | V |
| Agenda AN / Sénat | — | 33 séances / 67 événements | Sénat : relevé de la veille réutilisé le 14/12, avec sa date | 14/12 / 13/12 | V |
| Fil éditorial (faits validés) | — | **8** | oui | du 20/07 au 14/08 | V |
| Résumés « En clair » (IA) | — | **0 publié, 0 brouillon** | — | — | V |
| Photos (Wikimedia) | 574 députés, 25 candidats | 507 députés, 46 maires, 21 candidats | oui, avec crédit | quotidienne | V |

**Incohérence de comptage** (V) : `CLAUDE.md` dit 1 264 communes, le découpage 1 266, la publication 1 265, et
l'écran local « 1 262 communes qui ont une fiche ». Une seule source de vérité est à choisir.

---

## 0.3 — Audit technique

| Question | Réponse | Niveau |
|---|---|---|
| `runtime.test.mjs` échoue-t-il ? | **En local seulement**, pour deux raisons d'environnement : (1) Playwright 1.56 cherche le Chromium 1194 absent du conteneur ; (2) une fois le navigateur relié, 8 contrôles du calendrier échouent faute de fichiers d'agenda (téléchargés par le runner). | V |
| Échoue-t-il sur `main` ? | **Non.** Il passe dans la collecte du 14/12 sur `main` (run `49209152081`, succès). | V |
| Tests WebKit | En CI seulement (`mobile.yml`, étape « Diagnostic Safari », sur les PR). Impossible dans le conteneur. | V |
| Le banc mobile tourne-t-il sur `main` ? | **Non** : `mobile.yml` ne se déclenche que sur les PR et à la main. | V |
| Couverture des tests | **Non mesurée** : aucun outil de couverture configuré (ni c8, ni `--experimental-test-coverage`). 521 tests dans `pnpm test` (519 réussis en local, 1 échec = `runtime.test.mjs`, raison d'environnement ci-dessus), 110 fichiers de test mobile. | V (absence) |
| `docs/SOURCES.md` existe-t-il ? | **Non.** Le registre existe ailleurs : `docs/DATA-CATALOG.md` → `docs/obsidian/09-Sources/` (31 fiches). | V |
| Licences listées ? | Oui, mais 14 fiches sur 31 disent « à vérifier » ou « celle du jeu, à vérifier » ; La Poste et le plan de l'hémicycle y sont « à vérifier » alors que le journal de collecte lit « Licence Ouverte 2.0 ». | V |

---

## 0.4 — Tableau récapitulatif et reclassement

| # | Catégorie | Constat | Fichier / composant | Gravité | Niveau | Reclassement |
|---|---|---|---|---|---|---|
| 1 | Donnée | Délibérations sur 10 communes | `mono/scripts/deliberations/sources-idf.json` | haute | V | confirmé (P0 produit) |
| 2 | Recherche | Ne cherche ni décisions ni budgets | `apps/mobile/src/app/recherche.tsx` l. 20-147 | haute | V | nouveau |
| 3 | Confiance | Deux populations à l'écran (45 995 Insee, 43 919 OFGL pour le par-habitant) | `ecran-argent.tsx`, `decoupage-idf.json`, `departments/77.json` | moyenne | V | nouveau |
| 4 | Éditorial | Fil figé depuis août, 0 résumé | `data/evenements/`, `data/resumes/` | moyenne | V | nouveau |
| 5 | UX | Accueil 3,2 écrans | `src/app/index.tsx` | moyenne | V | confirmé, correctif #120 en attente |
| 6 | Neutralité | Photos : 21 candidats sur 25 | `mono/scripts/collecte-photos-elus.mjs` | moyenne | V | nouveau |
| 7 | Juridique | ODbL Insee, licences « à vérifier » | `collecte-insee.mjs` l. 78, `09-Sources/` | moyenne | V | nouveau |
| 8 | Robustesse | Test d'interface instable bloque la publication | `outils/pipeline.sh`, #121 | moyenne | V | confirmé, correctif en attente |
| 9 | Accessibilité | Glyphes d'icône dans le nom des onglets | `(onglets)/_layout.tsx` l. 104-113 | faible à moyenne | V / I | nouveau |
| 10 | CI | Banc mobile absent sur `main` | `.github/workflows/mobile.yml` | faible | V | nouveau |
| 11 | Tablette | Bouton mode clair | `src/ui/reglages.tsx` | — | V | **déjà résolu** |
| 12 | PC | Défilements internes dans les cartes | — | — | V | **déjà résolu** |
| 13 | Tests | `runtime.test.mjs` cassé | `mono/tests/runtime.test.mjs` | — | V | **reclassé** : environnement local, vert sur `main` |
| 14 | Dépendances | 5 alertes npm (1 haute `ws`, 4 moyennes) | `mono/apps/mobile` | faible | V | outils de construction seulement |
| 15 | Performance | JS du premier écran 1 664 Ko non compressés, plafond 1 800 Ko (92 %) | `tests/poids-web.mjs` | faible | V | à surveiller |

---

## 0.5 — UX et accès à la donnée

### A. Architecture de l'information

- 5 onglets (Aujourd'hui, Qui décide, Finances, Calendrier, Outils) et 37 écrans (`src/app/`). Dont un écran
  de développement (`dev-impact`) qui ne rend rien hors développement (V).
- Depuis l'accueil, on atteint en **un geste** : commune, présidentielle, Parlement, élus, outils, quiz, thèmes,
  recherche, dernières publications.
- **Doublons** (probable) : le budget est sur l'accueil, la commune et Finances ; la commune est sur l'accueil
  et sur « Aujourd'hui ».
- **Cohérence entre échelons** : « Qui décide » va du plus proche au plus lointain, comme le logo. Bon
  principe (probable).

### B. Parcours citoyens (théoriques, rejoués par robot, sans utilisateur réel)

| Parcours | Départ | Étapes | Obstacle principal | Niveau |
|---|---|---|---|---|
| 1. Ma mairie | accueil | 2 (commune → carte du maire) | aucun | V |
| 2. Mes responsables | onglet Qui décide | 1, puis 3 écrans de défilement | longueur (3,45 écrans) | V |
| 3. Décisions de ma commune | accueil | **impasse pour 99 % des communes** ; aucune entrée dans la recherche | R1, R2 | V |
| 4. Votes de mon député | accueil → Parlement | 2 à 3 | seulement 10 scrutins dans la fiche | V |
| 5. Finances | onglet Finances | 1 | deux populations (R3) | V |
| 6. Département / région | Qui décide | 1 | pas de décisions départementales ou régionales | V |
| 7. Événements à venir | Calendrier | 1 | **non mesuré** en local | I |
| 8. Source officielle | tout chiffre | 1 (pastille « Source ») | aucun | V |

Temps : **non mesuré** sur des personnes. Le nombre de gestes est compté par le robot.

### C. Compréhension des données (exemples)

| Donnée | Ce qu'elle représente | Limite à expliquer |
|---|---|---|
| « 2 495 € par habitant, 2025 » (Melun) | dépenses totales OFGL ÷ population OFGL (43 919) | la page affiche aussi « 45 995 hab. » (Insee) sans dire pourquoi |
| « Sur 100 € : 45 € salaires » | calcul de Repère, annoncé comme calcul | conforme à l'invariant 4 |
| Taux de chômage | « au sens du recensement », pas celui du BIT | la nuance est écrite dans la source ; à vérifier qu'elle l'est à l'écran (I) |

### D. Recherche et navigation

Mesures (V, Cachan retenue, captures `recherche-*.png`) :

| Saisie | Résultat |
|---|---|
| « école » | 8 **communes** dont le nom contient « École » |
| « écoles Cachan », « cantine », « budget école », « conseil municipal » | « Aucun résultat » |
| « maire » | suggestions Maurecourt, Mauregard, Maurepas, et la page « Ma commune » |
| Puce « École » | « Aucun scrutin ni question pour le thème » (scrutins absents en local : I en production) |
| « 94230 » | en local : « code postal pas encore disponible ». En production, le fichier existe (1 265/1 265 communes) : la recherche par code postal **devrait** marcher (I) |

Le code (V) confirme le périmètre : communes, élus, scrutins, questions au Gouvernement. **Pas** les
délibérations, **pas** les budgets, **pas** les questions écrites.

### E. Point de vue d'une personne de 18 ans

Connaissances supposées (probable) : savoir qu'une intercommunalité existe ; distinguer scrutin, amendement,
question écrite ; savoir qui gère l'école primaire. **Ce qu'il faudrait montrer en premier** : la réponse en une
phrase, puis le responsable, puis la source.

**Recommandation** : un test avec 5 vraies personnes de 18 à 25 ans, sur 3 tâches (maire, budget école, vote du
député). **Non réalisé.**

### F. Proposition d'architecture UX (sans implémentation)

| Reco | Catégorie | Problème | Bénéfice | Complexité | Priorité |
|---|---|---|---|---|---|
| U1. Recherche « par question » : un mot (école, piscine, voirie) renvoie vers la compétence, le budget et les décisions, ou une phrase vraie | probable | R2 | le citoyen trouve sans connaître l'administration | moyenne | haute |
| U2. Carte « Qui est compétent ? » | hypothèse | pilier « Relier » absent | comprendre pourquoi la commune décide (ou non) | faible (table existe : `Repere_Table_Competences_Pictos`) | haute |
| U3. Accueil : réponse d'abord, alertes et quiz après | observé (3,18 écrans) | R5 | moins de défilement | faible (#120) | haute |
| U4. Une population par écran, ou une note | observé | R3 | moins de confusion | faible | haute |
| U5. Onglets : masquer l'icône aux lecteurs d'écran | observé (web) / I (VoiceOver) | R9 | annonce propre | faible | moyenne |

**Trois parcours simplifiés** (proposition) :

1. *« Qu'a décidé ma commune pour les écoles ? »* — saisie « école » → carte « L'école maternelle et
   élémentaire : la commune » → budget de la commune (lien) → délibérations si elles existent, sinon « Votre
   commune ne publie pas ses décisions en données ouvertes. Voir le site de la mairie » (lien externe, ADR 0005).
2. *« Qu'a voté mon député sur X ? »* — saisie du sujet → scrutin → position du député en toutes lettres →
   source AN.
3. *« Combien coûte ma commune ? »* — accueil → un chiffre, une phrase, une population, la source.

---

## 0.6 — Promesse citoyenne

| Question | Réponse possible ? | Données | Ce qui manque |
|---|---|---|---|
| Qu'a décidé ma commune ? | **non** (sauf 10 communes) | délibérations | portails ouverts trop rares |
| Que fait mon maire ? | **en partie** (nom, adjoints, intercommunalité) | RNE | actions, délégations |
| Finances publiques locales | **oui** (totaux, grandes masses) | OFGL | ventilation par fonction (école, voirie…) |
| Qu'a voté mon député ? | **oui**, sur 10 à 12 scrutins | AN | les autres scrutins dans la fiche |
| Qui est responsable d'une décision ? | **en partie** | échelons | table des compétences à l'écran |
| Décisions en préparation | **national seulement** | agenda AN/Sénat | ordres du jour municipaux |
| Actions publiques documentées | **non** | — | — |

**Techniquement présent mais peu de service rendu** (probable) : questions écrites (20 364, sans lien avec le
député), résumés IA (0 publié), fil éditorial (8 faits anciens).

---

## 0.7 — Chaîne de confiance

Échantillon examiné : **5 éléments**.

| Élément | Affiché | Source | Concordance | Niveau |
|---|---|---|---|---|
| Scrutin 8418 (sport professionnel) | 359 pour, 1 contre, 81 abst., 441 votants | AN | **identique** | V |
| Scrutin 8421 (montagne) | 376 / 92 / 4, 472 votants | AN | **identique** | V |
| Scrutin 10383 (devoir conjugal), 09/12 | 420 / 0 / 1, 421 votants | AN | **identique** | V |
| Maire de Melun | Kadir Mebarek | Banatic (ministère de l'Intérieur) | **identique** | V |
| Budget de Melun 2025 | 109 595 615 € ; 2 495 €/hab. | OFGL | **non vérifiable** : data.ofgl.fr refuse la lecture automatique | I |

Points de la chaîne (lecture du code et du journal) :

- **Contexte et période** : conservés (date du relevé, exercice) (V).
- **Calculs dérivés** : annoncés « Calcul Repère » (V).
- **Absent / zéro** : distingués ; une position absente n'est pas une absence du député (V, `phrases.js` l. 71-80).
- **Doublons** : comptés et écartés dans les délibérations (ex. Lisses : 35 doublons) (V).
- **Contradictions** : l'OFGL relevé est comparé au bloc figé ; 34 690 exercices diffèrent, surtout sur deux
  positions (34 659 et 34 648). Le relevé est préféré au bloc (V). **Le sens de ces écarts n'est pas expliqué**
  dans le journal (I).
- **Correction d'une erreur** : par la collecte, pas par un formulaire public (V).

**Où une erreur peut passer sans être vue** (probable) :

1. La population utilisée pour le « par habitant » n'est pas celle affichée (R3).
2. Les écarts massifs entre le bloc figé OFGL et le relevé ne sont qu'une « notice » du journal : rien ne force
   à les lire.
3. Les « mises au point » de vote des députés ne sont pas reprises (choix documenté). Un lecteur ne le sait que
   dans le texte « Méthode ».

---

## 0.8 — Neutralité et qualité éditoriale

- **Même gabarit pour tous les députés** : la phrase « a voté pour / contre / s'est abstenu » est la même, quel
  que soit le groupe (V, `index.tsx` l. 148).
- **Votes** : Pour, Contre et Abstention toujours affichés, même à 0 (décision du 10/12, non revérifiée à l'écran
  ici, I).
- **Textes du fil éditorial** (échantillon : 7 faits sur 8) : descriptifs, sans adjectif de jugement. Un terme
  sensible, « méga-bassines », figure entre guillemets ; sa source (Sénat, « la loi en clair ») n'a pas été
  relue (I).
- **Exemples de bords différents** : les trois scrutins relus (consensus quasi total sur le devoir conjugal,
  92 voix contre sur la montagne, 81 abstentions sur le sport) sont présentés avec la même structure (É, 3).
- **Disponibilité inégale** (V) :
  - candidats : 21 photos sur 25 (ex. Raphaël Glucksmann sans photo : licence « European Parliament » non libre) ;
  - députés : 507 photos sur 574 ;
  - délibérations : 10 communes.

  Ces écarts viennent de la donnée, pas d'un choix. Mais ils se voient à l'écran. **À décider** : afficher les
  initiales pour tous les candidats tant que la couverture n'est pas complète ?
- **Règles éditoriales documentées** : oui (`docs/MANIFESTE.md`, invariants, ADR). Leur application est en partie
  automatisée (`MOTS_GAMIFICATION`, `MOTS_CLASSEMENT`).

---

## 0.9 — Confidentialité et sécurité

**Ceci n'est pas une certification de sécurité.**

| Point | Constat | Niveau |
|---|---|---|
| Requêtes réseau | uniquement vers le même site (`/data`), `credentials: "omit"` (`client.js` l. 317, 354) | V |
| Services tiers, polices, mesure d'audience | aucun dans le code de l'application | V (lecture du code) |
| CSP | `default-src 'self'`, `connect-src 'self'`, `frame-ancestors 'none'`, scripts par empreinte | V (`cloudflare.mjs` l. 58-60) |
| Stockage local | deux clés (`repere.departement`, `repere.profil`) + magasin des fichiers publics | V (invariant, gardé par tests) |
| Permissions | aucune demandée (presse-papiers seulement à l'action de l'utilisateur) | V (lecture du code) |
| Secrets | recherche de secrets au vert le 14/12 | V (CI) |
| Dépendances | `pnpm audit --prod` : 0 alerte ; `npm audit --omit=dev` (mobile) : 1 haute (`ws`), 4 moyennes (`minimatch`, `terser`, `expo`) — des outils de construction, pas du code servi | V |
| « Pas de compte, pas de tracking, pas de publicité » | **tenu** dans le code examiné | V |
| En-têtes servis en production | **non vérifiés** (production injoignable) | I |

À confier à un audit spécialisé : la chaîne GitHub Actions (droits de l'App `repere-collecte`), la clé Mistral.

---

## 0.10 — Performance, robustesse, maintenabilité

| Point | Constat | Niveau |
|---|---|---|
| JavaScript du premier écran | 1 664 Ko non compressés (≈ 436 Ko gzip pour les deux plus gros fichiers), plafond 1 800 Ko | V |
| Polices | 171 Ko (plafond 200 Ko) | V |
| Données publiées | 21 Mo dans l'export local ; en production, `scrutins-details` seul pèse 92 Mo, servi par lots (163) | V |
| Mémoire | non mesurée | I |
| Réseau lent ou absent | tests dédiés (`reseau-lent-web.mjs`, page `offline.html`) | V (existence) ; non rejoué ici |
| Données corrompues | empreintes SHA-256 vérifiées dans l'application (`empreintes-client.test.mjs`) | V |
| Échecs silencieux | rares : les pannes de source sont annoncées ; mais les écarts OFGL ne sont qu'une notice | V |
| Opérations manuelles | validation du fil, des résumés, des candidats (mars 2027), du coffre Obsidian | V |
| Dépendance à une personne | **forte** : un seul porteur valide tout le contenu éditorial ; d'où le fil figé | probable |
| Ajouter une source | procédure écrite (`ingerer-une-source`) | V |
| Reprise par un nouveau venu | `CLAUDE.md`, `CONTEXTE_PROJET.md`, ADR, coffre Obsidian : abondant, parfois en retard (1 264 vs 1 265) | V |

Aucune migration technologique n'est proposée : aucun problème mesuré ne la justifie.

---

## Ce que cet audit n'a pas fait

- Aucune mesure sur la production ni sur un téléphone réel. Pas de VoiceOver, pas de TalkBack, pas de Dynamic Type.
- Aucun test avec de vrais utilisateurs.
- Calendrier, délibérations, recherche de scrutins et code postal non mesurés à l'écran (données absentes en local).
- Budget OFGL non relu à la source (lecture automatique refusée par data.ofgl.fr).
- Les 12 PR ouvertes n'ont pas été relues.
- `mono/apps/web` (ancien site), le coffre Obsidian et les scripts Python n'ont été lus qu'en partie.
- Couverture des tests : aucun chiffre, faute d'outil.

## Annexe A — refaire les mesures

Depuis `mono/`, avec un export construit et servi sur le port 8811 :

1. Le robot passe la bienvenue (`intro-commencer`, `continuer-1`), choisit une commune (« Où habitez-vous ? ») puis
   répond « Oui, retenir ».
2. **Hauteur** : `scrollHeight` du plus grand conteneur qui défile (`MAIN`).
3. **Défilements internes** : tout élément `overflow-y: auto|scroll` dont `scrollHeight > clientHeight + 2`.
4. **Grand texte** : écran Confort de lecture, bouton « Texte de 26 points ».
5. **Onglets** : `ariaSnapshot()` du `tablist` et code des premiers caractères.
6. **Poids** : `node apps/mobile/tests/poids-web.mjs http://localhost:8811`.

Captures : `docs/audit-captures/` (34 images, 2,8 Mo).
