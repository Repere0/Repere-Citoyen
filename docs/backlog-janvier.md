# Backlog de janvier 2027 : navigation et recherche

Écrit le 28/12/2026, après le tour de table du porteur avec GPT et Mistral, mis à jour le soir même. Rien de ce qui reste ouvert n'est à faire avant le gel du 30/12/2026 à 23 h 59.
Les cases cochées renvoient à une PR **ouverte, pas encore fusionnée** : #336 (navigation), #337 (recherche d'élus), #338 (liens partagés).
Constats faits sur le site en ligne (`repere-enq.pages.dev`), commune de Fontainebleau, à 390 px et 1 280 px de large, et dans le code.

## Ce qui ne bouge pas

- Les cinq onglets du téléphone : Ma commune, Qui décide, Budget, Calendrier, Démarches. Pas de sixième.
- Pas de « Je veux… », pas de mode débutant, pas de nouveau mode de navigation.

## État vérifié le 28/12/2026

| Sujet | Constat |
|---|---|
| « Outils » ou « Démarches » | Déjà « Démarches » partout (barre, titre, retour, accueil), depuis le 26/12/2026. Rien à corriger. |
| Élus dans « Qui décide », téléphone | Maire, conseillers départementaux, présidente de Région et député se voient sans rien ouvrir. **Aucun sénateur ; aucun élu nommé pour l'intercommunalité.** |
| Élus dans « Qui décide », ordinateur | Un seul niveau à la fois : le maire d'abord, le député après un clic. |
| Parlement depuis l'accueil | Un geste : « Assemblée nationale » ou « Sénat ». |
| Parlement depuis « Qui décide » | Deux gestes : « Lois », puis « Les votes de l'Assemblée nationale ». Le niveau « Assemblée nationale » déplié n'y mène pas. Aucun lien vers le Sénat. |
| Retour depuis le Parlement, téléphone | Bon. Depuis Accueil, Ma commune, Qui décide et Calendrier : même écran, même défilement, volet ou réponse encore ouverts. Un scrutin s'ouvre sur place : texte cherché et position gardés. |
| Recherche | Une recherche globale existe (`/recherche`). Ordinateur : dans la barre, sur toutes les pages, et Ctrl K. **Téléphone : loupe sur l'accueil seulement.** |

## À faire

### 1. Recherche : dire vrai, puis couvrir tout

Elle cherche les pages, les communes, les députés, les élus régionaux, les scrutins, les questions, et les projets et délibérations de la commune choisie.

- [x] (#336, #337) **Priorité : ne plus répondre « Aucun résultat. Vérifiez l'orthographe. » pour un élu que Repère publie.** Constaté avec le maire de la commune
      choisie (« gondard ») et deux sénateurs (« rodolphe alexandre », « jean-michel arnaud »). Ajouter les sénateurs et les élus de la commune choisie, ou dire qu'ils ne sont pas cherchés ici.
- [x] (#337) Tolérer les fautes sur les noms d'élus : « valetoux » ne trouve pas « Valletoux ». La règle existe (`correspondFlou`), l'écran « Élus » s'en sert déjà.
      Les communes proposent déjà une correction (« fontainbleau »).
- [ ] Chercher les maires de toute l'Île-de-France : #337 ne cherche que le département choisi (tout charger : environ 370 Ko compressés).
- [ ] Ajouter les définitions du dictionnaire et les services de Démarches. Aujourd'hui, seules les pages sont trouvées.
- [ ] Mettre la loupe dans l'en-tête de tous les écrans du téléphone.

### 2. Navigation

- [x] (#336) « Qui décide » : un lien direct vers le Parlement, Assemblée et Sénat, dans le niveau « Assemblée nationale ».
- [ ] « Qui décide » : montrer les sénateurs du département. À vérifier d'abord : `senateurs.json` ne porte pas leur département, les fiches de
      `senat/senateurs/` ont une circonscription.
- [ ] (visible depuis « Qui décide » avec #336 ; reste à compléter) « Tous les élus » : l'écran `/elus` existe et réunit députés, sénateurs, élus régionaux, plus les élus de la commune choisie. Il reste à le rendre
      plus visible, et à y ajouter les autres exécutifs locaux.
- [ ] (#336 met Budget à la place d'Explorer ; reste à passer de huit à sept) Barre de l'ordinateur, sept entrées au plus. Elle en a **huit** : Accueil, Ma commune, Explorer, Qui décide, Parlement, Calendrier, Quiz, Démarches.
      Parlement y est déjà ; **Budget n'y est pas**. Il faut donc décider ce qui sort. Décision du porteur.
- [ ] Fil d'Ariane, ordinateur seulement, trois niveaux au plus. Il existe déjà sur les fiches d'élus, téléphone compris : décider si on l'y garde.
- [ ] Bloc « Explorer Repère » en pied de page : Dictionnaire, Quiz, Parlement, Hub 2027, Manifeste.
- [ ] Hub 2027 : une seule adresse de référence, et des liens depuis les pages concernées.
- [ ] Règle « deux gestes depuis Ma commune, trois depuis l'accueil » : à mesurer sur quinze pages. Non mesuré.

### 3. Test avec les cinq personnes de janvier

- [ ] Cinq tâches de découverte : trouver son député, un budget, un vote, la présidentielle, une commission d'enquête.
- [ ] À trancher : ces cinq tâches et les cinq tâches de compréhension ne tiennent pas dans une session de 45 minutes (cinq minutes par tâche).
      Proposition : fusionner député, budget et vote, qui sont dans les deux listes, et garder les autres pour la seconde vague.

### 4. Reste de la revue du 28/12/2026

- [ ] `/sources` sans commune choisie : « Aucune commune n'est choisie. » L'écran devrait s'ouvrir sans commune ; d'autres états vides y renvoient.
- [ ] « Signaler une erreur » manque sur l'accueil, Élus, Recherche, Quiz, et sur ordinateur sur Qui décide, Démarches et Parlement.
- [ ] Aperçu d'un scrutin partagé : celui de la page Parlement, pas du scrutin. L'adresse d'aperçu (`og:url`) perd aussi le numéro.
- [ ] « il y a N jours » : gardé seulement là où il dit qu'une donnée a vieilli (décision du 10/11/2026). Le retirer aussi : décision du porteur.
- [ ] « Les dons arrivent très bientôt ! » (accueil) : promesse sans date. Texte du porteur, à confirmer ou à changer.
- [ ] Dépendance `ws` (une alerte élevée, déni de service) : outils de développement d'Expo et de React Native, absente du JavaScript du site
      publié. Non exploitable en production web. Correctif disponible, à passer hors gel.
- [ ] Liens profonds Expo : valider les adresses reçues avant la sortie des applications.
- [ ] Première ouverture en 4G lente : 6,3 s sur Ma commune. Différer les images.
- [ ] Archive publique mensuelle des données.
- [ ] Distinguer publication, collecte, exercice et dernière vérification. Une donnée présente n'est pas une donnée fraîche.
- [ ] Communes fusionnées, changement de code INSEE : écrire la règle et la tester.
- [ ] Élu qui change de groupe ou de mandat : ne jamais attribuer un ancien vote au nouveau groupe.
- [ ] VoiceOver et TalkBack sur de vrais téléphones (porteur). Les états d'erreur sont en zone annoncée, mais aucun lecteur d'écran réel n'a été essayé.
- [ ] Catégorie des magasins : « Références » ou « Éducation », jamais « News ».
- [ ] Cinq parcours complets, du lien reçu au retour. Le lien partagé est couvert par #338.

### 5. ADR récapitulatif des plafonds de hauteur (porteur, 28/12/2026)

- [ ] Une seule ADR pour l'accueil, Finances, Qui décide, Ma commune et Parlement : la liste des plafonds et la justification de chacun.
- [ ] La règle pour les modifier : qui décide, quel test garde le plafond, à partir de quel écart une justification écrite est exigée.
- [ ] Mesurer sur le pire cas, pas sur une commune de test. Constat du 28/12/2026 sur « Qui décide » (390 px de large, données réelles, avec la ligne
      d'accès de #336) : 1 812 px à Melun, mais jusqu'à 1 881 px à Saint-Germain-en-Laye, et 348 communes sur 1 266 au-dessus de 1 820 px.
      Les autres pages ne sont mesurées que sur Melun.

### 6. Restes des contrôles avant gel (porteur, 28/12/2026)

- [ ] Pied de page du téléphone : « Nos règles » mène à Accessibilité, Mentions légales et Confidentialité, faute de hauteur. Voir s'il faut les liens directs.
- [ ] Aperçu partagé d'une fiche d'élu : générique, sans le nom de la personne.
- [ ] PDF : ouvrir un vrai document sur téléphone et vérifier le retour vers Repère.
- [ ] Porteur : essai avec un vrai lecteur d'écran (VoiceOver, TalkBack).
- [ ] Porteur : aperçu réel d'un lien dans WhatsApp.
- [ ] Application sur téléphone : elle lit encore Netlify, qui n'est plus alimenté. La faire lire Cloudflare et corriger la page Confidentialité en même temps.
