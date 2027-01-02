# Politique de confidentialité de Repère

Version du 29 décembre 2026 (précédentes : 02/12/2026, 01/12/2026, 28/11/2026, 23/11/2026, 17/11/2026, 30/10/2026). Ce texte est la version de l'application (écran Réglages, « Confidentialité ») et la version à publier en ligne pour l'App Store. Il doit être relu par le porteur avant publication.

## Ce que Repère ne fait pas

- Repère ne crée aucun compte. Aucun nom, aucune adresse e-mail, aucun numéro de téléphone ne vous est demandé. Aucun prénom non plus : dans Réglages, « Choisir un prénom » permet d'en donner un si vous le souhaitez, et il ne quitte pas votre appareil.
- Repère n'utilise aucun traceur, aucun cookie publicitaire et aucun outil de mesure d'audience à l'intérieur de l'application.
- Repère ne vend, ne loue et ne partage aucune donnée. Repère n'envoie aucune notification.
- Repère fonctionne sans connexion après le premier chargement des données.

## Ce qui est gardé sur votre appareil

- Deux réglages peuvent être gardés, et seulement sur votre appareil : la commune que vous avez choisie, sous la forme de deux codes publics (le code du département et le code INSEE de la commune), sous la clé `repere.departement`, seulement si vous répondez « Oui, retenir » à la question « Retenir [votre commune] sur cet appareil ? », posée juste après le choix (« Pas maintenant » ne garde rien) ; et votre profil de lecture, sous la clé `repere.profil`. Ce profil contient : vos réglages de lecture (taille, contraste, espacement, police, animations, daltonisme, images, mode clair ou sombre), les thèmes d'intérêt que vous avez choisis, les sujets d'alerte que vous avez choisis (affichés dans l'application, sans notification) et, seulement si vous en avez choisi, le jour de votre dernière visite (un jour, sans heure ni historique, à effacer dans Réglages), le prénom si vous en avez donné un, et le seul fait d'avoir répondu à la question du prénom (oui ou non), pour ne pas la reposer, et, seulement si vous commencez le parcours Présidentielle 2027, votre point d'entrée et les étapes vues (ni date, ni réponse, à effacer dans Réglages). Rien de ces réglages ni de la commune n'est envoyé : ils ne quittent jamais votre appareil.
- Dans Réglages, « Oublier [votre commune] sur cet appareil » efface la commune. Le profil de lecture s'efface en supprimant l'application, ou, sur le web, en effaçant les données du site.
- Les fichiers publics de Repère (élus, votes, comptes, calendrier) sont gardés dans le dossier de cache de l'application, pour fonctionner hors ligne. Ce sont des données publiques, pas des données qui vous concernent. Le système peut vider ce dossier à tout moment ; l'application les télécharge alors à nouveau.
- Supprimer l'application efface tout ce qu'elle a gardé sur votre appareil. Sur la version web, effacer les données du site dans les réglages du navigateur a le même effet.

## Ce qui quitte votre appareil

Pour afficher les données, l'application sur téléphone les télécharge depuis le serveur qui les publie, `repere-enq.pages.dev` (hébergement Cloudflare), comme l'application web. Depuis le 29 décembre 2026, l'application ne contacte plus Netlify, qui n'héberge plus que le site compagnon.

- Comme pour tout site web, ce serveur reçoit votre adresse IP (une information technique que Repère ne voit pas), la date de la demande et le type d'appareil ou de navigateur. Il peut consigner ces informations dans ses journaux techniques, selon sa propre politique.
- Les fichiers demandés sont découpés par département. Le serveur voit donc quel département vous consultez. Il ne voit ni votre nom, ni votre commune exacte (la commune n'apparaît pas dans les adresses des fichiers).
- Repère n'a pas accès à ces journaux, n'en fait aucun usage et ne les relie à aucun compte, puisqu'il n'y en a pas.
- La version web de l'application, et les données qu'elle lit, sont servies par Cloudflare (hébergement Cloudflare Pages) : sur le web, c'est le seul serveur contacté. Il reçoit les mêmes informations techniques que ci-dessus, dont votre adresse IP. Aucun réglage ni aucune commune n'est transmis.
- Quand vous ouvrez une source officielle (site de l'Assemblée nationale, data.gouv.fr, ministères), vous quittez Repère. Ce site applique sa propre politique.

## Données concernant des élus

Les données sur les élus, les votes et les comptes sont publiques. Repère les reprend avec leur source et leur date. Repère ne publie jamais le patrimoine d'un élu. Les photos d'élus et de candidats viennent de Wikimedia Commons, sous licence libre, avec leur auteur et leur licence.

## Vos droits

Repère ne détient aucune donnée qui vous concerne : il n'y a rien à demander, rectifier ou supprimer chez Repère. Pour effacer ce qui est gardé sur votre appareil, utilisez « Oublier » dans Réglages pour la commune, ou supprimez l'application (sur le web : effacez les données du site).

## Modifications

Toute modification de ce texte porte une nouvelle date en tête de page. Cette page est susceptible d'évoluer.

## Avant publication (porteur, à faire)

- Renseigner l'identité et le contact de l'éditeur. Apple exige un contact dans les métadonnées de l'App Store ; ce contact n'est pas inventé ici.
- Vérifier la politique de journalisation de l'hébergeur Cloudflare (durée, adresses IP). Le texte ci-dessus dit qu'il peut consigner les demandes : c'est ce qui est établi à ce jour, pas une durée vérifiée.
- Vérifier, sur un appareil réel, que le dossier de cache est bien exclu des sauvegardes iCloud et Google. Le code l'affirme ; ce n'est pas encore mesuré. Le texte ci-dessus ne le promet pas.
- Publier ce texte sur une URL stable (aucune URL n'existe à ce jour) et la reporter dans App Store Connect.
