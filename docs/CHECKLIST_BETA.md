# Checklist des tests physiques de la bêta

28/11/2026 · à remplir sur de vrais appareils, adresse **https://repere-enq.pages.dev**. Cocher, et noter l'appareil, la version du système et le navigateur. Toute case non cochée devient un ticket `retour-testeur`.

Appareil : ______ · système : ______ · navigateur : ______ · date : ______

## 1. Premier lancement
- [ ] L'accueil s'affiche en moins de 5 secondes en 4G (chronométrer).
- [ ] La recherche trouve une commune par son nom **et** par son code postal.
- [ ] Le prénom est facultatif : « Passer » fonctionne.
- [ ] Les liens Confidentialité et Mentions légales s'ouvrent ; l'éditeur affiché est « L'équipe Repère ».

## 2. iPhone (Safari)
- [ ] Les pages défilent sans saut ni zone blanche ; rien n'est caché sous l'encoche ni sous la barre du bas.
- [ ] Installer : Partager › « Sur l'écran d'accueil » ; l'icône et le nom « Repère » sont corrects.
- [ ] L'application installée s'ouvre en plein écran, sans barre d'adresse.

## 3. Android (Chrome)
- [ ] Le bouton « Installer » (ou le menu ⋮ › « Installer l'application ») fonctionne.
- [ ] Le bouton retour du téléphone revient à l'écran précédent, sans quitter l'application.

## 4. Lecteur d'écran
- [ ] **VoiceOver** (iPhone : Réglages › Accessibilité) : chaque bouton est annoncé par un nom compréhensible, aucun « bouton » muet.
- [ ] **TalkBack** (Android) : même contrôle.
- [ ] Un vote est annoncé en toutes lettres (« Pour », « Contre », « Abstention »), jamais seulement par sa couleur.
- [ ] Le filtre des votes de l'Assemblée annonce le filtre choisi.

## 5. Hors ligne (mode avion)
- [ ] Ouvrir une commune en ligne, puis passer en mode avion : la commune reste lisible.
- [ ] L'écran dit clairement que les données ne peuvent pas être vérifiées (invariant 9), sans prétendre qu'elles sont à jour.
- [ ] Une commune jamais ouverte affiche une phrase vraie, pas un écran vide ni un zéro.
- [ ] Revenir en ligne : l'état redevient « actuelle » sans manipulation.

## 6. Redémarrage
- [ ] Commune retenue (bouton « Retenir <commune> sur cet appareil », en bas de la page Commune) : après fermeture complète et réouverture, elle est toujours là.
- [ ] Commune non retenue : elle n'est **pas** gardée.
- [ ] Réglages de lecture (taille du texte, mode sombre) conservés après redémarrage du téléphone.
- [ ] « Oublier » efface bien la commune.

## 7. Lecture et confort
- [ ] Texte au plus grand réglage : rien n'est coupé, aucun bouton ne déborde.
- [ ] Mode sombre et mode clair lisibles sur tous les écrans visités.
- [ ] Toutes les zones touchables se touchent du premier coup avec le pouce.

## 8. Parcours à faire en entier
- [ ] « Qui décide chez moi » : maire, député, sénateurs de la commune.
- [ ] « Où va mon argent » : budget de la commune, avec sa source et son année.
- [ ] Un vote de l'Assemblée : filtre « Amendements », ouvrir une fiche, lire la source.
- [ ] Le quiz civique : une partie complète.
- [ ] Partager une carte (Repère du jour) : l'image s'ouvre et le lien fonctionne.

## Notes libres
Ce qui a surpris, gêné ou manqué :
