# Backlog de janvier 2027

Ouvert le 25/12/2026. Rien d'ici n'est codé avant le gel du 30 décembre. Une idée nouvelle s'ajoute à cette liste, elle ne se code pas.

## Janvier : la phase de test d'abord

Cinq portes à ouvrir avant toute sortie publique : `docs/barre-de-sortie.md`. Pas de nouvelle fonction d'ici là. Navigation par besoins : mars. Stores : non.

## Déjà en tickets

- #280 : tests avec cinq personnes, six tâches.
- #281 : deux catégories de retour, sans traceur.
- #282 : accessibilité, contrôle manuel (Safari sur iPhone, VoiceOver, TalkBack).
- #283 : « Qui décide » par intercommunalité réelle : compétences faites en décembre ; restent le nom du président et les syndicats.
- #284 : commissions des députés (leurs rapports sont faits en décembre).
- #295 : décisions du Conseil constitutionnel.

## Constats de la vérification du 25 décembre

- **Calendrier** : corrigé à 390 px (45 px). À 320 px, un jour mesure encore moins de 44 px. Sept jours sur une ligne ne tiennent pas en 44 px sous 340 px. Le minimum WCAG 2.2 AA (24 px) est respecté.
- **Français de l'étranger** : la liste des députés demande un fichier de photos qui n'existe pas (`photos-elus/099.json`). Vérifié à l'écran le 26 décembre : les initiales s'affichent, aucune image cassée.
- **Parlement, à 320 px** : le libellé « Votes publics » dépasse un peu de son onglet.
- **Cartes en image** : un sénateur cité sans « M. » ni « Mme » ne serait pas reconnu par le contrôle.
- **Collecte** : si elle échoue encore à répétition, la découper par famille, chacune avec son temps limite.

## Délibérations : ce que l'audit du 26 décembre a montré

- 547 jeux examinés sur data.gouv.fr, 78 d'une collectivité francilienne, 18 producteurs ; plus le catalogue commun Opendatasoft. Résultat : 18 communes lisibles, 16 sous licence déclarée.
- **À demander aux communes** : une licence déclarée. Roissy-en-Brie publie 22 séances sans licence, dans le bon format. Chelles, Jouarre, Nogent-sur-Marne et Champagne-sur-Seine publient sans licence aussi. C'est le gain le moins cher.
- **Lisses, Nandy, et Cachan depuis 2023** : retirées le 26/12, faute de licence déclarée. Lettre prête : `docs/lettre-type-commune.md`. Elles reviennent seules dès qu'une licence est déclarée.
- **ODbL** (Moissy-Cramayel, Bondoufle) : faire confirmer par un juriste que les mêler aux autres dans un fichier par département respecte le partage à l'identique.
- **Rosny-sous-Bois** : 78 décisions lues, faute de numéros uniques d'une année à l'autre et d'un SIRET lisible ; le fichier en porte plusieurs centaines.
- **Roissy-en-Brie, 10 décembre 2019** : sous licence, mais au codage DOS et avec des « ? » à la place des apostrophes. Non lu.
- **Pied de page au téléphone** : deux lignes de liens compacts vers les cinq règles.
- **Extraction de PDF par IA** : décidée (ADR 0041), non codée, reportée à février ou mars. Avant le premier envoi : avis d'un juriste sur le RGPD, et un plafond de dépense. Dix communes pilotes ne sont pas atteignables aujourd'hui : trop peu de PDF sous licence.

## Parcours Présidentielle 2027 (décisions du porteur, 2 janvier 2027)

- **Clavier, Réglages** : après « Effacer ma progression », le focus se perd. Vrai défaut d'accessibilité, mineur : le déplacer sur l'élément suivant.
- **Deux onglets ouverts** : le dernier qui écrit l'emporte. Se resynchroniser à l'événement `storage`.
- **Hauteur au téléphone, une étape ouverte** : 1 683 px à 390 px de large, seuil de test 1 700. Ne pas relever ce seuil à chaque PR. Au-delà de 2 000 px, replier des blocs.
- **Relecture du 2 janvier** : textes des six étapes lus contre les sources officielles, sauf deux phrases sur le ministère de l'Intérieur et vie-publique.fr, dont les sites refusent la lecture automatique. Service public affichait encore les anciennes dates sur sa page « voter à l'étranger » (F34852) : retirer notre phrase quand il l'aura corrigée.
- **Transports** : une commune peut-elle se voir confier une ligne locale par Île-de-France Mobilités ? Vu en extraits seulement, donc pas écrit. À lire dans le code des transports, article L. 1241-3.

## Le jour où l'association est déclarée

- Mentions légales (`docs/mentions-legales.md` et `mono/apps/mobile/src/app/mentions-legales.tsx`, ensemble) : remplacer l'éditeur par « Directeur de la publication : [Nom Prénom], président de l'association Repère », si c'est bien la fonction inscrite aux statuts.
- Ajouter ce que la loi demande à une personne morale : dénomination, siège, téléphone. Liste à faire confirmer par un juriste.
- Mettre à jour en même temps `/correction`, `/gouvernance`, `docs/gouvernance/responsable-corrections.md` et la porte 3 de `docs/barre-de-sortie.md`.

## À faire relire par un juriste

- Demande de retrait d'un fait public exact (note sous la liste de la charte de refus).
- ADR 0038, nom et étiquette des candidats.
- ADR 0036, attribution ODbL des budgets d'arrondissement.

## Selon le calendrier public

- Après le décret de convocation, attendu fin janvier : relire toutes les dates de vote.
- Chaque semaine : relire la liste des candidatures. En mars : passer à la liste officielle.
- Transport et logement : à reprendre quand les licences seront confirmées.

## Ouvert par le sprint du 26 décembre

- **À désigner** : le tiers de recours (`docs/regle-decision.md`). Le responsable des corrections est l'éditeur.
- **Trois questions en bas de page** : faites aussi sur Budget et Qui décide le 27/12 (#322).
- **« En clair » sur les votes** : aucun résumé n'est validé à ce jour, et l'Assemblée ne publie que l'intitulé. La fiche s'ouvre donc sur « Ce vote a adopté : … ».
- **Compte financier unique** : définition revue avec sa source le 27/12 (#323).
- **Ancien site** : `robots.txt` autorise de nouveau `/data/` (#305) ; effectif après la collecte du 27 décembre, à contrôler.
- **Carte du mot « suffrage universel »** : absente, le contrôle des cartes prend « ont voté » pour un vote (ADR 0044).

## Finition du 26 au 30 décembre : ce qui n'est pas fait

- **Fiche d'élu : plus de deux écrans** (critère de 1,2 écran non tenu). Cause : la structure (photo, rôle, responsabilités, activité, où vérifier), pas le nombre de faits. Décision du porteur : sous-navigation collante à quatre pilules (Qui, Rôle, Activité, Vérifier) ; la photo de 64 px est déjà en place. À savoir : la sous-navigation aide à se repérer, elle ne raccourcit pas la page ; pour tenir 1,2 écran, il faudra aussi replier une partie des sections.
- Graphique du budget : pilules d'année qui glissent.
- Trois questions en bas de Finances et de Qui décide : ces pages sont à 4 et 2 px de leur plafond de hauteur.
- Fondu de 150 ms entre les onglets de Finances : la page est rangée en colonnes sur ordinateur, le bloc serait à découper.
- Dictionnaire : « DINUM » et « mission d'information » n'ont pas de définition relue sur un texte officiel.
- Fiche d'élu sur ordinateur : une seule colonne, la moitié droite de l'écran reste vide. À traiter avec la restructuration de la fiche.
- Neutralité 2027 : quand l'association sera créée et le directeur de la publication nommé, « écrit et daté » pourra redevenir « signé et daté ».

## Revue UX du 27 décembre : reporté à janvier (décision du porteur)

- **Lenteur en 4G lente** : 4,5 s sans contenu utile, Ma commune à 6,3 s, 1,3 Mo (mesuré en simulation). Première cause : les photos de tout le département partent avec la page. Piste retenue : charger les photos par élu.
- **Ordinateur, Ma commune** : quatre boutons noirs pleins sur un écran ; un seul devrait être l'action principale.
- **Ordinateur** : la moitié droite reste vide sur plusieurs pages à une colonne.
- **Réglages, thème automatique** : fait le 27/12 (#322).
- **Fonctions encore écrites avec « (e) »** : 491 conseillers départementaux, aucun conseiller régional, aucun en Île-de-France (571 lignes dans les fichiers, car les 80 élus d'Alsace servent au 67 et au 68). Dix départements gardent la version d'août, faute de retrouver un canton dans le Répertoire : 17, 24, 43, 52, 54, 59, 62, 67, 68 et 85. Cause visible pour huit : l'écriture du nom (« Ile » ou « Île », « oe » ou « œ », article en tête). La civilité, elle, est déjà publiée par le Répertoire (« Code sexe ») : il n'y a rien à demander aux collectivités, le correctif est chez nous.

## Ajouté le 28 décembre

- **#324 (Dependabot)** : `actions/cache` passe de la v5 à la v6 dans la publication Cloudflare. Version majeure sur la chaîne de publication, sans urgence : à lire et à fusionner après le gel.
- **Dates de création des partis et des groupes** : retirées pour les treize sigles. Elles reviennent le jour où une source officielle les donne, pour tous de la même façon. Piste pour les groupes : les déclarations publiées au Journal officiel du 19 juillet 2024, à lire en entier.
- **Audit technique du 28 décembre** : six priorités classées dans `docs/audit-decembre-2026.md`.

## Ingénierie des données (28 décembre)

Fait en décembre ou prêt à relire : catalogue par famille, contrats de sources, provenance (`_lineage.json`), anomalies de volume, audit
des dépendances. Reste ce qui suit. Aucun de ces points n'est commencé.

### G. Découper les jeux lourds

- **Concerne** : discours (231 Mo à la source, 154 195 notices), rapports (83 Mo à la source), et tout jeu publié de plus de 5 Mo.
- **Déjà fait** : les rapports sont découpés par année, avec un index et un chargement à la demande. Les votes et les questions aussi, par tranches.
- **Discours** : un fichier par année et par type d'émetteur. Une année entière pèse environ 800 Ko : trop pour un téléphone en une fois.
- **Index** : `discours/index.json`, moins de 20 Ko : la liste des fichiers, l'année, l'émetteur, la première et la dernière date. Pas de
  nombre affiché au lecteur.
- **Périodes à l'écran** : 1974-1999, 2000-2009, 2010-2019, 2020 à aujourd'hui. Une période ouvre ses années, une année ouvre ses fichiers.
- **Cache** : une année close ne change presque jamais. Mettre l'empreinte dans le nom du fichier (`1998-ab12cd.json`), puis un cache
  d'un an, `immutable`. L'index et l'année en cours gardent le cache court d'aujourd'hui. Sans empreinte dans le nom, pas de cache
  long : une correction de la source resterait invisible un an.
- **À prévoir** : le service worker et le contrôle par empreintes connaissent les noms de fichiers actuels ; les deux sont à adapter ensemble.
- **Fini quand** : aucun fichier demandé d'un coup ne dépasse 300 Ko compressé, et un test le vérifie.

### H. Quarantaine

- **Concerne** : l'extraction de PDF par IA (ADR 0041, non codée), et toute donnée dont la lecture n'est pas sûre.
- **Règle** : deux lectures indépendantes. Identiques sur la date, le numéro et le titre : publiable. Une différence, un champ vide ou un texte
  introuvable dans le PDF : quarantaine. Pas de « pourcentage de confiance » donné par le modèle : il ne se vérifie pas.
- **Où** : `data/quarantaine/<famille>/<identifiant>.json` : les deux lectures, la raison, l'adresse du PDF, la date. Jamais dans
  `mono/data`, donc jamais publié. Un test le garantit.
- **Attention** : le dépôt est public. Un acte en quarantaine peut nommer un particulier. Tant qu'un juriste n'a pas répondu, garder ces
  fichiers hors de Git (fichier attaché au run, effacé après 7 jours).
- **Relecture** : une personne compare avec le PDF, puis valide ou écarte. Le nom du relecteur et la date sont gardés.
- **Bilan du run** : une ligne par famille : entrées, sorties, en attente, la plus ancienne en attente.
- **Fini quand** : une erreur glissée exprès dans un PDF d'essai finit en quarantaine.

### I. Prévenir en cas d'anomalie

Recommandation du porteur suivie : l'étape 1 est prête à relire, l'étape 2 attend de prouver son utilité.

1. **Dans le tableau** : l'étiquette « Anomalie » sur l'écran « Sources » et dans le bilan du run. Pas de rouge : à l'écran, le mot suffit et reste
   lisible par tous.
2. **Commentaire dans l'issue de collecte** : seulement si une anomalie a été vue trop tard en janvier. L'outil existe
   (`outils/alerte_collecte.mjs`), aucun service à ajouter. Attendre deux jours de suite : l'agenda du Parlement chute à chaque vacance.
3. **Slack ou Discord** : non. Service externe, donc décision du porteur.

À faire avant : relire les seuils après trois semaines d'historique. Une moyenne de 2 événements qui tombe à 0 fait « - 100 % » sans que rien ne soit cassé.

### J. Audit continu des dépendances

- **Prêt** : `security-audit.yml`, sur chaque PR, à chaque arrivée sur `main` (donc après chaque collecte enregistrée) et chaque lundi.
- **À vérifier en janvier** : que la collecte du matin le déclenche bien. C'est le cas quand l'App l'enregistre, pas quand c'est le jeton de secours.
- **À traiter** : les deux failles « élevées » (`ws`, `http-cache-semantics`), dans des outils de développement, absentes de l'application publiée.

### Écarts trouvés dans les sources

- **Licences** : aucun contrôle ne compare la licence affichée à celle de la fiche officielle pour les élus, l'OFGL et l'Assemblée. L'ajouter à
  la collecte, en simple avertissement. Trois écarts corrigés le 28/12 (#332 : élus, circonscriptions, annuaire).
- **À relire sur place** : licences de l'Assemblée, des travaux du Sénat et des données du paquet « découpage administratif ».
- **BANATIC** : la fiche a changé le 27/12, au lendemain de notre relevé. Comparer les deux éditions.
- **Pages sources** : aucun contrôle ne vérifie qu'elles existent encore. `outils/verifier_liens.py` sait le faire pour les mairies : l'étendre.
- **L'épreuve ne joue pas la garde du bot.** Le 28/12, une PR verte a fait échouer la collecte suivante : une copie découpée n'avait pas été
  régénérée, et le bot a refusé le chemin (corrigé dans la #335). Rejouer `garde-commit-bot.mjs` à la fin de l'épreuve, pour le voir avant la fusion.

### K. Le bot et les fichiers découpés (décision du porteur attendue)

Le bot n'a pas le droit d'enregistrer les fichiers découpés des élus et des comptes. Le jour où ces données changeront, la collecte s'arrêtera
sur ce blocage (protection voulue de `main`). À trancher en janvier, décision porteur :

1. **Autoriser ces fichiers dans la liste du bot** (`mono/scripts/garde-commit-bot.mjs`), avec un test de cohérence copie ↔ fichier principal,
   comme dans la #335. Préférable, mais demande un ADR. Chemins concernés : `site_donnees/rne/*.json` et `site_donnees/ofgl/*.json`, rien de plus large.
2. **Garder la protection** et accepter un arrêt manuel : une PR régénère les copies avec `outils/decouper.py`.

### L. Après le passage à Cloudflare (#342), relevé le 29 décembre

- **`deliberations/meta.json` et trois fichiers de photos** : corrigé par la #343, à fusionner avant la #334. La construction prend tout fichier du manifeste
  de Git, et un contrôle compare les deux fichier par fichier. Plus de liste Netlify et Cloudflare à comparer à la main.
- **Le PDF des compétences** (`collectivites-locales.gouv.fr`) : il avait changé d'adresse, corrigé par la #343.
- **Migration de l'application mobile, de Netlify à Cloudflare** : une constante, `PRODUCTION`, dans `mono/apps/mobile/src/lib/donnees.ts`. La page
  Confidentialité et les mentions légales changent le même jour. Il faut reconstruire l'application. Vérifier aussi que Cloudflare laisse
  l'application installée lire `/data/`.
- **Portraits des sénateurs** : garder ceux de la veille quand Wikidata échoue (180 perdus le 29/12). `reprendre-publication.mjs` sait le faire pour d'autres
  familles ; ici, exclure d'abord les photos retirées sur demande.
- **La page « Sources » reste vide sans commune choisie** : montrer les sources nationales dans ce cas.

## Ajouté le 29 décembre : audit avant le gel

Fait le 29/12 : HSTS (#347), noms accessibles (#346), « Aller au contenu » (#348), dates des sources (#350), Citer Repère (#351, #358), annonce de la recherche (#353), et les PR #354 à #364 (onglets de `/scrutins`, dates des votes, recherche à deux caractères et par fonction, partage, participation depuis 1965, calendrier, bulles de précisions, fiche d'un sénateur). Compte rendu : `claude/Repere_Crunch_Securite_A11y_29_12_2026.md` et `claude/Repere_File_PR_29_12_2026_soir.md` (projet).

- **Discours publics** : à publier quand les données seront disponibles. Le 29/12, `discours/index.json` répond 404 ; aucune carte avant (décision du porteur).
- **ADR 0048, temporalité de la vérité** (#352, brouillon) : seuils de fraîcheur par famille, archive mensuelle (périmètre, lieu), identifiant de version, journal des corrections par chiffre. Git garde l'empreinte de chaque fichier publié depuis le 08/12, pas son contenu.
- **Population** : écrire l'année de référence de l'Insee, une fois établie (absente de nos données).
- **Bulles de précisions** (porteur, 29/12 : « pour toute l'appli ») : continuer écran par écran avec `ui/precisions`. Restent visibles : réserves de vérité, lignes de source datées, messages d'absence de donnée.
- **Recherche** : résultats groupés par catégorie (P1.2) ; « sénateur + département » (la liste du Sénat ne donne pas le département) ; « député + commune » (circonscription de chaque commune) ; message « le serveur a répondu » vu en local, à vérifier en production.
- **Calendrier** : réorganisation en trois zones (à retenir, cette semaine, rendez-vous) ; « · aujourd'hui » après la date du relevé (composant partagé de l'invariant 9).
- **Ma commune** : replier les sections secondaires (P4.10), si elle n'a pas pu passer avant le gel.
- **Accessibilité** :
  - noms accessibles restants (WCAG 2.5.3) ;
  - règle `region` de l'en-tête du téléphone ;
  - barre d'onglets à déclarer comme repère « navigation » ;
  - h1 absent de l'état « aucune commune » ;
  - test avec VoiceOver ou NVDA réel sur appareil (porteur).
- **Scrutin inexistant** (`/scrutins?n=999999`) : déjà dit à l'écran (« n'est pas dans l'archive publiée », testé par `adresse-web`) ; le constat venait des données locales (vérifié le 30/12).
- **Dépendances** : 3 vulnérabilités élevées dans les outils de construction (node-forge, ws, http-cache-semantics), absentes du paquet livré.
- **Réseau lent** : à mesurer en production (Lighthouse).
- **Safari** : WebKit n'est pas installé dans le conteneur ; la section « Safari » de `docs/device-test-checklist.md` est à remplir sur appareil (#356).

## Ajouté le 30 décembre

- **`.gitignore` et tests ignorés sans bruit** (S, pas urgent, demandé par le porteur le 30/12) : le motif racine `elus-*` (avec `ofgl-*` et `*.csv`, pour les données sources retéléchargeables) ignore aussi tout fichier de test nommé `elus-…`. Le 30/12, `elus-largeur-web.mjs` a été ignoré ; renommé `liste-des-elus-colonne-web.mjs` (#385). Aucun test appelé par la CI n'était touché (vérifié). Correction proposée : restreindre les motifs à la racine (`/elus-*`, `/ofgl-*`) ou ajouter `!mono/apps/mobile/tests/**`.

- **Recherche : les Démarches ne sont pas indexées** (fonction nouvelle, décision du porteur du 30/12) : en production, « retraite » donne 552 résultats (52 scrutins, 500 questions écrites) mais pas la démarche « Retraites de l'État », qui existe pourtant dans Démarches.
- **Dictionnaire : entrées courantes absentes** (relevé en production le 30/12 ; chaque entrée demande une référence officielle relue, ADR 0043, donc pas en correctif express) : retraite, impôt sur le revenu, taxe foncière, taxe d'habitation, sécurité sociale, cotisation, député, sénateur, conseil municipal, commune, métropole, budget, déficit, élection présidentielle, législatives, municipales, parrainage, quorum, majorité absolue, cumul des mandats. « Retraite » touche un sujet de débat : la définition et sa référence sont à valider par le porteur avant publication.
- **Sigle « UCI » du groupe centriste du Sénat** : le nom « Union Centriste et Indépendants » est confirmé (déclaration politique du groupe, 2026 ; déclarations de rattachement du 10/12/2026). Le sigle officiel n'est pas confirmé : la page du Sénat garde l'adresse `listes/uc.html`. À vérifier dans les données du Sénat (champ du sigle), sans changer palette.ts avant.
- **Ma commune en résumé : mesure à 390 px en production** (porteur, sur téléphone ; objectif 1,5 écran, soit 1 250 px au plus). Non mesurée le 30/12 : la fenêtre Chrome plein écran ne se réduit pas, le site refuse d'être affiché dans un cadre, la fenêtre ouverte par script est bloquée.
- **Fond de page après un changement de mode** (#389) : le fond posé avant JavaScript garde le mode du chargement si le lecteur change de mode pendant la visite, jusqu'au rechargement suivant. L'app couvre l'écran, mais un rebond sur iPhone pourrait le laisser voir. Safari à confirmer sur appareil.
- **Portraits des sénateurs** : aucun ne s'affiche en production le 30/12 (perte du 29/12). La #349, fusionnée le 30 à 22 h 25, les rétablira à la prochaine collecte réussie.
- **Dette d'épreuve** : #385, #386, #387, #388, #389 et #349 ont été fusionnées avec une épreuve rouge pour cause externe prouvée (Assemblée nationale en maintenance après le défaçage du 30/12). À re-prouver par une épreuve complète dès que l'Assemblée répond.
