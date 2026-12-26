# Le manifeste de Repère — neutralité et gratuité

Adopté par le porteur le 28/11/2026. Chaque promesse renvoie à la règle qui la rend vérifiable : une promesse sans
contrôle s'oublie. Éditeur : L'équipe Repère.

## La vision et les huit principes (porteur, 25/12/2026)

Repère est un décodeur de données publiques : gratuit, neutre, ouvert à tous les âges, sans étiquette politique. Sa mission est de
rendre la vie publique compréhensible. Le local est le terrain le plus difficile, et le plus important.

1. **La donnée publique est un droit.** Ce que l'État et les collectivités publient appartient à tous. Repère le rend facile à trouver.
2. **Le droit de comprendre, pas seulement de savoir.** Un tableau de chiffres ne suffit pas. Repère explique les mots, donne l'ordre de grandeur et dit ce qu'un chiffre ne dit pas.
3. **Neutre, sans étiquette.** Repère montre des faits. Il ne note, ne classe et ne recommande aucun élu, aucun parti, aucune commune.
4. **Comprendre en moins de 60 secondes.** C'est notre but pour chaque écran : la réponse d'abord, le détail ensuite. Une page trop longue ou trop compliquée se corrige.
5. **Le local d'abord.** Votre commune, votre intercommunalité, votre département : c'est là que se décide une grande part de la vie quotidienne. Repère commence par l'Île-de-France.
6. **Gratuit, sans condition.** Ni abonnement, ni compte, ni publicité, ni traceur. Un don ne donnera jamais accès à quelque chose de plus.
7. **Traçable jusqu'à la source.** Chaque chiffre porte son producteur, sa date et un lien. Quand une donnée manque, Repère l'écrit.
8. **Utile tous les jours, pas seulement en campagne.** Une délibération, un budget ou un vote compte toute l'année, élection ou non.

Le texte public est à l'adresse `/manifeste` (`mono/apps/mobile/src/lib/textes-publics.json`). Les refus qui en découlent sont dans
[`charte-de-refus.md`](charte-de-refus.md). « Moins de 60 secondes » est un but, pas une mesure : aucun test avec des lecteurs ne l'a encore établi.
Les sept promesses ci-dessous sont ce qui rend ces principes vérifiables.

## Ce que Repère est

Repère est une application citoyenne, **neutre, gratuite et ouverte à tous**. Elle répond à des questions simples sur
la vie publique (qui décide, qui a voté quoi, où va l'argent public) avec des faits publiés par des sources officielles,
chacun accompagné de sa source et de sa date. Ses lecteurs sont tous les citoyens, dès 14 ans, et les professionnels
qui ont besoin d'un fait vérifiable vite : journalistes, agents des collectivités, acteurs du secteur public.

## Nos sept promesses

**1. Des faits, jamais d'avis.** Repère ne dit pas ce qu'il faut penser d'un vote, d'un élu, d'un parti ou d'un budget.
Une promesse n'est pas une position, une position n'est pas un vote, un vote n'est pas une action.
*Contrôle : invariants 3 et 6, listes `MOTS_CLASSEMENT` et `MOTS_GAMIFICATION` vérifiées par le banc.*

**2. Chaque chiffre dit d'où il vient.** Producteur, licence, date de publication et lien vers la donnée d'origine.
Un calcul de Repère est annoncé comme un calcul, avec sa méthode. Une donnée absente produit une phrase vraie et un
lien, jamais un zéro ni une forme vide. Repère ne calcule jamais à la place d'une source ce que la source publie
elle-même (par exemple la position d'un groupe parlementaire : seule la position officielle est affichée).
*Contrôle : invariants 4 et 5.*

**3. Aucun classement.** Ni élus, ni partis, ni territoires ne sont notés, triés ou mis en concurrence. Une comparaison
n'est permise que si elle est factuelle (« comme 412 communes sur 1 266 ») et annoncée comme un calcul.
*Contrôle : invariant 3, ADR 0002.*

**4. Une interface qui ne prend pas parti.** Les couleurs des groupes politiques servent à reconnaître un élu, jamais à
juger un vote. Les couleurs des votes disent un fait (pour, contre, abstention), et la position est toujours écrite en
toutes lettres. Aucun rouge automatique pour une hausse budgétaire.
*Contrôle : invariant 7, `palette.ts`, ADR 0001, 0003 et 0014.*

**5. La fraîcheur dite telle qu'elle est.** Une donnée ancienne n'est jamais présentée comme actuelle. Trois états,
toujours distincts à l'écran : actuelle, publication précédente, impossible à vérifier.
*Contrôle : invariant 9.*

**6. Gratuit, définitivement, sans compte, sans traceur.** Repère est un bien commun : **aucun paywall, aucun
abonnement, aucun compte obligatoire**, aucune publicité, aucune revente de données, aucune mesure d'audience. Ce que le
lecteur règle (commune, confort de lecture, prénom facultatif) reste sur son appareil et n'est jamais transmis ; la
commune consultée n'apparaît jamais dans une adresse envoyée au serveur (elle suit le `#`). Les hébergeurs (Cloudflare,
Netlify) reçoivent, comme pour tout site, l'adresse IP de la visite : Repère ne le cache pas.
Seule exception : Repère peut recevoir des **dons**, qui ne donnent accès à rien de plus.
*Contrôle : invariants 1 et 2 ; aucun écran de paiement ni de compte (le banc vérifie qu'aucun ne survit au démarrage).*

**7. Les erreurs se corrigent en public.** Chaque écran permet de signaler une erreur. Un texte rédigé par une IA
(résumés « En clair ») n'est publié qu'après relecture humaine, et le dit à l'écran.
*Contrôle : `valide: true` posé par le porteur seulement ; bouton « Signaler une erreur ».*

## Ce que Repère ne fera jamais

- Recommander un vote, un candidat ou un parti.
- Collecter l'opinion politique de ses lecteurs (sondages, réactions, consultations).
- Afficher le patrimoine d'un élu, ou des présences et absences.
- Inventer une donnée pour combler un vide, ou calculer ce qu'une source publie déjà.
- Faire payer l'accès à une information publique.

## Deux données sous une licence de partage

La plupart de nos sources sont sous Licence Ouverte. Deux sont sous ODbL : le taux de chômage au sens du recensement et les budgets
d'arrondissement de Paris. Nos totaux par arrondissement en sont une base dérivée : Repère les publie sous la même licence, dans un fichier à
part, avec la méthode. Chacun peut les reprendre aux mêmes conditions. *Contrôle : ADR 0036, à faire relire par un juriste.*

## Ce qui reste à faire (dit franchement)

- **Le financement** : quand les dons seront ouverts, un relevé public des sommes reçues et de leur usage.
- **Le tiers de recours** : à désigner ([`regle-decision.md`](regle-decision.md)). Le responsable des corrections est l'éditeur de Repère ([`procedure-correction.md`](procedure-correction.md)). Le journal des corrections est public à l'adresse `/incidents` depuis le 26/12/2026.
