# Backlog de janvier 2027 : navigation et recherche

Écrit le 28/12/2026, après le tour de table du porteur avec GPT et Mistral. Rien ici n'est à faire avant le gel du 30/12/2026 à 23 h 59.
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

- [ ] **Priorité : ne plus répondre « Aucun résultat. Vérifiez l'orthographe. » pour un élu que Repère publie.** Constaté avec le maire de la commune
      choisie (« gondard ») et deux sénateurs (« rodolphe alexandre », « jean-michel arnaud »). Ajouter les sénateurs et les élus de la commune choisie, ou dire qu'ils ne sont pas cherchés ici.
- [ ] Tolérer les fautes sur les noms d'élus : « valetoux » ne trouve pas « Valletoux ». La règle existe (`correspondFlou`), l'écran « Élus » s'en sert déjà.
      Les communes proposent déjà une correction (« fontainbleau »).
- [ ] Ajouter les définitions du dictionnaire et les services de Démarches. Aujourd'hui, seules les pages sont trouvées.
- [ ] Mettre la loupe dans l'en-tête de tous les écrans du téléphone.

### 2. Navigation

- [ ] « Qui décide » : un lien direct vers le Parlement, Assemblée et Sénat, dans le niveau « Assemblée nationale ».
- [ ] « Qui décide » : montrer les sénateurs du département. À vérifier d'abord : `senateurs.json` ne porte pas leur département, les fiches de
      `senat/senateurs/` ont une circonscription.
- [ ] « Tous les élus » : l'écran `/elus` existe et réunit députés, sénateurs, élus régionaux, plus les élus de la commune choisie. Il reste à le rendre
      plus visible, et à y ajouter les autres exécutifs locaux.
- [ ] Barre de l'ordinateur, sept entrées au plus. Elle en a **huit** : Accueil, Ma commune, Explorer, Qui décide, Parlement, Calendrier, Quiz, Démarches.
      Parlement y est déjà ; **Budget n'y est pas**. Il faut donc décider ce qui sort. Décision du porteur.
- [ ] Fil d'Ariane, ordinateur seulement, trois niveaux au plus. Il existe déjà sur les fiches d'élus, téléphone compris : décider si on l'y garde.
- [ ] Bloc « Explorer Repère » en pied de page : Dictionnaire, Quiz, Parlement, Hub 2027, Manifeste.
- [ ] Hub 2027 : une seule adresse de référence, et des liens depuis les pages concernées.
- [ ] Règle « deux gestes depuis Ma commune, trois depuis l'accueil » : à mesurer sur quinze pages. Non mesuré.

### 3. Test avec les cinq personnes de janvier

- [ ] Cinq tâches de découverte : trouver son député, un budget, un vote, la présidentielle, une commission d'enquête.
- [ ] À trancher : ces cinq tâches et les cinq tâches de compréhension ne tiennent pas dans une session de 45 minutes (cinq minutes par tâche).
      Proposition : fusionner député, budget et vote, qui sont dans les deux listes, et garder les autres pour la seconde vague.
