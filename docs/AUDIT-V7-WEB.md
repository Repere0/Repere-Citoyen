# Audit V7.2 — phase 0 : version ordinateur (aucune modification de code)

Rédigé le 15/12/2026 par Claude.

**Ce qui a été examiné : la production** (`repere-enq.pages.dev`, publication du 14/12/2026), dans le navigateur
intégré de l'ordinateur du porteur (Chromium).
- Tailles d'écran : 1440 × 900, 1280 × 720 et 1024 × 768.
- Mode sombre.
- Commune : Melun (77288), posée dans `repere.departement` ; la page d'accueil a aussi été vue sans commune.

**Code relu** : `main` = `3f2407d`.

**Niveaux de preuve** :
- **V** = vérifié (mesure ou capture) ;
- **P** = probable (lecture du code ou analyse, sans mesure à l'écran) ;
- **H** = hypothèse à confirmer par le porteur.

Aucun test utilisateur : ce sont des constats d'auditeur.

**Limite du prompt** : le texte V7.2 reçu s'arrête à la section 2bis. Les phases suivantes ne figurent pas dans le
fichier joint. Cet audit couvre les cinq problèmes cités en section 1.

Captures : `docs/audit-v7-captures/`.

---

## Synthèse

| # | Problème signalé | Constat | Niveau | Gravité pour le citoyen |
|---|---|---|---|---|
| 1 | Menu en surimpression confus | Le menu « Options » est correct à l'API ; le problème visé n'est pas identifié avec certitude | H | à préciser |
| 2 | Tuiles départementales désordonnées | Ordre ni numérique ni géographique, alors que la légende dit « à sa place relative » | V | moyenne : la légende affirme une chose fausse |
| 3 | Hémicycle tronqué | À 1280 × 720, la carte de l'Assemblée est coupée dans un panneau qui défile (492 px visibles sur 737) | V | moyenne |
| 4 | Échelle incohérente des infographies | Le Sénat (348 sièges) est dessiné environ deux fois plus large que l'Assemblée (577) | V | moyenne : la taille suggère un poids inverse |
| 5 | Formulations institutionnelles | 4 erreurs vérifiées, 3 formulations à faire relire | V / P | **haute** : c'est l'information publique elle-même |

Constats supplémentaires vus pendant l'audit : 6 (écran vide au chargement), 7 (noms d'intercommunalités
mal écrits), 8 (le Sénat présenté dans une mise en page différente), 9 (photos inégales sur une même carte).

---

## 1. Menu en surimpression (« Options ») — H

- **Fichier** : `ui/bureau/` (barre du haut), menu « Options ».
- **Mesuré à 1440 × 900** :
  - `role="menu"`, `aria-label="Options"` ;
  - le bouton porte `aria-haspopup="menu"` et `aria-expanded="true"` une fois ouvert ;
  - Échap le ferme.
- **Ce qui peut gêner** (capture 01) :
  - le menu se pose sur le bouton « Laisser un avis », sans voile ni ombre marquée ;
  - il mélange deux natures d'action : aller à une page (Réglages, Soutenir) et basculer un réglage (Passer en mode clair).
- **Non identifié** : je ne sais pas avec certitude quel menu le porteur juge confus. Ce peut être celui-ci,
  l'Explorer, ou les anneaux de « Qui décide » (étiquettes posées sur les cercles). **Question au porteur**,
  avant toute correction.

## 2. Tuiles des départements — V

- **Fichier** : `ui/bureau/tableau-de-bord.tsx`, l. 266 (grille) et l. 300 (légende).
- **Mesuré** (positions lues dans la page, 1440 × 900, sans commune) :
  - rangée 1 : 78, 95, 93 ;
  - rangée 2 : 92, 75, 77 ;
  - rangée 3 : 91, 94, et une case vide.

  L'ordre de lecture au clavier et au lecteur d'écran suit cette grille (`radiogroup`). Capture 08.
- **Le défaut** : la légende dit « chaque case est un département à sa place relative ». C'est faux pour une partie
  de la grille :
  - les Yvelines (78) sont à l'**ouest** des Hauts-de-Seine, et la grille les met **au-dessus** ;
  - l'Essonne (91) est **au sud** de Paris, et la grille la met au sud-ouest, sous les Hauts-de-Seine ;
  - le Val-de-Marne (94) est au sud-est.
- **Deux corrections possibles**, au choix du porteur :
  - **(A)** l'ordre des numéros (75, 77, 78, 91, 92, 93, 94, 95), en 2 × 4, sans prétention géographique ;
  - **(B)** une grille géographique **vérifiée** contre la carte, avec une légende exacte.

## 3. Hémicycle tronqué — V

- **Fichier** : `app/scrutins.tsx` (deux panneaux qui défilent), `ui/hemicycle.tsx`.
- **Mesuré à 1280 × 720** :
  - le panneau de gauche montre 492 px sur 737 ;
  - la légende de l'hémicycle est coupée en bas ;
  - le panneau de droite montre 492 px sur 2 107.

  Capture 10.
- **À 1440 × 900**, la légende tient de justesse (capture 06).
- **Écart avec une décision** : ce sont deux barres de défilement internes. La décision du 10/12 dit « jamais de
  barre de défilement interne dans une carte » (ici, des panneaux).

## 4. Échelle des infographies — V

- **Mesuré sur les captures 06 et 07 (1440 × 900)** :
  - l'arc de l'Assemblée fait environ 340 px de large pour 573 sièges ;
  - celui du Sénat, environ 675 px pour 348 sièges.

  La plus petite assemblée est dessinée deux fois plus grande. Les deux onglets n'ont pas non plus la même mise en
  page (constat 8).
- **Ce qui est bien** : les barres de l'Explorer sont proportionnelles (vérifié : environ 11,6 € par pixel pour
  2 082, 2 495 et la médiane de 1 182). Capture 09.
- **Proposition** : une seule largeur de référence par siège, ou une même largeur pour les deux arcs avec le nombre
  de sièges écrit. À décider.

## 5. Formulations institutionnelles

| Texte affiché | Fichier | Problème | Niveau |
|---|---|---|---|
| « Aucun niveau ne commande aux autres. » (sous les cinq cercles, Parlement compris) | `ui/cercles-pouvoirs.tsx` l. 90 | L'interdiction de tutelle vaut **entre collectivités** (Constitution, art. 72). Le Parlement vote les lois que les collectivités appliquent, et le préfet contrôle la légalité de leurs actes. Inclure le Parlement rend la phrase fausse. | V (texte) ; relecture juridique conseillée |
| « DERNIER SCRUTIN — 10 420 — scrutins publics accessibles dans l'archive » | `app/scrutins.tsx` l. 339 | L'étiquette annonce un scrutin ; le chiffre est un **total**. | V |
| Légende des tuiles : « à sa place relative » | `ui/bureau/tableau-de-bord.tsx` l. 300 | Fausse pour 78, 91 et 94 (voir 2). | V |
| « Intercommunalité : Ca Melun Val De Seine. » | données (`departments/*.json`, champ `agglo.nom`) + `nomPropre` | Sigle écrit « Ca » au lieu de « CA ». **Les 52 noms d'intercommunalités d'Île-de-France** sont sans accents ni sigles corrects (« Metropole Du Grand Paris », « Cc Gatinais Val De Loing »…). | V (relu dans les 8 fichiers) |
| Commune — « Décide : l'école primaire » | `packages/core/src/visuels.js` l. 24, `qui-decide.tsx` | La commune a la charge des **bâtiments**, de leur entretien et de la cantine. Les enseignants et les programmes relèvent de l'État. « L'école primaire » sans nuance peut faire croire que le maire décide de l'enseignement. | P |
| Région — « les trains du quotidien » | `visuels.js` l. 27 | En Île-de-France, c'est Île-de-France Mobilités qui organise les transports (le code le dit déjà pour l'intercommunalité). | P |
| Commune — « les permis de construire » | `visuels.js` l. 24 | Le maire les délivre au nom de la commune quand un plan local d'urbanisme existe, sinon au nom de l'État. C'est vrai presque partout en Île-de-France, mais pas sans exception. | P |
| Le cercle extérieur s'appelle « Parlement », sa définition dit « L'État et le Parlement » | `lib/echelons-definitions.json` | Libellé et définition ne nomment pas la même chose. | V |

**Je n'ai rien corrigé** : chaque phrase institutionnelle devra être relue par le porteur, avec sa source, avant
toute modification.

---

## Constats supplémentaires

**6. Écran vide au chargement — V.**
- **Mesuré** : à l'ouverture directe de `/chez-vous` (1440 × 900), la page reste noire environ 3 s, avec seulement
  « ‹ Communes ». Ni squelette, ni phrase d'attente. Capture 03.
- La décision du 11/11 demande des « chargements (squelettes) uniformes ».

**7. Noms d'intercommunalités.**
- Voir le point 5 : accents et sigles faux dans 52 noms.
- La correction est à faire à l'extraction (`scripts/extract-html.js`), pas à l'écran.
- `nomPropre` ne connaît pas les sigles CA, CC, CU et EPT. Il donne « Ept Grand-Orly Seine Bièvre » (vérifié avec `node`).

**8. Le Sénat dans une autre mise en page — V.** L'onglet « Sénat » change :
- le style du sélecteur ;
- la taille du texte ;
- la place de la date ;
- la largeur de la page.

Le titre de l'onglet du navigateur reste « Les votes de l'Assemblée ». Captures 06 et 07.

**9. Disponibilité inégale sur une même carte — V.**
- Sur la page Commune, le député a une photo et le maire des initiales. Capture 04.
- La mention « (recadrée) » sous la photo est à confronter à la règle du 12/11 : « image jamais modifiée » pour les
  candidats. Pour les élus, la règle n'est pas écrite aussi nettement : **à confirmer par le porteur**.

**10. Hémicycle du Sénat — à juger par le porteur.**
- Il est dessiné en ordre alphabétique des sigles, et l'écran le dit. Les Républicains apparaissent à gauche et le
  groupe socialiste à droite, l'inverse de la salle.
- Le 07/11, la décision était « pas d'hémicycle tant qu'il n'y a pas de plan de salle officiel (l'ordre en arc
  induit en erreur) ». L'ADR 0009 a ensuite admis l'arc « indicatif ».
- **Risque de lecture politique** malgré la phrase.

---

## Ce qui n'a pas été examiné

- Le téléphone : cet audit porte sur l'ordinateur.
- Le mode clair.
- Les tailles au-delà de 1440 px.
- Calendrier, Quiz, Outils et Présidentielle, en détail.
- Contrastes mesurés au calcul (WCAG), et un vrai lecteur d'écran.
- Les PR ouvertes (#125 à #129, et #116 sur le PC) ne sont pas en production : leurs effets ne sont pas visibles ici.

## Questions au porteur avant la phase suivante

1. Quel menu jugez-vous confus (point 1) ?
2. Tuiles : (A) ordre numérique ou (B) géographie vérifiée ?
3. Hémicycles : une même échelle par siège, ou une même largeur avec le nombre écrit ? Garder l'arc alphabétique
   du Sénat, ou le retirer jusqu'au plan officiel ?
4. Formulations : je prépare un tableau « phrase actuelle / phrase proposée / source officielle », pour relecture
   avant tout code ?
