# Backlog de janvier 2027

Ouvert le 25/12/2026. Rien d'ici n'est codé avant le gel du 30 décembre. Une idée nouvelle s'ajoute à cette liste, elle ne se code pas.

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

## Délibérations : ce que la mesure du 26 décembre a montré

- 430 jeux « délibérations » sur data.gouv.fr, 46 d'une collectivité francilienne. Objectif de 50 à 150 communes hors d'atteinte sans lire de PDF (ADR 0041, proposée).
- **Rambouillet, 2025 et 2026** : des classeurs Excel sous Licence Ouverte. Ils portent une colonne « Élus présents » : à lire seulement avec un test qui prouve qu'elle n'entre jamais (invariant 8).

## À faire relire par un juriste

- Charte de refus, point 11 (retrait d'un fait public exact).
- ADR 0038, nom et étiquette des candidats.
- ADR 0036, attribution ODbL des budgets d'arrondissement.

## Selon le calendrier public

- Après le décret de convocation, attendu fin janvier : relire toutes les dates de vote.
- Chaque semaine : relire la liste des candidatures. En mars : passer à la liste officielle.
- Transport et logement : à reprendre quand les licences seront confirmées.

## Ouvert par le sprint du 26 décembre

- **À désigner** : le responsable des corrections et le tiers de recours (`docs/regle-decision.md`).
- **Trois questions en bas de page** : posées sur Parlement, Élections et Procédure. Budget et Qui décide sont à leur plafond de hauteur (1 900 et 1 950 px) : les y ajouter demande de relever le plafond.
- **« En clair » sur les votes** : aucun résumé n'est validé à ce jour, et l'Assemblée ne publie que l'intitulé. La fiche s'ouvre donc sur « Ce vote a adopté : … ».
- **Compte financier unique** : il remplace le compte administratif ; la définition du dictionnaire est à revoir avec la source.
- **Ancien site** : `robots.txt` autorise de nouveau `/data/` (#305) ; effectif après la collecte du 27 décembre, à contrôler.
- **Carte du mot « suffrage universel »** : absente, le contrôle des cartes prend « ont voté » pour un vote (ADR 0044).
