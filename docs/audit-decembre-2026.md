# Audit technique du 28 décembre 2026

Rapport seulement : aucun correctif. Mesures faites dans un navigateur, sur la version du 28/12 augmentée du budget territorial et du lien HATVP (pas encore en ligne). **Aucun essai sur un vrai téléphone.** Les règles d'Apple et de Google citées ici sont à relire sur leurs sites avant tout dépôt.

## Priorités de janvier

| Rang | Constat | Pourquoi | Effort estimé |
|---|---|---|---|
| 1 | Confidentialité : rien sur les droits des élus | Repère publie leurs noms, mandats, votes et photos. La page dit seulement « Repère ne détient aucune donnée qui vous concerne ». Vrai pour un lecteur, pas pour un élu. **À voir avec un juriste (RGPD).** | texte court, après avis |
| 2 | Cinq écrans sans bouton « Réessayer » : votes, travaux du Sénat, rapports publics, démarches, présidentielle | Réseau coupé, fichier manquant ou illisible : même phrase, « pas encore sur cet appareil ». La vraie cause n'est pas dite. | une demi-journée |
| 3 | Démarrage lent sur réseau lent | 4,7 s avant de voir sa commune (simulation : 4G lente, processeur ralenti 4 fois). Moteur et code commun : 1,7 Mo non compressé. | à étudier |
| 4 | Poids du JavaScript : 1 797 Ko pour un plafond de 1 800 avec le budget | Le prochain ajout casse la CI. La PR HATVP l'allège : 1 778 Ko mesurés avec elle. | fait par cette PR |
| 5 | Libellés lus différents du texte affiché, sur sept écrans | Commande vocale : dire ce qu'on voit peut ne rien activer (WCAG 2.5.3, niveau A). Exemples nets : « Quiz civique » annoncé « Testez votre culture civique », « 2027 Présidentielle ». Beaucoup d'autres cas ne diffèrent que par la ponctuation ou les initiales. | une demi-journée |
| 6 | Dossier Play Store périmé | `docs/PLAY_STORE.md` décrit l'ancien site, un compteur de jours supprimé, et affirme qu'aucune donnée n'est transmise. | avant tout dépôt |

## 1. Magasins d'applications

- **Manifeste de confidentialité iOS : présent mais incomplet.** Dans `app.json`, aucun suivi et aucune collecte déclarés : cohérent. La liste des accès système est vide, alors que les modules utilisés en déclarent quatre familles (dates de fichiers, espace disque, démarrage, préférences). À recopier avant un dépôt.
- **Phrases d'autorisation iOS (`NS*UsageDescription`) : aucune.** L'application ne demande ni caméra, ni position, ni micro. Point à essayer sur iPhone : « Enregistrer l'image » depuis le menu de partage peut exiger `NSPhotoLibraryAddUsageDescription`.
- **Identifiants absents** (`bundleIdentifier`, `package`) : volontaire, décision en attente.
- **Sécurité des données (Google) : réponses écrites, à refaire.** L'application télécharge ses données depuis Netlify, qui reçoit l'adresse IP et voit le département consulté. La réponse « aucune collecte » reste peut-être juste, mais le raisonnement écrit ne l'est plus.
- **Politique de confidentialité : présente** dans l'application, version du 2 décembre. `docs/privacy-policy-hosting.md` propose encore une adresse Netlify, qui redirige désormais.

## 2. Sécurité

- **Aucun jeton, aucun compte, aucun secret** dans l'application. SecureStore n'est donc pas nécessaire. Deux réglages seulement, dans le dossier de cache.
- **Aucune connexion HTTP en clair** trouvée dans le code ni dans les données locales. Les liens sont limités à `https:` et `mailto:`.
- **Aucune page web embarquée, aucun code injecté.** Les en-têtes de sécurité du site sont en place dans le code.
- **`npm audit`, application : 0 critique, 2 élevées, 7 modérées.** Les deux élevées (`ws`, `http-cache-semantics`) viennent d'outils de développement et sont absentes du code web livré. À corriger en janvier avec #324, pas la veille du gel.
- **`pnpm audit`, socle : 0 vulnérabilité.**

## 3. Performance

| Accueil, polices allégées et compression, médiane de 3 essais | Commune affichée | Reçu |
|---|---|---|
| Réseau et processeur normaux | 0,5 s | 797 Ko |
| 4G lente, processeur ralenti 4 fois | 4,7 s | 797 Ko |

- **Chargement à la demande : déjà fait sur le web.** Chaque écran a son propre fichier. `React.lazy` n'apporterait rien de plus aux écrans du Parlement et du Sénat. L'écran des discours n'existe pas encore.
- **Listes longues** : la liste des élus, celle d'un groupe, celle des projets et la recherche de commune sont virtualisées. Votes, Sénat et rapports affichent par paquets, avec un bouton pour la suite.
- **Une exception : le dictionnaire**, 1 502 éléments d'un coup, trois fois plus que l'écran suivant.
- **Démarrage à froid sur téléphone : non mesuré.** Il faut un appareil.

## 4. Accessibilité (WCAG 2.2 AA)

Dix routes principales, plus Réglages et Rapports publics, à 390 px, en clair et en sombre.

- **Contrastes : aucun texte sous le seuil**, sur 827 textes mesurés dans chaque thème. Les icônes masquées aux lecteurs d'écran n'ont pas été mesurées ici ; `theme.test` contrôle la palette.
- **Cibles : aucune sous 44 px** à 390 px. Le jour du calendrier à 320 px reste l'exception connue.
- **Focus clavier : anneau trouvé sur tous les arrêts**, 60 premiers arrêts par écran, à 390 et 1 440 px.
- **À corriger, mineur** : dans « Qui décide », le focus peut aller sur un sujet de la rangée défilante presque entièrement hors de l'écran (« Déchets »).
- **À regarder, mineur** : à 1 440 px sur Finances, « Changer de commune » vient en dernier au clavier alors qu'il est en haut.
- **Non essayé** : VoiceOver, TalkBack, NVDA (#282).

## 5. Qualité et cohérence

- **États d'erreur : pas partout.** Le socle a cinq phrases distinctes. Accueil, élus et écrans de la commune ont « Réessayer ». Les cinq écrans du rang 2 ne l'ont pas. Aucun écran n'a planté, sur 13 écrans et 4 pannes simulées.
- **Titres tronqués sans « Lire tout » : aucun trouvé.** Les 14 écrans du contrôle habituel sont verts. 18 autres écrans : rien au téléphone ; l'ordinateur n'y a été vu qu'en partie.
- **Photos : 25 Ko au plus chacune**, garanti par la collecte. Mais une fiche d'élu charge les photos de tout le département. Déjà noté le 27/12 ; les sénateurs ont déjà un fichier chacun. Poids total par département non mesuré.
- **Icônes de l'application : 420 Ko**, sans effet sur le site. `splash-icon.png` a la même taille qu'`icon.png` et n'est pas cité dans `app.json` : doublon probable.
