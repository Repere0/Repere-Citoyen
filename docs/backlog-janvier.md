# Backlog de janvier 2027

Ouvert le 25/12/2026. Rien d'ici n'est codé avant le gel du 30 décembre. Une idée nouvelle s'ajoute à cette liste, elle ne se code pas.

## Déjà en tickets

- #280 : tests avec cinq personnes, six tâches.
- #281 : deux catégories de retour, sans traceur.
- #282 : accessibilité, contrôle manuel (Safari sur iPhone, VoiceOver, TalkBack).
- #283 : « Qui décide » par intercommunalité réelle.
- #284 : rapports et commissions des députés.

## Constats de la vérification du 25 décembre

- **Calendrier, choix d'un jour** : à 390 px de large, chaque jour mesure 43 px au lieu de 44 ; à 320 px, 33 px. Sept jours sur une ligne ne tiennent pas en 44 px sous 340 px. Le minimum WCAG 2.2 AA (24 px) est respecté.
- **Français de l'étranger** : la liste des députés demande un fichier de photos qui n'existe pas (`photos-elus/099.json`). Sans effet à l'écran : les initiales s'affichent.
- **Parlement, à 320 px** : le libellé « Votes publics » dépasse un peu de son onglet.
- **Cartes en image** : un sénateur cité sans « M. » ni « Mme » ne serait pas reconnu par le contrôle.
- **Collecte** : si elle échoue encore à répétition, la découper par famille, chacune avec son temps limite.

## À faire relire par un juriste

- Charte de refus, point 10 (retrait d'un fait public exact).
- ADR 0038, nom et étiquette des candidats.
- ADR 0036, attribution ODbL des budgets d'arrondissement.

## Selon le calendrier public

- Après le décret de convocation, attendu fin janvier : relire toutes les dates de vote.
- Chaque semaine : relire la liste des candidatures. En mars : passer à la liste officielle.
- Transport et logement : à reprendre quand les licences seront confirmées.
