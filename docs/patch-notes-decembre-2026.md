# Repère — Décembre 2026 : le mois où la bêta est devenue un vrai décodeur civique

*Comprendre la vie publique, en moins de 60 secondes.*

31 décembre 2026

---

## Les chiffres du mois

Relevés le 31 décembre au matin. Sauf mention contraire, ils viennent de la dernière collecte publiée, celle du 30 décembre à 5 h 23.

| | |
|---|---|
| Communes d'Île-de-France couvertes | 1 266, plus Paris arrondissement par arrondissement (20 arrondissements) |
| Députés | 574 dans le fichier de l'Assemblée nationale (577 sièges ; les sièges vacants n'y figurent pas) |
| Sénateurs | 348, en 10 groupes (source : Sénat) |
| Maires | 34 845 en France, d'après le répertoire national des élus (RNE), dans sa version du 20 novembre, relevée le 30 décembre |
| Scrutins publics de l'Assemblée | 10 506, dont 123 scrutins solennels et motions de censure mis en avant |
| Rapports des députés | 806 |
| Projets aidés par l'État | 7 489 projets dans 1 173 communes |
| Délibérations municipales | 11 114, pour 16 communes (chantier en cours) |
| Intercommunalités décrites (compétences, BANATIC) | 63, couvrant les 1 266 communes |
| Liens vers les déclarations HATVP | 573 députés sur 574, 348 sénateurs sur 348 |
| Dictionnaire citoyen | 114 mots, chacun relié à une page officielle |
| Photos d'élus sous licence libre | 488 députés sur 574 |
| Pull requests fusionnées depuis le 15 décembre | 229 |
| Collectes depuis le 15 décembre | 72 lancées : 57 réussies (dont celles qui se sont arrêtées d'elles-mêmes, la collecte du jour étant déjà faite), 11 en échec, 4 annulées |
| Contrôles automatiques | 168 parcours d'écran et 165 fichiers de tests unitaires dans le dépôt |
| Décisions d'architecture écrites (ADR) | 0001 à 0049 |

---

## Les grandes étapes

- **Du 15 au 22 décembre — la bêta prend forme.** Premières améliorations : une recherche guidée, la commune en 30 secondes, la preuve à un clic, des fiches d'élus en trois lignes.
- **Du 22 au 26 décembre — solidité.** Accessibilité, vitesse et sécurité ; le site passe chez Cloudflare.
- **Du 26 au 30 décembre — le Parlement entier.** Le Sénat, les liens vers les déclarations HATVP, les intercommunalités, le dictionnaire sourcé ; refonte du Calendrier, de la participation et du Budget.
- **30 et 31 décembre — sprint final.** Finitions, puis gel de la version.

---

## Ce qui a changé

### Pour lire plus vite
- Trois niveaux de lecture partout : la réponse, puis le détail, puis la méthode.
- Les mêmes cinq mots dans toute l'app : Ma commune, Qui décide, Budget, Calendrier, Démarches.
- Le Calendrier en trois zones : ce qu'il faut retenir, ce qui vous concerne cette semaine, les rendez-vous.
- Le Budget : une seule source pour le chiffre, la comparaison avec les communes de même taille juste dessous, l'évolution année par année, les projets aidés annoncés en tête de page.
- Les infographies du budget passent en tons sable, d'une seule famille de couleurs, et plus aucun montant n'est barré par un trait.
- Une vraie version ordinateur, avec des colonnes de lecture plus étroites et un pied de page rangé en trois groupes.
- Plus d'éclair au chargement de la page, en mode clair comme en mode sombre.

### Ce qui est nouveau
- Le Sénat : 348 sénateurs, leurs groupes et leurs travaux.
- Les liens vers les déclarations publiées par la HATVP.
- Les budgets du département et de la région.
- Les décisions du conseil municipal, pour 16 communes pour l'instant.
- Un espace Présidentielle 2027 : les dates, les démarches pour voter, les candidatures déclarées, l'historique des élections depuis 1965.
- Un dictionnaire de 114 mots, et un quiz qui explique chaque réponse.

### Sécurité et vie privée
- En-têtes de sécurité en production (politique de contenu, HSTS, protection contre l'intégration dans un cadre), vérifiés le 30 décembre.
- Recherche de secrets et analyse du code à chaque modification.
- Toujours aucun compte, aucun traceur, aucune publicité, aucune mesure d'audience.

### Accessibilité
- Lien d'évitement, noms accessibles sur tous les boutons, contour de focus visible.
- Pages lisibles à 320 px de large et avec un zoom à 200 %.
- Pas encore testé sur un vrai iPhone avec VoiceOver, ni sur Android avec TalkBack (voir les limites).

### Données et collecte
- Chaque matin, les données sont vérifiées avant d'être publiées : une page d'erreur ou un fichier anormal n'est jamais publié.
- Trois corrections de vérité sur les licences et les liens des sources.
- Une date de publication qui ne disparaît plus, et trois états toujours distincts : à jour, publication précédente, impossible à vérifier.

### Gouvernance
- Le Manifeste, la charte de refus et l'engagement de neutralité pour 2027, publiés.
- Une procédure de correction et un journal des incidents, publics.
- Une déclaration d'accessibilité.

---

## Ce qui reste, honnêtement

- **Le site de l'Assemblée nationale est en maintenance depuis le 30 décembre**, après une attaque informatique (défiguration revendiquée dans la nuit du 29 au 30). Nos collectes sont suspendues : les données affichées sont celles du 30 décembre à 5 h 23, et l'app le dit.
- **Une partie des contrôles reste à refaire** quand l'Assemblée répondra : 19 modifications fusionnées pendant la panne seront revérifiées de bout en bout.
- **Délibérations** : 16 communes sur 1 266 pour l'instant.
- **Le détail par commune s'arrête à l'Île-de-France.**
- **Une partie des élus locaux** (conseillers régionaux et départementaux) s'affiche avec une forme neutre, « (e) », faute d'information dans la source.
- **Pas encore testé sur appareil** : Safari sur iPhone, VoiceOver et TalkBack.
- **L'application mobile** a encore du retard sur le site.
- **Vitesse** : sur une connexion 4G lente, certaines pages demandent encore plusieurs secondes (mesure à refaire).
- **Pas de comparateur de candidats** pour 2027 : c'est un choix, l'espace 2027 reste un mode d'emploi.

---

## Nos engagements de neutralité

- **Le Manifeste** : informer sans dire quoi penser. Une promesse n'est pas une position, une position n'est pas un vote, un vote n'est pas une action.
- **Nos refus** : aucun classement d'élus, de partis ou de territoires ; aucune couleur de parti pour coder un vote ; aucun score, aucune série ni récompense liés au vote ou à l'opinion ; jamais le patrimoine d'un élu ni sa présence.
- **Neutralité 2027** : les dates, les démarches et les candidatures déclarées ; ni sondage, ni consigne de vote, ni comparateur.
- **Corrections publiques** : une erreur signalée est vérifiée, corrigée et inscrite au journal.
- **Zéro traceur, zéro compte, zéro publicité, zéro mesure d'audience.**

---

## En janvier 2027

- Une vérification complète dès le retour de l'Assemblée nationale.
- Des tests avec cinq personnes, sur cinq tâches simples.
- Les tests sur iPhone, VoiceOver et TalkBack.
- Les délibérations de plus de communes.
- La recherche par fonction (« le maire de… », « mon député »).
- La création d'une association loi 1901 et la désignation d'un tiers de recours.
- L'ouverture publique de la bêta, quand ses conditions seront réunies.

---

## Merci

Merci aux premières personnes qui ont testé Repère et nous ont dit où elles bloquaient. Le projet continue en 2027.

https://repere-enq.pages.dev

---

## Annexe interne (ne pas publier)

Chiffres retirés de la version publique le 31/12/2026, faute d'avoir pu les confirmer ce jour-là :

- « 0 faille critique, 0 secret, 0 donnée personnelle sur 469 fichiers » : aucune source datée dans le dépôt.
- « axe-core : 0 erreur critique sur 22 écrans » : le seul relevé sur 22 écrans date du 31/10/2026 (`docs/audit-accessibilite.md`).
- « 27 familles de données sur 29 sans anomalie » : relevé du 29/12 cité par `docs/kit-media.md`, pas refait.

Confirmé et gardé : 63 intercommunalités (`mono/apps/mobile/src/lib/intercos-idf.json`, 63 entrées).
